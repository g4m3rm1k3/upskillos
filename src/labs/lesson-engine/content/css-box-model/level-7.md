---
series: css-box-model
level: 7
title: Stacking Contexts & z-index
lang: css
---

# Stacking Contexts & z-index

When elements overlap on screen, the browser needs rules to decide which one appears on top. `z-index` controls the stacking order — but it only works within a **stacking context**, which is where most z-index bugs come from.

## z-index controls paint order

Higher z-index paints on top. But z-index only works on positioned elements. Change the z-index values on `#a`, `#b`, `#c` and watch the stack order change.

```html
<div id="stage">
  <div id="a">A — z-index: 1</div>
  <div id="b">B — z-index: 3 (on top)</div>
  <div id="c">C — z-index: 2</div>
</div>
```

```css
#stage { position: relative; height: 120px; background: #0f172a; }
#a { position: absolute; top: 10px; left: 10px; width: 160px; height: 80px; background: #3b82f6; color: white; z-index: 1; display: flex; align-items: center; justify-content: center; font-family: system-ui; border-radius: 6px; }
#b { position: absolute; top: 30px; left: 80px; width: 160px; height: 80px; background: #6366f1; color: white; z-index: 3; display: flex; align-items: center; justify-content: center; font-family: system-ui; border-radius: 6px; }
#c { position: absolute; top: 50px; left: 150px; width: 160px; height: 80px; background: #ec4899; color: white; z-index: 2; display: flex; align-items: center; justify-content: center; font-family: system-ui; border-radius: 6px; }
```

**CS lens:** Stacking contexts form a tree that mirrors the DOM hierarchy. A child's `z-index: 9999` means "9999 within my parent context." It cannot escape its parent context.

## The z-index 9999 trap — why it still loses

The classic bug. `#dropdown` is inside `#header` which has its own stacking context. The dropdown's z-index is compared within that context, not against `#modal`. Change `#header`'s `z-index` to `20` and watch the dropdown win.

```html
<div id="header">
  Header
  <div id="dropdown">Dropdown — z-index: 9999 but trapped inside header</div>
</div>
<div id="modal">Modal — z-index: 10 but wins because it's outside header's context</div>
```

```css
#header   { position: relative; z-index: 5; background: #1e293b; color: #e2e8f0; font-family: system-ui; padding: 12px; height: 40px; }
#dropdown { position: absolute; top: 40px; left: 8px; z-index: 9999; background: #334155; color: #e2e8f0; padding: 8px 16px; border-radius: 4px; font-size: 13px; width: 200px; }
#modal    { position: relative; z-index: 10; background: #6366f1; color: white; font-family: system-ui; padding: 16px; margin-top: 48px; border-radius: 8px; }
```

```check
`.content { position: relative; z-index: 1 }` holds a popup with `z-index: 9999`. A header beside it has `position: relative; z-index: 2`. Which is on top where they overlap?
- [ ] The popup, 9999 is bigger :: The popup's 9999 only counts inside `.content`. Outside, `.content` competes as a whole, with 1.
- [x] The header :: `.content` forms a stacking context with z-index 1, and everything inside it paints below the header's 2.
- [ ] Whichever comes later in the HTML :: Source order only decides between equal z-index values in the same context.
```

## What creates a stacking context

Many properties trigger a new stacking context. `opacity < 1` is the most surprising one — it silently traps all descendants. Remove `opacity: 0.99` from `#parent` to see `#child` rise above `#outside`.

```html
<div id="container">
  <div id="parent">
    Parent (opacity creates a stacking context)
    <div id="child">z-index: 100 — trapped by parent's stacking context</div>
  </div>
  <div id="outside">z-index: 50 — outside parent, in root context</div>
</div>
```

```css
#container { position: relative; height: 120px; background: #0f172a; padding: 8px; font-family: system-ui; }
#parent    { position: relative; z-index: 1; opacity: 0.99; /* remove this to free #child */ background: #1e293b; color: #e2e8f0; padding: 12px; width: 200px; font-size: 13px; }
#child     { position: relative; z-index: 100; background: #3b82f6; color: white; padding: 6px; margin-top: 4px; font-size: 12px; }
#outside   { position: absolute; top: 20px; left: 180px; z-index: 50; background: #ec4899; color: white; padding: 12px; border-radius: 6px; font-size: 13px; }
```

## isolation: isolate — scope without side effects

