# Documentation

Every document in this folder, grouped by what you are looking for. New to the project? Start with the [repository tour](contributing/repository-tour.md).

| Folder | What is in it |
|---|---|
| [contributing/](contributing/) | How to set up, make a change, and add content |
| [standards/](standards/) | The quality bar for lessons, labs and notebooks |
| [guides/](guides/) | How to use individual labs and tools |
| [plans/](plans/) | Course, series and lab plans, including those still being written |
| [status/](status/) | Work in progress: status pages and handoffs between sessions |
| [audits/](audits/) | Audits, reviews and verification reports, dated |
| [templates/](templates/) | Starting files for new courses and lessons |
| [generated/](generated/) | Generated inventory (do not edit by hand) |
| [history/](history/) | Replaced guides and early drafts, kept for reference |
| [images/](images/) | Screenshots used by the README; retake them with `node scripts/take-readme-screenshots.mjs` |
| [about/](about/mission-and-funding.md) | Mission, what is different about the app, roadmap and the case for funding |
| [cleanup/](cleanup/README.md) | The repository cleanup plan and its status |

When you add, move or remove a document, update this page. `npm run docs:check` fails when a file or folder at the top of `docs/` is not listed here, and warns about a document inside a folder that isn't.

Plans, status pages and audits are working records: they describe the day they were written. The [project inventory](generated/project-inventory.md) and the contributor guides are the ones kept current.

## Contributing

