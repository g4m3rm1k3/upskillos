---
series: css-grid
level: 3
title: grid-template-areas
lang: css
---

# grid-template-areas

Named grid areas let you describe a layout visually in your CSS. Instead of line numbers, you give regions names and assign items to those names. The result reads like a picture of the layout, making complex grids easy to understand and maintain.

## Defining areas — the ASCII map in CSS

`grid-template-areas` takes strings that represent rows. Each word in a string is a cell name. Repeat the same name across adjacent cells to span that area across them.

```html
<div class="page">
  <header class="area-header">Header</header>
  <nav class="area-nav">Nav</nav>
  <main class="area-main">Main Content</main>
  <aside class="area-aside">Aside</aside>
  <footer class="area-footer">Footer</footer>
</div>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; margin: 0; }
.page {
  display: grid;
  grid-template-columns: 180px 1fr 160px;
  grid-template-rows: 60px 1fr 40px;
  grid-template-areas:
    "header header header"
    "nav    main   aside"
    "footer footer footer";
  gap: 8px;
  min-height: 300px;
  background: #1e293b;
  padding: 10px;
  border-radius: 12px;
}
.area-header { grid-area: header; background: #1e1b4b; }
.area-nav    { grid-area: nav;    background: #0f172a; }
.area-main   { grid-area: main;   background: #1e293b; border: 1px solid #334155; }
.area-aside  { grid-area: aside;  background: #0f172a; }
.area-footer { grid-area: footer; background: #0f172a; }

/* Styling */
.page > * { color: #e2e8f0; padding: 12px 16px; border-radius: 6px; font-size: 13px; font-weight: 600; display: flex; align-items: center; }
```

The `grid-template-areas` strings map directly to the visual layout. "header header header" means the header spans all three column tracks in the first row.

**CS lens:** Each unique word in `grid-template-areas` implicitly creates a named grid area — four named lines: `header-start`, `header-end` (both row and column variants). These line names are what `grid-area: header` resolves to behind the scenes.

## Using . for empty cells

A `.` in the area map marks an empty cell. Use it when you want a gap in the grid without breaking the named area structure.

```html
<div class="hero-layout">
  <div class="logo">Logo</div>
  <div class="tagline">The best way to learn CSS</div>
  <div class="cta-btn">Get Started</div>
  <div class="img-area">Hero Image</div>
</div>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.hero-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 60px 80px 60px;
  grid-template-areas:
    "logo   img"
    "tag    img"
    "cta    .  ";
  gap: 12px;
  background: #1e293b;
  padding: 16px;
  border-radius: 12px;
}
.logo     { grid-area: logo;    background: #1e1b4b; }
.tagline  { grid-area: tag;     background: #0f172a; }
.cta-btn  { grid-area: cta;     background: #6366f1; }
.img-area { grid-area: img;     background: #334155; }
.hero-layout > * { color: #e2e8f0; padding: 12px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; display: flex; align-items: center; }
```

```check
What happens with `grid-template-areas: "a a" "a b" "c c"`?
- [ ] Area `a` becomes an L shape :: Areas must be rectangles. An L-shaped one makes the value invalid.
- [x] The whole declaration is ignored :: `a` isn't a rectangle, so the value is invalid and the browser drops it, as with any invalid CSS.
- [ ] Only the bottom row is used :: An invalid value is dropped as a whole.
```

## Responsive layout swap with areas

The same HTML, two completely different layouts. On "mobile" (narrow), everything stacks. On "desktop" (wide), the named areas rearrange. Edit the grid-template-areas string to try different layouts.

```html
<div class="responsive-grid desktop">
  <header class="r-header">Header</header>
  <aside class="r-side">Sidebar</aside>
  <main class="r-main">Main Content</main>
  <footer class="r-foot">Footer</footer>
</div>
<div class="responsive-grid mobile">
  <header class="r-header">Header</header>
  <aside class="r-side">Sidebar</aside>
  <main class="r-main">Main Content</main>
  <footer class="r-foot">Footer</footer>
</div>
```

```css
body { background: #0f172a; padding: 16px; font-family: system-ui; display: flex; gap: 16px; }
.responsive-grid { flex: 1; display: grid; gap: 8px; background: #1e293b; padding: 10px; border-radius: 10px; }
.r-header { grid-area: header; background: #1e1b4b; }
.r-side   { grid-area: sidebar; background: #0f172a; }
.r-main   { grid-area: main; background: #1e293b; border: 1px solid #334155; }
.r-foot   { grid-area: footer; background: #0f172a; }
.responsive-grid > * { color: #e2e8f0; padding: 12px 16px; border-radius: 6px; font-size: 12px; font-weight: 600; display: flex; align-items: center; min-height: 40px; }

/* Desktop: 3-column sidebar + content layout */
.desktop {
  grid-template-columns: 140px 1fr;
  grid-template-rows: 50px 120px 40px;
  grid-template-areas:
    "header  header"
    "sidebar main"
    "footer  footer";
}

/* Mobile: single column stack */
.mobile {
  grid-template-columns: 1fr;
  grid-template-areas:
    "header"
    "main"
    "sidebar"
    "footer";
}
```

