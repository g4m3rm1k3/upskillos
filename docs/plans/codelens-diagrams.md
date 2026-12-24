# CodeLens diagrams and guided stepping

## Handoff

Start here, read AGENTS.md, then check the implementation log at the end against the working tree. Keep existing user changes. No commit, push or deployment is required. The aim is to let a learner load their own code or any built-in example, see the logic, predict what will happen, then follow the same run forwards and backwards in the editor and diagrams. Keep the existing workspace usable and preserve saved layouts.

## Architecture and contracts

- The route is `#/codelens`. See `src/labs/codelens/CodeLensPage.tsx` for handoff and return to lesson. The files below live in `src/labs/codelens/codelens/`.
- `CodeLens.tsx` owns execution, the zero-based event index, playback, breakpoints and the editor. Reuse these. Do not start another interpreter, evaluate expressions in the UI or advance the timeline when switching views.
- Read `types.ts`, `traceOutcomes.ts`, `tracePresentation.ts`, `renderer/heapSnapshot.ts` and `interpreter/`. A recorded event may lack a line, name or stack. Key locations by file and line, and use the matching source as it ran. Account for TS remapping and project files. Do not infer that a missing event means false. A stopped, limited or failed run is not a normal exit.
- Separate possible control flow from recorded execution. Parse source for unvisited branches where supported. A trace alone only proves the path it observed. Label that mode and explain missing information. Keep future values, answers and outcomes hidden on rewind. Repeated visits and recursive calls need distinct positions. Reuse existing language and theme support.
- Keep models pure, derived once per run/source. Bound rendering for large traces and long labels. Use text nodes, keyboard-operable controls, visible focus and a local scroll area. Follow the current step without repeatedly stealing focus. Avoid changes to existing Picture, Stage, Calls, lessons or default layouts.

## Work order and acceptance

1. Add an optional Diagrams inspector via `inspectorLayoutState.ts`, `InspectorWorkspace.tsx` and `CodeLens.tsx`. Support old saved workspaces, no-run guidance and a discoverable entry point. Give the learner a simple way back.
2. Build a flowchart from the source and execution. Distinguish actions, conditions, loops, calls and exits. Show branch labels, visit counts and current location. Allow jumping to a recorded occurrence, inspecting source for an unvisited node, scrubbing and rewinding. Start with JS/TS and Python. Provide a recorded-path view for every tracer. Test nested loops, early returns, recursion, multiple statements per line, multi-file code and errors.
3. Add next line, decision, iteration, step into/over/out, next value change and run to node using the same timeline. Disable unavailable jumps. Offer optional preset layouts for learning, debugging, algorithms, objects, functions and architecture. Preserve the custom workspace.
4. Draw UML sequences from recorded calls and returns. Preserve nested and recursive order. Show arguments and values only once observed. Distinguish an unfinished call from a return. Offer a useful explanation when there are no calls.
5. Add class and object diagrams. Use declarations and verified inheritance for classes, recorded identities and references for objects. Keep static declarations separate from live instances. Explore editable transfer to UML Studio after checking its model. Do not guess ownership or method calls.
6. Add opt-in prediction with reveal and explanation at decisions. Compare two runs of the same source with different input, keeping prior data local and bounded. Keep regular playback unchanged.
7. Support lesson launch into the appropriate view and return. For inline diagrams reuse the model and renderers with a lesson-owned trace. Read docs/contributing/lesson-visualizations-and-notebooks.md before editing a lesson. Validate the actual lesson route and existing handoffs.
8. Extend structural parsing for native languages and Go. Verify desktop compiler and debugger prerequisites before claiming runtime parity. State machines and dependency maps are follow-up explorations.

## Verification and recovery

- Enumerate `LIBRARY` variants and the snippet menu. See `library.test.ts` for input, compiler and tracer setup. Run real traces where possible, check outputs and diagram invariants, and distinguish skipped runtimes from successes. Include simple arithmetic without calls, input, pygame, classes and recursive programs. No hand-authored diagrams per example.
- Run `npx vitest run src/labs/codelens`, `npm run typecheck` and production Vite build. For native tracers see the desktop Vitest project in vite.config.js. Record actual results and any gaps below.
- In a local preview visit `#/codelens` in light and dark themes at wide and narrow desktop sizes. Load a real example, run, jump and rewind, change source, trigger a syntax error, repair it and inspect layout restoration. Confirm an ordinary library example works with diagrams closed. Stop temporary servers and remove temporary artifacts. Use ignored build paths.
- If interrupted, review `git status` and the log, rerun targeted tests, then take the first unverified item. Keep incomplete features explicit. A legacy saved workspace must remain recoverable via the existing layout reset.

