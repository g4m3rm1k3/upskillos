---
series: css-selectors
level: 0
title: Combinators
lang: css
---

# Combinators

CSS lets you describe **relationships** between elements. Combinators are the characters between selectors that describe those relationships: descendant (space), child (`>`), adjacent sibling (`+`), and general sibling (`~`).

## Descendant combinator — any depth

A space between selectors targets any matching descendant at any nesting depth. Every `<a>` anywhere inside `<nav>` turns blue — even the one nested inside a `<li>`.

```html
<nav>
  <a href="#">Top-level link</a>
  <ul>
    <li><a href="#">Nested link — still matched</a></li>
    <li><a href="#">Also matched</a></li>
  </ul>
</nav>
<a href="#">Link OUTSIDE nav — not matched</a>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; }
nav a { color: #3b82f6; text-decoration: none; font-weight: 600; }
a { color: #94a3b8; }
nav, ul { background: #1e293b; padding: 12px; border-radius: 6px; margin-bottom: 8px; }
```

**CS lens:** This is a tree query. The first selector anchors a subtree root; the second matches any node in that subtree. Depth does not matter — only ancestry does.

## Child combinator `>` — direct children only

`>` matches only **direct** children. The nested `<li>` inside the inner `<ul>` is not a direct child of the outer `<ul>` so it is NOT styled. Change `ul > li` to `ul li` (descendant) and watch both levels get styled.

```html
<ul id="outer">
  <li>Direct child — styled</li>
  <li>Direct child — styled
    <ul id="inner">
      <li>Nested child — NOT styled with ul > li</li>
    </ul>
  </li>
</ul>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 12px; color: #e2e8f0; }
ul > li { background: #1e293b; padding: 8px 12px; margin: 4px 0; border-left: 3px solid #3b82f6; list-style: none; }
ul { background: #0f172a; padding: 8px; }
```

## Adjacent sibling `+` — immediately after

`+` matches the element immediately following. The `<p>` right after `<h2>` gets the lead-paragraph style; the second `<p>` does not.

```html
<h2>Article Title</h2>
<p id="lead">Lead paragraph — matched by h2 + p (larger, lighter)</p>
<p id="body">Body paragraph — NOT matched, not immediately after h2</p>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; }
h2   { color: #e2e8f0; margin-bottom: 8px; }
h2 + p { font-size: 1.15rem; color: #94a3b8; margin-top: 0; }
p    { color: #64748b; font-size: 0.95rem; }
```

```check
Here are three siblings in this order: `<h2>`, `<img>`, `<p>`. Which element does `h2 + p` match?
- [ ] The paragraph :: `+` means the very next sibling, and the element right after the `<h2>` is the `<img>`.
- [x] None of them :: The sibling right after the `<h2>` is an `<img>`, not a `<p>`, so nothing matches. `h2 ~ p` would match the paragraph.
- [ ] The image :: The selector ends in `p`, so it can only ever match a paragraph.
```

## General sibling `~` — all subsequent siblings

`~` matches all siblings that come after. When `#active` is in the list, every `<li>` after it gets dimmed. Change `.active ~ li` to `.active + li` and only the one immediately after gets dimmed.

```html
<ul>
  <li>Item 1</li>
  <li>Item 2</li>
  <li class="active">Active item</li>
  <li>Item 4 — dimmed</li>
  <li>Item 5 — dimmed</li>
  <li>Item 6 — dimmed</li>
</ul>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 12px; }
li { list-style: none; padding: 8px 12px; color: #e2e8f0; background: #1e293b; margin: 2px 0; }
.active { background: #3b82f6; font-weight: 600; }
.active ~ li { opacity: 0.4; }
```

**SE lens:** Combinators express document structure in CSS, reducing the need for extra utility classes. Instead of adding `.nav-link` to every anchor inside a nav, write `nav a {}` and let structure do the work.

**Common mistakes:**
- Using `>` when you mean a descendant — `nav > a` only matches anchors that are *direct* children of the nav, missing anchors inside `<li>` wrappers.
- Confusing `+` (only the immediately next sibling) with `~` (all subsequent siblings).
- Forgetting that `~` only works forward — CSS cannot select elements before the reference element.

**Debug tip:** In Chrome DevTools Console, test your selector: `document.querySelectorAll('nav a')` — this shows exactly which elements match before writing any CSS.

**Next:** Attribute selectors — selecting by an element's `href`, `type`, `data-*`, or any other HTML attribute, without adding classes.

## Challenge: combinators

Style the card using combinators. The only class on the page is `.card`, and nothing has an ID, so the relationships between elements are all you have to work with.

1. every `<a>` anywhere inside `.card`: colour `rgb(59, 130, 246)`
2. every `<p>` that is a **direct child** of `.card`: font size `0.9rem`
3. the `<p>` **immediately after** the `<h2>`: colour `rgb(100, 116, 139)`
4. the `<li>` elements directly inside the card's `<ul>`: no bullet (`list-style: none`)

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
A space means "anywhere inside": `.card a`. `>` means "a direct child": `.card > p`.
---
`+` means "the very next sibling": `h2 + p` matches only the paragraph that comes right after the heading.
---
`.card ul > li { list-style: none; }`
```

```html
<div class="card">
  <h2 data-check="title">Card Title</h2>
  <p data-check="subtitle">Subtitle paragraph</p>
  <ul>
    <li data-check="item 1"><a href="#" data-check="link 1">Link One</a></li>
    <li data-check="item 2"><a href="#" data-check="link 2">Link Two</a></li>
  </ul>
  <p data-check="footer">Footer text</p>
</div>
```

```challenge
/* Use combinators: .card is the only class */
```

```solution
.card a {
  color: rgb(59, 130, 246);
}

.card > p {
  font-size: 0.9rem;
}

h2 + p {
  color: rgb(100, 116, 139);
}

.card ul > li {
  list-style: none;
}
```

```test page
widths: 1024
props: color font-size list-style-type
```

## Challenge: after_the_heading

In this notes section, every paragraph that comes **after** the `<h3>`, at the same level, should be indented and quieter: colour `#475569` and a left margin of `16px`.

The introduction before the heading and the paragraph nested inside the `<div>` must stay as they are.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`h3 + p` would match only the first paragraph after the heading. The task wants all of them.
---
`~` is the general sibling combinator: `h3 ~ p` matches every later `<p>` with the same parent.
---
The nested paragraph isn't a sibling of the `<h3>` (its parent is the `<div>`), so `h3 ~ p` leaves it alone.
```

```html
<section>
  <p data-check="intro">Introduction, before the heading.</p>
  <h3 data-check="heading">Notes</h3>
  <p data-check="note 1">First note.</p>
  <div><p data-check="nested">Inside a box.</p></div>
  <p data-check="note 2">Second note.</p>
</section>
```

```challenge
/* Indent every paragraph after the h3 */
```

```solution
h3 ~ p {
  color: #475569;
  margin-left: 16px;
}
```

```test page
widths: 1024
props: color
```
