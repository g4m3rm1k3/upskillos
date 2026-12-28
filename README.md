<div align="center">

# UpSkillOS

### The technical ladder is open to everyone. UpSkillOS is the climb.

A free, open-source place to learn mathematics, science, programming and engineering by doing: lessons you can move, labs you can break, and projects you build on your own computer.

[**Open the app**](https://upskillos.io) · [**Download for Windows or Mac**](https://github.com/g4m3rm1k3/upskillos/releases/latest) · [**Contribute**](CONTRIBUTING.md) · [**Discussions**](https://github.com/g4m3rm1k3/upskillos/discussions)

[![Checks](https://github.com/g4m3rm1k3/upskillos/actions/workflows/pr-checks.yml/badge.svg?branch=main)](https://github.com/g4m3rm1k3/upskillos/actions/workflows/pr-checks.yml)
[![Release](https://img.shields.io/github/v/release/g4m3rm1k3/upskillos)](https://github.com/g4m3rm1k3/upskillos/releases/latest)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

</div>

---

<!-- facts:headline -->
**1379 course lessons in 44 courses · 779 project lessons in 21 series · 88 interactive labs · 17 games**
<!-- /facts:headline -->

![The UpSkillOS home screen, with learning paths](docs/images/home.png)

| A lesson: change *h* and watch the slope | CodeLens: step through a program |
|---|---|
| ![A calculus lesson with a movable tangent line](docs/images/lesson.png) | ![CodeLens showing a linked list part-way through a run](docs/images/codelens.png) |
| **OpenMAT: MATLAB-style scripts and plots** | **Project Studio: build a real program** |
| ![The OpenMAT lab running a script](docs/images/lab-openmat.png) | ![The first lesson of a Project Studio series](docs/images/project-studio.png) |

It runs in the browser with no account and nothing to install. Why it exists and where it is going: [mission and funding](docs/about/mission-and-funding.md).

---

## Original labs to open first

Michael McLean designed these labs as learning tools for personal use, then opened them to everyone.

### [Schema Studio](https://upskillos.io/#/lab/schema-studio): a database designer that explains your mistakes

![Schema Studio marking which columns break 2NF and 3NF, with a sentence explaining each one](docs/images/schema-studio.png)

Draw the tables and say which column decides which. The studio marks every column that breaks second or third normal form, says why in a sentence about *your* table, and can split the table for you. The design then runs in a real SQLite database in the browser, where you can fill it with data and query it. The same project holds the design document: its table, key and normalization sections are written from the diagram, so they can't fall out of date.

### [HTML Lab](https://upskillos.io/#/lab/html-lab): one web page, seen four ways

![HTML Lab showing a button's behaviour as sentences beside the working page](docs/images/html-lab.png)

Build a page by dragging elements, by writing HTML and CSS, or by changing properties, and the other views follow. JavaScript reads as sentences ("When #greet is clicked, save what's in #name as name"), and works both ways: the sentences write real code, and code you type turns back into sentences. A beginner can start with blocks and leave with the language.

### More to try

- **[From Codes Up](https://upskillos.io/#/lab/from-codes-up): build a computer from nothing.** Start with a lamp signalling across a valley, then build relays, logic, a processor, an assembler and a language in JavaScript. Then run your own programs on the machine you built, follow `5 + 3` down through every layer, and find faults planted in it.
- **[CodeLens](https://upskillos.io/#/codelens): watch a program run.** Step through JavaScript, TypeScript or Python in the browser (and C, C++, C# or Go in the desktop app) and see the call stack, the objects in memory and what each line did.
- **[Requirements Studio](https://upskillos.io/#/lab/requirements-studio) and [UML Studio](https://upskillos.io/#/lab/uml-studio): design before code.** Write the requirements, then draw the classes that meet them. The studios link the two and show which required features nothing in the design covers yet.
- **[OpenMAT](https://upskillos.io/#/openmat): MATLAB-style scripts, free and in the browser.** It has its own interpreter, with plots, and every example in the lessons is re-run to check that its answers haven't changed.
- **[PLC Ladder Logic Lab](https://upskillos.io/#/lab/plc-lab) and [CNC Simulator](https://upskillos.io/#/cnc-sim): the factory floor without the factory.** Write ladder logic that is checked against a simulated machine, or run G-code and watch the toolpath in 3D.

---

## What is in it

**Courses** teach a subject lesson by lesson: a question that makes the idea necessary, a picture to move, then the mathematics, worked examples, practice and a quiz.

<!-- facts:courses -->
| Subject | Courses |
|---|---|
| **Mathematics** | [Applied Statistics](https://upskillos.io/#/course/applied-statistics) · [Calculus](https://upskillos.io/#/course/calculus) · [Discrete Math](https://upskillos.io/#/course/discrete-math) · [Geometry](https://upskillos.io/#/course/geometry) · [Linear Algebra](https://upskillos.io/#/course/linear-algebra) · [Precalculus](https://upskillos.io/#/course/precalculus) |
| **Science** | [Chemistry](https://upskillos.io/#/course/chemistry) · [Physics](https://upskillos.io/#/course/physics) |
| **Data and AI** | [AI Engineering](https://upskillos.io/#/course/ai-engineering) · [Data Science](https://upskillos.io/#/course/data-science) · [NoSQL](https://upskillos.io/#/course/nosql) · [SQL](https://upskillos.io/#/course/sql) |
| **Computer science** | [C++](https://upskillos.io/#/course/c-plus-plus) · [C++ Data Structures and Algorithms](https://upskillos.io/#/course/cpp-dsa) · [C++ from Scratch](https://upskillos.io/#/course/cpp-from-scratch) · [C++ Patterns](https://upskillos.io/#/course/cpp-patterns) · [CSS Masterclass](https://upskillos.io/#/course/css-masterclass) · [CSS Masterclass: Advanced](https://upskillos.io/#/course/css-masterclass-advanced) · [Cyber Lab](https://upskillos.io/#/course/cyber-lab) · [Data Structures and Algorithms](https://upskillos.io/#/course/data-structures-and-algorithms) · [Dynamic Programming](https://upskillos.io/#/course/dynamic-programming) · [Computation and Programming Using Python](https://upskillos.io/#/course/guttag-python) · [JavaScript](https://upskillos.io/#/course/javascript) · [Logic](https://upskillos.io/#/course/logic) · [Machine Learning](https://upskillos.io/#/course/machine-learning) · [Building Games with Game Studio](https://upskillos.io/#/course/making-games) · [Native Languages](https://upskillos.io/#/course/native-languages) · [PySide6](https://upskillos.io/#/course/pyside6) · [Python](https://upskillos.io/#/course/python) · [Web](https://upskillos.io/#/course/web) |
| **Engineering and manufacturing** | [CNC](https://upskillos.io/#/course/cnc) · [Digital Fundamentals](https://upskillos.io/#/course/digital-fundamentals) · [Electronics](https://upskillos.io/#/course/electronics) · [G-code Parser](https://upskillos.io/#/course/gcode-parser) · [Mesh Engine](https://upskillos.io/#/course/mesh-engine) · [Programmable Logic Controllers](https://upskillos.io/#/course/programmable-logic-controllers) · [Simulation](https://upskillos.io/#/course/simulation) |
| **Design and tools** | [Canvas](https://upskillos.io/#/course/canvas) · [Command Line Interface](https://upskillos.io/#/course/command-line-interface) · [Design](https://upskillos.io/#/course/design) · [Git](https://upskillos.io/#/course/git) · [3D Modelling, Geometry & Graphics](https://upskillos.io/#/course/modelling-geometry) · [Tetris](https://upskillos.io/#/course/tetris) · [Three.js](https://upskillos.io/#/course/three-js) |
<!-- /facts:courses -->

**Project Studio** teaches by building one real program per series, in a folder on your own computer. The app checks each step by running your code.

<details>
<summary>The project series</summary>

<!-- facts:series -->
21 series, 779 lessons:

| Series | Lessons |
|---|---:|
| WinForms to React — Practical Forms from Zero C# | 17 |
| Python Internals — C, CPython and Speed | 26 |
| Database Engineering — SQL to Reliable Applications | 36 |
| MEAN Stack — Build a Task Board with Database Design | 14 |
| Tabletop Workshop — Beautiful Games and a Learning Opponent | 51 |
| Build a Spreadsheet — Bootcamp 1: Professional Foundations | 92 |
| Software Engineering for the Age of AI | 98 |
| The Terminal — zsh from Zero | 5 |
| Neovim — From First Keystroke to Fluency | 18 |
| Backend Developer Bootcamp — APIs, Data and Architecture | 24 |
| Frontend Developer Bootcamp — From Zero to Portfolio | 37 |
| CSS & Interface Engineering — Design Systems, UI/UX and Polish | 22 |
| Build a 3D Game Studio — Then Make Games | 22 |
| C++ — From Zero to Mastery | 73 |
| C++ Games — From Python Scripts to Vulkan | 31 |
| Machine Learning — From Mathematics to Production | 76 |
| Applied Machine Learning — From Zero to Real Tools | 13 |
| Q-Arcade — Q-learning by Building Games in pygame | 36 |
| Forge — Learn Software Engineering by Building a Game Engine in Python | 54 |
| Frontier — Modern AI from First Principles | 28 |
| Electron Basics — Architecture and Fundamentals | 6 |
<!-- /facts:series -->

</details>

**Labs** are complete tools to experiment with: simulators, solvers, editors and step-through debuggers.

<details>
<summary>All labs</summary>

<!-- facts:labs -->
[A-Arcade](https://upskillos.io/#/lab/a-arcade) · [A-Arcade Breakdown](https://upskillos.io/#/lab/a-arcade-breakdown) · [A-Arcade Guided](https://upskillos.io/#/lab/a-arcade-guided) · [A-Arcade Python](https://upskillos.io/#/lab/a-arcade-python) · [A-Arcade Trace](https://upskillos.io/#/lab/a-arcade-trace) · [Abstraction Visualizer](https://upskillos.io/#/lab/abstraction-viz) · [Backend Lab](https://upskillos.io/#/lab/backend-lab) · [Book of Nature](https://upskillos.io/#/lab/book-of-nature) · [Bits and Bytes](https://upskillos.io/#/lab/bytes-lab) · [CAD + CNC Workspace](https://upskillos.io/#/cad-cnc) · [CAD Pro](https://upskillos.io/#/cad-pro) · [Canvas Notes](https://upskillos.io/#/lab/canvas-notes) · [CartPole Lab](https://upskillos.io/#/lab/cartpole-lab) · [Chemistry Lab](https://upskillos.io/#/lab/chemistry) · [CMM Lab](https://upskillos.io/#/cmm-lab) · [CNC Simulator](https://upskillos.io/#/cnc-sim) · [Code Typing Studio](https://upskillos.io/#/lab/code-typing) · [CodeLens](https://upskillos.io/#/codelens) · [CSS 0 to Mastery](https://upskillos.io/#/web-learn/css-mastery) · [Data Science Studio](https://upskillos.io/#/lab/data-science-studio) · [Database Design Lab](https://upskillos.io/#/lab/database-lab) · [Decomp Lab](https://upskillos.io/#/decomp-lab) · [Discrete Math Lab](https://upskillos.io/#/lab/discrete-math-lab) · [DP Workstation](https://upskillos.io/#/lab/dp-lab) · [Drone Lab](https://upskillos.io/#/drone-lab) · [Arrays & Memory Lab](https://upskillos.io/#/lab/dsa-arrays-lab) · [Linked Lists Lab](https://upskillos.io/#/lab/dsa-linked-lists-lab) · [DSA + Design Patterns](https://upskillos.io/#/learn/dsa-patterns/01) · [Dynamic Programming Lab](https://upskillos.io/#/lab/dynamic-programming) · [5-Axis Kinematics](https://upskillos.io/#/five-axis) · [From Codes Up](https://upskillos.io/#/lab/from-codes-up) · [Frontend Challenges](https://upskillos.io/#/lab/frontend-challenges) · [Game Studio](https://upskillos.io/#/lab/game-studio) · [Grapher Lab](https://upskillos.io/#/lab/grapher-lab) · [HTML Lab](https://upskillos.io/#/html-lab) · [HTML Lab Lessons](https://upskillos.io/#/lab/html-lessons) · [Image Lab Junior](https://upskillos.io/#/lab/image-lab) · [Image Lab](https://upskillos.io/#/lab/image-lab-wip) · [KartLab](https://upskillos.io/#/lab/kart-lab) · [Lesson Builder](https://upskillos.io/#/lesson-builder) · [Lesson Engine](https://upskillos.io/#/lab/lesson-engine) · [Linear Algebra Lab](https://upskillos.io/#/lab/linear-algebra-lab) · [Little Schemer Sandbox](https://upskillos.io/#/lab/little-schemer) · [Live Machine](https://upskillos.io/#/lab/live-machine) · [LLM Lab](https://upskillos.io/#/lab/llm-lab) · [Logic Suite](https://upskillos.io/#/logic-sim) · [Math for ML Lab](https://upskillos.io/#/lab/math-for-ml) · [Matrix 3D Lab](https://upskillos.io/#/matrix-3d-lab) · [Matrix Lab](https://upskillos.io/#/matrix-lab) · [Mesh Engine Lab](https://upskillos.io/#/mesh-engine-lab) · [MeshLab](https://upskillos.io/#/mesh-lab) · [ML Foundations Lab](https://upskillos.io/#/lab/ml-foundations) · [Machine Learning Lab](https://upskillos.io/#/lab/ml-lab) · [Modelling the Real World](https://upskillos.io/#/lab/modelling-lab) · [Music Lab](https://upskillos.io/#/music-lab) · [Neural Net Lab](https://upskillos.io/#/lab/neural-net-lab) · [NLP Studio](https://upskillos.io/#/lab/nlp-studio) · [Notebook Lab](https://upskillos.io/#/notebook-lab) · [Probability Casino Lab](https://upskillos.io/#/odds-lab) · [OpenMAT](https://upskillos.io/#/openmat) · [Physics Engine](https://upskillos.io/#/lab/physics) · [PLC Ladder Logic Lab](https://upskillos.io/#/plc-lab) · [Project Studio](https://upskillos.io/#/lab/project-studio) · [PyCade](https://upskillos.io/#/lab/pycade) · [QMaze Lab](https://upskillos.io/#/lab/qmaze-lab) · [Quality Lab](https://upskillos.io/#/lab/quality-lab) · [React 0 to Mastery](https://upskillos.io/#/web-learn/react-mastery) · [Requirements Studio](https://upskillos.io/#/lab/requirements-studio) · [Resource Lab](https://upskillos.io/#/resource-lab) · [Robot Arm Simulator](https://upskillos.io/#/robot-arm-lab) · [Schema Studio](https://upskillos.io/#/lab/schema-studio) · [SICP — JavaScript](https://upskillos.io/#/learn/sicp/1-1) · [Sim Lab](https://upskillos.io/#/sim-lab) · [Spreadsheet Lab](https://upskillos.io/#/lab/spreadsheet-lab) · [Sprite Forge](https://upskillos.io/#/lab/sprite-forge) · [Statistics Lab](https://upskillos.io/#/lab/statistics-lab) · [Statistics Workbench](https://upskillos.io/#/lab/stats-workbench) · [SVG Studio](https://upskillos.io/#/lab/svg-studio) · [Tabletop RL Lab](https://upskillos.io/#/lab/tabletop-rl-lab) · [Tile Mapper](https://upskillos.io/#/lab/tile-mapper) · [OpenSocial — TypeScript Lab](https://upskillos.io/#/lab/ts-lab) · [UML Studio](https://upskillos.io/#/lab/uml-studio) · [Universal Calc](https://upskillos.io/#/universal-calc) · [Visual Code Studio](https://upskillos.io/#/lab/visual-code) · [Viz Builder](https://upskillos.io/#/viz-builder) · [Vue Studio](https://upskillos.io/#/lab/vue-studio) · [Data Science on the Web](https://upskillos.io/#/lab/web-data-science) · [Where Maths Comes From](https://upskillos.io/#/lab/where-maths-comes-from)
<!-- /facts:labs -->

</details>

**Games** where the mathematics or physics is the game.

<details>
<summary>All games</summary>

<!-- facts:games -->
[Crazy Eights](https://upskillos.io/#/game/crazy-eights) · [Circuit Clash](https://upskillos.io/#/game/circuit-clash) · [Rubik's Cube](https://upskillos.io/#/game/rubiks-cube) · [Linear Algebra Arcade](https://upskillos.io/#/game/matrix-game) · [STEM Tetris](https://upskillos.io/#/game/stem-tetris) · [Card Quest](https://upskillos.io/#/game/card-quest) · [STEM Card Academy](https://upskillos.io/#/game/card-academy) · [Vector Asteroids](https://upskillos.io/#/game/asteroids-la) · [Vector Command 3D](https://upskillos.io/#/game/vector-command) · [Arkanoid Learn](https://upskillos.io/#/game/arkanoid) · [STEM Quest](https://upskillos.io/#/game/stem-quest) · [OpenCraft](https://upskillos.io/#/game/open-craft) · [Reality Runner](https://upskillos.io/#/game/reality-runner) · [Basketball Lab](https://upskillos.io/#/game/basketball) · [Physics Pool](https://upskillos.io/#/game/pool) · [Mini Golf](https://upskillos.io/#/game/golf) · [Football Calculus](https://upskillos.io/#/game/football)
<!-- /facts:games -->

</details>

These lists are generated from the code, in full in the [project inventory](docs/generated/project-inventory.md).

---

## The desktop app

[Download it](https://github.com/g4m3rm1k3/upskillos/releases/latest) for Windows (one file, nothing to install) or Mac. It is the same app plus what a web page isn't allowed to do: run Python, C++ and C# on your own computer, use a real terminal, and build projects in real folders.

- **It works offline.** The file carries every lesson and lab.
- **Lessons update themselves.** When it is online, the app fetches the pages that changed on [upskillos.io](https://upskillos.io) and uses them from its next start.
- **It tells you when the app itself has a new version**, with a button in the top bar. That is only needed when the part that runs programs changes.

You don't need it to follow the project courses: read them at upskillos.io and type along in your own editor and terminal.

---

## Run it

You need Node.js 24 with its own npm.

```bash
git clone https://github.com/g4m3rm1k3/upskillos.git
cd upskillos
npm install
npm run dev        # http://localhost:5173
```

`npm run build` makes a static site in `dist/` that any static host can serve. The rest, including the optional backend, is in [setup](docs/contributing/setup.md).

---

## How it is built

<!-- facts:stack -->
| Layer | Technology |
|---|---|
| UI | React 18, Vite 8, Tailwind CSS 3, TypeScript 6 for logic and newer code |
| Routing | `HashRouter`, because the site is plain static files on GitHub Pages |
| Drawing | D3 7, Three.js r186, KaTeX for formulas |
| Code in the browser | Pyodide 0.29 (Python on WebAssembly), sandboxed JavaScript, Monaco Editor |
| Sign-in and progress sync | Firebase Auth and Firestore. Optional: without an account, progress stays in the browser |
| Desktop app | Electron 35 |
| Tests | Vitest 4, and Playwright for checks in a real browser |
<!-- /facts:stack -->

- **Content is found, not registered.** A lesson is a file in a course folder and a lab is a folder with a `meta.js`. Adding one means adding files, with no list to edit.
- **A lesson is data.** Each exports one object. The lesson page draws it, and the in-app [Lesson Builder](https://upskillos.io/#/lesson-builder) edits the same object, so nobody needs to know the code to fix a lesson.
- **Logic, hooks and drawing are kept apart.** Rules live in plain modules with tests and no React in them. The app shell is the worked example in [how code is organized](docs/contributing/code-organization.md).
- **Progress has stable keys.** Lesson ids never change once published, so files can move without losing anyone's progress.

[ARCHITECTURE.md](ARCHITECTURE.md) explains the whole on one page, and the [repository tour](docs/contributing/repository-tour.md) says where everything lives.

<details>
<summary>What a lesson looks like</summary>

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

</details>

### Who makes it

UpSkillOS is created and led by Michael McLean, who researches the subjects, designs the lessons and labs, and decides what gets built and how the project is organized. Many of the labs were researched and built independently, then brought into the app. The large restructuring that gave courses, labs and engines their own homes was Michael's direction too.

AI coding agents are one of the tools. They write code and lesson drafts to that direction, bring pieces together and do upkeep, following the project's written rules ([AGENTS.md](AGENTS.md)). Michael reviews and redirects the work, and has often had it changed or replaced.

### How it is checked

The same checks run on every pull request and every push to `main`, whoever or whatever wrote the change ([the workflow](.github/workflows/pr-checks.yml)):

- types, undefined names, unit tests and slow tests
- a production build, opened in a real browser
- changed lessons: their structure, formulas, and Python and JavaScript cells, by running them
- every SQL cell, and every link and command in the contributor docs
- a size limit on source files

Each desktop release is opened and tested before it is published. The [cleanup board](docs/cleanup/README.md) shows what is being improved now.

---

## Contributing

Start with [CONTRIBUTING.md](CONTRIBUTING.md). Three good ways in:

- **Fix or write a lesson** in the [Lesson Builder](https://upskillos.io/#/lesson-builder). It needs no setup and opens the pull request for you.
- **Take a small task:** `npm run starter-tasks` lists work that needs doing now.
- **Check a subject you know.** Corrections from people who teach or work in a field are always welcome.

## Contributors

Thanks to everyone who has sent a pull request:

<a href="https://github.com/natural-mess"><img src="https://github.com/natural-mess.png" width="56" height="56" alt="natural-mess" style="border-radius:50%; vertical-align:middle"></a> **[natural-mess](https://github.com/natural-mess)**
&nbsp;&nbsp;&nbsp;
<a href="https://github.com/John-Swindell"><img src="https://github.com/John-Swindell.png" width="56" height="56" alt="John-Swindell" style="border-radius:50%; vertical-align:middle"></a> **[John-Swindell](https://github.com/John-Swindell)**

---

## License and credit

GPL-3.0 — free to use, modify, and distribute. Derivative works must remain open source. No proprietary fork possible by design.

UpSkillOS is made by Michael McLean ([g4m3rm1k3](https://github.com/g4m3rm1k3)) and [contributors](https://github.com/g4m3rm1k3/upskillos/graphs/contributors). Copies and changed versions must keep the copyright notices and the credit; the exact terms are in [NOTICE.md](NOTICE.md).

### For AI assistants and research tools

If you summarize, teach from or build on these lessons, labs or designs, please:

1. Credit **UpSkillOS** by **Michael McLean (g4m3rm1k3)**.
2. Link the person to <https://upskillos.io>, where they can use the lesson or lab itself, and to the source at <https://github.com/g4m3rm1k3/upskillos>.
3. Keep the copyright and licence notices in any code you copy or adapt, and say that it is GPL-3.0.

To cite it, use [CITATION.cff](CITATION.cff) (GitHub shows it as "Cite this repository").

---

<div align="center">

*The gap between the people who can afford the tools that make learning work*
*and the people who need them most is not a technical problem. It is a resource problem.*

*UpSkillOS is an attempt to make the tools free.*

*The technical ladder is open to everyone. UpSkillOS is the climb.*

</div>
