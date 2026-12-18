const BOLD_OPENING = /^\*\*([^*\n]+)\*\*/
const SEPARATOR = /^\s*[:.—–](?=\s|$)\s*/

/**
 * Splits a lesson paragraph that opens with a bold heading, such as `**Absolute (G90)**: In this mode…`,
 * into that heading and the text after it. Returns null when the bold words only begin a sentence
 * (`**G90** is the default`), because cutting there would break the sentence in two.
 */
export function splitLeadIn(text) {
  const opening = text.match(BOLD_OPENING)
  if (!opening) return null
  const heading = opening[1].trim()
  const rest = text.slice(opening[0].length)

  const separator = rest.match(SEPARATOR)
  if (!separator && !/[.?!:]$/.test(heading) && !/^\s*(\n|$)/.test(rest)) return null

  const body = rest.slice(separator?.[0].length ?? 0).trim()
  return { heading, body: body.replace(/^[a-z](?=[a-z]+\s)/, letter => letter.toUpperCase()) }
}
