// Text with colours, as the practice terminals show it. A colour is a name; the page decides
// what it looks like (TERMINAL_COLORS in src/utils/themeTokens.js).
export type ColorName = 'white' | 'gray' | 'green' | 'red' | 'yellow' | 'cyan' | 'blue'
export type Part = { text: string; color?: ColorName }
export type Line = Part[]

/** Cuts a stream of parts, which may contain line breaks, into the lines to show. */
export function toLines(parts: Part[]): Line[] {
  const lines: Line[] = [[]]
  for (const { text, color } of parts) {
    text.split('\n').forEach((piece, i) => {
      if (i > 0) lines.push([])
      if (piece) lines[lines.length - 1].push({ text: piece, color })
    })
  }
  if (!lines[lines.length - 1].length) lines.pop()
  return lines
}
