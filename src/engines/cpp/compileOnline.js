// Runs C++ on wandbox.org, a free public compiler service: one request holds the whole program,
// and the answer holds what the compiler said and what the program printed.

import { CPP_FLAGS } from './flags.js'

const URL = 'https://wandbox.org/api/compile.json'
export const CPP_COMPILER = 'gcc-13.2.0'

// The service being out of room arrives in the same field as a mistake in the code.
const IS_SERVICE_TROUBLE = /OCI runtime error|crun:|runc:|Resource temporarily unavailable|cannot allocate memory/i

/** The service could not be reached, or could not run anything. Says nothing about the code. */
export class CompilerUnavailable extends Error {}

/**
 * Compiles and runs one program. `files` are extra headers: { 'name.h': text }.
 * Returns the service's own fields: status, signal, compiler_error, program_output, program_error.
 */
export async function compileOnline(code, { stdin = '', files = {}, flags = CPP_FLAGS } = {}) {
  let response
  try {
    response = await fetch(URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        compiler: CPP_COMPILER,
        code,
        stdin,
        'compiler-option-raw': [...flags, '-I.'].join('\n'),   // -I. : #include <...> finds `files` too
        codes: Object.entries(files).map(([file, text]) => ({ file, code: text })),
      }),
    })
  } catch {
    throw new CompilerUnavailable('wandbox.org could not be reached. Check your connection.')
  }
  if (!response.ok) throw new CompilerUnavailable(`wandbox.org answered with error ${response.status}.`)
  const result = await response.json()
  if (!result.program_output && IS_SERVICE_TROUBLE.test(result.compiler_error ?? '')) {
    throw new CompilerUnavailable('wandbox.org is too busy to run anything right now.')
  }
  return result
}
