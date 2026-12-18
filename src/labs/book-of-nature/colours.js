// The colours every moment draws with. They follow the learner's theme.
export const AMBER = 'var(--app-chart-orange)'
export const SKY = 'var(--app-chart-blue)'
export const GREEN = 'var(--app-chart-green)'
export const ROSE = 'var(--app-chart-red)'
export const VIOLET = 'var(--app-chart-purple)'
export const TEAL = 'var(--app-chart-teal)'

/** A pale version of a colour, for a large area such as a circle's inside. */
export const pale = colour => `color-mix(in srgb, ${colour} 18%, var(--app-panel))`
