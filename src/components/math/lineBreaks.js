// Markdown joins the lines of a paragraph into one. A lesson's callouts and examples are
// written with their line breaks meant: steps, readings, rungs, small drawings. These two
// helpers keep them.

const DRAWN = /[\u2500-\u259F]/ // box drawing and block characters
const FENCE = /^\s*(```|~~~)/
const LIST_ITEM = /^\s*([-*+]|\d+[.)]) /

/** A line written straight after a list, and not indented, is a new paragraph and not part of the last item. */
function endLists(paragraph) {
  return paragraph.flatMap((line, i) =>
    i > 0 && LIST_ITEM.test(paragraph[i - 1]) && !LIST_ITEM.test(line) && /^\S/.test(line) ? ['', line] : [line])
}

/**
 * Divide text into the blocks its author laid out: a paragraph drawn with box or block
 * characters goes in a code fence, so its columns line up, and a list ends where its items do.
 */
export function separateBlocks(text) {
  const out = []
  let paragraph = []
  let inFence = false

  const flush = () => {
    const drawing = paragraph.length > 1 && paragraph.some(line => DRAWN.test(line))
    out.push(...(drawing ? ['```', ...paragraph, '```'] : endLists(paragraph)))
    paragraph = []
  }

  for (const line of text.split('\n')) {
    if (FENCE.test(line)) {
      flush()
      inFence = !inFence
      out.push(line)
    } else if (inFence) {
      out.push(line)
    } else if (line.trim() === '') {
      flush()
      out.push(line)
    } else {
      paragraph.push(line)
    }
  }
  flush()
  return out.join('\n')
}

function splitText(node) {
  return node.value
    .split(/[ \t]*\r?\n/)
    .flatMap((line, i) => (i === 0 ? [{ type: 'text', value: line }] : [{ type: 'break' }, { type: 'text', value: line }]))
    .filter(part => part.type === 'break' || part.value !== '')
}

function keepBreaks(node) {
  if (!node.children) return
  node.children = node.children.flatMap(child => (child.type === 'text' && child.value.includes('\n') ? splitText(child) : [child]))
  node.children.forEach(keepBreaks)
}

/** A remark plugin: a line break inside a paragraph is shown as one. */
export function remarkLineBreaks() {
  return keepBreaks
}
