---
series: css-grid
level: 2
title: Grid Placement
lang: css
---

# Grid Placement

By default, grid items flow into the next available cell. But you can override this — placing any item at any grid line, spanning multiple cells, or layering items on top of each other. Explicit placement is what makes grid layouts like dashboards and magazine spreads possible.

## Grid lines — the coordinate system

Grid lines are numbered from 1. A 3-column grid has 4 vertical lines (1, 2, 3, 4) and negative equivalents (-1, -2, -3, -4) from the end. `grid-column: 1 / 3` means "start at line 1, end at line 3" — spanning two columns.

```html
<div class="grid">
  <div class="item" id="a">A: col 1/2, row 1/2</div>
  <div class="item" id="b">B: col 2/4, row 1/2 — spans 2 cols</div>
  <div class="item" id="c">C: col 1/3, row 2/3 — spans 2 cols</div>
  <div class="item" id="d">D: col 3/4, row 2/4 — spans 2 rows</div>
  <div class="item" id="e">E: col 1/2, row 3/4</div>
  <div class="item" id="f">F: col 2/3, row 3/4</div>
</div>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 80px); gap: 8px; background: #1e293b; padding: 10px; border-radius: 10px; }
.item { background: #6366f1; color: white; padding: 12px; border-radius: 6px; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center; text-align: center; }
#a { grid-column: 1 / 2; grid-row: 1 / 2; }
#b { grid-column: 2 / 4; grid-row: 1 / 2; background: #059669; }
#c { grid-column: 1 / 3; grid-row: 2 / 3; background: #d97706; }
#d { grid-column: 3 / 4; grid-row: 2 / 4; background: #dc2626; }
#e { grid-column: 1 / 2; grid-row: 3 / 4; background: #7c3aed; }
#f { grid-column: 2 / 3; grid-row: 3 / 4; background: #0891b2; }
```

```check
How many columns does `grid-column: 2 / 4` cover?
- [ ] Three: 2, 3 and 4 :: The numbers are lines, not columns. Line 4 is where it ends.
- [x] Two :: From line 2 to line 4 are the second and third columns.
- [ ] One :: It covers everything between the two lines, which is two columns.
```

## span — relative placement

Instead of specifying start and end lines, `span N` means "take up N tracks." `grid-column: span 2` is "start wherever auto-flow puts me, span 2 columns."

```html
<div class="grid">
  <div class="item" id="s1">span 2 cols</div>
  <div class="item" id="s2">1 col (default)</div>
  <div class="item" id="s3">1 col</div>
  <div class="item" id="s4">span 3 cols (full width)</div>
  <div class="item" id="s5">span 2 rows tall</div>
  <div class="item" id="s6">1 col</div>
  <div class="item" id="s7">1 col</div>
</div>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); grid-auto-rows: 70px; gap: 8px; background: #1e293b; padding: 10px; border-radius: 10px; }
.item { background: #6366f1; color: white; padding: 10px; border-radius: 6px; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center; text-align: center; }
#s1 { grid-column: span 2; background: #059669; }
#s4 { grid-column: span 3; background: #d97706; }
#s5 { grid-row: span 2; background: #dc2626; }
```

`grid-column: 1 / -1` — a common shorthand for "start at line 1, end at the last line" — spans the full width regardless of how many columns the grid has.

**CS lens:** When you use `span` without specifying a start line, the auto-placement algorithm decides where to start. The algorithm scans left-to-right, top-to-bottom, placing items in the first available space that fits the span.

## The -1 trick — full-width items

`grid-column: 1 / -1` always spans the full row width because `-1` refers to the last grid line regardless of column count. Change the grid to 4 columns and the header still fills the row.

```html
<div class="dashboard">
  <div class="item header">Header — grid-column: 1 / -1 always full width</div>
  <div class="item main">Main content area</div>
  <div class="item right">Right panel</div>
  <div class="item footer">Footer — also 1 / -1</div>
</div>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.dashboard { display: grid; grid-template-columns: 2fr 1fr; grid-auto-rows: minmax(60px, auto); gap: 8px; background: #1e293b; padding: 10px; border-radius: 10px; }
.item { background: #6366f1; color: white; padding: 16px; border-radius: 6px; font-size: 13px; font-weight: 600; display: flex; align-items: center; }
.header { grid-column: 1 / -1; background: #1e1b4b; font-size: 1rem; font-weight: 700; }
.footer { grid-column: 1 / -1; background: #0f172a; color: #64748b; font-size: 12px; }
.main   { background: #059669; }
.right  { background: #7c3aed; }
```

