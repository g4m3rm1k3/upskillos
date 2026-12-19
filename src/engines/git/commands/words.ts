// Reading what was typed.

/** Splits a line into words, keeping "quoted text" together. Operators become words of their own. */
export function splitWords(input: string): { text: string; quoted: boolean }[] {
  const words: { text: string; quoted: boolean }[] = []
  let text = '', quote = '', started = false, quoted = false
  const end = () => { if (started) words.push({ text, quoted }); text = ''; started = false; quoted = false }
  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (quote) {
      if (char === quote) quote = ''
      else text += char
    } else if (char === '"' || char === "'") { quote = char; started = true; quoted = true }
    else if (/\s/.test(char)) end()
    else if (char === '#' && !started) break   // a comment, as in the lesson's examples
    else if (char === '>' || (char === '&' && input[i + 1] === '&')) {
      end()
      const double = input[i + 1] === char
      words.push({ text: double ? char + char : char, quoted: false })
      if (double) i++
    } else { text += char; started = true }
  }
  end()
  return words
}
