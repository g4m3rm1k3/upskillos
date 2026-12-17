# How code is organized

New code, and old code when it is reworked, is split three ways. The app shell (`src/components/layout/`) is the worked example.

| Layer | What goes in it | What stays out | Tested with |
|---|---|---|---|
| **Logic** (`.ts`) | Rules and decisions: what state there is, how each request changes it, what a value means | React, the DOM, `window`, `localStorage`, network | Plain unit tests: input in, output out |
| **Hooks** (`use*.ts`) | Wiring: React state around the logic, browser events, storage, timers | Rules (call the logic instead) | Through the logic's tests, and the component or browser checks |
| **Components** (`.jsx`/`.tsx`) | Drawing what they are given and reporting clicks back | Deciding what should happen | Component tests or a browser check |

## The worked example: the app shell

The shell used to be one 836-line component: about twenty-five `useState` flags for windows, nine event listeners, the page-layout rules and all the markup. It now reads:

| File | Layer | Job |
|---|---|---|
| `src/components/layout/routeLayout.ts` | Logic | From an address, how the page is laid out (full window, desktop, lesson, scrolling) |
| `src/components/layout/toolWindowState.ts` | Logic | Which windows are open, a reducer for every way that changes, and which window each app event opens |
| `src/components/layout/useToolWindows.ts` | Hook | The reducer in React, plus the `oc-open-tool`, `oc-open-game`, … window events |
| `src/components/layout/useDesktopBackground.ts` | Hook | The home screen's background choice, its menu and hint, kept in `localStorage` |
| `src/components/layout/TopBar.jsx`, `ToolWindows.jsx`, `DesktopBackground.jsx` | Components | Drawing only |
| `src/components/layout/AppShell.jsx` | Component | Puts the pieces together (about 110 lines) |

`routeLayout.test.ts` and `toolWindowState.test.ts` test the rules without rendering anything. Separating them found a bug that had been invisible inside the large component: the grapher's backdrop called a function that did not exist, so on narrow screens clicking outside a grapher never closed it.

## Rules of thumb

- If a function needs React to be tested, the rule inside it belongs in a logic file.
- A reducer is the right shape when several pieces of state change together (`toolWindowState.ts` replaced twenty-five separate flags).
- Name a logic file for what it decides (`routeLayout`, `toolWindowState`), not for the component that uses it.
- Split a large file in steps that each keep the app working, and check behaviour before and after, not only that it compiles.
