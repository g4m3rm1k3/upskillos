<div align="center">

# UpSkillOS

### The technical ladder is open to everyone. UpSkillOS is the climb.

**A free, open-source interactive learning OS — built around active, visual, intuition-first learning.**

[**▶ Open the App**](https://upskillos.io) · [**Download for Windows**](https://github.com/g4m3rm1k3/upskillos/releases/latest) · [**Contribute**](CONTRIBUTING.md) · [**Discussions**](https://github.com/g4m3rm1k3/upskillos/discussions)

[![PR checks](https://github.com/g4m3rm1k3/upskillos/actions/workflows/pr-checks.yml/badge.svg)](https://github.com/g4m3rm1k3/upskillos/actions/workflows/pr-checks.yml)
[![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev)
[![D3](https://img.shields.io/badge/D3.js-7-f9a03c?logo=d3.js&logoColor=white)](https://d3js.org)
[![Three.js](https://img.shields.io/badge/Three.js-r186-black?logo=three.js)](https://threejs.org)
[![Pyodide](https://img.shields.io/badge/Pyodide-0.29-37763b?logo=python&logoColor=white)](https://pyodide.org)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)
[![Stars](https://img.shields.io/github/stars/g4m3rm1k3/upskillos?style=social)](https://github.com/g4m3rm1k3/upskillos)

</div>

---

## What It Is

UpSkillOS is a complete STEM learning environment that runs entirely in the browser — no account, no subscription, no install required. It combines university-level curriculum, real interactive coding environments, physics and CNC simulations, a built-in AI tutor, and a WYSIWYG lesson authoring system in a single free application.

<!-- facts:headline -->
**1375 lessons. 44 courses. 77 interactive labs and simulators. 16 games built on real math and physics. All free. All open source.**
<!-- /facts:headline -->


| A lesson | A lab (OpenMAT) |
|---|---|
| ![A calculus lesson](docs/images/lesson.png) | ![The OpenMAT lab running a script](docs/images/lab-openmat.png) |

![The UpSkillOS home screen](docs/images/home.png)

Why it exists, how it compares, the roadmap and the case for funding are in [docs/about/mission-and-funding.md](docs/about/mission-and-funding.md).

---

## Run it

**Requirements:** Node.js 24 and the npm version bundled with it.

```bash
git clone https://github.com/g4m3rm1k3/upskillos.git
cd upskillos
npm install
npm run dev        # http://localhost:5173
```

`npm run build` produces a static site in `dist/` that any static host can serve; `npm run desktop:build` packages the Electron desktop app. Full setup, including the optional backend, is in [docs/contributing/setup.md](docs/contributing/setup.md).

---

## How it is built

### Stack

| Layer | Technology |
|---|---|
| UI | React 18, Vite 8, Tailwind CSS, TypeScript for newer code |
| Routing | `HashRouter` (static hosting on GitHub Pages) |
| Visualizations | D3.js 7, Three.js r186, KaTeX for math |
| Code in the browser | Pyodide 0.29 (Python on WebAssembly), sandboxed JavaScript, Monaco Editor |
| Sign-in and progress sync | Firebase Auth and Firestore (optional; progress is kept locally without an account) |
| Desktop | Electron |
| Tests | Vitest, Testing Library, Playwright for browser smoke tests |

### Architecture in brief

- **Content is discovered, not registered.** A lesson is a JavaScript module at `src/courses/<course>/<N>-<chapter>/<NNN>-<slug>.js`; `src/courses/courseLoader.js` finds every lesson with `import.meta.glob` and loads each one only when it is opened. Labs are folders in `src/labs/` with a `meta.js`; games are listed in `src/games/registry.js`. Adding content means adding a file.
- **A lesson is data.** Each lesson exports one object (hook, intuition, math, examples, quiz, notebooks). The lesson page renders it, and the in-app Lesson Builder edits the same object and exports it back to a file.
- **Progress is keyed by stable lesson ids**, stored locally and synced to Firestore when the learner signs in. Ids never change once published; a rename table migrates saved progress when one has to.
- **Generated data is rebuilt on every dev and production build** (lesson titles, ids, the project inventory and search manifests), so nothing is counted or listed by hand.

The [repository tour](docs/contributing/repository-tour.md) maps every folder; [how code is organized](docs/contributing/code-organization.md) explains the split into tested logic, hooks and drawing-only components, with the app shell as the worked example.

### The lesson format

Every lesson is a self-contained JavaScript object:

```js
export default {
  id: 'stat4-003',
  slug: 'conditional-probability',
  title: 'Conditional Probability',
  hook: { question: '...', realWorldContext: '...' },
  intuition: {
    prose: ['...'],
    callouts: [{ type: 'insight', title: '...', body: '...' }],
    visualizations: [{ id: 'PythonNotebook', props: { initialCells: [...] } }]
  },
  math: { prose: ['...'], equations: [{ label: '...', tex: '...' }] },
  examples: [{ title: '...', problem: '...', steps: [...], answer: '...' }],
  quiz: [{ type: 'choice', text: '...', options: [...], answer: '...' }],
  python: { cells: [{ cellTitle: '...', prose: '...', code: '...' }] },
  // ...
}
```

This format is what makes the Lesson Builder work — and what makes the lessons parseable, searchable, and exportable without a database.

### Checks

Every pull request runs, in CI ([.github/workflows/pr-checks.yml](.github/workflows/pr-checks.yml)): the generated inventory is current, contributor docs point at files and commands that exist, in-app links use the router, every lab opens, Project Studio lessons parse, the production build succeeds, changed lessons pass the schema, LaTeX, Python and JavaScript cell checks, and a Playwright smoke test opens the built app.

Locally:

```bash
npx vitest run <folder>   # tests for one area
npm run typecheck         # TypeScript
npm run docs:check        # contributor docs
npm run catalog:check     # generated inventory is current
```

---

## Current Scale

| | Count |
|---|---|
<!-- facts:scale -->
| Lessons | **1375** |
| Courses | **44** |
| Interactive labs & simulators | **77** |
| Games built on real math & physics | **16** |
<!-- /facts:scale -->
| Code environments (Python, JS, C++, SQL, React) | **5** |
| Lesson-aware AI tutor interactions | Unlimited |

---

## What's Inside

<!-- facts:courses-heading -->
### 44 Courses
<!-- /facts:courses-heading -->

<details>
<summary>View course highlights</summary>

The generated [project inventory](docs/generated/project-inventory.md#courses) contains the complete current list.

| Course | Depth | Environments |
|---|---|---|
| Pre-Calculus | Functions, trig, transformations | Graphing, solver |
| Geometry | Proofs, constructions, similarity | Synchronized visualizations |
| Calculus | Limits, derivatives, integration, series | Step-by-step solver, graphing |
| Physics | Mechanics, kinematics, waves, energy | Physics lab, simulations |
| Chemistry | Elements, reactions, molecular structure | Periodic table lab |
| Discrete Math | Logic, sets, induction, graph theory | Proof visualizations |
| Linear Algebra | Vectors, matrices, transformations, eigenvalues | OpenMAT, 3D lab |
| Computer Science | Logic, circuits, algorithms | Digital electronics lab |
| Digital Fundamentals | Signals, binary, logic gates | Logic simulator |
| CNC Macro Systems | G-Code, kinematics, macro programming | CNC simulator |
| G-Code Interpreter | Build a parser from first principles | Live coding |
| Python Programming | Core language, data structures, algorithms | Pyodide notebooks |
| Data Science | NumPy, Pandas, ML foundations | Pyodide notebooks |
| AI Engineering | LLMs, agents, production AI systems | Live Python |
| JavaScript Core | Language and runtime fundamentals | Live JS environment |
| Web Systems | DOM, reactivity, APIs | Live React environment |
| Data Structures & Algorithms | Memory, structures, algorithmic thinking | Live coding + visualizations |
| Dynamic Programming | Classic patterns, overlapping subproblems | Live coding |
| 3D Graphics & Three.js | GPU pipeline, WebGL, Three.js | Live 3D environment |
| Three.js Part 2 | Advanced Three.js from first principles | Live 3D environment |
| HTML Canvas | 2D graphics, animation | Canvas lab |
| Interface Design | Visual hierarchy, spacing, design systems | Live design lab |
| Git Systems | Content-addressable storage, branching | Live terminal |
| Build Tetris | Complete guided project — empty file to shipped game | Live coding |
| SQL Fundamentals | Queries, joins, aggregation | SQL environment |
| Python + SQL | Relational model + Python | Pyodide + SQL |
| NoSQL Databases | Document stores, CAP theorem | Live coding |
| Applied Statistics | Inference, regression, probability | Pyodide notebooks |
| Command Line | Terminal, filesystem, shell | Live terminal |
| C++ Programming | Zero to software engineer | Live C++ environment |
| Electronics | Circuits, components, signal analysis | Lab simulations |
| Programmable Logic Controllers | PLC fundamentals, ladder logic | PLC simulator |
| Simulation | Physics-based simulation and modeling | Simulation lab |

</details>

<!-- facts:labs-heading -->
### 77 Interactive Labs and Simulators
<!-- /facts:labs-heading -->

- **Python Notebook** — Pyodide-powered, fully offline, runs numpy/scipy/matplotlib in the browser
- **CNC Simulator** — write G-Code, watch real toolpaths, verify programs before touching a machine
- **PLC Ladder Logic Simulator** — learn industrial automation without hardware
- **OpenMAT** — MATLAB-style matrix workspace: eigenvalues, decompositions, linear systems
- **Physics Lab** — manipulate real physics simulations with live parameter controls
- **Digital Electronics Lab** — build and test logic circuits
- **Five-Axis CNC Simulation** — advanced manufacturing kinematics in the browser
- **3D Matrix Lab** — visualize linear transformations in three dimensions
- **Logic Simulator** — build and test combinational and sequential circuits
- **CAD Pro** — precision drafting and design
- **Robot Arm Simulator** — STEM robotics with real inverse kinematics
- **Decomposition Lab**, **DSA Arrays/Linked Lists**, **Music Lab**, **CMM Lab**, **Drone Lab** — and more

<!-- facts:games-heading -->
### 16 Games Built on Real Math and Physics
<!-- /facts:games-heading -->

These are not "gamified rewards." The game *is* the lesson:

- **Pool / Billiards** — collision physics, momentum, coefficient of restitution
- **3D Basketball** — projectile motion in 3D space
- **Mini Golf** — geometry, trajectories, angle relationships
- **Football Calculus** — real calculus applied to real throws
- **Arkanoid** — vectors, collision detection, game loops
- **Asteroids (Linear Algebra)** — matrix transformations drive every movement
- **Vector Command** — vector arithmetic as the game mechanic
- **Card Academy / Card Quest** — spaced repetition through play
- **Build Tetris** — complete guided project: from empty file to shipped game
- **STEM Quest**, **Reality Runner**, **Open Craft**, **Matrix Game** — and more

---

## The Learning Model

Every lesson follows the same contract — **Hook → Intuition → Math → Rigor → Practice → Verify**:

1. **Hook** — a real-world question that makes the concept feel necessary before defining it
2. **Intuition** — visual, concrete, example-driven understanding first
3. **Math** — precise formal treatment once the intuition is solid
4. **Rigor** — proof or derivation for learners who need to know *why*
5. **Examples** — worked problems with full step-by-step solutions
6. **Challenges** — practice problems to test active recall
7. **Checkpoints** — progress tracking so nothing gets skipped
8. **Quiz** — spaced retrieval at the end of every lesson

This structure is not cosmetic. It is the architecture of the lesson files in the codebase.

---

## The Lesson Builder

UpSkillOS ships with a full **WYSIWYG lesson authoring system** built directly into the platform. This is what makes community-scale content creation possible.

**From any lesson:** click **🔨 Lesson Builder** in the top nav, or use the "Edit in Builder" button on any lesson page.

### What the Builder Does

- **Click-to-edit** — every field is inline-editable; no JSON, no file system required
- **Component palette** — drag sections onto the canvas: Intuition, Math, Rigor, Examples, Challenges, Checkpoints, Quiz, Python Notebook
- **Nested blocks** — visualizations (including full Python notebooks with Pyodide) live *inside* sections; nest and unnest with one click
- **Live Python notebook editing** — add, remove, and edit cells directly; each cell has prose, code, title, and instructions
- **Zero data loss** — the serializer overlays edits onto the original lesson object; every field not touched by the editor passes through unchanged
- **Export** — generates ready-to-paste `.js` lesson file content with the correct file path shown
- **Load any existing lesson** — navigate from a lesson page and the builder loads the full content, including all four Python notebook format variants used across the codebase

### Why This Matters

A lesson builder inside the platform means educators can create and iterate on content without touching code. Subject matter experts who know Python, physics, or CNC but not React can author complete interactive lessons — with real running Python notebooks, quizzes, proofs, and examples — and export a single file.

This is the infrastructure layer that makes a community-authored curriculum realistic at scale.

---

## For Educators

**Use UpSkillOS alongside your course** — same material, built for active learning. No LMS integration required.

**Export annotated math solver sessions** — walk through a problem in the step-by-step solver, add your own notes, export the session as a file. Students load it and get your annotations inside their solver. No platform account, no LMS, no server.

**Author new content** — use the Lesson Builder to create lessons. The full lesson schema supports prose, LaTeX equations, synchronized proofs, worked examples, quizzes, Python notebooks, and interactive visualizations. Export the `.js` file and submit it as a pull request.

**Self-host** — run the full platform on your institution's network with one command. Students get the full experience with no external dependencies.

---

## Contributing

**Lesson writing** — the Lesson Builder (🔨 in the top nav) provides a full WYSIWYG authoring environment. No codebase knowledge required to write a lesson. Export the `.js` file and submit a pull request.

**Visualization creation** — add a D3, Three.js, or React visualization to an existing lesson. The VizFrame registry makes this a two-step process: write the component, register the string ID.

**Accessibility** — WCAG 2.1 AA compliance is a priority. Screen reader support, keyboard navigation, and color contrast are all areas where help is welcome.

**Translation** — Spanish localization is the first target. Lesson prose is in standard JavaScript strings — mechanical to translate once the workflow is established.

**Subject matter review** — accuracy review from domain experts (statistics, physics, CNC, electronics) is always welcome.

**Bug fixes** — check open issues.

Full technical reference: [CONTRIBUTING.md](CONTRIBUTING.md)

---

## Contributors

Thanks to everyone who has sent a pull request:

<a href="https://github.com/natural-mess"><img src="https://github.com/natural-mess.png" width="56" height="56" alt="natural-mess" style="border-radius:50%; vertical-align:middle"></a> **[natural-mess](https://github.com/natural-mess)**
&nbsp;&nbsp;&nbsp;
<a href="https://github.com/John-Swindell"><img src="https://github.com/John-Swindell.png" width="56" height="56" alt="John-Swindell" style="border-radius:50%; vertical-align:middle"></a> **[John-Swindell](https://github.com/John-Swindell)**

---

## License

GPL-3.0 — free to use, modify, and distribute. Derivative works must remain open source. No proprietary fork possible by design.

---

<div align="center">

*The gap between the people who can afford the tools that make learning work*
*and the people who need them most is not a technical problem. It is a resource problem.*

*UpSkillOS is an attempt to make the tools free.*

*The technical ladder is open to everyone. UpSkillOS is the climb.*

</div>