**SE lens:** `grid-template-areas` makes the relationship between HTML and layout explicit and readable. When you look at the CSS, you can see the layout. When you look at the HTML, you see the semantic structure. The two are decoupled — you can change the layout by editing only CSS.

**Common mistakes:**
- Area strings that don't form rectangles — every named area must be a contiguous rectangle. `"a b / b a"` creates an L-shape which is invalid.
- Forgetting to match `grid-template-columns` count with the number of words in each row string.

**Debug tip:** DevTools Grid inspector shows named area overlays — each area gets its name displayed in the grid visualisation. This makes it instantly clear which cells belong to each area.

**Next:** Grid alignment — `justify-items`, `align-items`, `place-items`, and the cell-level equivalents.

## Challenge: grid_areas

Draw the page layout as a map of named areas:

1. `.page`: a grid with columns `200px 1fr` and rows `60px 1fr 40px`
2. areas: the header across the top row, nav and main in the middle row, the footer across the bottom row

The items already have their `grid-area` names.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`grid-template-areas` takes one quoted string per row, with one name per column.
---
Repeating a name across cells makes the area span them: `"header header"`.
---
`grid-template-areas: "header header" "nav main" "footer footer";`
```

```html
<div class="page" style="background:#1e293b;padding:10px;border-radius:10px;min-height:200px;gap:8px;" data-check="page">
  <div id="header" style="background:#1e1b4b;color:white;border-radius:6px;display:flex;align-items:center;padding:0 16px;font-family:system-ui;font-size:13px;" data-check="header">Header</div>
  <div id="nav" style="background:#0f172a;color:#94a3b8;border-radius:6px;display:flex;align-items:center;padding:0 16px;font-family:system-ui;font-size:13px;" data-check="nav">Nav</div>
  <div id="main" style="background:#0f172a;color:#e2e8f0;border-radius:6px;display:flex;align-items:center;padding:0 16px;font-family:system-ui;font-size:13px;" data-check="main">Main</div>
  <div id="footer" style="background:#0f172a;color:#64748b;border-radius:6px;display:flex;align-items:center;padding:0 16px;font-family:system-ui;font-size:13px;" data-check="footer">Footer</div>
</div>
```

```challenge
.page {

}

#header { grid-area: header; }
#nav    { grid-area: nav; }
#main   { grid-area: main; }
#footer { grid-area: footer; }
```

```solution
.page {
  display: grid;
  grid-template-columns: 200px 1fr;
  grid-template-rows: 60px 1fr 40px;
  grid-template-areas:
    "header header"
    "nav    main"
    "footer footer";
}

#header { grid-area: header; }
#nav    { grid-area: nav; }
#main   { grid-area: main; }
#footer { grid-area: footer; }
```

```test page
widths: 1024
props: display
```

## Challenge: stack_on_phone

The page layout from the first challenge is ready for desktops. On a phone, below `600px`, everything stacks in one column, in this order: header, main, nav, footer.

Add a media query that redraws the map. Don't touch the items' `grid-area` names.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
Inside `@media (max-width: 600px)`, give `.page` one column: `grid-template-columns: 1fr`.
---
Redraw the areas with one name per row, in the new order: `"header" "main" "nav" "footer"`.
---
The rows change too, one per area: `grid-template-rows: 60px auto auto 40px`.
```

```html
<div class="page" style="background:#1e293b;padding:10px;border-radius:10px;min-height:200px;gap:8px;" data-check="page">
  <div id="header" style="background:#1e1b4b;color:white;border-radius:6px;display:flex;align-items:center;padding:0 16px;font-family:system-ui;font-size:13px;" data-check="header">Header</div>
  <div id="nav" style="background:#0f172a;color:#94a3b8;border-radius:6px;display:flex;align-items:center;padding:0 16px;font-family:system-ui;font-size:13px;" data-check="nav">Nav</div>
  <div id="main" style="background:#0f172a;color:#e2e8f0;border-radius:6px;display:flex;align-items:center;padding:0 16px;font-family:system-ui;font-size:13px;" data-check="main">Main</div>
  <div id="footer" style="background:#0f172a;color:#64748b;border-radius:6px;display:flex;align-items:center;padding:0 16px;font-family:system-ui;font-size:13px;" data-check="footer">Footer</div>
</div>
```

```challenge
.page {
  display: grid;
  grid-template-columns: 200px 1fr;
  grid-template-rows: 60px 1fr 40px;
  grid-template-areas:
    "header header"
    "nav    main"
    "footer footer";
}

#header { grid-area: header; }
#nav    { grid-area: nav; }
#main   { grid-area: main; }
#footer { grid-area: footer; }
```

```solution
.page {
  display: grid;
  grid-template-columns: 200px 1fr;
  grid-template-rows: 60px 1fr 40px;
  grid-template-areas:
    "header header"
    "nav    main"
    "footer footer";
}

#header { grid-area: header; }
#nav    { grid-area: nav; }
#main   { grid-area: main; }
#footer { grid-area: footer; }

@media (max-width: 600px) {
  .page {
    grid-template-columns: 1fr;
    grid-template-rows: 60px auto auto 40px;
    grid-template-areas:
      "header"
      "main"
      "nav"
      "footer";
  }
}
```

```test page
widths: 375 1024
props: display
tolerance: 4
```