**SE lens:** Explicit placement shines for **dashboard layouts** where specific components must live in specific spots. Auto-flow handles regular grids (galleries, card lists); explicit placement handles bespoke page layouts.

**Common mistakes:**
- Off-by-one errors — a 3-column grid has lines 1, 2, 3, 4 (not 1, 2, 3). `grid-column: 1 / 3` spans columns 1 and 2, not 1, 2, and 3.
- Placing an item outside the explicit grid — it creates an implicit track. Explicit placement only works within defined tracks (or auto-creates implicit ones).

**Debug tip:** DevTools Grid inspector numbers all grid lines when you hover the grid badge — exactly matching the CSS line numbers. Use this to verify your `grid-column` and `grid-row` values.

**Next:** Named grid areas — a more readable way to assign items to regions.

## Challenge: grid_placement

Place the four items in the 3-column grid by line numbers:

1. `#header`: the whole first row
2. `#sidebar`: column 1 of the second row
3. `#main`: columns 2 and 3 of the second row
4. `#footer`: the whole third row

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
Lines are numbered from 1 at the left edge. Three columns have lines 1 to 4.
---
`grid-column: 1 / -1` runs from the first line to the last: the full width.
---
`#main { grid-column: 2 / 4; grid-row: 2 / 3; }`
```

```html
<div class="grid" style="display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:60px 120px 40px;gap:8px;background:#1e293b;padding:10px;border-radius:10px;" data-check="grid">
  <div id="header" style="background:#1e1b4b;color:white;border-radius:6px;display:flex;align-items:center;padding:0 16px;font-family:system-ui;font-weight:600;" data-check="header">Header</div>
  <div id="sidebar" style="background:#7c3aed;color:white;border-radius:6px;display:flex;align-items:center;padding:0 16px;font-family:system-ui;font-weight:600;" data-check="sidebar">Sidebar</div>
  <div id="main" style="background:#059669;color:white;border-radius:6px;display:flex;align-items:center;padding:0 16px;font-family:system-ui;font-weight:600;" data-check="main">Main</div>
  <div id="footer" style="background:#0f172a;color:white;border-radius:6px;display:flex;align-items:center;padding:0 16px;font-family:system-ui;font-weight:600;" data-check="footer">Footer</div>
</div>
```

```challenge
#header {

}

#sidebar {

}

#main {

}

#footer {

}
```

```solution
#header {
  grid-column: 1 / -1;
}

#sidebar {
  grid-column: 1 / 2;
  grid-row: 2 / 3;
}

#main {
  grid-column: 2 / 4;
  grid-row: 2 / 3;
}

#footer {
  grid-column: 1 / -1;
}
```

```test page
widths: 1024
props: display
```

## Challenge: featured_tile

In the 4-column grid of tiles, the first tile is featured: twice as wide and twice as tall as the others, wherever it lands. The other tiles flow around it.

Use `span`, not line numbers.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`span 2` means "cover two tracks from wherever you are placed".
---
`.featured { grid-column: span 2; grid-row: span 2; }`
---
The grid already has `grid-auto-rows: 80px`, so two rows are 80 + gap + 80.
```

```html
<div class="tiles" data-check="tiles">
  <div class="tile featured" data-check="featured">Featured</div>
  <div class="tile" data-check="tile 1">1</div>
  <div class="tile" data-check="tile 2">2</div>
  <div class="tile" data-check="tile 3">3</div>
  <div class="tile" data-check="tile 4">4</div>
  <div class="tile" data-check="tile 5">5</div>
  <div class="tile" data-check="tile 6">6</div>
</div>
```

```challenge
.tiles {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: 80px;
  gap: 8px;
}

.tile {
  background: #e0e7ff;
  padding: 8px;
}

.featured {
  background: #6366f1;
  color: white;
}
```

```solution
.tiles {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: 80px;
  gap: 8px;
}

.tile {
  background: #e0e7ff;
  padding: 8px;
}

.featured {
  grid-column: span 2;
  grid-row: span 2;
  background: #6366f1;
  color: white;
}
```

```test page
widths: 1024
props: display
```
