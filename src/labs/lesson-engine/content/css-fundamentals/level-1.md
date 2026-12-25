---
series: css-fundamentals
level: 1
title: Selectors — Type, Class & ID
lang: css
---

# Selectors — Type, Class & ID

A selector identifies which HTML elements a CSS rule applies to. The three fundamental selector types — type, class, and ID — cover the majority of everyday CSS. This lesson teaches each one, explains when to use each, and introduces the principle that selectors differ in **specificity** (which one wins when two rules conflict).

## Type Selectors

A type selector targets every element of a given HTML tag name. Here one rule sets all `<p>` elements grey, another sets all `<h2>` blue, and another sets all `<a>` purple. Edit any rule to change every element of that type at once.

```html
<h2>Section heading</h2>
<p>First paragraph — grey text, 1.6× line height.</p>
<p>Second paragraph — same rule applies to both.</p>
<a href="#">A link — purple</a>
```

```css
body { background: #0f172a; padding: 24px; }
p {
  color: #94a3b8;
  line-height: 1.6;
  font-family: system-ui;
}
h2 {
  color: #60a5fa;
  font-size: 1.5rem;
  font-family: system-ui;
}
a {
  color: #a78bfa;
  font-family: system-ui;
}
```

Type selectors are broad — they apply to **all** elements of that type. Use them for global baseline styles: the font everywhere, the default colour of links, the margin on paragraphs.

## Class Selectors

A class selector targets every element that has a given `class` attribute. Classes start with `.`. An element can have multiple classes and the same class can appear on any number of elements — this is what makes classes the primary tool for component-level styling.

```html
<p class="highlight">This paragraph is highlighted.</p>
<p>This paragraph is normal — no class, no highlight.</p>
<span class="error-text">Invalid input</span>
<p class="highlight error-text">Both classes applied at once.</p>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
p, span { color: #e2e8f0; margin: 8px 0; }
.highlight {
  background-color: #713f12;
  border-left: 4px solid #f59e0b;
  padding: 12px 16px;
  border-radius: 4px;
}
.error-text {
  color: #fca5a5;
  font-weight: bold;
}
```

## ID Selectors

An ID selector targets the single element with a given `id` attribute. IDs start with `#`. An `id` must be unique per page — only one element should ever have a given ID. Because of this, ID selectors are high-specificity but low-reusability.

```html
<header id="site-header">UpskillOS</header>
<main id="main-content">
  <p>Content here is constrained to 600px wide and centred.</p>
</main>
```

```css
body { background: #0f172a; padding: 0; font-family: system-ui; margin: 0; }
#site-header {
  background-color: #1e293b;
  color: #f1f5f9;
  padding: 24px;
  font-size: 1.25rem;
  font-weight: 700;
}
#main-content {
  max-width: 600px;
  margin: 0 auto;
  padding: 24px;
  color: #94a3b8;
}
```

**SE lens:** In modern CSS, most developers avoid ID selectors for styling (preferring classes) because IDs have very high specificity, making them hard to override later. Reserve `id` attributes for JavaScript targeting and page anchors.

## Combining Selectors

Multiple selectors can share the same declarations using a comma. All three headings get the same font-family and colour with one rule instead of three.

```html
<h1>H1 heading</h1>
<h2>H2 heading</h2>
<h3>H3 heading</h3>
<p>A paragraph — not targeted by the heading rule</p>
```

```css
body { background: #0f172a; padding: 24px; }
h1, h2, h3 {
  font-family: Georgia, serif;
  color: #c7d2fe;
}
p {
  font-family: system-ui;
  color: #94a3b8;
}
```

```check
Which selector matches `<p class="note intro">`?
- [x] `.note.intro` :: Two classes written together, with no space, mean one element that has both. This paragraph has both.
- [ ] `.note .intro` :: The space means "an `.intro` inside a `.note`": two different elements. Here both classes are on the same one.
- [ ] `.note,intro` :: The comma makes a list: `.note`, or an `<intro>` element. It matches this paragraph through `.note`, but `intro` without a dot is a tag name.
```

## Specificity Intro

When two rules target the same element and set the same property, the one with higher **specificity** wins. Here three rules compete for the same `<p>` — the ID selector wins because ID specificity outranks class, which outranks type.

```html
<p id="intro" class="note">What colour am I? — Red, because #intro wins.</p>
<p class="note">I have only class="note" — so I am blue.</p>
<p>I have no class or ID — so I am black.</p>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
p            { color: #e2e8f0; }   /* type selector — lowest */
.note        { color: #60a5fa; }   /* class selector — medium */
#intro       { color: #f87171; }   /* ID selector — highest */
```

The specificity ranking: **ID > class > type**. The full specificity system is covered in its own lesson (Level 7). For now: if a style isn't applying, a more specific rule is probably overriding it.

**CS lens:** Specificity is a sorting function the browser's CSS cascade applies before choosing which declaration to use. It computes a three-part score (a, b, c) where `a` counts IDs, `b` counts classes and attributes, and `c` counts type selectors. Higher scores beat lower scores. This is deterministic — given the same stylesheet, every browser produces the same result.

## Challenge: selector_types

Write CSS so that:

1. the `<h1>` has blue text, `#1d4ed8`
2. the element with class `card` has the background `#f0f9ff`
3. the element with id `cta` has the background `#0ea5e9`

Use a type selector for the `<h1>`, a class selector for the card and an ID selector for the button.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
A type selector is the tag name, `h1`. A class selector starts with a dot, `.card`. An ID selector starts with `#`, `#cta`.
---
Write three separate rules, one per element.
---
`h1 { color: #1d4ed8; }`, then `.card` and `#cta` each with their own `background-color`.
```

```html
<h1 data-check="heading">Welcome</h1>
<div class="card" style="padding:16px;" data-check="card">Card content</div>
<button id="cta" style="padding:12px 24px;border:none;cursor:pointer;" data-check="button">Sign Up</button>
```

```challenge
/* h1 — type selector */

/* .card — class selector */

/* #cta — ID selector */
```

```solution
h1 {
  color: #1d4ed8;
}

.card {
  background-color: #f0f9ff;
}

#cta {
  background-color: #0ea5e9;
}
```

```test page
widths: 1024
props: color background-color
```

## Challenge: active_link

In the navigation below, every link should be slate grey `#475569`. The link for the current page, the one with the class `active`, should be blue `#1d4ed8` and bold (`font-weight: 700`).

The footer link must keep the browser's default look: only links inside the navigation change.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
Reach only the navigation's links with a descendant selector: `nav a { ... }`. The footer link isn't inside `<nav>`, so it stays as it is.
---
Then style the current one: `nav a.active { ... }`. Written with no space, `a.active` means a link that has the class.
---
`nav a.active` is more specific than `nav a`, so its colour wins wherever both match.
```

```html
<nav>
  <a href="#" data-check="home link">Home</a>
  <a href="#" class="active" data-check="active link">Courses</a>
  <a href="#" data-check="about link">About</a>
</nav>
<footer><a href="#" data-check="footer link">Contact</a></footer>
```

```challenge
/* Style the navigation links here */
```

```solution
nav a {
  color: #475569;
}

nav a.active {
  color: #1d4ed8;
  font-weight: 700;
}
```

```test page
widths: 1024
props: color font-weight
```
