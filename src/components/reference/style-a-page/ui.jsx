import Colored from './Colored.jsx'

// Small pieces shared by the Style a Page panels.
export const FILES = { html: ['HTML', 'html'], css: ['CSS', 'css'], js: ['JavaScript', 'javascript'] }
export const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-app-accent'
export const BUTTON = `rounded-lg border border-app-line-strong bg-app-panel px-3 py-1.5 text-sm font-medium hover:bg-app-sunk disabled:opacity-40 ${FOCUS}`
export const MAIN_BUTTON = `rounded-lg bg-app-accent px-4 py-1.5 text-sm font-semibold text-app-on-accent disabled:opacity-40 ${FOCUS}`
export const tabClass = on => `rounded px-3 py-1 text-sm font-semibold ${on ? 'bg-app-panel text-app-accent' : 'text-app-muted hover:text-app-text'} ${FOCUS}`

// Green puts something in, red takes it out. The same width, so a row keeps its shape when it changes.
const PUT = `w-20 shrink-0 rounded-lg px-1 py-1.5 text-sm font-semibold text-app-bg hover:opacity-85 ${FOCUS}`
export const ADD_BUTTON = `${PUT} bg-app-ok`
export const REMOVE_BUTTON = `${PUT} bg-app-error`

// One color for each language, everywhere: the lookup, the steps and the editor tabs.
export const FILE_COLOR = { html: 'var(--app-chart-orange)', css: 'var(--app-chart-blue)', js: 'var(--app-chart-purple)' }

/** The name of a language, in its color. */
export const Language = ({ file }) => (
  <span className="inline-block rounded border px-1.5 text-xs font-bold" style={{ color: FILE_COLOR[file], borderColor: FILE_COLOR[file] }}>{FILES[file][0]}</span>
)

export const Section = ({ title, children }) => (
  <section className="border-t border-app-line py-3 text-sm leading-relaxed">
    <h2 className="mb-1 mt-0 text-sm font-bold text-app-heading">{title}</h2>
    {children}
  </section>
)

export const Code = ({ children, file }) => <pre className="m-0 overflow-x-auto whitespace-pre-wrap rounded bg-app-sunk p-2 font-mono text-[13px] leading-relaxed text-app-text"><Colored code={children} file={file} /></pre>
