import { useMemo } from 'react'
import { useAppColors } from '../../../../hooks/useAppColors.js'

const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))

/** `amount` of `color` over `base`, as solid hex: mix('#ff0000', '#ffffff', 0.5) is '#ff8080'. */
export function mix(color, base, amount) {
  const over = channels(color), under = channels(base)
  return '#' + over.map((c, i) => Math.round(c * amount + under[i] * (1 - amount)).toString(16).padStart(2, '0')).join('')
}

/**
 * The machine tools' names for the app theme's colours. Both CAD and CNC draw on canvases and in
 * 3D, so every value is plain hex, and code may add an alpha to one: `C.blue + '30'`.
 */
export function cncPalette(app) {
  const soft = color => mix(color, app.panel, 0.1)
  return {
    // surfaces and lines
    bg: app.bg, p1: app.panel, p2: app.sunk, p3: app.sunk, p4: app.line,
    vpBg: app.bg, codeBg: app.sunk,
    bd: app.line, bd2: app.lineStrong, grid: app.line, axBd: app.line, axGrid: app.lineStrong,
    grad: app.panel, gradBorder: app.line,
    // text
    txt: app.text, txt2: app.muted, txt3: app.muted, brandTxt: app.text, onColor: app.onAccent,
    // meaning
    blue: app.blue, blue2: app.accent, blueBg: soft(app.blue), blueText: app.blue,
    green: app.green, green2: app.ok, greenBg: soft(app.green),
    amber: app.orange, amber2: app.warn, amberBg: soft(app.orange),
    red: app.red, red2: app.error, redBg: soft(app.red),
    purple: app.purple, purpleBg: soft(app.purple), teal: app.teal, tealBg: soft(app.teal),
    // toolpaths
    rapid: app.red, feed: app.green, arc: app.purple,
    cutOverlay: app.orange + '26', cutBorder: app.orange + '80',
    // stock and fixtures, shaded like solid blocks
    stockTop: mix(app.blue, app.panel, 0.25), stockS1: mix(app.blue, app.panel, 0.35),
    stockS2: mix(app.blue, app.panel, 0.45), stockFront: mix(app.blue, app.panel, 0.55), stockBd: app.blue,
    fixTop: mix(app.orange, app.panel, 0.3), fixSide: mix(app.orange, app.panel, 0.45), fixBd: app.orange,
  }
}

export function useCncTheme() {
  const app = useAppColors()
  return useMemo(() => cncPalette(app), [app])
}
