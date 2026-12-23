# CodeLens audit (2026-12-23)

Route `#/codelens`. Checked in a browser with the Fibonacci/linked-list starter: run, step 12 and 40 times, Library, Words. Dark theme at 1440×900, light theme at 1180×760 and 1280×800. No console errors.

## Found and fixed

- [x] **Light mode was ignored.** CodeLens only had dark palettes, so with the app in light mode it stayed dark (AGENTS rule 6). `theme.ts` now has `LIGHT_PALETTE`, and `getCodeLensTheme(id, light)` uses it, with the theme's light editor colours, for a theme that has a light variant or is light only. `ThemeContext.tsx` passes the app's light/dark state.
- [x] **Line notes split the code.** The "⟵ Defines the function…" note after a line counted as part of the line, so the editor wrapped it under the code. `fitHint` cuts each note to the room left on its line (measured in the editor's own font, which is what the wrapping uses) and leaves it off when there is too little room; the Explain pane has the full text. Notes refit when the editor is resized.
- [x] **The header ran off the screen** below about 1500px: the left edge and Run were cut off. The header wraps if it must, Run never breaks its label, and below 1560px Structure, Tokens, AST, Watch, Words and the theme button show their icon only (the tooltip and accessible name stay).
- [x] **Inspector tabs hid off the end** of each pane ("Tok…"). They wrap to a second row.
- [x] **Code chips in explanations** were a fixed dark navy; they use the palette now.
- [x] Line-note colours come from the palette (amber was unreadable on white).

## Left as they are

- Each pane has "Show a tab…" and "Move tab…" selects next to the tabs. They repeat the tabs, but they are the keyboard way to move a tab between panes, so they stay.
- The dialog backdrops are a dark scrim in both themes, which reads fine.
- Python, C, C++, C# and Go runs were not exercised in this pass (they need Pyodide or the desktop tracers).
