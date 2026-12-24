# Use the app's theme

Learners pick a theme (light, dark, Dracula, Sepia and others) in the app's settings. A lab, tool or game follows it when it takes its colours from the shared names below instead of writing `#1e293b`. There is nothing to register and no hook to call: the values change by themselves.

## The colours

They are defined once, in `src/styles/theme-tokens.css`.

| Name | Use it for |
|---|---|
| `--app-bg` | The page behind everything |
| `--app-panel` | Cards and panels on the page |
| `--app-sunk` | Toolbars, wells, code blocks |
| `--app-line`, `--app-line-strong` | Borders; borders of buttons and inputs |
| `--app-text`, `--app-muted` | Main text; secondary text |
| `--app-accent`, `--app-on-accent` | Links, focus and the main button; text on top of it |
| `--app-accent-soft` | Selected or highlighted background |
| `--app-ok`, `--app-warn`, `--app-error` | Success, warning, error. The same in every theme |
| `--app-chart-teal`, `-orange`, `-purple`, `-red`, `-blue`, `-green` | The series in a chart, the parts of a diagram |

## In CSS

```css
.my-lab { background: var(--app-bg); color: var(--app-text); }
.my-lab .card { background: var(--app-panel); border: 1px solid var(--app-line); }
.my-lab .run { background: var(--app-accent); color: var(--app-on-accent); }
```

Don't write a separate `.dark` version of these rules. The names already have the right value in dark themes.

## In a lesson's diagram

A file in `src/courses/<course>/diagrams/` is drawn into the page, so its shapes take the same names: `fill="var(--app-chart-blue)"`, `stroke="var(--app-muted)"`. For a soft area use `fill="color-mix(in srgb, var(--app-chart-blue) 12%, transparent)"`, and put text in `--app-text` or `--app-muted` on it. Text on a solid colour is `--app-panel`. Don't put a `<style>` in the file: it would change every other diagram on the page. `src/courses/diagrams.test.js` checks this.

## In Tailwind classes

The same names work as classes: `bg-app-panel`, `text-app-muted`, `border-app-line`, `bg-app-accent`. They need no `dark:` version. They don't take an opacity suffix such as `/50`; use `--app-accent-soft` for a tint. In a `style`, `tint(color, 20)` from `src/utils/themeTokens.js` makes a see-through version of any of them, and `chartColor('teal')` names a chart colour.

## In a canvas or a 3D scene

A canvas can't read CSS names. `useAppColors()` in `src/hooks/useAppColors.js` gives the same colours as plain hex, and gives new ones when the theme changes. List it in the effect that draws, so the picture is drawn again:

```jsx
const colors = useAppColors()
useEffect(() => {
  const ctx = canvasRef.current.getContext('2d')
  ctx.fillStyle = colors.panel
  ctx.strokeStyle = colors.blue + '88'   // plain hex, so an alpha can be added
}, [colors])
```

## In a code editor

A Monaco editor has themes of its own. `useEditorTheme()` in `src/hooks/useEditorTheme.js` gives the props that make it follow the learner's:

```jsx
const editorTheme = useEditorTheme()
return <Editor language="javascript" value={code} onChange={setCode} {...editorTheme} />
```

Don't write `theme="vs-dark"`. Monaco has one theme for the whole page, so a fixed one changes every other editor that is open too.

## Sizing columns in a window

A lab opens in a window the learner can resize, so Tailwind's `lg:`, which measures the whole screen, is wrong inside one. Put `[container-type:inline-size]` on the lab's outer element and write `in-wide:` instead: it applies when that element is wide enough for columns side by side.

## When a fixed colour is right

Keep a fixed colour when it carries a meaning of its own: the red axis in a 3D view, the suits on playing cards. Check that it can be read on both a light and a dark background.

## Drawing for a saved document

A diagram exported into a Word, HTML or PDF document goes on white paper, so it must not take the dark theme. Draw it inside an element with the `app-paper` class: every `--app-*` colour there takes its light value, whatever theme the learner picked. Schema Studio's export sheets and Requirements Studio's exported diagrams (`src/labs/requirements-studio/diagrams.jsx`) do this.

## Moving an older lab to the theme

Most older labs already name their colours at the top of their stylesheet. Point those names at the shared ones and the rest of the file stays as it is:

```css
.my-lab {
  --lab-panel: var(--app-panel);   /* was #121726 */
  --lab-muted: var(--app-muted);   /* was #94a3b8 */
}
```

Then look at it in a light and a dark theme. This saves a picture of each and prints where they are:

```bash
node scripts/screenshot-themes.mjs lab/my-lab
```

Finally, remove its name from the `NOT_YET` list in `src/styles/themeUse.test.js`. That test fails when a new lab, tool or game ignores the theme, so the list only gets shorter.