Creates a stacking context with no visual effect. Use it to contain a component's z-index values so they don't interact with the rest of the page.

```html
<div id="card-a">
  Card A (isolated — internal z-index stays inside)
  <div id="tooltip-a">Tooltip z-index: 100</div>
</div>
<div id="card-b">
  Card B — z-index: 2, beats card-a's context
</div>
```

```css
#card-a    { isolation: isolate; position: relative; background: #1e293b; color: #e2e8f0; padding: 20px; font-family: system-ui; margin-bottom: 4px; z-index: 1; }
#tooltip-a { position: absolute; top: 0; right: 0; background: #6366f1; color: white; padding: 4px 8px; font-size: 12px; z-index: 100; border-radius: 4px; }
#card-b    { position: relative; z-index: 2; background: #0f172a; color: #94a3b8; padding: 20px; font-family: system-ui; font-size: 13px; }
```

**SE lens:** The practical rule: always use the lowest z-index that solves the problem. High values (`9999`, `99999`) are a sign of fighting the stacking model. Audit stacking contexts first, then choose a minimal z-index.

**Common mistakes:**
- Setting `z-index` on a non-positioned element (`position: static`) — it has no effect. Position must be `relative`, `absolute`, `fixed`, or `sticky`.
- Setting `opacity < 1` on a parent and then wondering why the child's z-index can't beat a sibling — `opacity < 1` silently creates a stacking context.
- Using high z-index values across all components with no system — use a named scale: `--z-dropdown: 100; --z-modal: 200; --z-toast: 300`.

**Debug tip:** Chrome DevTools has a "3D View" in the Layers panel that visualises stacking contexts as literal 3D layers. Open DevTools → More Tools → Layers to see which elements create contexts and in what order.

**Next series:** CSS Layout — normal flow, positioning (relative/absolute/fixed/sticky), and how elements decide where to place themselves on the page.

## Challenge: stacking

Position the card and its tooltip and set their stacking order:

1. `#card`: `position: relative` with `z-index: 1`
2. `#tooltip`: `position: absolute` with `z-index: 10`, background `rgb(15, 23, 42)`, white text

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`z-index` only works on positioned elements (and flex or grid children), which is why both get a `position`.
---
`position: absolute` takes the tooltip out of the flow: it no longer pushes anything and shrinks to fit its text.
---
`#tooltip { position: absolute; z-index: 10; background-color: rgb(15, 23, 42); color: white; }`
```

```html
<div id="card" style="width:200px;height:100px;background:#1e293b;color:#e2e8f0;" data-check="card">
  Card
  <div id="tooltip" data-check="tooltip">Tooltip</div>
</div>
```

```challenge
/* Make tooltip appear on top */
```

```solution
#card {
  position: relative;
  z-index: 1;
}

#tooltip {
  position: absolute;
  z-index: 10;
  background-color: rgb(15, 23, 42);
  color: white;
}
```

```test page
widths: 1024
props: position z-index background-color color
```

## Challenge: popup_under_header

The popup should show over the header, but the header covers it, even though the popup has `z-index: 9999`. The grader clicks at the popup's centre and checks what is hit there.

Find out why, and fix it by changing the `.content` rule only.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`position: relative` with a `z-index` makes `.content` a stacking context. Everything inside it is stacked as one layer, at `.content`'s z-index of 1.
---
The header has z-index 2, so it covers the whole of `.content`, popup included, whatever the popup's own number.
---
Remove `z-index: 1` from `.content`. It is then no stacking context, and the popup's 9999 competes with the header directly.
```

```html
<header style="position:relative;z-index:2;height:60px;background:#1e293b;color:white;padding:8px;" data-check="header">Site header</header>
<main class="content">
  <div class="popup" data-check="popup">New message from Ada</div>
  <p>Page content.</p>
</main>
```

```challenge
.content {
  position: relative;
  z-index: 1;
}

.popup {
  position: absolute;
  top: -40px;
  left: 40px;
  z-index: 9999;
  background: white;
  border: 1px solid #cbd5e1;
  padding: 12px;
}
```

```solution
.content {
  position: relative;
}

.popup {
  position: absolute;
  top: -40px;
  left: 40px;
  z-index: 9999;
  background: white;
  border: 1px solid #cbd5e1;
  padding: 12px;
}
```

```test page
widths: 1024
props: on-top
```
