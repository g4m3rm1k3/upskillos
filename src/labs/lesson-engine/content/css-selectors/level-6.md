---
series: css-selectors
level: 6
title: Pseudo-elements
lang: css
---

# Pseudo-elements

Pseudo-elements let you style **parts** of an element or **insert content** that does not exist in the HTML. They use double-colon syntax (`::`) to distinguish them from pseudo-classes (`:`).

## ::before and ::after — generated content

`::before` inserts content before an element's content, `::after` inserts it after. They require a `content` property. Edit the `content` value or change the colour to see the insertion.

```html
<ul id="features">
  <li>Unlimited projects</li>
  <li>Priority support</li>
  <li>Custom domain</li>
  <li>API access</li>
</ul>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; }
#features { list-style: none; padding: 0; }
#features li { padding: 10px 0; color: #e2e8f0; border-bottom: 1px solid #1e293b; }
#features li::before { content: "✓ "; color: #10b981; font-weight: 700; }
```

**CS lens:** `::before` and `::after` create virtual DOM nodes in the browser's rendering tree that don't exist in the HTML source. They have no impact on accessibility — screen readers typically ignore generated content — so never put meaningful text in them.

## Decorative patterns with ::before / ::after

Section dividers, quote marks, and badge decorations — all with no extra HTML. Edit the `content` property to change what is inserted.

```html
<blockquote id="quote">
  The best way to predict the future is to invent it.
  <cite>— Alan Kay</cite>
</blockquote>
<div class="section-divider">OR</div>
<span class="badge">Pro</span>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; color: #e2e8f0; }
#quote { background: #1e293b; padding: 20px 20px 20px 32px; border-radius: 8px; color: #e2e8f0; font-style: italic; margin: 0 0 16px; position: relative; }
#quote::before { content: "\201C"; position: absolute; left: 8px; top: 8px; font-size: 3rem; color: #334155; line-height: 1; font-style: normal; }
cite { display: block; font-size: 12px; color: #64748b; margin-top: 8px; font-style: normal; }
.section-divider { display: flex; align-items: center; gap: 12px; color: #475569; font-size: 13px; margin: 16px 0; }
.section-divider::before, .section-divider::after { content: ""; flex: 1; height: 1px; background: #334155; }
.badge { display: inline-block; padding: 2px 10px; border-radius: 9999px; background: #3b82f6; color: white; font-size: 12px; font-weight: 600; }
.badge::before { content: "★ "; color: #fbbf24; }
```

## ::first-line and ::first-letter

Style just the first rendered line or the very first character — without wrapping them in spans.

```html
<article>
  <p id="article-text">The history of computing begins with mechanical calculation devices. Modern computers process billions of operations per second, enabling everything from smartphones to spacecraft. This paragraph demonstrates ::first-line and ::first-letter styling without any extra HTML markup.</p>
</article>
```

```css
body { background: #0f172a; font-family: Georgia, serif; padding: 24px; }
article { background: #1e293b; padding: 24px; border-radius: 8px; max-width: 500px; }
#article-text { color: #94a3b8; line-height: 1.7; margin: 0; }
#article-text::first-letter { font-size: 3.5rem; float: left; line-height: 1; margin: 0 8px -4px 0; color: #3b82f6; font-weight: 700; }
#article-text::first-line { color: #e2e8f0; font-weight: 500; }
```

```check
You write `img::before { content: "Photo"; }`. What appears?
- [ ] "Photo" before the image :: `::before` goes inside the element, before its content, and an `<img>` has no content box to put it in.
- [x] Nothing :: An `<img>` is a replaced element: the image replaces its content, so `::before` and `::after` aren't drawn.
- [ ] "Photo" in place of the image :: Generated content never replaces the element itself.
```

## ::placeholder and ::selection

Customise placeholder text and the colour users see when they highlight text.

```html
<input type="text" placeholder="Search anything...">
<input type="email" placeholder="your@email.com">
<p id="selectable">Try selecting this text — it will highlight with a custom colour instead of the default blue.</p>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; }
input { display: block; width: 100%; margin: 8px 0; padding: 10px 12px; border-radius: 6px; border: 1px solid #334155; background: #1e293b; color: #e2e8f0; box-sizing: border-box; }
input::placeholder { color: #475569; font-style: italic; }
#selectable { color: #e2e8f0; background: #1e293b; padding: 12px; border-radius: 6px; margin-top: 12px; }
::selection { background: #6366f1; color: white; }
```

**SE lens:** Pseudo-elements are a browser performance feature: generated content is managed by the rendering engine with no real DOM nodes, no layout recalculation on insertion, and no JavaScript cost.

**Common mistakes:**
- Forgetting `content: ""` on `::before` or `::after` — without it (even an empty string), the pseudo-element does not render at all.
- Using single colons (`:before`, `:after`) — legacy CSS2 syntax; use `::` to distinguish pseudo-elements from pseudo-classes.
- Putting meaningful text in `::before`/`::after` — screen readers may not read generated content. Use it only for decoration.

**Debug tip:** In DevTools Elements panel, expand any element with `::before` or `::after` — the pseudo-element appears as a child node you can select and inspect.

**Next:** Cascade layers — `@layer` — named, explicitly ordered buckets for CSS rules that end specificity battles permanently.

## Challenge: pseudo-elements

Style the badge and the search box with pseudo-elements:

1. `.badge`: colour `rgb(251, 191, 36)`, bold (`700`)
2. before the badge's text, insert a star and a space, `"★ "`, with `::before`
3. the input's placeholder text: colour `rgb(71, 85, 105)`, italic

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`::before` needs a `content` property, or nothing is drawn: `.badge::before { content: "★ "; }`.
---
The placeholder has its own pseudo-element: `input::placeholder { ... }`.
---
The star inherits the badge's colour and weight, so it needs nothing else.
```

```html
<span class="badge" data-check="badge">Pro</span>
<input type="text" placeholder="Search..." data-check="search">
```

```challenge
/* Use pseudo-elements */
```

```solution
.badge {
  color: rgb(251, 191, 36);
  font-weight: 700;
}

.badge::before {
  content: "★ ";
}

input::placeholder {
  color: rgb(71, 85, 105);
  font-style: italic;
}
```

```test page
widths: 1024
props: color font-weight content::before color::placeholder font-style::placeholder
```

## Challenge: required_marker

Labels of required fields have the class `required`. After their text, add a red asterisk with a space before it, `" *"`, in `#dc2626`, without touching the HTML.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
Text after an element's content is `::after`: `.required::after { content: " *"; }`.
---
The generated text can have its own colour: `color: #dc2626` inside the same rule.
---
The other label has no class, so it gets no asterisk.
```

```html
<label class="required" data-check="email label">Email</label>
<label data-check="nickname label">Nickname</label>
```

```challenge
label {
  display: block;
}
```

```solution
label {
  display: block;
}

.required::after {
  content: " *";
  color: #dc2626;
}
```

```test page
widths: 1024
props: content::after color::after
```
