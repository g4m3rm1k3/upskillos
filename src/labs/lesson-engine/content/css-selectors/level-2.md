---
series: css-selectors
level: 2
title: Structural Pseudo-classes
lang: css
---

# Structural Pseudo-classes

Structural pseudo-classes select elements based on their **position in the document tree** — first child, last child, every nth item. They let you style document structure without position-tracking classes on every element.

## :first-child and :last-child

Remove the top border from the first list item and the bottom border from the last — classic pattern for avoiding "double borders" in any list of unknown length.

```html
<ul id="nav">
  <li>Dashboard</li>
  <li>Projects</li>
  <li>Reports</li>
  <li>Settings</li>
</ul>
```

```css
body { background: #0f172a; padding: 16px; font-family: system-ui; }
#nav { list-style: none; padding: 0; background: #1e293b; border-radius: 8px; overflow: hidden; }
#nav li { padding: 12px 16px; color: #e2e8f0; border-bottom: 1px solid #334155; }
#nav li:last-child  { border-bottom: none; }
#nav li:first-child { color: #3b82f6; font-weight: 600; }
```

**CS lens:** The `An+B` formula is a linear sequence where `n` starts at 0. For `3n+1`: n=0→1, n=1→4, n=2→7. The browser computes this and matches the position.

## :nth-child() — zebra stripes and periodic patterns

`:nth-child(even)` / `:nth-child(odd)` are the classic table stripe patterns. Edit `even` to `3n` or `3n+1` to see different periodic selections.

```html
<table>
  <tr><th>Name</th><th>Status</th><th>Score</th></tr>
  <tr><td>Alice</td><td>Active</td><td>92</td></tr>
  <tr><td>Bob</td><td>Active</td><td>87</td></tr>
  <tr><td>Carol</td><td>Pending</td><td>78</td></tr>
  <tr><td>Dave</td><td>Active</td><td>95</td></tr>
  <tr><td>Eve</td><td>Inactive</td><td>61</td></tr>
</table>
```

```css
body { background: #0f172a; padding: 16px; font-family: system-ui; }
table { width: 100%; border-collapse: collapse; }
th { background: #334155; color: #94a3b8; padding: 10px 12px; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; }
td { padding: 10px 12px; color: #e2e8f0; }
tr:nth-child(even) { background: #1e293b; }
tr:nth-child(odd)  { background: #0f172a; }
```

```check
Which items of a five-item list does `li:nth-child(2n+1)` match?
- [ ] 2 and 4 :: That is `2n` (even). Try n = 0, 1, 2: `2n+1` gives 1, 3, 5.
- [x] 1, 3 and 5 :: With n = 0, 1, 2 the formula gives 1, 3 and 5: the odd items, the same as `odd`.
- [ ] Only the 3rd :: `2n+1` is a pattern for every n, not a single position.
```

## :first-of-type vs :first-child

`:first-child` matches only if the element is the *first child of its parent* — regardless of type. `:first-of-type` matches the first element of that *type* within the parent. The `<p>` here is not the first child (the `<h2>` is), but it is the first `<p>`.

```html
<article>
  <h2>Title</h2>
  <p id="lead">First paragraph — p:first-of-type matches this</p>
  <p id="body">Second paragraph — p:first-child would NOT have matched lead either</p>
  <p id="footer">Third paragraph</p>
</article>
```

```css
body { background: #0f172a; padding: 16px; font-family: system-ui; }
article { background: #1e293b; padding: 20px; border-radius: 8px; }
h2 { color: #e2e8f0; margin-bottom: 12px; }
p  { color: #94a3b8; margin: 8px 0; }
p:first-of-type { font-size: 1.1rem; font-weight: 500; color: #e2e8f0; }
p:last-of-type  { font-size: 0.85rem; color: #475569; border-top: 1px solid #334155; padding-top: 8px; }
```

**SE lens:** Structural pseudo-classes remove the need for JavaScript to add position-based classes. Before `:nth-child`, developers used JS to add `class="even"` to every other row. The pseudo-class does this in the stylesheet with zero JS.

**Common mistakes:**
- `:nth-child` counts *all* siblings, not just elements of the same type. `p:nth-child(2)` matches a `<p>` only if it is the second child of its parent — not the second `<p>`. Use `:nth-of-type(2)` to count only `<p>` elements.
- The `An+B` formula uses `n` starting at **0**, so `3n+1` gives positions 1, 4, 7 — not 1, 3, 4.
- `:first-child` is about the parent context, not the page — `li:first-child` means the first child of *its* parent, not the first `<li>` on the page.

**Debug tip:** Test in the DevTools Console: `document.querySelectorAll('li:nth-child(2n)')` — returns a NodeList of matched elements so you can verify the formula.

**Next:** Form pseudo-classes — styling inputs based on their interactive state (`:disabled`, `:checked`, `:required`, `:valid`) without JavaScript.

## Challenge: structure

Style the five-item list by position. The items have no classes or IDs.

1. the **first** item: colour `rgb(59, 130, 246)`
2. the **last** item: colour `rgb(239, 68, 68)`
3. the **even** items (2nd, 4th): background `rgb(30, 41, 59)`
4. the **third** item: bold (`700`)

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`li:first-child` and `li:last-child` pick the ends.
---
`:nth-child()` takes a number, a keyword or a formula: `li:nth-child(even)` or `li:nth-child(2n)`.
---
`li:nth-child(3) { font-weight: 700; }`
```

```html
<ul>
  <li data-check="item 1">Item 1</li>
  <li data-check="item 2">Item 2</li>
  <li data-check="item 3">Item 3</li>
  <li data-check="item 4">Item 4</li>
  <li data-check="item 5">Item 5</li>
</ul>
```

```challenge
/* Style by position */
```

```solution
li:first-child {
  color: rgb(59, 130, 246);
}

li:last-child {
  color: rgb(239, 68, 68);
}

li:nth-child(even) {
  background-color: rgb(30, 41, 59);
}

li:nth-child(3) {
  font-weight: 700;
}
```

```test page
widths: 1024
props: color background-color font-weight
```

## Challenge: lead_paragraph

The article's first paragraph is the lead and should be bigger, `1.25rem`; its last paragraph is a footnote in grey `#64748b`.

The starting CSS uses `:first-child`, and nothing happens. Find out why, then fix it so the first and last **paragraphs** are styled.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`p:first-child` matches a `<p>` only when it is the first child of its parent. Here the first child is the `<h2>`.
---
`:first-of-type` counts only elements of the same tag: `p:first-of-type` is the first paragraph, wherever it sits.
---
`p:last-of-type { color: #64748b; }`
```

```html
<article>
  <h2 data-check="heading">Why selectors matter</h2>
  <p data-check="lead">Selectors decide which elements a rule reaches.</p>
  <p data-check="body">Most bugs in stylesheets are selectors that reach too much or too little.</p>
  <p data-check="footnote">Examples use the Chrome DevTools.</p>
</article>
```

```challenge
p:first-child {
  font-size: 1.25rem;
}

p:last-child {
  color: #64748b;
}
```

```solution
p:first-of-type {
  font-size: 1.25rem;
}

p:last-of-type {
  color: #64748b;
}
```

```test page
widths: 1024
props: font-size color
```
