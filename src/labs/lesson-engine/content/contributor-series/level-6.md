---
series: contributor-series
level: 6
title: The Theming System
lang: css
---

# The Theming System

Learners pick a theme in the app's settings: light, dark, Dracula, Sepia and others. Every lab, lesson demo and tool follows it, and none of them knows which theme is active. They don't write `background: #0f172a`; they write `background: var(--app-panel)`, and the theme decides what `--app-panel` is.

This lesson shows where those names come from, which one to use for what, and why a single hard-coded colour is a bug. By the end you will be able to style a component that looks right in every theme without writing a line for any particular theme.

## How themes are defined

The colours are CSS custom properties (variables) defined once, in `src/styles/theme-tokens.css`. The light values sit on `:root`; a dark theme puts a class on the page that gives the same names different values. Each name says what it is **for**, not what colour it is:

```text
--app-bg            the page behind everything
--app-panel         cards and panels on the page
--app-sunk          toolbars, wells, code blocks
--app-line          borders (--app-line-strong: borders of buttons and inputs)
--app-text          main text (--app-muted: secondary text)
--app-accent        links, focus, the main button (--app-on-accent: text on top of it)
--app-accent-soft   a selected or highlighted background
--app-ok / --app-warn / --app-error   success, warning, error
```

Below, the same card is drawn twice. The two halves of the page give the names different values, the way the light and dark themes do. The card's CSS is identical in both.

```html
<div class="themes">
  <div class="theme-light">
    <div class="card">
      <h3>CSS Grid · Level 3</h3>
      <p>Place items with grid-template-areas.</p>
      <button>Continue</button>
    </div>
  </div>
  <div class="theme-dark">
    <div class="card">
      <h3>CSS Grid · Level 3</h3>
      <p>Place items with grid-template-areas.</p>
      <button>Continue</button>
    </div>
  </div>
</div>
```

```css
.themes { display: flex; gap: 16px; font-family: system-ui, sans-serif; font-size: 14px; }
.theme-light, .theme-dark { flex: 1; padding: 16px; border-radius: 10px; background: var(--app-bg); }

/* In the app these come from src/styles/theme-tokens.css; here each half of the page has its own. */
.theme-light {
  --app-bg: #f8fafc; --app-panel: #ffffff; --app-line: #e2e8f0;
  --app-text: #0f172a; --app-muted: #475569;
  --app-accent: #4f46e5; --app-on-accent: #ffffff;
  --app-ok: #15803d; --app-warn: #b45309; --app-error: #b91c1c;
}
.theme-dark {
  --app-bg: #020617; --app-panel: #0f172a; --app-line: #334155;
  --app-text: #f1f5f9; --app-muted: #94a3b8;
  --app-accent: #818cf8; --app-on-accent: #020617;
  --app-ok: #4ade80; --app-warn: #fbbf24; --app-error: #f87171;
}

.card { background: var(--app-panel); color: var(--app-text); border: 1px solid var(--app-line); border-radius: 10px; padding: 16px; }
.card h3 { margin: 0 0 8px; font-size: 1rem; }
.card p { margin: 0 0 12px; color: var(--app-muted); }
.card button { background: var(--app-accent); color: var(--app-on-accent); border: none; border-radius: 6px; padding: 6px 14px; font: inherit; font-weight: 600; }
```

**CS lens:** `var(--app-panel)` is **late binding**: the name is fixed when you write the CSS, the value is looked up when the page is drawn, from the nearest element that defines it. Custom properties inherit like `color` does, so a value set on the theme's outer element reaches every card inside it. That is why switching the theme is one change at the top, not a change to every component.

## Using the names in CSS and Tailwind

```css
/* In a stylesheet */
.my-lab { background: var(--app-bg); color: var(--app-text); }
.my-lab .card { background: var(--app-panel); border: 1px solid var(--app-line); }
.my-lab .run { background: var(--app-accent); color: var(--app-on-accent); }

/* A soft tint of a token, for a selected row or a status badge */
.my-lab .selected { background: color-mix(in srgb, var(--app-accent) 12%, transparent); }
```

```text
In JSX, the same names are Tailwind classes:
  <div className="bg-app-panel text-app-text border border-app-line">…</div>
  <p className="text-app-muted">…</p>

They need no dark: version: the names already have the right value in every theme.
The full guide is docs/contributing/theming.md.
```

`color-mix(in srgb, A 12%, transparent)` mixes 12% of colour A with transparency: a pale tint that is still the token's colour, so it changes with the theme too.

## Why hard-coded colours break themes

This card was written with the light theme's colours typed in. In the light half it looks fine; in the dark half it is a white block on a dark page.

