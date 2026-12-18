/** Writes values as JavaScript source, in the style the lesson files use. */

import { isFields, isImportedFile } from './edits.ts'

export type QuoteStyle = "'" | '"' | '`' | 'String.raw'

/** What the file being written already has, which new text can use. */
export interface FileContext {
  /** The name a file is imported under, adding the import if there isn't one. */
  nameImport(importPath: string): string
  /** How a value is already written, if it came from this file. */
  writtenAs(value: unknown): string | undefined
}

const PLAIN_KEY = /^[A-Za-z_$][\w$]*$/
const INDENT = '  '
const LONGEST_INLINE_LIST = 72

function escapeTemplate(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${').replace(/\r/g, '\\r')
}

/** True if the text means the same inside String.raw`…`, where nothing can be escaped. */
function fitsRaw(text: string): boolean {
  return !/`|\$\{|\r/.test(text) && !/\\$/.test(text)
}

export function formatString(text: string, style?: QuoteStyle): string {
  if (style === 'String.raw' && fitsRaw(text)) return `String.raw\`${text}\``
  if (style === '`' || style === 'String.raw' || text.includes('\n')) return `\`${escapeTemplate(text)}\``

  const wantsDouble = style === '"' ? !text.includes('"') || text.includes("'") : text.includes("'") && !text.includes('"')
  const json = JSON.stringify(text)
  if (wantsDouble) return json
  return `'${json.slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'`
}

export function formatKey(key: string): string {
  return PLAIN_KEY.test(key) ? key : formatString(key)
}

/** `indent` is the indentation of the line the value starts on. */
export function formatValue(value: unknown, indent: string, file: FileContext): string {
  if (typeof value === 'string') return formatString(value)
  if (value === null || value === undefined || typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (isImportedFile(value)) return value.importPath ? file.nameImport(value.importPath) : 'undefined'

  const written = file.writtenAs(value)
  if (written !== undefined) return written

  const inner = indent + INDENT
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    const items = value.map(item => formatValue(item, inner, file))
    const inline = `[${items.join(', ')}]`
    const simple = value.every(item => typeof item !== 'object' || item === null)
    if (simple && inline.length <= LONGEST_INLINE_LIST && !inline.includes('\n')) return inline
    return `[\n${items.map(item => `${inner}${item},\n`).join('')}${indent}]`
  }

  if (isFields(value)) {
    const entries = Object.entries(value).filter(([, field]) => field !== undefined)
    if (entries.length === 0) return '{}'
    return `{\n${entries.map(([key, field]) => `${inner}${formatKey(key)}: ${formatValue(field, inner, file)},\n`).join('')}${indent}}`
  }

  throw new Error(`This part of the lesson is code (a ${typeof value}), which the builder can't rewrite. Edit the file instead.`)
}
