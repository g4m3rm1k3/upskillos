import * as Babel from '@babel/standalone'

function print(source: string, presets: unknown[]): string {
  const result = Babel.transform(source, {
    filename: 'main.ts',
    presets,
    sourceType: 'module',
    parserOpts: { allowReturnOutsideFunction: true },
  } as Parameters<typeof Babel.transform>[1])
  return (result.code ?? '').replace(/^export \{\};$/m, '').trim()
}

function printAsWritten(source: string): string | null {
  try {
    return print(source, [])
  } catch {
    return null // it has type syntax
  }
}

/**
 * TypeScript in, the JavaScript a browser can run out. Enums and constructor parameters such as
 * `public name: string` turn into the code they stand for. Code with no types in it comes back
 * exactly as written. `error` is set when the source doesn't parse, and the source is then unchanged.
 */
export function removeTypes(source: string): { code: string; error: string | null } {
  try {
    const code = print(source, [['typescript', { onlyRemoveTypeImports: true }]])
    return { code: code === printAsWritten(source) ? source : code, error: null }
  } catch (error) {
    return { code: source, error: error instanceof Error ? error.message : String(error) }
  }
}
