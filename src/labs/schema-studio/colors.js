// One colour scheme for Schema Studio, by job: a relationship's colour (its line on the diagram,
// its FK tag, its link chips), the primary key, and each family of data type. The diagram, the
// table walk and Build a query all take their colours from here.

const THEME = ['--app-chart-blue', '--app-chart-orange', '--app-chart-green', '--app-chart-purple', '--app-chart-red', '--app-chart-teal']
// Six theme colours, then the same six mixed toward the text colour: twelve before one repeats.
export const relColor = i => {
  const base = `var(${THEME[i % THEME.length]})`
  return Math.floor(i / THEME.length) % 2 ? `color-mix(in srgb, ${base} 55%, var(--app-text))` : base
}

// The tables in a query take the same theme colours, in order.
export const tableColor = relColor

export const PK_COLOR = '#d4a72c'

// Data types by family: what kind of value a column holds. First match wins.
export const TYPE_FAMILIES = [
  { id: 'bool', label: 'true / false', re: /BOOL|^BIT\b/i, color: 'var(--app-chart-orange)' },
  { id: 'id', label: 'GUID / bytes', re: /GUID|UUID|BLOB|BINARY|BYTEA/i, color: 'color-mix(in srgb, var(--app-chart-red) 55%, var(--app-muted))' },
  { id: 'date', label: 'date / time', re: /DATE|TIME/i, color: 'var(--app-chart-purple)' },
  { id: 'int', label: 'whole number', re: /INT/i, color: 'var(--app-chart-blue)' },
  { id: 'real', label: 'decimal number', re: /REAL|FLOA|DOUB|DEC|NUM|MONEY/i, color: 'var(--app-chart-teal)' },
  { id: 'text', label: 'text', re: /CHAR|TEXT|CLOB|STRING/i, color: 'var(--app-chart-green)' },
]
export const typeFamily = type => TYPE_FAMILIES.find(f => f.re.test(String(type || ''))) || null
export const typeColor = type => typeFamily(type)?.color ?? 'var(--app-muted)'
