---
series: css-selectors
level: 3
title: Form Pseudo-classes
lang: css
---

# Form Pseudo-classes

Forms have a rich set of states — checked, disabled, required, valid, invalid. CSS has pseudo-classes for all of them, letting you style form controls based on their actual state with no JavaScript required.

## :disabled and :enabled

Disabled inputs look visually distinct. Click the "Enable" button (JS) or just remove `disabled` from the HTML to see the styles switch.

```html
<form>
  <label>Name (enabled)</label>
  <input type="text" placeholder="Enter name" id="name-input">
  <label>Email (disabled)</label>
  <input type="email" value="locked@example.com" disabled id="email-input">
  <button type="button" id="btn-enabled">Enabled button</button>
  <button type="button" disabled>Disabled button</button>
</form>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; color: #e2e8f0; }
label { display: block; font-size: 12px; color: #94a3b8; margin: 10px 0 4px; }
input, button { display: block; width: 100%; padding: 10px 12px; border-radius: 6px; border: 1px solid #334155; background: #1e293b; color: #e2e8f0; font-size: 14px; margin-bottom: 4px; box-sizing: border-box; }
input:disabled { opacity: 0.4; cursor: not-allowed; background: #0f172a; }
button { cursor: pointer; background: #3b82f6; color: white; border: none; font-weight: 600; }
button:disabled { opacity: 0.4; cursor: not-allowed; background: #334155; }
```

**CS lens:** Focus is a browser-managed property — part of the DOM accessibility tree. `:focus` is a pseudo-class because it reflects runtime state, not document structure. The same applies to `:checked`, `:disabled`, and `:valid`.

## :required and :optional — visual priority

Required fields get an amber left accent; optional fields get a subtle grey one. No JavaScript, no class toggling.

```html
<form>
  <label>Full Name <span style="color:#f59e0b;">*</span></label>
  <input type="text" required placeholder="Required">
  <label>Company <span style="color:#475569;">(optional)</span></label>
  <input type="text" placeholder="Optional">
  <label>Email <span style="color:#f59e0b;">*</span></label>
  <input type="email" required placeholder="Required">
</form>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; color: #e2e8f0; }
label { display: block; font-size: 12px; color: #94a3b8; margin: 10px 0 4px; }
input { display: block; width: 100%; padding: 10px 12px; border-radius: 6px; border: 1px solid #334155; background: #1e293b; color: #e2e8f0; font-size: 14px; box-sizing: border-box; margin-bottom: 2px; }
input:required { border-left: 3px solid #f59e0b; }
input:optional { border-left: 3px solid #334155; }
```

## :valid and :invalid — live validation feedback

Type in the email field. The border turns green when the format is valid and red when it is not. No JavaScript event listeners.

```html
<form>
  <label>Email address</label>
  <input type="email" id="email" placeholder="you@example.com">
  <label>Username (min 3 chars)</label>
  <input type="text" id="user" minlength="3" placeholder="At least 3 characters">
  <label>Age (18-99)</label>
  <input type="number" id="age" min="18" max="99" placeholder="18 to 99">
</form>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; color: #e2e8f0; }
label { display: block; font-size: 12px; color: #94a3b8; margin: 10px 0 4px; }
input { display: block; width: 100%; padding: 10px 12px; border-radius: 6px; border: 2px solid #334155; background: #1e293b; color: #e2e8f0; font-size: 14px; box-sizing: border-box; transition: border-color 0.2s; }
input:not(:placeholder-shown):valid   { border-color: #10b981; }
input:not(:placeholder-shown):invalid { border-color: #ef4444; }
```

```check
An empty `<input type="email">` without `required`: which does it match?
- [ ] `:invalid`, because it is empty :: An empty field is only invalid when it is required.
- [x] `:valid` :: Nothing is required and there is no bad value, so it is valid. That is why styling `:valid` green paints untouched optional fields green.
- [ ] Neither, until something is typed :: Validity is always worked out, from the first moment, typed or not.
```

## :checked — pure CSS toggle patterns

When the checkbox is checked, the adjacent label changes style. No JavaScript. Click the checkbox to see it change.

