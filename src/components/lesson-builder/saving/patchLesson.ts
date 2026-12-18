/**
 * Saves edits into a lesson's source without rewriting the rest of it.
 *
 * Comments, formatting, imports, helper functions and fields the builder has no editor for
 * stay exactly as they were, so the change somebody reviews is the change that was made.
 */

import type { ArrayExpression, Expression, ObjectExpression, Property } from 'acorn'
import { applyEdits, changedKeys, isFields, isImportedFile, matchItems, same } from './edits.ts'
import { formatKey, formatString, formatValue, type FileContext, type QuoteStyle } from './formatValue.ts'
import { eachWrittenValue, parseLesson, propertiesNamed, type ParsedLesson } from './parseLesson.ts'

/** One item of a list or object, with the text around it that belongs to it. */
interface Member {
  /** Whitespace and comments before the item. */
  lead: string
  text: string
  /** Anything between the item and its comma. */
  beforeComma: string
  comma: boolean
  /** A comment after the comma, on the same line. */
  after: string
}

interface Replacement { start: number; end: number; text: string }

function camelCase(path: string): string {
  const base = (path.split('/').pop() ?? path).replace(/\.\w+$/, '')
  const words = base.split(/[^A-Za-z0-9]+/).filter(Boolean)
  const name = words.map((word, i) => (i === 0 ? word[0].toLowerCase() : word[0].toUpperCase()) + word.slice(1)).join('')
  return /^[a-z]/.test(name) ? `${name}Url` : `diagram${name}Url`
}

class Patcher implements FileContext {
  /** Changes outside the expression being rewritten: constants and imports. */
  private readonly elsewhere: Replacement[] = []
  private readonly newImports: string[] = []
  private readonly importNames: Map<string, string>
  private readonly written = new Map<unknown, string>()

  private readonly parsed: ParsedLesson

  constructor(parsed: ParsedLesson) {
    this.parsed = parsed
    this.importNames = new Map([...parsed.urlImports].map(([name, path]) => [path, name]))
  }

  patch(lesson: unknown, before: unknown, after: unknown): string {
    const { source, lesson: root } = this.parsed
    eachWrittenValue(this.parsed, root, lesson, (value, node) => this.written.set(value, source.slice(node.start, node.end)))
    const text = this.rewrite(root, lesson, before, after)
    const replacements = [...this.elsewhere, { start: root.start, end: root.end, text }, ...this.importReplacement()]
    let result = source
    for (const { start, end, text: newText } of replacements.sort((a, b) => b.start - a.start)) {
      result = result.slice(0, start) + newText + result.slice(end)
    }
    return result
  }

  private rewrite(node: Expression, value: unknown, before: unknown, after: unknown): string {
    const { source, constants } = this.parsed
    if (same(before, after)) return source.slice(node.start, node.end)

    const constant = node.type === 'Identifier' ? constants.get(node.name) : undefined
    if (constant) {
      this.elsewhere.push({ start: constant.start, end: constant.end, text: this.rewrite(constant, value, before, after) })
      return source.slice(node.start, node.end)
    }
    if (node.type === 'ObjectExpression' && isFields(before) && isFields(after) && !isImportedFile(after)) {
      return this.rewriteObject(node, isFields(value) ? value : {}, before, after)
    }
    if (node.type === 'ArrayExpression' && Array.isArray(value) && Array.isArray(before) && Array.isArray(after)) {
      const written = node.elements.every(item => item && item.type !== 'SpreadElement')
      if (written && node.elements.length === before.length && value.length === before.length) {
        return this.rewriteList(node, value, before, after)
      }
    }
    if (typeof after === 'string') return this.withLineEndings(formatString(after, this.quoteStyle(node)))
    return this.write(applyEdits(value, before, after), this.indentAt(node.start))
  }

