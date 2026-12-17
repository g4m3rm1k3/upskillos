// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import {
  angleBetween, applyTranslate, centroidOf, DEFAULTS, findNearestSnap, formToPoints, getHandles,
  getScaleHandle, getSnapPoints, parseViewBoxStr, perimeterOf, rdpFlat, sampleSine, shapeToForm,
  shoelaceArea, translatePts, type Shape,
} from './geometry'

const square = [0, 0, 10, 0, 10, 10, 0, 10]

describe('measurements', () => {
  it('area, perimeter and centroid of a square', () => {
    expect(shoelaceArea(square)).toBe(100)
    expect(perimeterOf(square)).toBe(40)
    expect(perimeterOf(square, false)).toBe(30)
    expect(centroidOf(square)).toEqual([5, 5])
  })
  it('angle at a vertex, in degrees', () => {
    expect(angleBetween(1, 0, 0, 0, 0, 1)).toBeCloseTo(90)
    expect(angleBetween(0, 0, 0, 0, 1, 1)).toBe(0)
  })
})

describe('parseViewBoxStr', () => {
  it('reads four numbers or gives null', () => {
    expect(parseViewBoxStr('0 0 720 480')).toEqual({ x: 0, y: 0, w: 720, h: 480 })
    expect(parseViewBoxStr('0 0 720')).toBeNull()
    expect(parseViewBoxStr(undefined)).toBeNull()
  })
})

describe('sampleSine', () => {
  it('starts and ends on the baseline and spans the width', () => {
    const pts = sampleSine(0, 0, 100, 40, 1, 4)
    expect(pts.length).toBe(10)
    expect(pts[0]).toBe(0); expect(pts[1]).toBe(20)
    expect(pts[8]).toBe(100); expect(pts[9]).toBeCloseTo(20)
    expect(pts[3]).toBeCloseTo(0) // a quarter cycle: the top
  })
})

describe('rdpFlat', () => {
  it('drops points on a straight line and keeps corners', () => {
    expect(rdpFlat([0, 0, 1, 0, 2, 0, 3, 0])).toEqual([0, 0, 3, 0])
    expect(rdpFlat([0, 0, 5, 0, 5, 5])).toEqual([0, 0, 5, 0, 5, 5])
  })
})

describe('form <-> points', () => {
  it('every default form survives a round trip', () => {
    for (const [type, form] of Object.entries(DEFAULTS)) {
      const shape: Shape = { type, points: formToPoints(type, form), rx: 0, cycles: 2, fontSize: 18 }
      const back = shapeToForm(shape)
      const again = formToPoints(type, back)
      again.forEach((v, i) => expect(v).toBeCloseTo(shape.points[i], 0))
    }
  })
  it('a polygon has the asked number of sides, at least three', () => {
    expect(formToPoints('polygon', { sides: 5, cx: 0, cy: 0, r: 1 }).length).toBe(10)
    expect(formToPoints('polygon', { sides: 2, cx: 0, cy: 0, r: 1 }).length).toBe(6)
  })
  it('a fillable shape carries its fill, a segment does not', () => {
    expect(shapeToForm({ type: 'rect', points: [0, 0, 1, 1], fill: '#fff' }).fill).toBe('#fff')
    expect(shapeToForm({ type: 'segment', points: [0, 0, 1, 1] })).not.toHaveProperty('fill')
  })
})

describe('translatePts', () => {
  it('moves x by dx and y by dy', () => {
    expect(translatePts([1, 2, 3, 4], 10, 20)).toEqual([11, 22, 13, 24])
  })
})

describe('object snap', () => {
  const seg: Shape = { id: 's', type: 'segment', points: [0, 0, 100, 0] }
  const circle: Shape = { id: 'c', type: 'circle', points: [200, 200, 250, 200] }
  const snaps = getSnapPoints([seg, circle])
  it('lists ends, midpoints, centres and quadrants', () => {
    expect(snaps.filter(p => p.sid === 's').map(p => p.type)).toEqual(['endpoint', 'endpoint', 'midpoint'])
    expect(snaps.filter(p => p.sid === 'c').map(p => p.type)).toEqual(['center', 'quadrant', 'quadrant', 'quadrant', 'quadrant'])
  })
  it('snaps to the nearest point within reach, else to the circle edge, else nothing', () => {
    expect(findNearestSnap(52, 3, snaps, [seg, circle])).toMatchObject({ x: 50, y: 0, type: 'midpoint' })
    const edge = findNearestSnap(200 + 36, 200 + 36, snaps, [seg, circle])
    expect(edge?.type).toBe('tangent')
    expect(Math.hypot(edge!.x - 200, edge!.y - 200)).toBeCloseTo(50)
    expect(findNearestSnap(500, 500, snaps, [seg, circle])).toBeNull()
  })
})

describe('handles', () => {
  it('dragging a rect corner reshapes the box', () => {
    const handles = getHandles({ type: 'rect', points: [0, 0, 10, 10] })
    expect(handles).toHaveLength(4)
    expect(handles[2].fn(20, 30)).toEqual([0, 0, 20, 30])
  })
  it('the scale handle scales a triangle about its centre', () => {
    const tri: Shape = { type: 'triangle', points: [0, 0, 6, 0, 0, 6] }
    const h = getScaleHandle(tri)!
    const [cx, cy] = centroidOf(tri.points)
    const doubled = h.fn(cx + (h.x - cx) * 2, cy + (h.y - cy) * 2)
    expect(shoelaceArea(doubled)).toBeCloseTo(shoelaceArea(tri.points) * 4)
    expect(getScaleHandle({ type: 'rect', points: [0, 0, 1, 1] })).toBeNull()
  })
})

describe('applyTranslate', () => {
  it('adds to an existing translate and keeps other transforms', () => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    el.setAttribute('transform', 'translate(5,5) rotate(10)')
    applyTranslate(el, 1, 2)
    expect(el.getAttribute('transform')).toBe('translate(6.0,7.0) rotate(10)')
  })
})
