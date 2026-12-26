// Curriculum navigation groups discovered tracks without changing lesson ids,
// discovery paths, or the project key used to remember each chapter's folder.
//
// A series claims every discovered track whose folder starts with its prefix. Its listed
// chapters come first, in the order given; a newly discovered track with the prefix joins it
// automatically (before `insertBefore`, when that chapter exists, else at the end).
import { learningProfile } from './learningProfile.js';

export const SERIES = [
  {
    key: 'winforms',
    label: 'WinForms to React — Practical Forms from Zero C#',
    prefix: 'winforms-',
    sharedProject: true,
    chapters: [
      ['winforms-start', '01 · C# for Python Scripters'],
      ['winforms-forms', '02 · Build and Validate Windows Forms'],
      ['winforms-workflow', '03 · Save, Open and Recover'],
      ['winforms-react', '04 · React and a C# Host'],
    ],
    planned: 'Build FormDesk in one folder: C# explained through Python, Windows Forms controls and events, shared validation, defensive JSON files, and a React interface hosted by WebView2. Windows and the .NET 10 SDK are required; Node and WebView2 are introduced in the final chapter. No Mastercam SDK or add-in integration is assumed or taught. Editorial, learner and rendered native-interface review remain open. See docs/plans/winforms-react-project-studio.md.',
  },
  {
    key: 'pyinternals',
    label: 'Python Internals — C, CPython and Speed',
    prefix: 'pyinternals-',
    chapters: [
      ['pyinternals-c-bridge', '01 · C for Python Programmers'],
      ['pyinternals-cpython', '02 · Inside CPython'],
      ['pyinternals-extensions', '03 · C and C++ Extensions'],
      ['pyinternals-cpp-ds', '04 · C++ Data Structures for Python Programmers'],
      ['pyinternals-performance', '05 · Profiling, NumPy, Cython and Numba'],
    ],
    planned: 'C from a Python point of view, how CPython runs code, writing C and C++ extensions, and making Python fast. Needs a C/C++ compiler and Python. Authored by Sonnet; its checks were repaired to the check format and the extensions chapter has no file checks yet. Editorial and learner review remain open.',
  },
  {
    key: 'data',
    label: 'Database Engineering — SQL to Reliable Applications',
    prefix: 'data-',
    sharedProject: true,
    chapters: [
      ['data-foundations', '01 · First Queries and Trustworthy Records'],
      ['data-model', '02 · Design Before Adding Tables'],
      ['data-normalize', '03 · Relational Design and Durable Facts'],
      ['data-query', '04 · Query One Table Accurately'],
      ['data-joins', '05 · Combine Related Records'],
      ['data-reports', '06 · Reporting Without Misleading Numbers'],
      ['data-writes', '07 · Change Data Deliberately'],
      ['data-postgres', '08 · Move to PostgreSQL'],
      ['data-python', '09 · Application Code from the Beginning'],
      ['data-concurrency', '10 · Concurrent Users and Retries'],
      ['data-access', '11 · Permissions and Service Boundaries'],
      ['data-migrations', '12 · Migrations and Compatibility'],
      ['data-performance', '13 · Performance from Measurements'],
      ['data-operations', '14 · Operating and Recovering the System'],
      ['data-capstone', '15 · Engineering Capstone and Transfer'],
    ],
    planned: 'Standalone beginner series building Issue Desk: teams, projects, tickets, permissions and reporting. Fifteen chapters are written: SQL queries and constraints, design and relationships, accurate queries, joins, reporting, deliberate writes, PostgreSQL, application code in Python, concurrent edits, permissions and service boundaries, migrations, performance, operations and recovery, and a capstone. The plan is in docs/plans/curricula/database-engineering.md. No prior course is required. Learner and platform review remain open.',
  },
  {
    key: 'mean',
    label: 'MEAN Stack — Build a Task Board with Database Design',
    prefix: 'mean-',
    sharedProject: true,
    chapters: [
      ['mean-start', '01 · Requirements and a First Node Program'],
      ['mean-model', '02 · Design Documents and Relationships'],
      ['mean-database', '03 · MongoDB Constraints and Indexes'],
      ['mean-api', '04 · Express APIs and Concurrent Edits'],
      ['mean-angular', '05 · Angular Forms and HTTP State'],
      ['mean-quality', '06 · Integration Tests and Schema Evolution'],
    ],
    planned: 'For basic JavaScript learners seeking depth. The authored first-app milestone includes language practice, identity/closures, async cancellation, relational/document modeling, a local MEAN board and tests. Full TypeScript, advanced Angular/RxJS, security, transactions, reliable workflows and production operations are required later stages, not yet authored. Coverage and mastery evidence: docs/plans/mean-stack-mastery-scope.md. Editorial, learner and Desktop review remain open.',
  },
  {
    key: 'tabletop',
    label: 'Tabletop Workshop — Beautiful Games and a Learning Opponent',
    prefix: 'tabletop-',
    sharedProject: true,
    chapters: [
      ['tabletop-start', '01 · Your First Page and the Game'],
      ['tabletop-language', '02 · JavaScript from the Beginning'],
      ['tabletop-play', '03 · A Playable Turn in One File'],
      ['tabletop-design', '04 · Design with CSS'],
      ['tabletop-tools', '05 · Modules, Tests and Reproducible Experiments'],
      ['tabletop-rules', '06 · Complete Yahtzee Rules'],
      ['tabletop-pig', '07 · Pig and Shared Boundaries'],
      ['tabletop-interface', '08 · SVG and a Beautiful Interface'],
      ['tabletop-three', '09 · A Three.js Table'],
      ['tabletop-learning', '10 · Learn a Pig Policy with Q-learning'],
      ['tabletop-lab', '11 · Train, Inspect and Play Your Model'],
      ['tabletop-release', '12 · Release and Extend the Collection'],
    ],
    planned: 'Standalone beginner path from an empty folder through HTML, CSS, JavaScript, SVG, Three.js and tabular Q-learning. Builds complete Yahtzee against a simple heuristic and short-match Pig against a trainable Q-table. No C++ course required. Additional games, full-Yahtzee machine learning and neural networks are extensions. Editorial, learner and cross-platform review remain open; see docs/plans/curricula/tabletop-web-series.md.',
  },
  {
    // Plan and status: docs/plans/bootcamp-series-plan.md.
    key: 'spreadsheet-build',
    label: 'Build a Spreadsheet — Bootcamp 1: Professional Foundations',
    prefix: 'spreadsheet-build',
    chapters: [['spreadsheet-build', 'Sprints 0 to 11 · From the Terminal to React']],
  },
  {
    // Curriculum: docs/plans/software-engineering-curriculum.md. Conventions and status: docs/status/swe-course-status.md.
    // One folder for the whole course; each project is a subfolder of it (kit/, blockfall/, ...).
    key: 'swe',
    label: 'Software Engineering for the Age of AI',
    prefix: 'swe-',
    sharedProject: true,
    chapters: [
      ['swe-s01-ignition', '01 · Ignition: First Principles and First Controls'],
      ['swe-s02-deciding', '02 · Deciding: Options, Data and Specifications'],
      ['swe-s03-structure', '03 · Structure: Boundaries, Design and Keeping Code Clean'],
    ],
    planned: 'For programmers comfortable in at least one language. Computer science and software engineering from the bottom up, taught through several projects that grow side by side (Kit, Blockfall, Ledger, a C# web framework and more), so you can design systems and steer whoever builds them. Stages 1 and 2 are written and stage 3 is in progress; later stages follow the curriculum in docs/plans/software-engineering-curriculum.md. Reviews and learner walkthroughs remain open.',
  },
  {
    // Plan, chapter map and status: docs/plans/terminal-series-plan.md.
    key: 'term',
    label: 'The Terminal — zsh from Zero',
    prefix: 'term-',
    sharedProject: true,
    chapters: [['term-basics', '01 · Find Your Way and Lay Out a Project']],
    planned: 'Chapter 1 (navigation, files, redirection, PATH, variables, exit codes) is written. Pipes and text tools, processes, Git, shell scripts, shell configuration and remote work are planned in docs/plans/terminal-series-plan.md. Written for zsh on macOS; bash on Linux and WSL work the same. A PowerShell edition is planned separately.',
  },
  {
    // Plan, chapter map, practice design and status: docs/plans/neovim-series-plan.md.
    key: 'nvim',
    label: 'Neovim — From First Keystroke to Fluency',
    prefix: 'nvim-',
    sharedProject: true,
    chapters: [
      ['nvim-start', '01 · Modes, Saving and a First Server'],
      ['nvim-motions', '02 · Motions'],
      ['nvim-operators', '03 · Operators and the Dot'],
      ['nvim-textobjects', '04 · Text Objects'],
    ],
    planned: 'Builds Shelf, a bookmark app with a Node backend and a plain HTML/CSS/JavaScript frontend, entirely in Neovim, with timed keystroke drills and spaced review so the keys become habits. Chapters 1 to 4 (modes, saving, motions, operators and text objects) are written; search and substitute, visual mode, files and windows, and configuration with a fuzzy finder and a language server are planned in docs/plans/neovim-series-plan.md.',
  },
  {
    key: 'backend',
    label: 'Backend Developer Bootcamp — APIs, Data and Architecture',
    prefix: 'backend-',
    // Each framework builds a different application in its own remembered folder.
    sharedProject: false,
    chapters: [
      ['backend-fastapi', '01 · FastAPI — Equipment Booking'],
      ['backend-django', '02 · Django — Service Desk'],
      ['backend-aspnet', '03 · ASP.NET Core — Stock Reservations'],
      ['backend-nestjs', '04 · NestJS — Webhook Inbox'],
    ],
    planned: 'Standalone framework projects progress through command-line setup, data boundaries, authorization, transactions, testing and operational handoffs. Guided local reference applications and Desktop checks are verified on macOS, with independent advanced extensions assigned; learner review and production deployment validation remain open. Full-stack integration is a separate follow-on series. See docs/plans/backend-bootcamp-curriculum.md.',
  },
  {
    key: 'frontend',
    label: 'Frontend Developer Bootcamp — From Zero to Portfolio',
    prefix: 'frontend-',
    sharedProject: true,
    chapters: [
      ['frontend-start', '01 · First Page and Developer Tools'],
      ['frontend-design', '02 · Design a Responsive Café Site'],
      ['frontend-javascript', '03 · JavaScript and a Budget Calculator'],
      ['frontend-planner', '04 · A Task Planner That Remembers'],
      ['frontend-api', '05 · Book Finder and HTTP APIs'],
      ['frontend-bootstrap', '06 · Bootstrap Service Dashboard'],
      ['frontend-react', '07 · React Reading List'],
      ['frontend-tailwind', '08 · Tailwind and a Component System'],
      ['frontend-quality', '09 · TypeScript, Testing and Accessibility'],
      ['frontend-production', '09+ · Production React and Browser Testing'],
      ['frontend-ship', '10 · Portfolio, Deployment and Capstone'],
    ],
    planned: 'Start with no coding experience and build a portfolio through HTML, handmade CSS, UI/UX, JavaScript, APIs, Bootstrap, React and Tailwind. Includes a typed React app, routing, browser regression tests, release automation and an independent capstone. Editorial and learner review remain required; server rendering and backend authentication are follow-on topics. See docs/plans/frontend-bootcamp-curriculum.md.',
  },
  {
    // Plan, chapter map and status: docs/plans/css-mastery-series-plan.md.
    key: 'ui-mastery',
    label: 'CSS & Interface Engineering — Design Systems, UI/UX and Polish',
    prefix: 'ui-',
    sharedProject: true,
    chapters: [
      ['ui-foundations', '01 · The Design Eye — Spacing, Typography and Visual Rhythm'],
      ['ui-layouts', '02 · Layout Intuition — Flexbox, Grid, Subgrid and Container Queries'],
      ['ui-tokens', '03 · Color Systems, Depth and Dark Mode'],
      ['ui-interactions', '04 · Interaction Design, Motion and Micro-States'],
      ['ui-forms', '05 · Form UX, Data Density and Accessible Controls'],
      ['ui-capstone', '06 · Capstone — The Production Web App'],
      ['ui-game', '07 · Playable CSS & DOM Game — 3D Perspective and Grid Matrix'],
    ],
    planned: 'Demystifies CSS and interface engineering from first principles. Builds a high-converting showcase, application workspace, analytics cards, interactive components, accessible forms, a complete production productivity app, and a playable 3D CSS/DOM game. Teaches design tokens, 4px/8px spatial rhythm, modular typography scales, fluid sizing with clamp(), Flexbox, CSS Grid, Subgrid, Container Queries, oklch() color spaces, WCAG 2.2 accessibility, dark mode, 3D card tilt physics, skeleton shimmers, and responsive pivots. See docs/plans/css-mastery-series-plan.md.',
  },
  {
    key: 'games3d',
    label: 'Build a 3D Game Studio — Then Make Games',
    prefix: 'games3d-',
    sharedProject: true,
    chapters: [['games3d-foundations', '01 · Scene Data, a 3D Viewport and Editing']],
    planned: 'Scene editing, undo/redo, versioned save/open, visible box sizing and saved per-object dimensions, native UI layout, interaction states and dark/light modes, and an early native Q-learning playground are available. Play/Stop, export and genre projects are planned in docs/plans/3d-games-project-studio-curriculum.md. Circuit Clash remains a separate reference course.',
  },
  {
    key: 'cpp-mastery',
    label: 'C++ — From Zero to Mastery',
    prefix: 'cpp-',
    position: 2,
    insertBefore: 'cpp-game',
    chapters: [
      ['cpp-foundations', 'Tools of the Trade'],
      ['cpp-language-basics', 'Language Foundations'],
      ['cpp-memory', 'Memory, Lifetime and Ownership'],
      ['cpp-classes', 'Classes and Abstraction'],
      ['cpp-generic', 'Generic Programming'],
      ['cpp-dsa', 'Data Structures and Algorithms'],
      ['cpp-engineering', 'Software Engineering'],
      ['cpp-systems', 'Systems Programming'],
      ['cpp-networking', 'Networking'],
      ['cpp-graphics', 'Graphics from First Principles'],
      ['cpp-engines', 'Games and Engines'],
      ['cpp-game', 'Game Project: Pong'],
    ],
    planned: 'Further games, engine chapters and advanced mastery chapters are planned.',
  },
  {
    // Plan, chapter map and status: docs/plans/cpp-games-learning-path.md.
    key: 'dice-learning',
    label: 'C++ Games — From Python Scripts to Vulkan',
    prefix: 'dice-path-',
    position: 3,
    chapters: [
      ['dice-path-start', 'Start here · Meet the game and write C++'],
      ['dice-path-state', 'State and tests · References, collections and classes'],
      ['dice-path-objects', 'Objects and files · Construction, ownership and interfaces'],
        ['dice-path-project', 'Build the project · Shared rules and repeatable builds'],
        ['dice-path-learning', 'Learn from decisions · Probability and action values'],
    ],
      planned: 'Upcoming chapters are still being authored: Q-learning and evaluation, SDL3, graphics and Vulkan. A full-stack application branch is also planned.',
  },
  {
    // Plan, chapter map and status: docs/plans/ml-project-studio-curriculum.md.
    key: 'ml-production',
    label: 'Machine Learning — From Mathematics to Production',
    prefix: 'ml-',
    chapters: [
      ['ml-software', '00 · Python Becomes Software: Text Analysis CLI'],
      ['ml-data', '01 · Data: Dataset Explorer'],
      ['ml-math', '02 · Mathematics Through Computation'],
      ['ml-first-model', '03 · Your First Model: Predict a Number'],
      ['ml-web', '04 · Web + ML: The Prediction Web App'],
      ['ml-database', '05 · Databases: The Experiment Database'],
      ['ml-security', '06 · Authentication and Security: Multi-user Studio'],
      ['ml-evaluation', '07 · Evaluation: Is the Model Any Good?'],
      ['ml-classification', '08 · Classification: A Spam Detector'],
      ['ml-trees', '09 · Trees and Neighbours: Predicting Defects'],
      ['ml-clustering', '10 · Clustering: Customer Segments'],
      ['ml-pca', '11 · Dimensionality Reduction: Inspection Data'],
      ['ml-neural', '12 · Neural Networks: A Tolerance Zone'],
      ['ml-pytorch', '13 · PyTorch: Reading Handwritten Digits'],
      ['ml-nlp', '14 · NLP: Maintenance Work Orders'],
      ['ml-studio', '15 · Production ML: The Defect Studio'],
      ['ml-capstone', '16 · Capstone: Your Own ML Product'],
      ['ml-timeseries', '17 · Advanced: Time Series, a Spindle Bearing Watch'],
      ['ml-boosting', '18 · Advanced: Boosting and SVMs'],
    ],
    planned: 'More optional advanced tracks are planned: sequence models and transformers, retrieval, and recommender systems. The full map is in docs/plans/ml-project-studio-curriculum.md.',
  },
  {
    // Plan, lesson standard, chapter map and status: docs/plans/applied-ml-series-plan.md.
    key: 'applied-ml',
    label: 'Applied Machine Learning — From Zero to Real Tools',
    prefix: 'aml-',
    chapters: [
      ['aml-python', '00 · Python from Zero: A CI Report'],
      ['aml-project', '01 · A Project of Its Own'],
      ['aml-pandas', '02 · pandas, Rebuilt by Hand'],
      ['aml-seeing', '03 · Seeing Data: Your First Streamlit App'],
      ['aml-git', '04 · Your Own Data: Git History'],
      ['aml-vectors', '05 · Vectors and Similarity: Duplicate Bug Reports'],
      ['aml-change', '06 · Change and Slopes'],
      ['aml-first-model', '07 · Your First Model: When Will a Test Blow Its Budget?'],
      ['aml-evaluation', '08 · Is It Any Good?'],
      ['aml-flaky', '09 · Will This Run Fail? A Flaky-Test Detector'],
      ['aml-text', '10 · Triaging Bug Reports'],
      ['aml-trees', '11 · A Risky-Change Warning'],
      ['aml-anomaly', '12 · Latency Anomalies and Clustering'],
      ['aml-neural', '13 · Neural Networks from Scratch, then PyTorch'],
      ['aml-shipping', '14 · Shipping the Toolkit'],
      ['aml-service', '15 · A Model Service'],
      ['aml-workflow', "16 · ML in the Team's Workflow"],
      ['aml-capstone', '17 · Capstone: Your Own Tool on Your Own Data'],
    ],
    planned: 'Applied Machine Learning is being written chapter by chapter, from Python basics up. The full map is in docs/plans/applied-ml-series-plan.md.',
  },
  {
    // Plan, chapter map and status: docs/plans/q-arcade-series-plan.md.
    key: 'qarcade',
    label: 'Q-Arcade — Q-learning by Building Games in pygame',
    prefix: 'qarcade-',
    // Every chapter builds the same q-arcade project, so they share one folder (key 'qarcade').
    sharedProject: true,
    chapters: [
      ['qarcade-setup', '00 · Setup'],
      ['qarcade-corridor', '01 · Q-learning in Five Cells'],
      ['qarcade-cartpole', '02 · CartPole with a Table'],
      ['qarcade-networks', '03 · From a Table to a Network'],
      ['qarcade-actor-critic', '04 · Actor-Critic on CartPole: A2C and A3C'],
      ['qarcade-qmaze', '05 · QMaze with a Table'],
      ['qarcade-qmaze-dqn', '06 · Deep Q-learning on QMaze'],
      ['qarcade-cartpole-dqn', '07 · Deep Q-learning on CartPole'],
      ['qarcade-pacman', '08 · Pac-Man, Built in Stages'],
      ['qarcade-pixels', '09 · Learning from What It Sees'],
      ['qarcade-capstone', '10 · Capstone'],
    ],
    planned: 'Q-Arcade is being written chapter by chapter: actor-critic (A2C and A3C) on CartPole, deep Q-learning on CartPole, then a Pac-Man clone with generated mazes. The full map is in docs/plans/q-arcade-series-plan.md.',
  },
  {
    // Plan, chapter map and status: docs/plans/pygame-engine-series-plan.md.
    key: 'forge',
    label: 'Forge — Learn Software Engineering by Building a Game Engine in Python',
    prefix: 'forge-',
    chapters: [
      ['forge-tools', '00 · Tools of the Trade'],
      ['forge-script', '01 · A Game in One File'],
      ['forge-functions', '02 · Functions You Can Test'],
      ['forge-classes', '03 · Objects and Data'],
      ['forge-package', '04 · A Real Project'],
      ['forge-data', '05 · Levels Are Data'],
      ['forge-saving', '06 · Data That Outlives the Program'],
      ['forge-records', '07 · Players, Sessions and Statistics'],
      ['forge-second-game', '08 · A Second Game'],
      ['forge-engine', '09 · The Boundary'],
      ['forge-nodes', '10 · Nodes and the Scene Tree'],
      ['forge-input-signals', '11 · Input and Signals'],
      ['forge-physics', '12 · Physics'],
      ['forge-sprites', '13 · Sprites, Animation and Sound'],
      ['forge-world', '14 · Camera, HUD and Tilemaps'],
      ['forge-ui', '15 · Menus, HUDs and Dialogue'],
      ['forge-scenes', '16 · Scenes Are Files'],
      ['forge-scripts', '17 · Scripts on Nodes'],
      ['forge-resources', '18 · Resources and Importing'],
      ['forge-game-ai', '19 · Game AI Before Learning'],
      ['forge-procgen', '20 · Generated Worlds'],
      ['forge-editor-tiny', '21 · The Smallest Editor'],
      ['forge-editor-model', "22 · The Editor's Architecture"],
      ['forge-editor-viewport', '23 · The Viewport'],
      ['forge-editor-project', '24 · Save, Undo and Play'],
      ['forge-editor-files', '25 · The FileSystem Dock'],
      ['forge-editor-plugins', '26 · Editor Plugins'],
      ['forge-editor-help', '27 · Shortcuts and Help'],
      ['forge-editor-tutorials', '28 · Tutorials and Examples Inside Forge'],
      ['forge-3d-space', '29 · Space, Vectors and Matrices'],
      ['forge-3d-raster', '30 · A Renderer by Hand'],
      ['forge-3d-light', '31 · Light and Surfaces'],
      ['forge-3d-rotation', '32 · Rotation and Cameras'],
      ['forge-3d-gpu', '33 · The Graphics Card'],
      ['forge-3d-nodes', '34 · 3D Nodes'],
      ['forge-3d-game', '35 · A 3D Game'],
      ['forge-library-api', '36 · An API'],
      ['forge-library-db', '37 · Its Database'],
      ['forge-library-users', '38 · Users and Security'],
      ['forge-library-client', '39 · The Editor Meets the Server'],
      ['forge-library-deploy', '40 · Running It for Real'],
      ['forge-net-sockets', '41 · Two Programs, One Game'],
      ['forge-net-play', '42 · Playing Together over a LAN'],
      ['forge-under-python', '43 · Under Python'],
      ['forge-ml-env', '44 · The Game as an Environment'],
      ['forge-ml-qlearning', '45 · Learning to Act'],
      ['forge-ml-search', '46 · Learning Without Gradients'],
      ['forge-ml-data', '47 · Learning from Data'],
      ['forge-ml-neural', '48 · Neural Networks'],
      ['forge-ml-dqn', '49 · Deep Q-Learning'],
      ['forge-ml-policy', '50 · Learning the Policy Directly'],
      ['forge-ml-ppo', '51 · PPO'],
      ['forge-ml-selfplay', '52 · Search and Self-Play'],
      ['forge-ml-3d', '53 · Agents in 3D'],
      ['forge-ml-in-forge', '54 · Machine Learning as a Forge Feature'],
      ['forge-export', '55 · Export, Like Godot'],
      ['forge-docs', '56 · Documentation and the Forge Course'],
      ['forge-release', '57 · Releasing Forge'],
      ['forge-health', '58 · Keeping It Healthy'],
      ['forge-capstone', '59 · Capstone'],
    ],
    planned: 'Forge is being written chapter by chapter. The full map is in docs/plans/pygame-engine-series-plan.md.',
  },
  {
    // Plan, chapter map and status: docs/plans/frontier-ai-series-plan.md.
    key: 'frontier',
    label: 'Frontier — Modern AI from First Principles',
    prefix: 'frontier-',
    chapters: [
      ['frontier-setup', '00 · A Real Project'],
      ['frontier-engineering', '01 · From Script to Software'],
      ['frontier-cs', '02 · The Computer Science You Need'],
      ['frontier-tools', '03 · Debugging and Speed'],
      ['frontier-vectors', '04 · Vectors and Matrices'],
      ['frontier-calculus', '05 · Slopes and Gradients'],
      ['frontier-probability', '06 · Probability by Simulation'],
      ['frontier-information', '07 · Information'],
      ['frontier-first-model', '08 · A Line Through the Points'],
      ['frontier-classify', '09 · Yes or No, Then One of Ten'],
      ['frontier-generalise-basics', '10 · Does It Work on New Data?'],
      ['frontier-lab', '11 · Your Experiment Harness'],
      ['frontier-scalar-grad', '12 · Autograd on Single Numbers'],
      ['frontier-tensor-grad', '13 · Autograd on Tensors'],
      ['frontier-pytorch', '14 · A Tiny PyTorch, Then the Real One'],
      ['frontier-gpu', '15 · What a GPU Is'],
      ['frontier-init', '16 · Starting Weights'],
      ['frontier-norm', '17 · Normalisation and Residuals'],
      ['frontier-optim', '18 · Optimisers, Derived'],
      ['frontier-debug', '19 · Debugging Training'],
      ['frontier-generalise', '20 · Why Deep Networks Generalise'],
      ['frontier-bandits', '21 · Explore or Exploit'],
      ['frontier-mdp', '22 · Planning When You Know the Rules'],
      ['frontier-qlearning', '23 · Q-learning'],
      ['frontier-dqn', '24 · Deep Q-learning'],
      ['frontier-policy', '25 · Learning the Policy Directly'],
      ['frontier-ngram', '26 · Predicting the Next Character'],
      ['frontier-mlp-lm', '27 · A Neural Language Model'],
      ['frontier-bpe', '28 · Tokenisation'],
      ['frontier-word2vec', '29 · Word Vectors'],
      ['frontier-rnn', '30 · Recurrent Networks'],
      ['frontier-lstm', '31 · LSTM and GRU'],
      ['frontier-seq2seq', '32 · The First Attention'],
      ['frontier-attention', '33 · Self-Attention by Hand'],
      ['frontier-transformer', '34 · The Transformer Block'],
      ['frontier-gpt', '35 · Your Own GPT'],
      ['frontier-sampling', '36 · Generating Text'],
      ['frontier-gpt2', '37 · Real Models: GPT-2 and Hugging Face'],
      ['frontier-open-model', '38 · A Modern Open Model, Rebuilt'],
      ['frontier-flops', '39 · Counting Compute and Memory'],
      ['frontier-scaling', '40 · Scaling Laws, Measured'],
      ['frontier-quantise', '41 · Smaller Numbers'],
      ['frontier-flash', '42 · Faster Attention'],
      ['frontier-parallel', '43 · Training on Many GPUs, Simulated'],
      ['frontier-moe-ssm', '44 · Beyond the Dense Transformer'],
      ['frontier-sft', '45 · Supervised Fine-Tuning'],
      ['frontier-lora', '46 · LoRA'],
      ['frontier-evals', '47 · Evaluating Language Models'],
      ['frontier-text-env', '48 · A World Made of Words'],
      ['frontier-text-q', '49 · Q-learning on Text'],
      ['frontier-lm-as-policy', '50 · A Language Model Is a Policy'],
      ['frontier-reinforce-lm', '51 · Policy Gradient on a Language Model'],
      ['frontier-ppo-lm', '52 · PPO for Language Models'],
      ['frontier-reward-models', '53 · Learning What People Prefer'],
      ['frontier-dpo', '54 · Skipping the Reward Model'],
      ['frontier-grpo', '55 · Reinforcement Learning for Reasoning'],
      ['frontier-minimax', '56 · Game Trees'],
      ['frontier-mcts', '57 · Monte Carlo Tree Search'],
      ['frontier-alphazero', '58 · AlphaZero'],
      ['frontier-muzero', '59 · MuZero'],
      ['frontier-test-time', '60 · Thinking Longer at Answer Time'],
      ['frontier-reasoning-search', '61 · AlphaZero for Reasoning'],
      ['frontier-generative', '62 · Autoencoders, VAEs and Diffusion'],
      ['frontier-multimodal', '63 · Images and Text Together'],
      ['frontier-interp', '64 · Looking Inside a GPT'],
      ['frontier-features', '65 · Features and Sparse Autoencoders'],
      ['frontier-safety', '66 · Alignment and Safety, by Experiment'],
      ['frontier-serving', '67 · Serving a Model'],
      ['frontier-deploy', '68 · Packaging and Deploying'],
      ['frontier-rag', '69 · A Model That Uses Your Documents'],
      ['frontier-agents', '70 · Tools and Agents'],
      ['frontier-product', '71 · From Demo to Product'],
      ['frontier-reproduce', '72 · Reproduce a Paper'],
      ['frontier-capstone', '73 · Your Own Idea'],
    ],
    planned: 'Frontier is being written chapter by chapter, from a real project setup to your own GPT, reinforcement learning for language models, AlphaZero-style search and shipping a product of your own. The full map is in docs/plans/frontier-ai-series-plan.md.',
  },
  {
    key: 'electron-basics',
    label: 'Electron Basics — Architecture and Fundamentals',
    prefix: 'electron-basics-',
    sharedProject: true,
    chapters: [
      ['electron-basics-window', '01 · An Electron Window'],
      ['electron-basics-filesystem', '02 · Filesystem Access'],
      ['electron-basics-terminal', '03 · Spawning a Terminal'],
    ],
    planned: 'A short series covering the architecture of an Electron app as used in open-calc, covering main/renderer processes, IPC, filesystem access, and terminal spawning.',
  },
];

