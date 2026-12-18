// The Python tracer can't send a function, a class, a module or an object with no readable
// value (a Tk widget, a database connection) as data, so it sends a description in brackets:
// "[Function: sign_in]", "[Class: AppController]", "[Object: Tk widget]". The panels show those
// the way a person would say them: "function sign_in", "class AppController", "Tk widget".

const DESCRIBED = /^\[(Function|Class|Module|Object): (.*)\]$/s

/** True for the tracer's bracketed descriptions; they are not text, so never quoted. */
export function isDescribedValue(value: unknown): boolean {
  return typeof value === 'string' && DESCRIBED.test(value)
}

/** "function sign_in", "class AppController", "module db", or the object's own description. */
export function describedValue(value: string): string {
  const match = DESCRIBED.exec(value)
  if (!match) return value
  const [, kind, what] = match
  return kind === 'Object' ? what : `${kind.toLowerCase()} ${what}`
}

/** The kind of a described value, for a type badge: 'func', 'class', 'module' or 'object'. */
export function describedKind(value: string): 'func' | 'class' | 'module' | 'object' | null {
  const kind = DESCRIBED.exec(value)?.[1]
  return kind === 'Function' ? 'func' : kind === 'Class' ? 'class' : kind === 'Module' ? 'module' : kind === 'Object' ? 'object' : null
}
