// The few looks every Compass screen shares, in the theme's own colours.
const base = 'inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-accent'
export const BUTTON = {
  main: `${base} bg-app-accent px-4 py-2 text-app-on-accent hover:opacity-90`,
  plain: `${base} border border-app-line-strong bg-app-panel px-3 py-2 text-app-text hover:border-app-accent`,
  quiet: `${base} px-2 py-1.5 text-app-muted hover:bg-app-sunk hover:text-app-text`,
}
export const CARD = 'rounded-2xl border border-app-line bg-app-panel shadow-sm'
export const FIELD = 'w-full rounded-lg border border-app-line-strong bg-app-bg px-3 py-2 text-sm text-app-text placeholder:text-app-muted focus:border-app-accent focus:outline-none focus:ring-2 focus:ring-app-accent/30'
export const HEADING = 'text-lg font-bold text-app-heading'
