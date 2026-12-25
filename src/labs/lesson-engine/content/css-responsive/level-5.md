---
series: css-responsive
level: 5
title: Responsive Layouts Without Media Queries
lang: css
---

# Responsive Layouts Without Media Queries

Every `@media` query you write is a maintenance burden — a specific breakpoint you have chosen that may not match the content's natural break points, and a threshold that must be tested every time the layout changes.

CSS Grid and Flexbox have built-in mechanisms that react to available space automatically, with no breakpoints needed. `auto-fit`, `auto-fill`, `minmax()`, and `flex-wrap` create layouts that reshape themselves based on actual container width — no `@media` rules required.

By the end of this lesson you will be able to create card grids that automatically adjust their column count, build navigation bars that wrap gracefully without breakpoints, and understand when to use intrinsic layout techniques versus explicit media queries.

## CSS Grid with auto-fit and minmax()

`grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))` — each column is at least 200px wide, takes a fraction of available space, and the grid creates as many columns as fit. Resize the browser and columns appear or disappear automatically.

```html
<div class="auto-grid">
  <div class="card">🐍 Python</div>
  <div class="card">⚡ JavaScript</div>
  <div class="card">🎨 CSS</div>
  <div class="card">⚛️ React</div>
  <div class="card">🗄️ SQL</div>
  <div class="card">🔷 TypeScript</div>
</div>
<p class="note">No media queries. The grid rearranges based on available width. Narrow → 1 column. Wide → up to 6 columns.</p>
```

```css
body { background: #0f172a; padding: 20px; font-family: system-ui; }
.auto-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}
.card { background: #1e293b; color: #e2e8f0; padding: 16px; border-radius: 8px; font-size: 14px; font-weight: 700; text-align: center; }
.note { color: #64748b; font-size: 12px; line-height: 1.5; background: #1e293b; padding: 10px 14px; border-radius: 8px; margin: 0; }
```

**The difference between auto-fit and auto-fill:**

`auto-fit` — empty tracks collapse. If 3 items fit in a row, the remaining columns shrink to 0 and the 3 items stretch to fill the row.
`auto-fill` — empty tracks are preserved. If 3 items fit, the remaining columns still exist at `1fr` each, so the items don't stretch.

## Flex wrap — intrinsic responsive rows

`flex-wrap: wrap` with `flex: 1 1 200px` — items have a preferred width of `200px` but grow to fill space and shrink when needed. Items naturally flow to a new row when they can't fit.

```html
<div class="flex-grid">
  <div class="flex-card">Python Fundamentals</div>
  <div class="flex-card">CSS Flexbox</div>
  <div class="flex-card">JavaScript</div>
  <div class="flex-card">React</div>
  <div class="flex-card">TypeScript</div>
  <div class="flex-card">SQL</div>
</div>
<p class="note">flex: 1 1 200px — preferred 200px, grows to fill row, wraps when needed. Different from Grid: items in the last row may not be equal width.</p>
```

```css
body { background: #0f172a; padding: 20px; font-family: system-ui; }
.flex-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}
.flex-card { background: #1e293b; color: #e2e8f0; padding: 14px 18px; border-radius: 8px; font-size: 13px; font-weight: 600; flex: 1 1 150px; text-align: center; }
.note { color: #64748b; font-size: 12px; line-height: 1.5; background: #1e293b; padding: 10px 14px; border-radius: 8px; margin: 0; }
```

**CS lens:** `repeat(auto-fit, minmax(200px, 1fr))` is an algorithm. The browser solves it on every layout pass: "how many columns of at least 200px fit in this container?" — computes `floor(containerWidth / 200)`, creates that many columns, distributes remaining space as `1fr`. This is the same bin-packing problem as word wrapping.

```check
What is the main advantage of an intrinsic layout like `repeat(auto-fit, minmax(160px, 1fr))` over breakpoints?
- [ ] It works in older browsers :: Grid and `minmax()` are modern features.
- [x] It adapts to the space the component actually has, not to the window's width :: The same grid works in a narrow sidebar or a wide page, with no numbers to keep in step.
- [ ] It is shorter to type :: Sometimes, but that isn't why it matters.
```

## Combining intrinsic layout with a max breakpoint

No media queries for the grid itself — only for the outer container's padding. This is the real pattern: use intrinsic layout for item flow, media queries for spacing/global layout.

