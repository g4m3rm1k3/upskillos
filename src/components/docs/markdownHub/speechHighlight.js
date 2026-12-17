// Read-aloud: highlights the word being spoken in the rendered doc.

export function highlightSpokenWord(root, spokenText, charIndex, searchState, id) {
  if (!root || !window.CSS?.highlights) return
  const word = spokenText.slice(charIndex).match(/[\p{L}\p{N}_'-]+/u)?.[0]
  if (!word) return
  const plain = root.textContent ?? ''
  const lower = plain.toLocaleLowerCase()
  const needle = word.toLocaleLowerCase()
  const from = searchState.current[id] ?? 0
  let offset = lower.indexOf(needle, from)
  if (offset === -1) offset = lower.indexOf(needle)
  if (offset === -1) return
  searchState.current[id] = offset + needle.length

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let cursor = 0
  let startNode = null, endNode = null, startOffset = 0, endOffset = 0
  while (walker.nextNode()) {
    const node = walker.currentNode
    const next = cursor + node.textContent.length
    if (!startNode && offset >= cursor && offset < next) {
      startNode = node
      startOffset = offset - cursor
    }
    const end = offset + needle.length
    if (startNode && end <= next) {
      endNode = node
      endOffset = end - cursor
      break
    }
    cursor = next
  }
  if (!startNode || !endNode) return
  const range = document.createRange()
  range.setStart(startNode, startOffset)
  range.setEnd(endNode, endOffset)
  CSS.highlights.set('markdown-reader-word', new Highlight(range))
}

// Memoized so that a parent re-render triggered by something this component
// doesn't care about (MarkdownHub's scroll-driven `activeHeadingId`, ticking
// on nearly every scroll frame while reading) doesn't force this whole tree
// — several unmemoized <ReactMarkdown> blocks running remark-gfm/remark-math/
// rehype-raw/rehype-katex from scratch — to re-parse on every scroll tick.
// All props below are either primitives or already-memoized objects
// (`ui`/`accentColor` come from ThemeContext's useMemo'd `themeStyles`), so
// this memo boundary actually holds instead of being defeated by fresh
// object identities every render.
