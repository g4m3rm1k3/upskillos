---
series: css-selectors
level: 1
title: Attribute Selectors
lang: css
---

# Attribute Selectors

Sometimes you need to select by an element's attribute — its `href`, `type`, `data-*`, `disabled` state — without adding extra classes to your markup.

## Presence selector `[attr]` — has the attribute

Square brackets target elements that have an attribute, regardless of its value. `a[href]` styles only links that go somewhere. `input[disabled]` styles only disabled inputs.

```html
<a href="https://example.com">Real link — has href, styled</a>
<a>Anchor with no href — not styled</a>
<br><br>
<input type="text" value="Enabled input">
<input type="text" value="Disabled" disabled>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; color: #e2e8f0; }
a[href]       { color: #3b82f6; font-weight: 600; }
a             { color: #64748b; }
input         { display: block; margin: 8px 0; padding: 8px; background: #1e293b; border: 1px solid #334155; color: #e2e8f0; border-radius: 4px; }
input[disabled] { opacity: 0.4; cursor: not-allowed; }
```

**CS lens:** This is equality matching — the equivalent of `if (element.hasAttribute('href'))`.

## Exact value `[attr="value"]` — precise match

Matches elements where the attribute equals exactly the string. Style different input types differently with no extra classes.

```html
<input type="text" placeholder="Text input">
<input type="email" placeholder="Email input">
<input type="submit" value="Submit button">
<br>
<a href="https://example.com" target="_blank">Opens in new tab ↗</a>
<a href="/about">Internal link</a>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; }
input { display: block; margin: 8px 0; padding: 8px 12px; border-radius: 4px; border: 1px solid #334155; background: #1e293b; color: #e2e8f0; }
input[type="email"]  { border-color: #3b82f6; }
input[type="submit"] { background: #3b82f6; color: white; cursor: pointer; border: none; font-weight: 600; }
a[target="_blank"]::after { content: " ↗"; font-size: 0.8em; opacity: 0.6; }
a { display: block; margin: 8px 0; color: #94a3b8; }
```

## Pattern matching — starts, ends, contains

Three substring matchers. Edit the href values in the HTML to see which selector picks them up.

```html
<ul>
  <li><a href="https://example.com">https link — green (starts with https)</a></li>
  <li><a href="http://legacy.com">http link — not green</a></li>
  <li><a href="/report.pdf">PDF download (ends with .pdf)</a></li>
  <li><a href="https://github.com/user/repo">GitHub link (contains github)</a></li>
</ul>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; }
ul   { list-style: none; padding: 0; }
li   { margin: 8px 0; }
a    { color: #94a3b8; text-decoration: none; }
a[href^="https"] { color: #10b981; }
a[href$=".pdf"]::after  { content: " [PDF]"; font-size: 0.75em; background: #ef4444; color: white; padding: 1px 5px; border-radius: 3px; margin-left: 4px; }
a[href*="github"] { font-weight: 700; }
```

```check
Does `a[href$=".pdf"]` match `<a href="/files/report.pdf?v=2">`?
- [ ] Yes, the address contains `.pdf` :: "Contains" is `*=`. `$=` checks the very end of the value.
- [x] No :: `$=` means "ends with", and this value ends with `?v=2`. `a[href*=".pdf"]` would match it.
- [ ] Only if the file exists :: Selectors look at the attribute's text, never at what it points to.
```

## Data attributes — state without JS class toggling

`data-*` attributes carry custom state. CSS reads them directly — no JavaScript class toggling needed to reflect state visually.

```html
<div class="job" data-status="running">▶ Build running</div>
<div class="job" data-status="passed">✓ Tests passed</div>
<div class="job" data-status="failed">✗ Deploy failed</div>
<div class="job" data-status="queued">⋯ Job queued</div>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; }
.job { padding: 10px 16px; margin: 6px 0; border-radius: 6px; font-weight: 500; background: #1e293b; color: #e2e8f0; }
[data-status="running"] { border-left: 4px solid #3b82f6; }
[data-status="passed"]  { border-left: 4px solid #10b981; color: #10b981; }
[data-status="failed"]  { border-left: 4px solid #ef4444; color: #ef4444; }
[data-status="queued"]  { border-left: 4px solid #475569; opacity: 0.6; }
```

**SE lens:** Using `data-*` + attribute selectors decouples state from styling class names. JavaScript updates `el.dataset.status = 'failed'`; CSS applies the visual. No JS class toggling needed.

**Common mistakes:**
- `[type=text]` vs `[type="text"]` — both work; quotes are optional for simple values but required if the value contains spaces or special characters.
- `a[href]` also matches `href=""` and `href="#"`. Use `a[href]:not([href=""])` for only real links.
- `[href*="github"]` is case-sensitive by default. Add `i` for case-insensitive: `[href*="github" i]`.

**Debug tip:** In DevTools Elements panel, inspect the element's attributes — the attribute name or value may differ from what you expect (e.g., `data-Status` vs `data-status`).

**Next:** Structural pseudo-classes — selecting by position in the document tree (first child, nth child) without adding position classes to the HTML.

## Challenge: attributes

Nothing on this page has a class or an ID. Style it by its attributes:

1. any `<input>` with the `disabled` attribute: opacity `0.4`
2. links whose `href` starts with `https`: colour `rgb(16, 185, 129)`
3. the element with `data-status="error"`: background `rgb(239, 68, 68)`
4. the element with `data-status="ok"`: background `rgb(16, 185, 129)`

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`[disabled]` matches an element that has the attribute at all, whatever its value: `input[disabled]`.
---
`^=` means "starts with": `a[href^="https"]`.
---
An exact value goes in quotes: `[data-status="error"]`.
```

```html
<input type="text" value="Editable" data-check="editable input">
<input type="text" value="Disabled" disabled data-check="disabled input">
<a href="https://example.com" data-check="secure link">Secure link</a>
<a href="http://example.com" data-check="plain link">Plain link</a>
<div data-status="error" data-check="error">Error</div>
<div data-status="ok" data-check="ok">OK</div>
```

```challenge
/* Style by attribute */
```

```solution
input[disabled] {
  opacity: 0.4;
}

a[href^="https"] {
  color: rgb(16, 185, 129);
}

[data-status="error"] {
  background-color: rgb(239, 68, 68);
}

[data-status="ok"] {
  background-color: rgb(16, 185, 129);
}
```

```test page
widths: 1024
props: opacity color background-color
```

## Challenge: file_links

In the downloads list, links to PDF files should be red `#b91c1c` and bold (`700`), and links that open in a new tab (`target="_blank"`) should have a dotted underline (`text-decoration-style: dotted`).

Use attribute selectors: the HTML has no classes to help.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
A PDF link is one whose `href` ends with `.pdf`: `a[href$=".pdf"]`.
---
A new-tab link has `target="_blank"`: `a[target="_blank"]`.
---
`text-decoration-style: dotted` changes the underline links already have.
```

```html
<ul>
  <li><a href="/files/report.pdf" data-check="pdf link">Annual report</a></li>
  <li><a href="/notes.html" data-check="page link">Release notes</a></li>
  <li><a href="https://example.com/guide.pdf" target="_blank" data-check="external pdf">Guide (new tab)</a></li>
  <li><a href="https://example.com" target="_blank" data-check="external link">Website (new tab)</a></li>
</ul>
```

```challenge
/* Style links by their href and target */
```

```solution
a[href$=".pdf"] {
  color: #b91c1c;
  font-weight: 700;
}

a[target="_blank"] {
  text-decoration-style: dotted;
}
```

```test page
widths: 1024
props: color font-weight text-decoration-style
```