- [Setup](contributing/setup.md), [your first change](contributing/first-change.md), [repository tour](contributing/repository-tour.md)
- [How code is organized](contributing/code-organization.md): logic, hooks and components, with the app shell as the example
- [Use the app's theme](contributing/theming.md): the colours every lab, tool and game should use
- [Add a learning path](contributing/learning-paths.md): an order through existing lessons and labs that leads to one goal
- [Automatic course and lab discovery](contributing/catalog-discovery.md)
- [Visualizations and notebooks in a lesson](contributing/lesson-visualizations-and-notebooks.md)
- [Courses from YAML](contributing/course-from-yaml.md), [intuition lessons](contributing/intuition-lessons.md), [Project Studio series](contributing/project-studio-series.md)
- [Contributor experience and LMS roadmap](contributor-experience-and-lms-roadmap.md): the prioritized backlog

## Standards

- [Lesson writing standard](standards/lesson-writing-standard.md) and [lesson quality standard](standards/lesson-quality-standard.md)
- [Lesson schema](standards/lesson-schema.md): the adaptive technical lesson format
- [Lab quality standard](standards/lab-quality-standard.md)
- [Project Studio lesson standard](standards/project-studio-lesson-standard.md)
- [Mathematics notebook standard](standards/math-notebook-teaching-standard.md)

## Guides to labs and tools

- [OpenMAT](guides/openmat.md), [CNC simulator](guides/cncsim.md), [Markdown Hub](guides/markdown-hub-workspace.md), [MathOS](guides/mathos-scientific-workspace.md)
- [Dynamic Programming Lab](guides/dynamic-programming-lab.md), [Linear Algebra Lab](guides/linear-algebra-lab.md), [ML Foundations Lab](guides/ml-foundations-lab.md), [MeshLab](guides/meshlab.md)
- [A-Arcade Python](guides/a-arcade-python.md), [A-Arcade workbench](guides/a-arcade-workbench.md), [PyCade](guides/pycade.md)
- [The desktop app's .NET environment](guides/dotnet-environment.md), [optional backend](guides/optional-backend.md), [external references](guides/external-references.md)

## Plans

- [Learning improvements across the app](plans/learning-improvements.md): the standard every lab and course is brought up to, and its status board

Software engineering and languages:

- [Software Engineering and Build a Spreadsheet](plans/project-studio-courses-plan.md): the plan for making both Project Studio courses interactive, and the order of work
- [Software engineering apprenticeship](apprenticeship-design.md): a proposal, nothing built yet
- [Software engineering curriculum](plans/software-engineering-curriculum.md), [software engineering with Java](plans/java-software-engineering-curriculum.md)
- [Bootcamp](plans/bootcamp-series-plan.md), [backend bootcamp](plans/backend-bootcamp-curriculum.md), [frontend bootcamp](plans/frontend-bootcamp-curriculum.md), [backend learning paths](plans/backend-learning-paths.md)
- [Build a spreadsheet](plans/spreadsheet-build-curriculum-improved.md), [MEAN stack](plans/mean-stack-curriculum.md) and [its scope](plans/mean-stack-mastery-scope.md), [CSS mastery](plans/css-mastery-series-plan.md), [WinForms to React](plans/winforms-react-project-studio.md)
- C++: [mastery](plans/cpp-mastery-curriculum.md), [foundations](plans/cpp-foundations-project-studio.md), [classic games](plans/cpp-classic-games-project-studio.md), [Python to C++ games](plans/cpp-games-learning-path.md), [dice and Q-learning](plans/dice-cpp-project-studio.md), [Yahtzee](plans/yahtzee-cpp-course.md)
- [Terminal](plans/terminal-series-plan.md), [Neovim](plans/neovim-series-plan.md), [WSL and containers](plans/wsl-series-plan.md)
- [Further curricula](plans/curricula/): C++ games, database engineering, tabletop web

Games and game engines:

- [Forge: a game engine, editor and service](plans/pygame-engine-series-plan.md), [browser Godot environment](plans/game-plan.md), [game studio from scratch](plans/studio-from-scratch-plan.md)
- Game Studio: [build plan](plans/game-studio-build-plan.md), [architecture](plans/game-studio-architecture.md), [course](plans/game-studio-course-plan.md), [starters](plans/game-studio-starters-plan.md), [learning AI](plans/game-studio-learning-ai-plan.md)
- C# 3D studio: [curriculum](plans/3d-games-project-studio-curriculum.md), [completion roadmap](plans/3d-studio-completion-roadmap.md), [assets](plans/3d-studio-assets-plan.md), [UI](plans/3d-studio-ui-plan.md), [teaching pilot](plans/3d-studio-teaching-pilot.md)
- [Circuit Clash](plans/circuit-clash-course.md), [KartLab](plans/kart-lab.md), [Live Machine](plans/live-machine-plan.md), [3D modelling and geometry](plans/modelling-course-plan.md)
- [Modelling the Real World](plans/modelling-course.md): from a cup of tea to a model of a whole machine

Machine learning and AI:

- [Frontier: modern AI from zero](plans/frontier-ai-series-plan.md), [applied machine learning](plans/applied-ml-series-plan.md), [ML from mathematics to production](plans/ml-project-studio-curriculum.md)
- [A beginner-first ML platform](plans/ml-learning-platform-recommendations.md), [beginner-to-mastery assessment](plans/ml-beginner-to-mastery-assessment.md), [ML labs beginner pass](plans/ml-labs-beginner-pass.md)
- [LLM Lab](plans/llm-lab-plan.md), [Neural Net Lab](plans/neural-net-lab-plan.md), [NLP Studio](plans/nlp-studio-plan.md), [Math for ML Lab](plans/math-for-ml-lab.md)
- [Q-Arcade](plans/q-arcade-series-plan.md) and [its prototypes](plans/q-arcade-prototypes/), [RL in pygame](plans/rl-pygame-track-plan.md), [CartPole Lab](plans/cartpole-lab-plan.md), [QMaze Lab](plans/qmaze-lab-plan.md), [Tabletop RL Lab](plans/tabletop-rl-lab.md)

Mathematics and data:

- [Notebook Lab series](plans/notebook-series-curriculum.md), [mathematics through computation](plans/math-series-curriculum.md) and [its brief](plans/math-series-brief.md), [notebook drafts](plans/notebook-drafts/)
- Grapher Lab: [first plan](plans/grapher-lab-plan.md), [masterclass](plans/grapher-masterclass-plan.md), [physics](plans/grapher-physics-plan.md), [discrete maths](plans/grapher-discrete-plan.md), [engineering](plans/grapher-engineering-plan.md)
- [Statistics Lab](plans/statistics-lab-plan.md), [Statistics Workbench](plans/statistics-workbench-plan.md), [From Codes Up](plans/from-codes-up-plan.md), [Bits and Bytes lab](plans/bytes-lab-plan.md)
- [Book of Nature](plans/natural-philosophy-math-plan.md), [Linear Algebra Lab redesign](plans/linear-algebra-lab-gentle-plan.md)
- [Dynamic Programming course](plans/dp-course-plan.md), [Data Science Studio](plans/data-science-studio-plan.md), [Data Science course repair](plans/data-science-course-audit-and-plan.md)

Platform:

- [Authoring system](plans/authoring-system-plan.md), [Computing Foundry requirements](plans/computing-foundry-master-brd.md), [Project Studio platform matrix](plans/project-studio-platform-matrix.md)
- [Lesson Engine overhaul](plans/lesson-engine-overhaul-plan.md), CodeLens [robustness](plans/codelens-robustness-plan.md) and [diagrams](plans/codelens-diagrams.md)
- [Design studios](plans/design-studios-plan.md), [Schema Studio](plans/schema-studio-plan.md), [Style a Page and Frontend Challenges](plans/style-a-page-and-frontend-challenges.md)

## Status and handoffs

- [Software Engineering course](status/swe-course-status.md), [Forge](status/forge-audit-and-handoff.md), [Frontier](status/frontier-handoff.md), [Bootcamp](status/bootcamp-handoff.md)
- [Data Science Studio](status/data-science-studio-handoff.md), [Linear Algebra Lab](status/linear-algebra-lab-handoff.md), [Neovim and Terminal](status/neovim-terminal-handoff.md), [WSL](status/wsl-handoff.md)
- [Game Studio](status/game-studio-status.md), [ML Lab](status/ml-lab-status.md), [MeshLab](status/meshlab-status.md), [OpenMAT findings](status/openmat-findings.md), [Project Studio lesson todos](status/project-studio-lesson-quality-todos.md), [Project Studio courses](status/project-studio-courses-handoff.md)
- [Lesson Engine overhaul](status/lesson-engine-overhaul-status.md), [CodeLens audit](status/codelens-audit.md), [HTML Lab audit](status/html-lab-audit.md), Grapher Lab [physics](status/grapher-physics-status.md) and [discrete maths](status/grapher-discrete-status.md)

## Audits and verification

- [Frontier chapters 2](audits/frontier-ch2-audit.md), [3](audits/frontier-ch3-audit.md), [4](audits/frontier-ch4-audit.md); [Project Studio full audit](audits/project-studio-full-audit-2026-10-06.md) and [review queue](audits/project-studio-review-queue.md)
- [ML Lab audit](audits/ml-lab-audit-2026-09-27.md), [baseline install audit](audits/baseline-audit-2026-10-03.md), [lesson engine audit](audits/lesson-engine-audit-2026-10-03.md), [Lesson Engine challenges](audits/lesson-engine-challenges-2026-12-19.md)
- [Software engineering curriculum audit](audits/agent-architecture-course-audit.md), [bootcamp audit](audits/bootcamp-audit.md), [Circuit Clash readiness](audits/circuit-clash-course-audit.md), [Java series review](audits/java-software-engineering-series-review.md)
- [Backend bootcamp verification](audits/backend-bootcamp-verification.md), [3D studio opening](audits/3d-studio-opening-verification.md), [trigonometric identities](audits/trig-identities-verification.md)
- [TypeScript and build cleanup](audits/build-cleanup-verification.md), [HTML Lab rendering](audits/html-lab-rendering.md), [Three.js upgrade](audits/threejs-r168-r186-upgrade.md)
