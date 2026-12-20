# Schema Studio: plan and handoff

A database design tool in the app, used in place of Lucidchart: draw tables with crow's-foot
relationships, edit them in a properties panel (like Visual Studio's), import and export SQL,
and see whether each table needs normalizing further. It is a learning tool: when a table breaks
2NF or 3NF it says which column, why, and what the split looks like.

Owner asked for it on 2026-12-20 for an assignment due that day. Build in pieces, push each piece
to `main` as soon as it works (owner's instruction for this work).

## Where things live

| Path | What |
|---|---|
| `src/labs/schema-studio/` | The lab: `meta.js`, `index.jsx`, its components and CSS |
| `src/labs/schema-studio/model.js` | The design as data (tables, columns, positions) and pure edits on it |
| `src/labs/db-shared/` | Shared with the Database Design Lab: `dbEngine.js` (in-browser SQLite) and `fd.js` (closure, keys, 2NF/3NF verdicts, decomposition). Moved from `src/labs/database-lab/` so there is one copy. Not a lab: no `meta.js`, no `index.jsx` |

## The design model

A design is `{ tables: [{ id, name, x, y, columns: [...], rows: [[...]] }] }`.
A column is `{ id, name, type, pk, notNull, unique, check, default, fk: { table, column } | null,
dependsOn: [columnName] }`.

`dependsOn` is the owner's idea: each column has an FD field where you pick the other column(s)
that decide it. Empty means "decided by the primary key", the normal case. The functional
dependencies of a table are therefore: for each non-key column, `(dependsOn or the PK) → column`.
`fd.js` then gives each column's verdict (`whole`, `part` = breaks 2NF, `nonkey` = breaks 3NF)
and the 3NF decomposition. Nothing about normal form is stored; it is always computed.

A SQL schema alone can't show a normalization problem (it only records keys), which is why the
FD field exists. Sample rows can be added to a table; a later step may suggest FDs from them,
only as suggestions.

## Build order (each one pushed when it works)

1. **Diagram + properties.** SVG canvas, draggable table cards, crow's-foot lines (FK side many,
   PK side one). Side panel: table name, columns (name, type, PK, NOT NULL, UNIQUE, CHECK,
   default, FK target, FD field), sample rows. Saved in localStorage.
2. **SQL out and in.** Live `CREATE TABLE` script; paste or upload a `.sql` file, run it in SQLite
   (`introspectSchema`) and build the diagram from what SQLite made. SQLite's errors are shown.
3. **Normalization.** Per-table badge (1NF / 2NF / 3NF), offending columns marked with the reason,
   "3NF split" view built by `decompose`, and a button to apply the split to the design.
4. **PNG export.** Whole diagram as one PNG; each 3NF table as its own PNG.
5. **Extras.** Auto-layout, undo/redo, save/load the design as a `.json` file.

## Status

| Step | State |
|---|---|
| Plan doc | done |
| Move `fd.js`, `dbEngine.js` to `db-shared` | done; Database Design Lab and spreadsheet tests pass |
| 1 Diagram + properties | done (`Diagram.jsx`, `PropertiesPanel.jsx`) |
| 2 SQL out and in | done (`SqlPanel` in `index.jsx`; "Test in SQLite" button) |
| 3 Normalization | done (`analyzeTable`, `splitTable`, `applySplit`, `suggestFds` in `model.js`) |
| 4 PNG export | done (`exportPng.js`), checked in a browser |
| 5 Extras | done: Arrange, undo/redo (Ctrl+Z / Ctrl+Y), Save/Open `.schema.json`, Example, zoom |

Shipped in one piece on 2026-12-20 because of the deadline: steps 1-5 landed together.

### Second round (owner feedback, 2026-12-20)

| Piece | State |
|---|---|
| SQL as a full-screen tab (`SqlView.jsx`); zoom on the diagram only (Ctrl + wheel, buttons, Fit) | done |
| Built-in example is a vet clinic (`examples.js`). Never use the owner's assignment tables in the app or tests | done |
| Lines meeting one row spread along it (row grows), connection points, a colour per line (12), hops at crossings, routed around cards; "Constraints & checks" toggle | done (`Diagram.jsx` `geometry`/`route`) |
| Arrange by reference depth with crossing reduction (`layout.js`) | done |
| Normalization tab: dependency diagrams (full above, partial/transitive below) and the 1NF → 2NF → 3NF sequence, PNG per diagram, zip per table; toolbar zip includes every table's sequence | done (`NormalizeView.jsx`, `DepDiagram.jsx`, `normalizationSteps`, `dependencyGroups`) |

### Third round (2026-12-20)

| Piece | State |
|---|---|
| Constraints as NN / UQ / DF / CK badges with full text on hover (no overflow); ON DELETE / ON UPDATE; lines not touching the selected table fade; SQL import pane fills its height | done |
| SQL schema pane editable: Apply runs it in SQLite and merges (`mergeFromSql`: keeps positions, FDs, rows, "at least one" rules where names match) | done |
| Editing on the diagram: double-click a table name, column name or type to edit in place; click a line end for a symbol menu (`CHILD_ENDS` / `PARENT_ENDS` in `model.js`), also in the panel's FK section | done, checked in Chromium |

### Fourth round (2026-12-20)

| Piece | State |
|---|---|
| Honest badge: a table with no FDs entered shows "3NF?" until FDs are entered or it is ticked Reviewed (`fdReviewed`); split tables count as reviewed | done |
| FD grid at the top of the Normalization tab (`FdEditor.jsx`), with data-suggested FDs one click away | done |
| Database tab (`DbView.jsx`): live SQLite from design + sample rows + seed script; browse, query (Ctrl+Enter), friendly errors, Download .sqlite, "Use as sample rows" | done, checked in Chromium |
| Seed script saved with the design (`design.seedSql`), upload, and Generate seed data (`seed.js`: keys, FKs, UNIQUE, type/length, simple CHECKs; INSERT OR IGNORE) | done |

### Fifth round (2026-12-20)

| Piece | State |
|---|---|
| Type picker (`TypePicker.jsx`): standard types, size box for VARCHAR/CHAR/DECIMAL, Other… | done |
| Design checker (`validate.js`): Problems list in the panel, count in the toolbar, click to jump | done |
| Drag to connect (`linkColumns` in `model.js`): drag a row's handle onto a key column / plain column / table | done, checked in Chromium |
| Add Schema Studio to the Database Design Lab | owner: "after" — not started; plan is a button/tab there opening it via `useOpenLab()` |

Not planned (owner): adding/removing columns from the diagram (the panel does it). From the Gemini review, not done yet: indexes, SQL dialects, migrations/diff, views/triggers/enums, table grouping, naming lint, panel search.

Checked in a real browser (Playwright against Vite) on 2026-12-20: diagram PNG, Normalization tab, single dependency-diagram PNGs and the full zip.

### Sixth round (2026-12-20)

| Piece | State |
|---|---|
| Column 2NF/3NF mark is a badge at the row's right (no overlap); name length fits the space left | done, checked in Chromium |
| "Normal forms" toolbar switch: hides table badges and column marks, also in PNGs | done |
| Keep a table in 1NF/2NF on purpose (`keepForm`): badge `2NF ✓`, no column marks, checker note instead of warnings | done |
| SQL syntax colours (`SqlEditor.jsx`, Prism over a transparent textarea) in the SQL tab and the Database tab | done, checked in Chromium |
| Split names camelCase keys too (`DepartmentCode` → `Department`) | done |
| Docs export (`docs.js`): zip with `database-design.md` (requirements and design template, design-derived sections filled in, Mermaid ERDs, image links), images, `schema.sql`, `schema_3nf.sql`, design JSON | done, checked in Chromium |
| Docs tab (`DocsView.jsx`): the document saved in the design (`design.doc`), Monaco + shared MarkdownToolbar + preview with live diagrams; generated parts between `<!-- auto:name -->` markers, `refreshDoc` rewrites only those; column Description fills Meaning | done, checked in Chromium |
| Seed scripts as a saved list (`design.seeds`, old `seedSql` read as seed.sql): upload several, tick which run, edit/rename/download/delete; in the Docs zip under `seeds/` | done, checked in Chromium (survives reload) |

### Seventh round (2026-12-20)

| Piece | State |
|---|---|
| Docs tab rebuilt as forms (`DocsView.jsx`): section list, a form per section (grids, CRUD tick boxes, nested goals/processes), generated sections read-only with notes; data in `design.docData`, Markdown built by `docs.js` | done, checked in Chromium |
| Guide as help per section (`docGuide.md`, owner's guide with the examples rewritten to the vet clinic) | done |
| Example loads a fully filled document (`exampleDocData` in `examples.js`), column Descriptions filled | done |
| Word export (`exportDocx.js`, `docx` package loaded on demand; Markdown → Word with tables, lists, embedded diagrams) | done; file checked structurally (18 tables, 15 images), not yet opened in Word here |
| Noise removed: empty rows/fields left out, tables can be left out of the document, 3.2/3.4 no longer repeat keys | done |
| Export checks (`exportChecks`): errors/warnings open a list before export, notes don't block | done, checked in Chromium |

### Eighth round (2026-12-20)

| Piece | State |
|---|---|
| Projects (`projects.js`, `ProjectMenu.jsx`): each project keeps its whole design (tables, seeds, document) in browser storage; Projects menu to switch, rename, delete, start new; Open/Example/New make new projects; undo history per project; the old single saved design becomes the first project | done, checked in Chromium (switch, reload reopens the last project) |
| Columns per form table (`GRIDS` in `docs.js`, Columns button in `DocsView.jsx`): rename a heading, hide a column (data kept), add your own; saved in `docData.columns`, used by the form and every export | done, checked in Chromium |
| Sections left out of the document (tick in the section list; `docData.excludeSections`; answers kept) | done, checked in Chromium |
| Links: 2.2 "Requirement or rule", 4.3 "Item" and any added "Links to items" column pick only real G/O/UR/BR/Q IDs (`linkTargets`, `LinkCell`); moving or deleting an item renumbers links to it (`relink`); export checks warn on links to missing items and on goals, requirements, rules and questions nothing links to; example's 4.3 now covers all of them | done, tests + Chromium |
| Preview: jump bar of section numbers; the preview follows the section being edited | done, checked in Chromium |
| Diagram PNGs at up to ~8000 px (`pngScale`, falls back to 2x), SVG copies in the zips; Word lays images out at drawn size | done, checked in Chromium (draft ERD 6828×4284) |
| Scratch tab (`ScratchView.jsx`, `scratch.js`, `design.scratch`): unsorted data items (name, type, example, note, group), sort, make a table per group or from picked items, add to a table; a hand-typed scratch sheet that becomes a table or items (types guessed); notes. No keys or dependencies decided | done, tests + Chromium |
| Scratch, second round: Add several (typed list, `name | type | example | group`), Required tick (NOT NULL), pick which groups become tables, Park with a reason (listed in 2.2 as Left out, kept in step, `fromScratch`), count on the tab, paste cells from a spreadsheet into the sheet, repeated values coloured with ×N | done, tests + Chromium |
| 1.2 Stakeholder (and any added "A stakeholder" column) is a list of the names in 0.2 (`pick: 'stakeholders'`, `PickCell`); renaming in 0.2 renames them (`withStakeholders`); unknown names show red and warn on export | done, tests + Chromium |
| Roles: "For" (several stakeholders from 0.2, renames carried, unknown names warn, stakeholders with no role a note, For column in the export); narrow C R U D buttons with presets; Grid (role column pinned) or By role cards; "Add every table as an area" and "Add a role for each stakeholder without one" | done, tests + Chromium |
| Look (theme colours only): gradient headings and main buttons, accent tabs and section list, soft gradient cards, focus rings; the guide's paragraphs are marked by kind (`guideKind`: lead, example, Your turn, Watch out) and styled as labels, tags and callout boxes | done, checked in Chromium (dark and light) |
| Example document complete: every field, every section's notes, every 2.2 link (UR-09 as a Won't requirement; "Won't" added to priorities); a test keeps it complete with no export warnings | done, tests |
| 1.3 data map (`mapping.js`): each step lists the things it touches with C R U D (pre-ticked from its verbs), its attributes and a note; Send to Scratch adds the attributes under the thing, skipping repeats and existing columns, with `from` shown in Scratch; live checks (nothing creates X, created but never used, used before created, looks like an attribute, more than 3 things, words vs letters, tables no process touches); the document gets each step's "(creates X; reads Y)" and a process × thing CRUD table; roles send to Scratch as a Role group (role name, the roles listed in its note) and, when the Scratch sheet is blank, one sheet row per role with who it is for (no permission columns: CRUD access is enforced by the app or the DBMS, not usually stored as data); Scratch group suggestions include tables, process things and 2.2 entities; example has four processes mapped | done, checked in Chromium |
| 1.3 things picked, not typed: each thing is a list (things already used, Scratch groups, tables, 2.2 Entity rows) with "New thing…" (hint "Did you mean X?" one or two letters off, `closeTo`) and "Rename everywhere…" (`renameThing`, merges letters when a step then names it twice); warning when two things look like one spelled two ways | done, checked in Chromium |
| Scratch keeps items made into tables: an item gets `tableId` instead of leaving the list; "In tables" lists them (Use again, Delete); when the table is deleted the stale id is dropped (`scratchOf`) and the items are back in the list | done, checked in Chromium |
| 1.3 rules: Type and Enforced where are lists (`RULE_TYPES`, `RULE_WHERE`, column flag `other: true`, `ChoiceCell`) with Other… for your own; the guide has a table of the types | done, checked in Chromium |
| 1.4 filled from earlier sections (`endResult.js`): Draft from earlier sections (holds: 1.3 things; used by: who the roles are for; to: the processes; "It replaces ____" left blank), Where questions hide (steps that read data and Must requirements; Start a question or skip, `usedHints`), Fill the checklist (each objective, Must requirement, rule with where, question; skips IDs already listed) | done, checked in Chromium |
| 2.2 Fill from 1.3 and Scratch (`candidatesFill`): each thing the steps touch and each Scratch group as Entity (reason: touched by P1 and P3 / a group in Scratch), each step attribute and group item as Attribute (reason: detail of Thing, P1 step 2) under its entity; skips names already listed, a name that is a detail of two things gets "(Thing)"; links left for the writer | done, checked in Chromium |
| Tables made from Scratch (groups, picked items, the sheet) start with `<table>_id` INTEGER primary key, numbered 1, 2… in the sample rows (`withIdColumn`); an item already named `<table>_id` or `id` becomes the key instead (owner's request, replacing "Scratch never guesses keys") | done, tests |
| Column order in every table, always: primary keys first, other columns, foreign keys last (owner's order; a PK that is also an FK counts as PK); applied on every change, on load and on switching project (`keysInOrder` in `useHistory`), rows moved with their columns; Up/Down reorder within a block | done, checked in Chromium (saved project out of order opens in order) |
| Foreign key types follow the referenced column, on every change and on load (`fkTypesMatch`, with `keysInOrder` in `tidyDesign`); the FK's type box shows "INTEGER as address.address_id" instead of a picker | done, checked in Chromium |
| Key helpers: ticking PK on a TEXT column with only whole numbers or nothing makes it INTEGER; renaming a table renames its `<old>_id` column to `<new>_id` (lower case, `idStem`) and the foreign keys named for it; "Add <table>_id as the primary key" on a table with none (`addIdKey`); "Rename to <name>_id" on a foreign key not ending in _id; FK type box fits (type only, the source in its tooltip). Dragging a key onto a table already adds the FK column | done, checked in Chromium |
| Report holds only data and the writer's notes: empty columns left out of every table (as empty rows were), no Mermaid text in 3.1/4.1 (`mermaidErd` kept, unused by the report), no app explanations or `____` placeholders (3.4 lead sentence, "(none yet)", "Reason: ____") | done, tests |
| Data loss fixed: SQL Apply (merge) and Import (replace) rebuilt the project from the SQL alone and dropped the document and Scratch; now only the tables change (`mergeFromSql` keeps `current`, replace spreads the design). Safety net: earlier versions per project (`keepVersion`/`listVersions`: on open, every 10 min while changing, before SQL; newest 12 within ~1.5 MB), restored as a new project from the Projects menu; Docs "Take document from…" copies another project's document and Scratch items in; 2.2 Fill also takes tables and their non-key columns | done, checked in Chromium |
| Report wording made professional: column headings in the report drop the form's prompts (`doc:` names: Rule, Enforced by, Decision, Traces to, Item, Acceptance check, Communication, Use of the data), captions reworded (Tables and columns, Data access by process, Rules enforced by schema constraints, Normalization summary, Changes from the draft ERD, Rules enforced outside the schema, Rationale), normalization lines as statements ("2NF: Yes. …"), no "(none)" | done, tests |
| A table already in 3NF has one dependency diagram labeled "3NF · table" (file `3NF_<table>.png`, Normalization step "3NF: the table as it is"); the 1NF → 2NF → 3NF series only for a table that is split | done, tests |
| Paste rows into any form table (`pasteIntoGrid`): tab-separated text fills from the cell pasted into, adding rows; a first column of IDs is dropped when the table numbers its rows; text that wrapped when copied (a short row and the lines completing it) is joined back | done, checked in Chromium |
| Dependency diagrams as figures: 3.5 places each diagram as its own centered image with the caption *Dependency diagram: …* (it sat inside a list); the Markdown download is now **Markdown with images**, a zip of the .md and the PNGs it links to (with no tables, the plain .md) | done, tested |
| 4.3 fill (`traceFill`, `traceWhere`): a row per goal, Must requirement, rule and question; Where from the tables and columns the item names and 2.2 candidates traced to it; a rule's How from its Enforced by; typed cells kept | done, tested |
| Database Design Lab teaches the document: a practice-to-mastery stage (`guided/stages/PracticeStage.jsx`: short cases one at a time, a miss comes back three cases later, done after N right in a row) and Sprints 8–17 (Fernwood Tool Library, then Kestrel Rowing Club as the capstone), one per document section, with no assignment examples | done, tested, practice and CRUD grid checked in Chromium |

## Known limits / next

- CHECK constraints are read back from imported SQL only when written on the column's own line;
  table-level CHECKs and composite UNIQUE / composite foreign keys aren't modelled yet.
- The split names a new table after its determinant (`lecturer_id` → `lecturer`); rename it in
  the panel if needed.
- Typing in the panel is one undo step per burst (700 ms), not per keystroke.

## Checks to run

- `npx vitest run src/labs/schema-studio src/labs/database-lab src/labs/spreadsheet-lab`
- `npm run facts` after adding the lab (commit the regenerated inventory files with it)
- Theme: colours from `--app-*` only (`src/styles/themeUse.test.js`)