```html
<div class="page">
  <header class="page-header">
    <span class="brand">⚡ UpskillOS</span>
    <span class="tagline">Courses</span>
  </header>
  <div class="course-grid">
    <div class="course-card">
      <div class="course-icon">🐍</div>
      <div class="course-title">Python Fundamentals</div>
      <div class="course-meta">36 levels · Beginner</div>
    </div>
    <div class="course-card">
      <div class="course-icon">🎨</div>
      <div class="course-title">CSS Mastery</div>
      <div class="course-meta">60+ levels · Beginner</div>
    </div>
    <div class="course-card">
      <div class="course-icon">⚡</div>
      <div class="course-title">JavaScript</div>
      <div class="course-meta">10 levels · Intermediate</div>
    </div>
    <div class="course-card">
      <div class="course-icon">🗄️</div>
      <div class="course-title">SQL</div>
      <div class="course-meta">8 levels · Beginner</div>
    </div>
  </div>
</div>
```

```css
body { background: #0f172a; margin: 0; font-family: system-ui; }
.page { padding: 16px; }
@media (min-width: 768px) { .page { padding: 32px; } }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.brand { color: #818cf8; font-weight: 800; }
.tagline { color: #64748b; font-size: 14px; }
/* No media query needed for the grid */
.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 14px;
}
.course-card { background: #1e293b; border-radius: 10px; padding: 20px; }
.course-icon  { font-size: 1.75rem; margin-bottom: 10px; }
.course-title { color: #e2e8f0; font-size: 14px; font-weight: 700; margin-bottom: 6px; }
.course-meta  { color: #64748b; font-size: 12px; }
```

**SE lens:** This pattern — intrinsic grid + one padding media query — is used by every major design system. Shopify Polaris, GitHub Primer, and Tailwind UI all favour `auto-fit`/`minmax()` grids over media query breakpoints for card grids. Fewer breakpoints = fewer edge cases = fewer bugs.

**Common mistakes:**
- Using `minmax(200px, 1fr)` without `auto-fit` or `auto-fill` — fixed column counts don't respond. You need `repeat(auto-fit, ...)`.
- Setting `max-width` on flex items in a wrapping row — this breaks the `flex: 1` growing behaviour and creates uneven last rows.

**Debug tip:** Add `outline: 2px solid red` temporarily to grid/flex items to see their actual boundaries. The DevTools grid overlay (click the "grid" badge on a container) shows track sizes directly.

**Next:** Container queries — making components responsive to their parent's size, not the viewport.

## Challenge: intrinsic_grid

Make the items a grid that fits as many `160px`-minimum columns as the width allows, sharing spare space, `12px` apart, with no media queries.

The grader checks 375px, 768px and 1280px.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`repeat(auto-fit, minmax(160px, 1fr))` decides the number of columns from the width.
---
`gap: 12px` between rows and columns.
---
The grader checks that the stylesheet has no `@media`.
```

```html
<div class="grid" data-check="grid">
  <div class="item" data-check="item 1">Item 1</div>
  <div class="item" data-check="item 2">Item 2</div>
  <div class="item" data-check="item 3">Item 3</div>
  <div class="item" data-check="item 4">Item 4</div>
  <div class="item" data-check="item 5">Item 5</div>
</div>
```

```challenge
body { background: #0f172a; padding: 20px; font-family: system-ui; }
.item { background: #6366f1; color: white; padding: 20px; border-radius: 8px; font-weight: 700; text-align: center; }

.grid {
  /* add grid properties */
}
```

```solution
body { background: #0f172a; padding: 20px; font-family: system-ui; }
.item { background: #6366f1; color: white; padding: 20px; border-radius: 8px; font-weight: 700; text-align: center; }

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
}
```

```test page
widths: 375 768 1280
props: display
forbid: @media
```

## Challenge: sidebar_wraps

The sidebar should sit beside the main column when there is room, and drop below it when there isn't, with no media query:

- the row wraps
- the sidebar starts at `200px` and may grow a little
- the main column starts at `400px` and takes nearly all the spare room (`flex-grow: 999`)

The grader checks 375px and 1024px.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`flex-wrap: wrap` lets the main column move to a new line when the two bases don't fit side by side.
---
`.sidebar { flex: 1 1 200px; }` and `.main { flex: 999 1 400px; }`: the huge grow factor gives the spare width to the main column.
---
When they wrap, each is alone on its line and fills it.
```

```html
<div class="layout" data-check="layout">
  <aside class="sidebar" data-check="sidebar">Sidebar</aside>
  <main class="main" data-check="main">Main column</main>
</div>
```

```challenge
.layout {
  display: flex;
  gap: 16px;
}

.sidebar { background: #e0e7ff; padding: 12px; }
.main { background: #f1f5f9; padding: 12px; }
```

```solution
.layout {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.sidebar { background: #e0e7ff; padding: 12px; flex: 1 1 200px; }
.main { background: #f1f5f9; padding: 12px; flex: 999 1 400px; }
```

```test page
widths: 375 1024
props: display
forbid: @media
```
