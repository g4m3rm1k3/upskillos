// The two kinds of pattern a shell user meets: `*.js` for file names, and the regular expressions
// of grep and sed. Both become JavaScript regular expressions.
import { ShellError } from './files'

const escapeAll = (text: string) => text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')

/** A file name pattern: `*` is any text, `?` one character, `[abc]` one of these. */
export function globPattern(glob: string): RegExp {
  let source = ''
  for (let i = 0; i < glob.length; i++) {
    const close = glob[i] === '[' ? glob.indexOf(']', i + 2) : -1
    if (glob[i] === '\\' && i + 1 < glob.length) source += escapeAll(glob[++i])
    else if (glob[i] === '*') source += '.*'
    else if (glob[i] === '?') source += '.'
    else if (close > 0) { source += `[${glob.slice(i + 1, close).replace(/^!/, '^').replace(/\\/g, '\\\\')}]`; i = close }
    else source += escapeAll(glob[i])
  }
  return new RegExp(`^${source}$`, 's')
}

const CLASSES: Record<string, string> = {
  alpha: 'A-Za-z', digit: '0-9', alnum: 'A-Za-z0-9', upper: 'A-Z', lower: 'a-z', space: '\\s', punct: '!-\\/:-@\\[-`{-~',
}

type Options = { isExtended?: boolean; isPlainText?: boolean; isWholeWord?: boolean; flags?: string }

/**
 * The pattern of grep or sed. Without -E, `+ ? | ( ) { }` are ordinary characters and get their
 * meaning from a backslash: the opposite of JavaScript.
 */
export function textPattern(pattern: string, { isExtended, isPlainText, isWholeWord, flags = '' }: Options = {}): RegExp {
  let source = isPlainText ? escapeAll(pattern) : pattern.replace(/\[:(\w+):\]/g, (all, name) => CLASSES[name] ?? all)
  if (!isPlainText && !isExtended) source = source.replace(/\\([+?|(){}])|([+?|(){}])/g, (_, special, plain) => special ?? `\\${plain}`)
  if (isWholeWord) source = `\\b(?:${source})\\b`
  try {
    return new RegExp(source, flags)
  } catch {
    throw new ShellError(`${pattern}: this is not a pattern it can read`)
  }
}