  private rewriteObject(node: ObjectExpression, value: Record<string, unknown>, before: Record<string, unknown>, after: Record<string, unknown>): string {
    const members = this.membersOf(node, node.properties)
    const removed = new Set<Member>()
    const added: string[] = []
    const hasSpread = node.properties.some(property => property.type === 'SpreadElement')

    for (const key of changedKeys(before, after)) {
      const properties = propertiesNamed(node, key)
      const property = properties[properties.length - 1]
      if (!property) {
        // A spread may supply the old value; writing the key after it wins.
        if (after[key] !== undefined || hasSpread) added.push(key)
        continue
      }
      if (after[key] === undefined) properties.forEach(each => removed.add(members[node.properties.indexOf(each)]))
      else members[node.properties.indexOf(property)].text = this.rewriteProperty(property, key, value[key], before[key], after[key])
    }

    const kept = members.filter(member => !removed.has(member))
    const indent = this.memberIndent(members, node)
    const fresh = added.map(key => {
      const text = `${formatKey(key)}: ${this.write(applyEdits(value[key], before[key], after[key]), indent)}`
      return this.newMember(members, text, indent)
    })
    return this.join(node, '{', [...kept, ...fresh], '}', members)
  }

  private rewriteProperty(property: Property, key: string, value: unknown, before: unknown, after: unknown): string {
    const { source } = this.parsed
    const text = property.method || property.kind !== 'init'
      ? this.write(after, this.indentAt(property.start))
      : this.rewrite(property.value, value, before, after)
    if (property.shorthand && text === key) return text
    if (property.shorthand || property.method || property.kind !== 'init') return `${formatKey(key)}: ${text}`
    return source.slice(property.start, property.value.start) + text + source.slice(property.value.end, property.end)
  }

  private rewriteList(node: ArrayExpression, value: unknown[], before: unknown[], after: unknown[]): string {
    const members = this.membersOf(node, node.elements as Expression[])
    const indent = this.memberIndent(members, node)
    const items = matchItems(before, after).map((origin, i) => {
      if (origin === null) return this.newMember(members, this.write(after[i], indent), indent)
      const item = node.elements[origin] as Expression
      return { ...members[origin], text: this.rewrite(item, value[origin], before[origin], after[i]) }
    })
    return this.join(node, '[', items, ']', members)
  }

  private membersOf(node: ObjectExpression | ArrayExpression, items: { start: number; end: number }[]): Member[] {
    const { source } = this.parsed
    let position = node.start + 1
    return items.map(item => {
      const lead = source.slice(position, item.start)
      const comma = this.findComma(item.end, node.end - 1)
      const textEnd = comma ?? item.end
      const afterStart = comma === null ? item.end : comma + 1
      const end = this.endOfLineComment(afterStart, node.end - 1)
      position = end
      return {
        lead,
        text: source.slice(item.start, item.end),
        beforeComma: source.slice(item.end, textEnd),
        comma: comma !== null,
        after: source.slice(afterStart, end),
      }
    })
  }

  private join(node: ObjectExpression | ArrayExpression, open: string, members: Member[], close: string, original: Member[]): string {
    if (members.length === 0) return open + close
    const last = original[original.length - 1]
    const trailingComma = !last || last.comma
    const body = members.map(({ lead, text, beforeComma, after }, i) =>
      lead + text + beforeComma + (i < members.length - 1 || trailingComma ? ',' : '') + after).join('')
    const tail = this.tailOf(node)
    if (last) return open + body + tail + close
    return open + tail.trimEnd() + body + this.eol + this.indentAt(node.start) + close
  }

  /** The whitespace and comments between the last item and the closing bracket. */
  private tailOf(node: ObjectExpression | ArrayExpression): string {
    const items = node.type === 'ObjectExpression' ? node.properties : node.elements
    const last = items[items.length - 1]
    const end = node.end - 1
    if (!last) return this.parsed.source.slice(node.start + 1, end)
    const comma = this.findComma(last.end, end)
    return this.parsed.source.slice(this.endOfLineComment(comma === null ? last.end : comma + 1, end), end)
  }