```html
<div class="themes">
  <div class="theme-light">
    <div class="card">
      <h3>CSS Grid · Level 3</h3>
      <p>Place items with grid-template-areas.</p>
      <button>Continue</button>
    </div>
  </div>
  <div class="theme-dark">
    <div class="card">
      <h3>CSS Grid · Level 3</h3>
      <p>Place items with grid-template-areas.</p>
      <button>Continue</button>
    </div>
  </div>
</div>
```

```css
.themes { display: flex; gap: 16px; font-family: system-ui, sans-serif; font-size: 14px; }
.theme-light, .theme-dark { flex: 1; padding: 16px; border-radius: 10px; background: var(--app-bg); }

/* In the app these come from src/styles/theme-tokens.css; here each half of the page has its own. */
.theme-light {
  --app-bg: #f8fafc; --app-panel: #ffffff; --app-line: #e2e8f0;
  --app-text: #0f172a; --app-muted: #475569;
  --app-accent: #4f46e5; --app-on-accent: #ffffff;
  --app-ok: #15803d; --app-warn: #b45309; --app-error: #b91c1c;
}
.theme-dark {
  --app-bg: #020617; --app-panel: #0f172a; --app-line: #334155;
  --app-text: #f1f5f9; --app-muted: #94a3b8;
  --app-accent: #818cf8; --app-on-accent: #020617;
  --app-ok: #4ade80; --app-warn: #fbbf24; --app-error: #f87171;
}

.card { background: #ffffff; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; }
.card h3 { margin: 0 0 8px; font-size: 1rem; }
.card p { margin: 0 0 12px; color: #475569; }
.card button { background: #4f46e5; color: #ffffff; border: none; border-radius: 6px; padding: 6px 14px; font: inherit; font-weight: 600; }
```

