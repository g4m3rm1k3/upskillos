import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Every lab, tool and game takes its colours from the learner's theme
// (docs/contributing/theming.md). These older ones don't yet, or only wrap a page that
// lives elsewhere. Remove a name when you move it to the theme. Never add one.
const NOT_YET = {
  labs: ['book-of-nature', 'cad-pro', 'cnc-sim', 'codelens', 'game-studio', 'html-lessons', 'music-lab'],
  tools: ['scratchpad'],
  games: [
    'arkanoid', 'asteroids-la', 'basketball', 'card-academy', 'card-quest', 'circuit-clash', 'football', 'golf',
    'matrix-game', 'open-craft', 'pool', 'reality-runner', 'rubiks-cube', 'stem-quest', 'stem-tetris', 'vector-command',
  ],
}

// The shared colours, the palette behind them, a theme hook, or the Tailwind names the theme controls.
const FOLLOWS_THEME = /--app-[a-z]|--tw-custom-|\buseThemeColors\b|\buseTheme\b|\b(bg|text|border)-app-[a-z]|\bdark:[a-z:]*-(slate|brand|sky)-/
// Lesson content and bundled examples, not the app's own drawing code.
const CONTENT = /^(tracks|lessons|starter|examples|scrap|series|python|node_modules)$/

function sourceFiles(folder) {
  return readdirSync(folder).flatMap(name => {
    const path = join(folder, name)
    if (statSync(path).isDirectory()) return CONTENT.test(name) ? [] : sourceFiles(path)
    return /\.(css|jsx?|tsx?)$/.test(name) && !/\.test\./.test(name) ? [path] : []
  })
}

const DRAWS = /className=|style=\{/
const IMPORT = /(?:from|import\()\s*['"](\.[^'"]+\.(?:jsx?|tsx?))['"]/g

/** An app with no drawing code of its own only renders something from elsewhere, so that is what has to follow the theme. */
function rendered(file, ownFiles, depth = 2) {
  if (depth === 0 || ownFiles.some(own => DRAWS.test(readFileSync(own, 'utf8')))) return []
  return [...readFileSync(file, 'utf8').matchAll(IMPORT)]
    .map(([, target]) => join(dirname(file), target))
    .filter(target => existsSync(target) && !ownFiles.includes(target))
    .flatMap(target => [target, ...rendered(target, [target], depth - 1)])
}

function appsIgnoringTheme(group) {
  return readdirSync(join('src', group)).filter(app => {
    const folder = join('src', group, app)
    if (!statSync(folder).isDirectory()) return false
    const files = sourceFiles(folder)
    const isApp = files.some(file => /(index\.(jsx|tsx)|meta\.js)$/.test(file))
    return isApp && !files.flatMap(file => [file, ...rendered(file, files)]).some(file => FOLLOWS_THEME.test(readFileSync(file, 'utf8')))
  })
}

describe.each(Object.keys(NOT_YET))('%s and the app theme', (group) => {
  const ignoring = appsIgnoringTheme(group)

  it('has no new app that ignores the theme', () => {
    expect(ignoring.filter(app => !NOT_YET[group].includes(app))).toEqual([])
  })

  it('lists only apps that still ignore the theme', () => {
    expect(NOT_YET[group].filter(app => !ignoring.includes(app))).toEqual([])
  })
})

it('gives every shared colour a light and a dark value, and a Tailwind name', () => {
  const css = readFileSync('src/styles/theme-tokens.css', 'utf8')
  const [light, dark] = css.split('.dark {').map(block => [...block.matchAll(/^\s*--app-([a-z-]+):/gm)].map(m => m[1]))
  expect(light.length).toBeGreaterThan(0)
  expect(dark).toEqual(light)
  const tailwind = readFileSync('tailwind.config.js', 'utf8')
  expect(light.filter(name => !tailwind.includes(`var(--app-${name})`))).toEqual([])
})

it('lets no code editor in a moved app name a theme of its own', () => {
  const fixed = Object.keys(NOT_YET).flatMap(group => readdirSync(join('src', group))
    .filter(app => !NOT_YET[group].includes(app) && statSync(join('src', group, app)).isDirectory())
    .flatMap(app => sourceFiles(join('src', group, app))))
    .filter(file => /\btheme=(\{\s*)?["'](vs|vs-dark|hc-black|open-calc-dark|open-calc-light)["']/.test(readFileSync(file, 'utf8')))
  expect(fixed, 'use useEditorTheme() from src/hooks/useEditorTheme.js').toEqual([])
})
