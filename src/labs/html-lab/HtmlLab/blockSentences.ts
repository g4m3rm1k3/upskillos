import type { Block } from '../../visual-code/types.ts'
import type { LabElement } from './types'

// How a Visual JS block reads in the HTML Lab: a plain sentence, with the
// code beside it in the JavaScript pane. "When #go is clicked", "Set the
// text of #note to “Ordered!”".

const EVENT_WORDS: Record<string, string> = {
  click: 'clicked', dblclick: 'double-clicked', input: 'typed in', change: 'changed',
  submit: 'submitted', mouseenter: 'pointed at', mouseleave: 'left by the pointer',
  mouseover: 'pointed at', mouseout: 'left by the pointer', focus: 'focused',
  blur: 'left (blur)', keydown: 'given a key press', keyup: 'given a key release',
}

function quotedWords(source: string): string | null {
  const t = source.trim()
  if (!/^"(?:[^"\\]|\\.)*"$/.test(t) && !/^'(?:[^'\\]|\\.)*'$/.test(t)) return null
  try { return JSON.parse(t.startsWith("'") ? `"${t.slice(1, -1).replace(/"/g, '\\"')}"` : t) } catch { return null }
}

function value(source: string | undefined): string {
  const words = quotedWords(source ?? '')
  if (words !== null) return `“${words}”`
  const t = (source ?? '').trim()
  // Text with values filled in: show it as words, the ${…} parts as they are.
  if (/^`(?:[^`\\]|\\.)*`$/.test(t)) return `“${t.slice(1, -1)}”`
  return t || '…'
}

function target(f: Record<string, string>): string {
  return f.targetKind === 'variable' ? (f.variableName || '…') : (f.selector || 'an element (pick one)')
}

function firstLine(code: string): string {
  const line = code.trim().split('\n')[0]
  return line.length > 60 ? `${line.slice(0, 57)}…` : line
}

export function blockSentence(block: Block): string {
  const f = block.fields ?? {}
  switch (block.type) {
    case 'event': return `When ${target(f)} is ${EVENT_WORDS[f.event] ?? `given the “${f.event}” event`}`
    case 'htmlText': return `Set the text of ${target(f)} to ${value(f.text)}`
    case 'readValue': return `Save what's in ${target(f)} as ${f.name || '…'}`
    case 'addClass': return `Add class .${f.className || '…'} to ${target(f)}`
    case 'removeClass': return `Remove class .${f.className || '…'} from ${target(f)}`
    case 'toggleClass': return `Switch class .${f.className || '…'} on/off on ${target(f)}`
    case 'setStyle': return `Set the ${f.property || 'style'} of ${target(f)} to ${f.value || '…'}`
    case 'variable': return `${f.kind === 'const' ? 'Keep' : 'Remember'} ${f.name || '…'}, starting at ${value(f.value)}`
    case 'assign': return `Change ${f.target || '…'} to ${value(f.value)}`
    case 'if': return `If ${f.condition || '…'}`
    case 'loop': return `Repeat ${f.count || '…'} times (counting with ${f.iterator || 'i'})`
    case 'log': return `Show ${value(f.expression)} in the console`
    case 'return': return `Give back ${value(f.expression)}`
    case 'function': return `Define ${f.name || '…'}(${f.params || ''})`
    case 'call': return /\n/.test(f.expression ?? '') ? `Run this code: ${firstLine(f.expression)}` : `Run ${f.expression || '…'}`
    case 'forEachItem': return `For each ${f.itemParam || 'item'} in ${f.list || '…'}`
    case 'transformList': return `Make ${f.outputName || 'result'} from each ${f.itemParam || 'item'} in ${f.list || '…'}`
    case 'filterList': return `Keep the ${f.itemParam || 'item'}s of ${f.list || '…'} that pass, as ${f.outputName || 'filtered'}`
    case 'whenReady': return `When ${f.value || '…'} is ready`
    case 'chainStep': return f.kind === 'catch' ? `If it fails (${f.paramName || 'error'})` : `Then, with ${f.paramName || 'data'}`
    case 'callWithCallback': return `Call ${f.fn || '…'}, then with ${f.paramName || 'value'}`
    default: return block.type
  }
}

/** "#button-1 · See how it works" — the selector, and what the element says. */
export function describeTargetFor(elements: LabElement[]) {
  return (hint: string): string => {
    if (!hint.startsWith('#')) return hint
    const el = elements.find(e => e.attrs?.id?.trim() === hint.slice(1))
    const text = el?.content?.trim()
    if (!el || !text) return hint
    return `${hint} · ${text.length > 28 ? `${text.slice(0, 27)}…` : text}`
  }
}
