---
series: css-box-model
level: 4
title: Overflow
lang: css
---

# Overflow

When content is larger than its container, the browser has to decide what to do. By default it lets content spill out. The `overflow` property gives you control over this.

## The problem — content bleeds out

Set a fixed height and add too much text. The content spills over the next element. Change `overflow` from `visible` to `hidden`, `auto`, or `scroll` and see the behaviour switch.

```html
<div id="card">
  <p>This paragraph has more text than the fixed-height card can hold. By default it bleeds out and overlaps the element below.</p>
  <p>This is even more text that really drives the point home.</p>
</div>
<div id="below">I am the element below. Watch how overflow affects me.</div>
```

```css
#card  { height: 80px; overflow: visible; background: #1e293b; color: #e2e8f0; padding: 12px; font-family: system-ui; font-size: 14px; }
#below { background: #0f172a; color: #94a3b8; padding: 12px; font-family: system-ui; font-size: 14px; margin-top: 8px; }
```

**CS lens:** `overflow` is fundamentally a paint and layout decision. `hidden` creates a clipping mask at the box boundary. `auto`/`scroll` creates a scroll container — a new formatting context that manages the layout of its children independently.

## overflow: hidden — clip to the box

The content is cut at the boundary. The box stays the declared size. The element below is unaffected. Also the mechanism for clipping images to rounded corners.

```html
<div id="card">
  <img src="https://picsum.photos/300/80" style="display:block;width:100%;" />
  <div id="overlay">overflow: hidden clips the image to the rounded corners</div>
</div>
```

```css
#card    { overflow: hidden; border-radius: 12px; width: 300px; background: #1e293b; color: white; font-family: system-ui; position: relative; }
#overlay { padding: 8px 12px; font-size: 13px; background: rgba(0,0,0,0.6); }
```

```check
A box has `overflow: hidden` but no `height`. Its text is long. What gets cut off?
- [ ] Everything after the first line :: Without a height, nothing limits the box. `overflow` only acts on what goes past the box's edges.
- [x] Nothing: the box grows to fit the text :: An auto height grows with the content, so there is no overflow to hide.
- [ ] The text is hidden completely :: `overflow: hidden` never hides content that fits inside the box.
```

## overflow: auto — scroll only when needed

A scrollbar appears only when the content actually overflows. The most common value for scrollable panels.

```html
<div id="feed">
  <div class="post">Post 1 — lots of content in a scrollable feed</div>
  <div class="post">Post 2 — more content here</div>
  <div class="post">Post 3 — and more</div>
  <div class="post">Post 4 — getting long</div>
  <div class="post">Post 5 — almost there</div>
  <div class="post">Post 6 — last item</div>
</div>
```

```css
#feed  { height: 150px; overflow-y: auto; background: #0f172a; padding: 8px; }
.post  { background: #1e293b; color: #e2e8f0; font-family: system-ui; font-size: 13px; padding: 10px; margin-bottom: 6px; border-radius: 4px; }
```

## Text truncation — ellipsis

Single-line text cutoff with `…`. Three properties work together: `nowrap` prevents line breaks, `hidden` clips the text, `ellipsis` shows the `…` marker.

```html
<ul id="list">
  <li>Short title</li>
  <li>A much longer title that exceeds the width of this list item and should be truncated</li>
  <li>Medium length title here</li>
  <li>Another very long title that would otherwise break the layout of this component</li>
</ul>
```

```css
#list { width: 250px; background: #1e293b; padding: 8px; list-style: none; margin: 0; }
#list li { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #e2e8f0; font-family: system-ui; font-size: 14px; padding: 6px 8px; border-bottom: 1px solid #334155; }
```

**SE lens:** Truncation is the right pattern for table cells, card titles, and nav items where you want consistent layout regardless of content length. Always ensure the full text is accessible via a `title` attribute or expandable UI.

**Common mistakes:**
- Using `overflow: hidden` and wondering why a child's `box-shadow` is clipped — `hidden` clips everything at the border edge. Use `overflow: clip` (no formatting-context side effects) or move the shadow element outside the clipping parent.
- Setting `overflow: auto` on the wrong axis — `overflow-x: hidden; overflow-y: auto` is sometimes needed, but setting just `overflow: hidden` clips both axes.
- Forgetting all three properties for ellipsis truncation — `white-space: nowrap` is the one most often missed.

**Debug tip:** In DevTools, elements with `overflow: hidden` show a "scroll" badge in the Elements panel. If content is unexpectedly clipped, look for `overflow: hidden` anywhere in the ancestor chain.

**Next:** The `display` property — how elements participate in document flow: block, inline, inline-block, and none.

## Challenge: overflow

Handle the text that doesn't fit:

1. `#clipped`: `80px` tall, and whatever doesn't fit is cut off
2. `#scrollable`: `80px` tall, and scrolls vertically when the text doesn't fit
3. `#truncated`: `150px` wide, one line, cut off with an ellipsis (…)

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`overflow: hidden` clips; `overflow-y: auto` adds a scrollbar only when it's needed.
---
An ellipsis needs three things together: `white-space: nowrap`, `overflow: hidden` and `text-overflow: ellipsis`.
---
The ellipsis only appears when the box has a width the text can overflow: `width: 150px`.
```

```html
<div id="clipped" style="background:#f1f5f9;" data-check="clipped">
  <p>This text is longer than the box. It should be clipped at the boundary. More words so it really overflows the eighty pixels.</p>
</div>
<div id="scrollable" style="background:#f1f5f9;" data-check="scrollable">
  <p>This text is longer than the box. A scrollbar should appear so the user can scroll to read it all. More words so it really overflows.</p>
</div>
<div id="truncated" data-check="truncated">This text should be truncated with an ellipsis</div>
```

```challenge
/* Control overflow */
```

```solution
#clipped {
  height: 80px;
  overflow: hidden;
}

#scrollable {
  height: 80px;
  overflow-y: auto;
}

#truncated {
  width: 150px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
```

```test page
widths: 375 1024
props: overflow-x overflow-y text-overflow white-space
```

## Challenge: two_line_summary

Each course card shows a summary of at most two lines; longer summaries are cut after the second line with an ellipsis.

This needs a property the lesson hasn't shown: `line-clamp`. Most browsers still need it written the older way, together with two companions (see the hints).

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
The working combination in today's browsers: `display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;`.
---
It also needs `overflow: hidden`, or the lines after the second still show.
---
All of it goes on `.summary`. The card's height then fits exactly two lines.
```

```html
<div class="card" style="width:260px;padding:12px;border:1px solid #cbd5e1;" data-check="card">
  <h3 style="margin:0 0 6px;">Responsive Layout</h3>
  <p class="summary" style="margin:0;line-height:1.5;" data-check="summary">Learn how to build pages that work on every screen, from a narrow phone to a wide desktop monitor, with flexbox, grid and media queries.</p>
</div>
```

```challenge
.summary {
  /* At most two lines, then an ellipsis */
}
```

```solution
.summary {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
```

```test page
widths: 1024
props: overflow-y
```
