# Automatic course and lab discovery

The home catalog and Start menu read the discovered registries. You do not need
to add navigation entries when creating a course or lab.

- Courses: add lessons at `src/courses/<course-id>/<number>-<chapter>/<number>-<lesson>.js`.
  Add `meta.json` in the course folder for its label, description, icon, domain,
  and palette color. Valid lesson folders are discovered even without metadata.
  A chapter's title is read from its folder name (`2-orthogonality-projections-svd` is
  "Orthogonality Projections SVD"); when the folder can't spell it, name it in `meta.json`:
  `"chapters": { "2": "Orthogonality, Projections and the SVD" }`. A course with fewer than
  five lessons is labelled "still being written" on its card and page (`src/courses/courseSize.js`).
- Labs: add `src/labs/<lab-id>/meta.js` with a default metadata export and an
  `index.jsx` or `index.tsx` default component. Metadata can specify `label`,
  `emoji`, `desc`, `subject`, `color`, `tags`, and `kind` (`lab`, `lesson`,
  `sandbox`, `builder`, or `visualizer`). Use `lab` or `lesson` only when it teaches and checks
  the learner's work; a place to experiment is a `sandbox`. Use an existing lab as the component template.
- If the lab, or part of it, only works in the desktop app: call `askForDesktopApp({ feature, why, needs, here })`
  from `src/components/desktop-app/desktopApp.js` on that control, so a browser visitor gets the download
  popup instead of a dead button. If the whole lab needs it, put the same object in `meta.js` as
  `desktopApp`; the popup then opens with the lab.
- Take colours from the app's theme: [theming.md](theming.md). A test checks new labs, tools and games.
- Use palette names from `src/styles/courseColors.js` for `color`. Missing or
  unsupported lab colors receive a fallback; missing subjects become `Other`.

The Start menu derives its subject headings from the lab registry. New subjects
appear automatically. The home page retains curated subject placements, then
adds unplaced entries according to their subject or domain. Unknown topics go
under General. All content lists the entire catalog without needing a search.
Editing `src/data/topicGroups.js` is optional, for a more specific placement.

Discovery happens through Vite's `import.meta.glob`. Production sites need a new
build/deployment to include added files; they do not scan the repository live.

Run `node node_modules/vitest/vitest.mjs run src/data/catalogNavigation.test.js`
to check catalog coverage, future-content fallbacks, and palette metadata.