## Implementation log

### First local implementation

- Added the opt-in Diagrams inspector, preset layouts and a link option (`#/codelens?view=flow`). The custom workspace remains the default. Presets are temporary. Existing handoffs can request the Learn layout by passing `{ diagrams: true }` as the fourth argument to sendToCodeLens.
- diagramModel.ts indexes recorded visits and messages. DiagramPanel.tsx provides the recorded path, decision questions, comparison, sequence, classes and object references. sourceFlow.ts and FlowMap.tsx draw per-routine maps using Babel and Python AST metadata. The native languages, projects and unsupported constructs use the recorded path. Sequence and object diagrams require call or heap data. Class information currently comes from the existing JS/TS and Python structure views.
- Additional user request: glow the currently executed source line and draw overlapping multicoloured connectors with circles between callers and callees. See callLinks.ts, CallGutter.tsx and the Monaco options in CodeLens.tsx. Keep the Calls toggle, preserve breakpoint clicks and test scrolling, repeated calls, nested returns and rewind. Native calls with no known location must not invent a connector.
- Run library.test.ts and diagramModel.test.ts. All available language variants must produce usable nodes and preserve expected output. Tests for hardware-dependent tracers may skip if the toolchain is missing. The browser never silently runs code supplied in a link.
- Remaining work includes full native-language structural maps, inline lesson authoring, improved static declaration extraction for complex class hierarchies and round trips to UML Studio. Check the verification notes before continuing.

### Tight connector strip (2026-12-24, Claude)

- The owner found the connector margin too wide. `CallGutter.tsx` now packs lines into lanes 2.5px apart: a call whose line does not overlap another's on screen shares its lane (`packLanes`), so most programs need one or two lanes. At most four lanes; deeper recursion shares the last lane, and the circles (hollow at the caller, filled at the function, coloured by depth, spread within a shared row) tell the calls apart.
- `gutterWidth(links)` sizes the strip from the most calls open at once in the run, so the width stays fixed while stepping and the code never shifts. The editor gets that width plus a 4px gap, and Monaco's folding strip is turned off while connectors show, because it added 16px in the same place.
- Checked: `npx vitest run src/labs/codelens` 289 passed, 4 skipped (the pygame tests, which need pygame in the system Python); `npm run typecheck` clean; `npm run build` succeeded; the browser review (Fibonacci recursion, return and rewind, Calls toggle, Python map, TypeScript, syntax error and repair, compare runs, 1560×960 and 1050×740, light and dark) had no page errors. Zoomed screenshots in both themes showed a 16px strip with the circles clear of the code.
- Not done yet: phases 7 (inline lesson diagrams) and 8 (native structural maps), and the UML Studio round trip.

### Layout restyle (2026-12-24, Claude)

- The owner couldn't see the pieces. The header now keeps only the language, Library, Tools and Run; `ToolsMenu.tsx` holds Structure, Tokens, AST, Watch, Words, Open file, Copy link, Sandbox, Open project, Packages and the theme, each with a one-line description.
- The stack timeline and playback controls moved to the bottom of the page: icon buttons with accessible names, a round Play, a speed dropdown, and a Flowchart button.
- `FloatingDiagram.tsx` shows the same `DiagramPanel` as a window over the code, just above the controls. The window drags by its title bar and resizes from its corner, and the grip button takes arrow keys (with Shift to resize). Its box is saved in localStorage (`codelens-diagram-window`) and kept inside the body when the window shrinks. The Diagrams inspector tab still works.
- `DiagramPanel` has one toolbar row: a view dropdown, icon arrows (previous/next visit and previous/next node), the Jump dropdown, a Map/Path icon toggle, a Predict icon and a ⋯ menu for tracking a value. Pin-to-compare appears only at the end of a run.
- Checked: `npx vitest run src/labs/codelens src/styles/themeUse.test.js` 297 passed, 4 skipped; typecheck clean; build succeeded; browser at 1600×1000 and 1100×760 in light and dark (run, open the window, jump, drag, step, ⋯ menu, Tools menu and Escape, close) with no page errors.
- Motion (same day): the flowchart no longer jumps. In the map a glowing marker (`.dg-cursor`) slides between boxes using a CSS `top` transition, and back up for loops. The pane follows with an eased scroll (`glide` in DiagramPanel.tsx) that keeps the current box near the middle. New steps slide into the Path view. While a diagram is visible, playback runs at 1.5× the interval (at least 400ms) and the glide lasts 80% of the interval, capped at 520ms (450ms when stepping by hand). Reduced-motion settings turn the animation off. Measured in the browser: the marker took about 450ms to move, and 1x played 3 steps in 3s with the diagram open against 5 with it closed.
