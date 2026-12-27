# Style a Page and Frontend Challenges

Two things, kept apart on purpose:

- **Style a Page** is a reference. Open the Reference Library and choose it. You come to read about the part you need, and step through it where you don't understand.
- **Frontend Challenges** is a lab, at `#/lab/frontend-challenges`. You come to practice.

Both run HTML, CSS and JavaScript in the browser. The [Frontend Developer Bootcamp](frontend-bootcamp-curriculum.md) covers the wider project workflow.

## The rule: one change at a time

Change one thing, predict what it will do, look at the result. If two lines go in together, nobody can tell which one did what. Every step is a list of single changes, and each can be added and taken out alone. Use the proper names (declaration, selector, callback), and say what each one means where it first appears.

## Finding your way in the reference

Click into a list, and back out with the breadcrumbs: pages, then the steps of a page, then the changes of a step. The finished page is the last step, not a mode. There are no challenges, tests or empty-editor exercises here.

- **Add** is green and **Remove** is red, so a row shows its own state.
- The lines the last change added are green in the code, whether a button added them or the reader typed them.
- Nothing has to be opened. Why it works, what to try and what to break are always there. What to look for appears once the change is in, and what happened appears once it is broken, so there is time to predict first.
- The preview can be the size of a phone or a desktop screen.

**How do I write that again?** is the reference inside the reference, one press away on every screen and in the lab: a question, the code and a sentence, such as "How do I select a parent?". HTML, CSS and JavaScript each have a color, and the code has the colors of the editor. It has no worked examples. A line in a step links to the tips that explain it.

## Pages

Each has steps in the reference and three challenges in the lab.

| Page | Teaches |
| --- | --- |
| A card in the middle of the page | Box model, centering, hover and focus |
| A dashboard of cards | Grid, making cards fit, one listener for every card |
| Landing page | Fluid type, line length, drawings, two columns |
| Site with a top menu | Flexbox, media queries, a menu that opens |
| Sign-in form | Labels, input types, validation, error messages |
| Popups and messages | Dialogs, backdrops, answers, status messages |
| App with a sidebar | Page grid, scrolling areas, the current page |
| Data table and filters | Table parts, aligning numbers, filtering, narrow screens |
| Color themes and motion | Custom properties, toggles, transitions, reduced motion |
| Data from a public API | Functions, fetch, waiting, empty and failed answers |
| Drag and drop list | Drag events, moving elements, a way without the mouse |

Ideas for the next ones: tabs, accordion, tooltip, pricing cards, photo gallery, chat, steps with progress, search with suggestions, page footer.

## Challenges

The lab is laid out like Practice: topics with progress on the left, levels on top, the task, the editor and the results. Each page of the reference has a topic with three levels, using what that page and the others teach:

1. **Guided:** one task at a time, in words. It says how close you are, gives a hint when asked, and opens the step to read beside your work. It never shows the code: that would be the same as adding it for you.
2. **Brief:** what it has to do, not how. Tests check the real page.
3. **Match it:** make it look and behave like a goal the learner can use but whose code is not shown. Tests check this too.

**Bigger projects** put several pages together. There is no one right answer, so the learner ticks off their own checks.

## Authoring and review

- The app is public. Use invented sample content, never real company or personal details.
- Keep stable page, part and challenge identifiers. Drafts use the page or challenge id. Help links use a page id and a step id.
- Author walkthroughs in `src/reference/style-pages/` (`engine.js` explains the format) and list them in `src/reference/style-a-page-data.js`. The lookup is in `src/reference/style-tips.js` and search words in `src/reference/style-search.js`. The finished page is made from the steps, so there is no second copy to keep up to date.
- Challenges are in `src/labs/frontend-challenges/`: `challenges.js` has the format and the first pages, `pages/` has one file for each later page, `check.js` finds guided tasks, `tests.js` holds shared tests, and `runTests.js` runs them on the page and can pretend to be a server.
- For each example include plain-language search terms, an accessible interaction, a meaningful experiment, a failure case and a recovery path. Test without network access.
- For each challenge follow every link to the reference, reload and verify saved progress. Add a solution to `src/labs/frontend-challenges/e2e/checks.mjs` and run it: every test must pass when solved, and none before starting.
- Run `npx vitest run src/reference/style src/labs/frontend-challenges`. Recheck the overlay and narrow lookup window by keyboard in light and dark themes.
