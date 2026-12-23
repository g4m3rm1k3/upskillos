import { createBlock } from '../../visual-code/blocks.ts'
import { normalizeProject, transpileProject } from '../../visual-code/transpiler.ts'
import type { Block, BlockType } from '../../visual-code/types.ts'

// The three ways to add behaviour in the HTML Lab (Visual JS blocks, the
// "Add behaviour" form in Properties, and the presets) all write the same
// JavaScript: the presets and the form build Visual JS blocks here and let
// the block generator write the code. So whatever a learner used, the code
// reads the same and opens in Visual JS as the same blocks.

function block(type: BlockType, fields: Record<string, string>, children: Block[] = []): Block {
  const base = createBlock(type)
  return { ...base, fields: { ...base.fields, ...fields }, children }
}

const target = (selector: string) => ({ targetKind: 'selector', selector, variableName: '' })

export const B = {
  when: (selector: string, event: string, children: Block[]) => block('event', { ...target(selector), event }, children),
  /** Shows these words in the element. */
  setText: (selector: string, words: string) => block('htmlText', { ...target(selector), text: JSON.stringify(words) }),
  /** Shows the value of a JavaScript expression (a variable, a sum) in the element. */
  showValue: (selector: string, expression: string) => block('htmlText', { ...target(selector), text: expression }),
  /** Saves what's typed in an input as a variable. */
  readValue: (name: string, selector: string) => block('readValue', { name, ...target(selector) }),
  addClass: (selector: string, className: string) => block('addClass', { ...target(selector), className }),
  removeClass: (selector: string, className: string) => block('removeClass', { ...target(selector), className }),
  toggleClass: (selector: string, className: string) => block('toggleClass', { ...target(selector), className }),
  setStyle: (selector: string, property: string, value: string) => block('setStyle', { ...target(selector), property, value }),
  variable: (name: string, value: string) => block('variable', { kind: 'let', name, type: '', value }),
  change: (name: string, value: string) => block('assign', { target: name, value }),
  ifThen: (condition: string, children: Block[]) => block('if', { condition }, children),
  run: (expression: string) => block('call', { expression }),
}

export function blocksToCode(blocks: Block[]): string {
  const project = normalizeProject({
    schemaVersion: 2, id: 'behaviour', name: 'Behaviour', target: 'javascript',
    files: [{ id: 'f', name: 'script.js', blocks }], activeFileId: 'f', html: '',
  })
  return transpileProject(project, 'f').code
}
