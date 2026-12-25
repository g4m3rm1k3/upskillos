import { describe, it, expect } from 'vitest'
import { parsePageSpec, propName, compareElement, comparePages, compareStates, learnerPart, showValue, pageDocument, withPart, gradingCss, reducedMotionParts, DEFAULT_PROPS } from './pageGrader'
import { parseLesson } from './parser'
import type { Measured } from './pageGrader'

const box = (over: Partial<Measured> = {}): Measured => ({
  name: 'card', x: 100, y: 50, w: 300, h: 200,
  styles: { color: 'rgb(0, 0, 0)', 'background-color': 'rgb(255, 255, 255)', 'font-size': '16px', 'font-weight': '400', 'border-radius': '8px' },
  ...over,
})

describe('parsePageSpec', () => {
  it('has defaults and reads widths, props and tolerance', () => {
    expect(parsePageSpec('')).toEqual({ widths: [375, 768, 1280], props: DEFAULT_PROPS, tolerance: 2, actions: [], forbid: [], require: [], reducedMotion: false })
    expect(parsePageSpec('widths: 320, 1024\nprops: color\ntolerance: 4\n# note')).toEqual({ widths: [320, 1024], props: ['color'], tolerance: 4, actions: [], forbid: [], require: [], reducedMotion: false })
  })
})

describe('forbid lines', () => {
  it('reads each forbidden text', () => {
    expect(parsePageSpec('forbid: !important\nforbid: "px"').forbid).toEqual(['!important', 'px'])
    expect(parsePageSpec('require: @layer').require).toEqual(['@layer'])
  })
})

describe('propName', () => {
  it('names plain and pseudo-element properties in plain words', () => {
    expect(propName('color')).toBe('text colour')
    expect(propName('color::placeholder')).toBe("the ::placeholder's text colour")
    expect(propName('content::before')).toBe("the ::before's content")
    expect(propName('on-top')).toBe('shown on top')
  })
})

describe('compareElement', () => {
  const spec = parsePageSpec('')
  it('passes within the tolerance', () => {
    expect(compareElement(box({ x: 101.4, w: 298.5 }), box(), spec)).toEqual([])
  })
  it('says how each box differs, in plain words', () => {
    expect(compareElement(box({ x: 60, y: 80, w: 320, h: 150 }), box(), spec)).toEqual([
      '40px too far left', '30px too low', '20px too wide', '50px too short',
    ])
  })
  it('names a different style with both values', () => {
    const mine = box({ styles: { ...box().styles, 'background-color': 'rgb(99, 102, 241)' } })
    expect(compareElement(mine, box(), spec)).toEqual(['background is #6366f1; the design has #ffffff'])
  })
  it('counts pixel values within half a pixel as equal', () => {
    const near = box({ styles: { ...box().styles, 'font-size': '16.4px' } })
    const far = box({ styles: { ...box().styles, 'font-size': '17px' } })
    expect(compareElement(near, box(), spec)).toEqual([])
    expect(compareElement(far, box(), spec)).toEqual(['font size is 17px; the design has 16px'])
  })
})

describe('comparePages', () => {
  it('gives one result per design element, and fails one missing from the page', () => {
    const r = comparePages([box()], [box(), box({ name: 'title' })], 375, parsePageSpec(''))
    expect(r).toEqual([
      { label: 'card at 375px wide', passed: true, detail: undefined },
      { label: 'title at 375px wide', passed: false, detail: 'not found on your page' },
    ])
  })
})

describe('parser', () => {
  it('reads a hidden solution and a page test, even an empty one', () => {
    const lesson = parseLesson('---\nlang: css\n---\n## Centre it\n\n```html\n<div data-check="box"></div>\n```\n\n```challenge\n.box {}\n```\n\n```solution\n.box { margin: auto }\n```\n\n```test page\n```\n')
    const step = lesson.steps[0]
    expect(step.testKind).toBe('page')
    expect(step.solution).toBe('.box { margin: auto }')
    expect(step.tests).toBeTruthy()
    expect(step.prose).not.toContain('margin: auto')
  })
})