```check
You write `.dark .card { background: #0f172a; }` next to `.card { background: #fff; }`. What is still wrong?
- [x] Every other theme (Dracula, Sepia…) gets one of your two colours, and the next new theme needs another rule :: With `var(--app-panel)` there is one rule and every theme, present or future, gives its own value.
- [ ] Nothing: light and dark are covered :: The app has more than two themes.
- [ ] `.dark` doesn't exist :: It does; the problem is writing a rule per theme at all.
```

```check
Where may a fixed colour be right?
- [ ] For the main button, so it is always the brand colour :: That is what `--app-accent` is for.
- [x] When the colour carries its own meaning, like the red axis of a 3D view or the suits on playing cards, checked on light and dark backgrounds :: The theming guide lists these as the exception.
- [ ] Never :: Some colours mean something by themselves.
```

**SE lens:** The theme is a **contract**: components promise to use the names, and themes promise to define every name. Either side can change without the other: a new theme needs no component changes, a new component needs no theme changes. The project enforces its side with a test, `src/styles/themeUse.test.js`, which fails for a new lab or tool that types its own colours.

**Common mistakes:**
- Typing `#ffffff` or `#000000`: right in one theme, wrong in the others.
- Writing `.dark` rules: the names already change in dark themes, and the rules miss every other theme.
- Using Tailwind's palette classes (`bg-slate-900`) in a new component instead of `bg-app-panel`: they are fixed colours too.
- Putting text in `--app-muted` on `--app-sunk` in small sizes without checking contrast in both themes.

**Debug tip:** Switch the theme in Settings while your component is open. Anything that doesn't change is a hard-coded colour. In the browser's dev tools, the Computed tab shows which `--app-*` value an element ended up with.

**Next:** Your first contribution: putting it all together.

## Challenge: theming_concepts

The lesson card was written with the light theme's colours typed in, so in the dark half of the page it is a white block. Restyle it with the theme's names so it is right in **both** halves:

- card: background `--app-panel`, text `--app-text`, border `--app-line`;
- paragraph: `--app-muted`;
- button: background `--app-accent`, text `--app-on-accent`.

Don't type any colour (no `#…` and no `rgb(…)`): every colour comes from a name. Keep the sizes and spacing.

The theme names are defined in the page's `<style>`, one set per half, as the app's themes define them.

The grader draws your page and the finished design side by side and compares each element's colours in the light half and in the dark half.

```hint
Swap each typed colour for the name that says what it is for.
---
`background: var(--app-panel)` reads the name; the half of the page the card is in decides its value.
---
The button's text sits on the accent colour: that is `--app-on-accent`.
```

```html
<style>
.themes { display: flex; gap: 16px; font-family: system-ui, sans-serif; font-size: 14px; }
.theme-light, .theme-dark { flex: 1; padding: 16px; border-radius: 10px; background: var(--app-bg); }

/* In the app these come from src/styles/theme-tokens.css; here each half of the page has its own. */
.theme-light {
  --app-bg: #f8fafc; --app-panel: #ffffff; --app-line: #e2e8f0;
  --app-text: #0f172a; --app-muted: #475569;
  --app-accent: #4f46e5; --app-on-accent: #ffffff;
  --app-ok: #15803d; --app-warn: #b45309; --app-error: #b91c1c;
}
.theme-dark {
  --app-bg: #020617; --app-panel: #0f172a; --app-line: #334155;
  --app-text: #f1f5f9; --app-muted: #94a3b8;
  --app-accent: #818cf8; --app-on-accent: #020617;
  --app-ok: #4ade80; --app-warn: #fbbf24; --app-error: #f87171;
}
</style>
<div class="themes">
  <div class="theme-light">
    <div class="card" data-check="light-card">
      <h3 data-check="light-title">CSS Grid · Level 3</h3>
      <p data-check="light-text">Place items with grid-template-areas.</p>
      <button data-check="light-button">Continue</button>
    </div>
  </div>
  <div class="theme-dark">
    <div class="card" data-check="dark-card">
      <h3 data-check="dark-title">CSS Grid · Level 3</h3>
      <p data-check="dark-text">Place items with grid-template-areas.</p>
      <button data-check="dark-button">Continue</button>
    </div>
  </div>
</div>
```

```challenge
.card { background: #ffffff; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; }
.card h3 { margin: 0 0 8px; font-size: 1rem; }
.card p { margin: 0 0 12px; color: #475569; }
.card button { background: #4f46e5; color: #ffffff; border: none; border-radius: 6px; padding: 6px 14px; font: inherit; font-weight: 600; }
```

```solution
.card { background: var(--app-panel); color: var(--app-text); border: 1px solid var(--app-line); border-radius: 10px; padding: 16px; }
.card h3 { margin: 0 0 8px; font-size: 1rem; }
.card p { margin: 0 0 12px; color: var(--app-muted); }
.card button { background: var(--app-accent); color: var(--app-on-accent); border: none; border-radius: 6px; padding: 6px 14px; font: inherit; font-weight: 600; }
```

```test page
widths: 1024
props: background-color color border-top-color
forbid: #
forbid: rgb(
```

## Challenge: status_badges

Test results show as badges: **Passed**, **Slow** and **Failed**. Give each one its meaning colour from the theme, so it is readable in both halves of the page:

- the text and the border in `--app-ok`, `--app-warn` or `--app-error`;
- the background a pale tint of the same name: 12% of it mixed with transparent (`color-mix(in srgb, … 12%, transparent)`).

Again, no colour typed in.

The grader compares each badge's text, background and border colour with the finished design, in the light half and in the dark half.

```hint
One rule per badge kind: `.badge.ok`, `.badge.warn`, `.badge.error`.
---
`color: var(--app-ok); border-color: var(--app-ok);`
---
`background: color-mix(in srgb, var(--app-ok) 12%, transparent);`
```

```html
<style>
.themes { display: flex; gap: 16px; font-family: system-ui, sans-serif; font-size: 14px; }
.theme-light, .theme-dark { flex: 1; padding: 16px; border-radius: 10px; background: var(--app-bg); }

/* In the app these come from src/styles/theme-tokens.css; here each half of the page has its own. */
.theme-light {
  --app-bg: #f8fafc; --app-panel: #ffffff; --app-line: #e2e8f0;
  --app-text: #0f172a; --app-muted: #475569;
  --app-accent: #4f46e5; --app-on-accent: #ffffff;
  --app-ok: #15803d; --app-warn: #b45309; --app-error: #b91c1c;
}
.theme-dark {
  --app-bg: #020617; --app-panel: #0f172a; --app-line: #334155;
  --app-text: #f1f5f9; --app-muted: #94a3b8;
  --app-accent: #818cf8; --app-on-accent: #020617;
  --app-ok: #4ade80; --app-warn: #fbbf24; --app-error: #f87171;
}
</style>
<div class="themes">
  <div class="theme-light">
    <span class="badge ok" data-check="light-ok">Passed</span>
    <span class="badge warn" data-check="light-warn">Slow</span>
    <span class="badge error" data-check="light-error">Failed</span>
  </div>
  <div class="theme-dark">
    <span class="badge ok" data-check="dark-ok">Passed</span>
    <span class="badge warn" data-check="dark-warn">Slow</span>
    <span class="badge error" data-check="dark-error">Failed</span>
  </div>
</div>
```

```challenge
.badge { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 0.8rem; font-weight: 600; border: 1px solid; }
.badge { color: gray; background: transparent; }
```

```solution
.badge { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 0.8rem; font-weight: 600; border: 1px solid; }
.badge.ok { color: var(--app-ok); border-color: var(--app-ok); background: color-mix(in srgb, var(--app-ok) 12%, transparent); }
.badge.warn { color: var(--app-warn); border-color: var(--app-warn); background: color-mix(in srgb, var(--app-warn) 12%, transparent); }
.badge.error { color: var(--app-error); border-color: var(--app-error); background: color-mix(in srgb, var(--app-error) 12%, transparent); }
```

```test page
widths: 1024
props: background-color color border-top-color
forbid: #
forbid: rgb(
```
