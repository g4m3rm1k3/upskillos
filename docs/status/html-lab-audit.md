# HTML Lab audit (2026-12-23)

The owner's brief: the HTML Lab is a good idea and a useful tool to learn and develop with, but it was built with an older model, it doesn't work in some places, and the Visual JS is harder than it should be. Find what to fix and how to make it better.

Method: use the lab in a real browser (dev server, Playwright, `.cache/html-lab-audit/`) the way a first-time learner would, then read the code behind each problem. Baseline: `npx vitest run src/labs/html-lab src/labs/visual-code` passes (334 tests), so the problems below are ones the tests don't cover.

## Findings

### F1. The HTML code shows the lab's bookkeeping, on one line
On opening, the HTML tab shows the page as one long run of text, with `data-lab-id="ex1"` on every element. The ids are how the lab links an element in the code to the one on the canvas, but a learner reads them as part of HTML, and the missing line breaks and indentation make the code the hardest part of the screen to read. For a tool meant to teach HTML, its HTML view should be the clearest thing on screen.

### F2. A toolbar of equals
Thirteen buttons across two rows (Interact, Multi-page, Import, Export, Split files, Labels, Box model, Undo, Page Settings, New, Clear, Starter Files, Load Example), all about the same weight. Nothing says what to do first; rarely used settings sit beside the main actions.

### F3. The code tabs wrap
Seven tabs (HTML, CSS, JavaScript, Tree, Toolbox, Lessons, Visual JS) in a 360 px panel wrap onto two rows, and Visual JS lands alone on the second. Tree, Toolbox and Lessons are not code, yet sit among the code tabs.

### F4. The opening example's text names a button that doesn't exist
"Hit ▶ Preview in the toolbar to see it live": the toolbar button is now called Interact.

### F5. Clear keeps the old JavaScript (and New may not be a clean slate either)
"Clear" removes the elements but leaves the example's script.js: Visual JS then showed five blocks of the old counter, modal and toast code, which still run against the learner's new page. A cleared page should be empty everywhere, or say plainly what it kept.

### F6. Adding an element nests it inside whatever is selected, even a paragraph
Toolbox → p, then Toolbox → button put the button **inside** the paragraph (`<p>Paragraph text<button>…</button></p>`), because the paragraph was still selected. A learner adding pieces one after another expects siblings. It then breaks the next step: setting the paragraph's text deletes the button. Text elements (p, h1–h6, span, a, button) should not become containers by default; add after the selection instead, and say where the new element went.

### F7. The headline Visual JS task fails
Task: "when the button is clicked, change the paragraph's text". Steps a learner takes: Event Listener → target `button` → + HTML Text → target `p` → type the words. Result: `document.querySelector("p").textContent = String(Clicked);` and, on click, `Clicked is not defined`. Causes, all in the shared block editor (`src/labs/visual-code/BlockEditor.tsx`, `ExpressionField`):
- A new HTML Text block starts as `player.label` (Get a property of `player`), a default from Visual Code Studio's game examples. Run as is, it throws.
- The field a learner types into is JavaScript, not text. To write words they must first find "Text" in a 50-item Pattern list; typing into the box under it (labelled "Code" or "Text expression") silently switches the pattern back to Custom JavaScript.
- The error is only visible as "Console (1)" in the toolbar; nothing on the page or the block says the click failed or why.

