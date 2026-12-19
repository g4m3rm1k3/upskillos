import { compileOnline } from './compileOnline.js'

const SIGNALS = {
  'Segmentation fault': 'it used memory that is not its own',
  Aborted: 'it called abort, often because an exception was never caught',
  'Floating point exception': 'it divided a whole number by zero',
  Killed: 'it ran for too long or used too much memory',
}

/** What to say about how a program ended. Null when it ended well. */
function describeEnding({ status, signal }) {
  if (signal) {
    const reason = Object.entries(SIGNALS).find(([name]) => signal.startsWith(name))?.[1]
    return `The program was stopped: ${signal}${reason ? ` (${reason})` : ''}.`
  }
  return status === '0' ? null : `main returned ${status}. Anything but 0 means something went wrong.`
}

/**
 * Compiles and runs a program, and sorts out what happened:
 * { isCompiled, messages (the compiler's), printed, errors (cerr), ending }.
 */
export async function runCpp(code, options) {
  const result = await compileOnline(code, options)
  const messages = (result.compiler_error ?? '').trimEnd()
  // A warning is a message too. The program only failed to compile if it never ran.
  const isCompiled = !(/\berror\b|undefined reference/.test(messages) && !result.program_output && !result.program_error)
  return {
    isCompiled,
    messages,
    printed: result.program_output ?? '',
    errors: result.program_error ?? '',
    ending: isCompiled ? describeEnding({ status: String(result.status ?? '0'), signal: result.signal }) : null,
  }
}

/** Does the program read what the user types? */
export const readsInput = (code) => /\bcin\b/.test(code.replace(/\/\/.*/g, ''))