  private newMember(siblings: Member[], text: string, indent: string): Member {
    const last = siblings[siblings.length - 1]
    const onOneLine = last !== undefined && siblings.every(member => !member.lead.includes('\n'))
    // Copies the spacing of the item before it, such as a blank line between sections.
    const spacing = last?.lead.match(/^\s*\n[ \t]*/)?.[0]
    return { lead: onOneLine ? ' ' : spacing ?? this.eol + indent, text, beforeComma: '', comma: true, after: '' }
  }

  private memberIndent(members: Member[], node: Expression): string {
    const ownLine = members.find(member => member.lead.includes('\n'))
    return ownLine ? ownLine.lead.slice(ownLine.lead.lastIndexOf('\n') + 1).match(/^[ \t]*/)![0] : `${this.indentAt(node.start)}  `
  }

  private findComma(from: number, end: number): number | null {
    for (let at = from; at < end; at += 1) {
      const comment = this.commentAt(at)
      if (comment) at = comment.end - 1
      else if (this.parsed.source[at] === ',') return at
    }
    return null
  }

  /** The end of a comment that finishes the line `from` is on, or `from` if there isn't one. */
  private endOfLineComment(from: number, end: number): number {
    const { source } = this.parsed
    let at = from
    while (at < end && (source[at] === ' ' || source[at] === '\t')) at += 1
    const comment = this.commentAt(at)
    if (!comment) return from
    return /^[ \t]*(\r?\n|$)/.test(source.slice(comment.end, end)) ? comment.end : from
  }

  private commentAt(position: number) {
    if (this.parsed.source[position] !== '/') return undefined
    return this.parsed.comments.find(comment => comment.start === position)
  }

  private indentAt(position: number): string {
    const lineStart = this.parsed.source.lastIndexOf('\n', position - 1) + 1
    return this.parsed.source.slice(lineStart).match(/^[ \t]*/)![0]
  }

  private quoteStyle(node: Expression): QuoteStyle | undefined {
    if (node.type === 'TemplateLiteral') return '`'
    if (node.type === 'TaggedTemplateExpression') return 'String.raw'
    const first = this.parsed.source[node.start]
    return first === "'" || first === '"' ? first : undefined
  }

  private get eol(): string {
    return this.parsed.source.includes('\r\n') ? '\r\n' : '\n'
  }

  private withLineEndings(text: string): string {
    return this.eol === '\n' ? text : text.replace(/\r?\n/g, this.eol)
  }

  private write(value: unknown, indent: string): string {
    return this.withLineEndings(formatValue(value, indent, this))
  }

  writtenAs(value: unknown): string | undefined {
    return this.written.get(value)
  }

  nameImport(path: string): string {
    const existing = this.importNames.get(path)
    if (existing) return existing
    const taken = new Set([...this.importNames.values()])
    const base = camelCase(path)
    let name = base
    for (let n = 2; taken.has(name) || new RegExp(`\\b${name}\\b`).test(this.parsed.source); n += 1) name = `${base}${n}`
    this.importNames.set(path, name)
    this.newImports.push(`import ${name} from ${formatString(`${path}?url`)}`)
    return name
  }

  private importReplacement(): Replacement[] {
    if (this.newImports.length === 0) return []
    const { body } = this.parsed.program
    const lines = this.newImports.join(this.eol)
    const last = body.filter(statement => statement.type === 'ImportDeclaration').pop()
    if (last) return [{ start: last.end, end: last.end, text: this.eol + lines }]
    return [{ start: body[0].start, end: body[0].start, text: lines + this.eol + this.eol }]
  }
}

/**
 * The lesson's source with the change from `before` to `after` made in it.
 * `lesson` is the value the source evaluates to; `before` and `after` are views of it.
 */
export function patchLesson(parsed: ParsedLesson, lesson: unknown, before: unknown, after: unknown): string {
  if (same(before, after)) return parsed.source
  return new Patcher(parsed).patch(lesson, before, after)
}

/** The source of a new lesson file. */
export function writeLesson(lesson: unknown): string {
  return patchLesson(parseLesson('export default {}\n'), {}, {}, lesson)
}