function buildSeries(def, tracks, keys, title) {
  const chapters = def.chapters.filter(([key]) => tracks[key]?.length).map(([key, label]) => ({ key, label, ...learningProfile(key) }));
  const known = new Set(def.chapters.map(([key]) => key));
  const additional = keys.filter(key => key.startsWith(def.prefix) && !known.has(key)).map(key => ({ key, label: title(key), ...learningProfile(key) }));
  const at = def.insertBefore ? chapters.findIndex(chapter => chapter.key === def.insertBefore) : -1;
  chapters.splice(at < 0 ? chapters.length : at, 0, ...additional);
  return { key: def.key, label: def.label, chapters, planned: def.planned, sharedProject: !!def.sharedProject, ...learningProfile(def.key) };
}

export function studioSeries(tracks, keys, title) {
  const built = SERIES.map(def => ({ def, series: buildSeries(def, tracks, keys, title) })).filter(({ series }) => series.chapters.length);
  const grouped = new Set(built.flatMap(({ series }) => series.chapters.map(chapter => chapter.key)));
  const result = keys.filter(key => !grouped.has(key)).map(key => ({ key, label: title(key), chapters: [{ key, label: title(key), ...learningProfile(key) }], ...learningProfile(key) }));
  // A series sits at its fixed `position`, or where its first chapter falls among the tracks.
  for (const { def, series } of built) {
    const first = keys.indexOf(series.chapters[0].key);
    const at = def.position ?? result.findIndex(item => keys.indexOf(item.chapters[0].key) > first);
    result.splice(at < 0 ? result.length : Math.min(at, result.length), 0, series);
  }
  return result;
}

// The project folder a lesson works in. A lesson's `project:` frontmatter names its folder, so a
// series can interleave lessons from several projects in learning order while each project keeps
// one folder. Otherwise a series whose chapters build one project shares one folder, and any other
// track keeps its own.
export function projectKeyFor(allSeries, trackKey, lesson) {
  const own = lesson?.meta?.project;
  if (own) return own;
  return allSeries.find(item => item.sharedProject && item.chapters.some(chapter => chapter.key === trackKey))?.key ?? trackKey;
}

export function nextSeriesLesson(series, tracks, trackKey, lessonId) {
  const chapter = series.chapters.findIndex(item => item.key === trackKey);
  const lessons = tracks[trackKey] || [];
  const index = lessons.findIndex(lesson => lesson.id === lessonId);
  if (index < 0 || chapter < 0) return null;
  if (index + 1 < lessons.length) return { trackKey, lesson: lessons[index + 1] };
  const next = series.chapters[chapter + 1];
  return next ? { trackKey: next.key, lesson: tracks[next.key][0] } : null;
}
