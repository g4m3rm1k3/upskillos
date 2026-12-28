# Design studios and the Quality Lab: plan

Owner direction, 2026-12-22. Status board at the end; update it as pieces land.

## Why

The studios let someone say what to build, checkably, before building it (for a developer or a coding agent), and use the result in real work. Three studios each hold one layer of that, and they open the same project:

| Studio | Holds | Lab |
|---|---|---|
| Requirements Studio | Why (BRD) and what (PRD): stakeholders, needs, stories, scenarios, requirement-level UML (use cases, activities, sequences, states) | `src/labs/requirements-studio/` (built) |
| UML Studio | How the software is built: class and component diagrams, design-level sequences and states, each element linked to the requirement it serves | `src/labs/uml-studio/` (to build) |
| Schema Studio | How the data is stored | `src/labs/schema-studio/` (built; another agent maintains it) |

## The first real project: a Quality and Discovery Lab

The owner's draft brief (2026-12-22): a browser statistics lab mixing Minitab's quality workflows (SPC charts, capability, Gage R&R, normality, hypothesis tests), JMP's linked exploration (one table, brushing across every chart, local data filter, DoE, prediction profiler) and UpSkillOS's explanations of every result. For learners and for the owner's day-to-day work. It must look better than the other labs.

Before building it, its BRD and PRD are written in Requirements Studio and its design in UML Studio, by the owner, with coaching. The draft brief is mostly PRD and design (library names, data structures); separating the layers is part of the exercise.

Reuse to check first: the Statistics Lab's Data Bench (runs this path's methods on any table), Pyodide (already a dependency), the Spreadsheet Lab's grid.

## Other pieces

- **Spreadsheet Lab:** narrow its focus; extend it where the Quality Lab needs a grid.
- **Learning path:** "Document design" (Requirements Studio, UML Studio, Schema Studio, and the guide's lessons), and the Quality Lab gets a place in a path so no one has to search for it.

## Order

1. UML Studio: class and component diagrams with a properties panel, linked to a Requirements Studio project.
2. Quality Lab BRD, PRD and design, written by the owner in the studios.
3. Quality Lab, built from the build brief: first slice is CSV → table → I-MR chart and capability → explanation.
4. The learning path; Spreadsheet Lab focus.

## Status

| Piece | State |
|---|---|
| Requirements Studio | Live (bf028511, 33316cef) |
| UML Studio | Live 2026-12-22 (57e312a2): class and component diagrams, properties panel, linked to a Requirements Studio project, checks, design document (Markdown + Mermaid, Word with pictures), guide. |
| Quality Lab documents | Written 2026-12-22 as loadable examples (owner decided the agent writes them): requirements-studio/example-quality-lab.js (BRD, PRD), uml-studio/example-quality-lab.js (design). Owner answers: hand gauges and CMM CSV (column matching), single readings and subgroups of 3-5, 20-50 characteristics, dozens of parts |
| Quality Lab | Release 1 built 2026-12-22 (src/labs/quality-lab/, uncommitted): FR-01 to FR-16, FR-21, FR-26, plus notes and stages (FR-17, FR-18). Engine checked against SciPy/statsmodels (engine/reference.py → reference.json, spc.test.js); 13 lessons with worked examples (machined part, batch process, service times); Explain panel on charts and capability. Next: release 2 (gauge R&R, group comparisons, linked selection: FR-19, FR-20, FR-22, FR-23), then release 3 (factorial DOE, profiler: FR-24, FR-25). |
| Document design path | Built 2026-12-22: src/paths/catalog/document-design.js (Requirements → Schema → UML Studio → Quality Lab). Quality Lab also added to the statistics path and, optional, to the CNC programmer path. |
| Spreadsheet Lab focus | Not started |
