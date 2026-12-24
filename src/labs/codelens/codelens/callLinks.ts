import type { Lang, SourceLocation, TraceEvent } from './types'

export interface CallLink {
  from: SourceLocation
  to: SourceLocation
  name: string
  start: number
  end: number
  depth: number
}

// Python records both ends. The JS interpreter emits the call at the caller
// and then enters the function scope. Native debuggers report caller frames.
export function callLinks(events: TraceEvent[], lang: Lang): CallLink[] {
  const links: CallLink[] = []
  const stack: (CallLink | null)[] = []
  events.forEach((event, i) => {
    if (event.type === 'function_return') {
      const link = stack.pop()
      if (link) link.end = i
    }
    if (event.type !== 'function_call') return
    const js = lang === 'js' || lang === 'ts'
    const caller = event.stackSnapshot?.at(-2)
    const from = event.calledFrom ?? (js ? event.sourceLocation : lang !== 'py' && caller?.line ? caller : null)
    const next = events[i + 1]
    const to = js ? (next?.type === 'scope_enter' ? next.sourceLocation : null) : event.sourceLocation
    if (!from?.line || !to?.line || event.native) {
      stack.push(null)
      return
    }
    const link = { from, to, name: event.functionName ?? 'function', start: i, end: events.length, depth: stack.length }
    stack.push(link)
    links.push(link)
  })
  return links
}