```html
<ul style="list-style:none;padding:0;">
  <li><input type="checkbox" id="t1"> <label for="t1">Buy groceries</label></li>
  <li><input type="checkbox" id="t2" checked> <label for="t2">Write tests</label></li>
  <li><input type="checkbox" id="t3"> <label for="t3">Deploy to prod</label></li>
</ul>
```

```css
body { background: #0f172a; font-family: system-ui; padding: 16px; }
li { padding: 8px 0; display: flex; align-items: center; gap: 10px; }
label { color: #e2e8f0; cursor: pointer; font-size: 15px; }
input[type="checkbox"]:checked + label { color: #10b981; text-decoration: line-through; opacity: 0.7; }
input[type="checkbox"] { accent-color: #10b981; width: 16px; height: 16px; cursor: pointer; }
```

**SE lens:** These pseudo-classes let you give users visual feedback about form state without writing any validation JavaScript. The browser computes validity; CSS responds to it.

**Common mistakes:**
- Removing `outline: none` on `:focus` without providing a visible alternative — this breaks keyboard navigation. Always replace with a custom focus style.
- `:valid` matches empty unrequired inputs immediately on page load. Combine with `:not(:placeholder-shown)` to only style fields the user has interacted with.
- `:disabled` only works on actual form elements (`input`, `button`, `select`, etc.) — not on `<div>` or `<span>`.

**Debug tip:** DevTools Elements panel shows pseudo-class states under `:hov` (Force element state). Toggle `:disabled`, `:checked`, `:focus` to preview styles without interacting with the element.

**Next:** `:not()`, `:is()`, `:where()` — functional pseudo-classes for negation and grouping that eliminate repetitive selector lists.

## Challenge: form states

Style the form with form pseudo-classes, so the styles follow the state of each control:

1. a disabled input: opacity `0.4` and the `not-allowed` cursor
2. a required input: a left border `3px solid rgb(245, 158, 11)`
3. the label right after a **checked** checkbox: colour `rgb(16, 185, 129)` and weight `600`

The grader also unticks the checkbox, and the label must go back to normal.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`:disabled` and `:required` match inputs in those states: `input:disabled { ... }`.
---
A label after a checkbox is reached with `+`: `input:checked + label`.
---
Because it is a state, not an attribute, the style goes away by itself when the box is unticked.
```

```html
<input type="text" value="Disabled" disabled data-check="disabled input">
<input type="text" placeholder="Required field" required data-check="required input">
<input type="checkbox" checked data-check="checkbox">
<label data-check="label">Task complete</label>
```

```challenge
/* Use form pseudo-classes */
```

```solution
input:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

input:required {
  border-left: 3px solid rgb(245, 158, 11);
}

input:checked + label {
  color: rgb(16, 185, 129);
  font-weight: 600;
}
```

```test page
widths: 1024
props: opacity cursor border-left-width border-left-color color font-weight
click: checkbox
```

## Challenge: live_validation

Each email field gets a `2px` border. Once something has been typed into it, the border should be green `#16a34a` for a valid address and red `#dc2626` for an invalid one. An empty field keeps the grey border.

Every field has a placeholder, so "nothing typed" is the same as "the placeholder is showing".

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`input:invalid` turns red, but an empty optional email field is `:valid`, and would turn green before anyone types.
---
`:placeholder-shown` matches while the field is empty. `:not(:placeholder-shown)` means "something has been typed".
---
`input:not(:placeholder-shown):invalid { border-color: #dc2626; }` and the same with `:valid` for green.
```

```html
<input type="email" placeholder="you@example.com" data-check="empty field">
<input type="email" placeholder="you@example.com" value="ada@example.com" data-check="valid field">
<input type="email" placeholder="you@example.com" value="not-an-email" data-check="invalid field">
```

```challenge
input {
  border: 2px solid #cbd5e1;
  padding: 6px;
  display: block;
  margin: 8px 0;
}
```

```solution
input {
  border: 2px solid #cbd5e1;
  padding: 6px;
  display: block;
  margin: 8px 0;
}

input:not(:placeholder-shown):valid {
  border-color: #16a34a;
}

input:not(:placeholder-shown):invalid {
  border-color: #dc2626;
}
```

```test page
widths: 1024
props: border-top-color border-top-width
```