describe('interaction actions', () => {
  it('reads click, type, key and drag lines in order', () => {
    const s = parsePageSpec('widths: 375\nclick: toggle\ntype: email "ada@example.com"\nkey: Shift+Tab\ndrag: card-1 to done\ndrag: a -> b')
    expect(s.actions.map(a => a.kind)).toEqual(['click', 'type', 'key', 'drag', 'drag'])
    expect(s.actions[1]).toEqual({ kind: 'type', target: 'email', text: 'ada@example.com', label: 'typing "ada@example.com" into email' })
    expect(s.actions[3]).toMatchObject({ target: 'card-1', to: 'done' })
    expect(s.actions[4]).toMatchObject({ target: 'a', to: 'b' })
  })
  it('compares visibility, text and ARIA state', () => {
    const spec = parsePageSpec('')
    expect(compareElement(box({ visible: false }), box({ visible: true }), spec)).toEqual(['is hidden; the design shows it'])
    expect(compareElement(box({ visible: false, x: 0 }), box({ visible: false }), spec)).toEqual([])
    expect(compareElement(box({ text: 'Off', attrs: { 'aria-pressed': 'false' } }), box({ text: 'On', attrs: { 'aria-pressed': 'true' } }), spec))
      .toEqual(['text is "Off"; the design has "On"', 'aria-pressed is "false"; the design has "true"'])
    expect(compareElement(box({ attrs: {} }), box({ attrs: { 'aria-expanded': 'true' } }), spec)).toEqual(['has no aria-expanded; the design has aria-expanded="true"'])
  })
  it('gives one result per state, naming each element that differs and where focus is', () => {
    const spec = parsePageSpec('click: toggle')
    const design = { after: 'clicking toggle', elements: [box({ name: 'toggle', attrs: { 'aria-pressed': 'true' } })], focused: 'toggle' }
    const mine = { after: 'clicking toggle', elements: [box({ name: 'toggle', attrs: { 'aria-pressed': 'false' } })], focused: 'nothing' }
    expect(compareStates(design, design, 1, 375, spec)).toEqual({ label: 'After clicking toggle, at 375px wide', passed: true, detail: undefined })
    expect(compareStates(mine, design, 1, 375, spec).detail).toBe('toggle: aria-pressed is "false"; the design has "true"\nfocus: on nothing; the design has it on toggle')
  })
  it('builds the page with the learner part put in, and escapes a closing script tag', () => {
    const parts = withPart({ html: '<b>x</b>', css: 'b{}', js: '' }, learnerPart('javascript'), 'let s = "</script>"')
    const doc = pageDocument(parts)
    expect(doc).toContain('<style>b{}</style>')
    expect(doc).toContain('<\\/script>"')
    expect(learnerPart('css')).toBe('css')
    expect(learnerPart('html')).toBe('html')
  })
})

describe('showValue', () => {
  it('writes colours the way CSS does', () => {
    expect(showValue('rgb(15, 23, 42)')).toBe('#0f172a')
    expect(showValue('rgba(0, 0, 0, 0)')).toBe('transparent')
    expect(showValue('rgba(255, 255, 255, 0.5)')).toBe('#ffffff at 50% opacity')
    expect(showValue('16px')).toBe('16px')
    expect(showValue('')).toBe('not set')
    expect(showValue('color(srgb 0.0823529 0.501961 0.239216 / 0.12)')).toBe('#15803d at 12% opacity')
    expect(showValue('color(srgb 1 1 1)')).toBe('#ffffff')
  })
})

describe('motion', () => {
  it('reads hover and motion lines', () => {
    const spec = parsePageSpec('hover: card\nhover: none\nmotion: reduce')
    expect(spec.actions.map(a => a.label)).toEqual(['hovering over card', 'moving the pointer away'])
    expect(spec.reducedMotion).toBe(true)
  })
  it('turns :hover into the class the hover action sets, and leaves hover media queries alone', () => {
    expect(gradingCss('.a:hover .b, .c:hover{x:1} @media (hover: hover){}')).toBe('.a.__oc-hover .b, .c.__oc-hover{x:1} @media (hover: hover){}')
  })
  it('answers prefers-reduced-motion queries as a reader who asked for less motion', () => {
    const p = reducedMotionParts({ html: '', js: '', css: '@media (prefers-reduced-motion: reduce){} @media (prefers-reduced-motion:no-preference){} @media (prefers-reduced-motion){}' })
    expect(p.css).toBe('@media (min-width: 0px){} @media (max-width: 0px){} @media (min-width: 0px){}')
  })
  it('labels a described pass as it is', () => {
    const el: Measured = { name: 'box', x: 0, y: 0, w: 10, h: 10, styles: {} }
    expect(comparePages([el], [el], '375px wide, with reduced motion', parsePageSpec('props: color'))[0].label).toBe('box at 375px wide, with reduced motion')
  })
})

describe('partway props', () => {
  it('names a point in the animation', () => {
    expect(propName('transform@50%')).toBe('transform 50% of the way through the animation')
    expect(propName('background-color@0%')).toBe('background 0% of the way through the animation')
  })
})