### F8. Visual JS is squeezed into the narrow code column
Palette, program and every block's fields share the 360 px left column, so a two-block program already scrolls, while the canvas beside it is mostly empty. Imported code that the converter can't turn into blocks shows as "Call" boxes full of raw code (the example's IIFEs), which is the opposite of visual.

### F9. Three ways to add behaviour, none aware of the others
Visual JS blocks, the Properties panel's "Event handlers" (Click → target → "Write it myself / Set a style property / Toggle a class"), and the JavaScript presets (shown twice: in Properties for the page and for every element). A learner can't tell which to use, and they write to the same file in different styles.

### F10. Bookkeeping ids reach the learner everywhere
Besides the HTML code (F1): the Properties selector shows `[data-lab-id="el4"]`, and the Visual JS target list offers `#el2`, `#el4`, ids the learner never gave (they are the lab's internal ids; `#el2` only works if the exported HTML carries that id). The learner's own ids and classes should be the only names shown, and the lab should offer to add an id when a script needs one.

### F11. The selection overlay hides what it selects
The tag label, move handle and delete button sit on top of the element; on a small element (a button) they cover it completely, and on the opening example they cover the heading.

### F12. Smaller things seen so far
- The empty canvas has no hint (no "Add an element from the Toolbox").
- After New, the page preview is white inside the dark lab, with no margin under the toolbar; the first element touches the edge.
- Several controls are named only by their tooltip ("Clear canvas" is the title of a button labelled "✕ Clear"), so the accessible names and the visible labels disagree.
- The lesson series cards in light theme have pale grey titles on white: hard to read.

### F13. The lab window scrolls, hiding its own toolbar
After typing in the HTML editor, the whole lab scrolled up inside its window: the main toolbar disappeared above "Load Example" and stayed hidden. The frame should never scroll; only its panes should.

### F14. Code typed by hand is rewritten under the learner
Typed into the HTML tab: `<main><h1 id="title">Shop</h1>…</main>`. The canvas followed correctly, but a moment later the editor's text was replaced with the lab's version, `data-lab-id="el1798023994724"` added to every tag. A stray `>` also appeared after `</main>` and showed on the page (this may be Monaco's tag auto-closing reacting to a paste; check by typing by hand). The CSS tab likewise starts with an empty `[data-lab-id="…"] { }` rule for every element. The rule I typed (`.note { color: red }`) did apply.

### F15. The Lessons tab
The three series in it are React Calculator (30), TypeScript Spreadsheet (23) and Video Notes (19): projects that use the lab, not HTML lessons (the guided HTML lessons are a separate lab, "HTML Lab Lessons", `src/labs/html-lessons/`, using `HtmlLabLesson.tsx`). A lesson opens as a long article in the 360 px code column (its title wraps to four lines), while the canvas keeps showing whatever was loaded before; nothing sets up the lesson's starting files.

## What works
- The canvas, Toolbox and Properties panel do what they say; elements add, select, restyle and delete.
- Typing HTML or CSS by hand updates the page (F14 is about what happens to the text afterwards).
- The live preview runs JavaScript; the Interact mode makes the page clickable.
- The test suite is solid for the pure functions (sync, reducer, table builder, lesson engine).

## Proposed order of work

Each phase ends with the same browser walkthrough as this audit (light and dark, 1440 and a resized window, keyboard), so every fix is seen working, not only tested.

**Phase 1. Make the basic loop work.** The bugs a learner hits in their first five minutes.
1. Visual JS writes text as text: a new HTML Text block (and Set Style's value) starts as a plain "Text" field whose words are quoted for you; no `player.label` default; the Code box below shows the JavaScript but editing words never turns them into code. The block editor is shared with Visual Code Studio, so this is announced and its tests re-run.
2. Adding an element puts it **after** a selected text element (p, h1–h6, span, a, button, label), and inside only containers (div, section, main…), and the status line says where it went.
3. Clear empties the page's JavaScript and CSS too (or says exactly what it kept); New starts truly blank.
4. A script error in the preview shows on the page panel in plain words, naming the file and line, not only as "Console (1)".
5. The lab frame stops scrolling (F13).

**Phase 2. The learner's code stays the learner's.** Keep `data-lab-id` inside the lab's own model and never print it: the HTML and CSS tabs, the export, the selector in Properties and the Visual JS target list show only the learner's ids, classes and tags, with a "Give it an id" button where a script needs one. Format generated HTML with line breaks and indentation, and stop rewriting text the learner typed.

**Phase 3. Visual JS that is easier than typing.** Give it room: open it wide beside the page preview instead of in the 360 px column. Read as sentences: "When [button #go] is clicked → set the text of [p.note] to [Ordered!]". One way to add behaviour: the Properties panel's "Event handlers" becomes "Add behaviour to this element", which opens Visual JS with the block already aimed at it; the presets insert blocks, not opaque code. Show the generated JavaScript beside the blocks, with the line for the selected block highlighted, so the blocks teach the code.

**Phase 4. Layout and polish.** Group the toolbar (main actions prominent; Multi-page, Split files, Page Settings, Labels, Box model in a View or Page menu). Split the left tabs into Code (HTML, CSS, JavaScript, Visual JS) and Build (Toolbox, Tree), with Lessons in a wider reading pane. A selection overlay that sits outside the element. An empty-page hint. Light-theme contrast. Fix the opening example's "▶ Preview" text.

**Phase 5. Lessons (owner's call).** Decide whether the React, TypeScript and Video Notes series stay in this lab's Lessons tab, and make a lesson load its starting files when it opens.

Phases 1 and 2 are bug fixes with clear right answers. Phase 3 is a redesign of the Visual JS panel and needs the owner's eye on a first version before it spreads.

## Progress

Owner, 2026-12-23: go ahead with all phases; keep the three ways to add behaviour (Visual JS, Properties event handlers, presets) but make them align; more beginner-friendly examples; must still look beautiful; push to main after each verified piece (they test later); then do the same for CodeLens.

- [x] Phase 1: basic loop (new elements go beside the selection, Clear empties CSS and JS, runnable block defaults, plain-words errors over the preview, live preview on, window no longer scrolls the toolbar away)
- [x] Phase 2: learner's code stays clean (no data-lab-id in HTML, CSS, export, Properties or scripts; styled elements get readable ids like `heading-1`; HTML is indented and read back without being rewritten; Properties styles are `#id` rules so media queries and hover work in the preview)
- [x] Phase 3: Visual JS easier than typing, three ways aligned (Properties "Add behaviour" and the presets build Visual JS blocks and let the block generator write the code, so all three give the same code and open as blocks; Visual JS gets a wide pane with blocks read as sentences and the code beside them, selected block highlighted; one "Add a step inside" menu; presets switch classes with their CSS added; opening example rebuilt the same way and loads its CSS; side-panel dividers no longer stick when released over the preview, and work from the keyboard)
- [x] Phase 4: layout, polish, beginner examples (toolbar is one row: Interact and Undo, then New / Examples / Starters, then File and View menus that work from the keyboard; left tabs in two groups, Code and Build; the selection bar sits above or below the element instead of on it; an empty page says how to start; light-theme badge and lessons list use theme colours; three beginner examples (Your First Page, Say Hello, Light Switch) open the gallery; "▶ Preview" wording fixed in the example, gallery and 130 lesson mentions)
- [x] Phase 5: lessons (the Lessons tab opens in the wide pane. The three series are projects that start from a blank page (New), so there are no starting files to load; whether they stay in this lab is still the owner's call)
- [x] CodeLens audit and improvements (see codelens-audit.md)
