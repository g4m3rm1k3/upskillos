# Contributing to UpSkillOS

Thanks for helping. This page gets you from zero to a pull request, then points you to the guide for the kind of change you want to make. You don't need to read everything first.

## Choose how to start

**1. Improve a lesson. No code and nothing to install.** Open the [Lesson Builder](https://upskillos.io/#/lesson-builder), or press **Edit in Builder** on a lesson where you noticed something. Fix it with the finished page beside you, press **Save…**, and it opens the pull request for you. You need a GitHub account.

**2. Make a small code change.** Set the project up as in the quick start below, then follow [your first change](docs/contributing/first-change.md). `npm run starter-tasks` lists small pieces of work that need doing now: lessons that never ask a question, and apps that don't follow the learner's theme yet.

**3. Build something.** A lesson, a course, a lab or a game: pick its row in [the table](#what-do-you-want-to-do). Each is a folder the app finds by itself. For something big, start a [discussion](https://github.com/g4m3rm1k3/upskillos/discussions) first, so that nobody builds the same thing twice.

## Quick start

You need [Node.js](https://nodejs.org/) 24 and Git.

```bash
git clone https://github.com/<your-username>/upskillos.git   # your fork
cd upskillos
npm install
npm run dev
```

Open the address it prints (http://localhost:5173). Edit a file under `src/` and the page updates. The full walkthrough, including forking, is [docs/contributing/setup.md](docs/contributing/setup.md).

## What do you want to do?

| I want to… | Start here |
|---|---|
| Make my first small change | [docs/contributing/first-change.md](docs/contributing/first-change.md) |
| Find where something lives in the code | [docs/contributing/repository-tour.md](docs/contributing/repository-tour.md) |
| Fix a mistake in a lesson | Press **Edit in Builder** on the lesson. To edit the file yourself, find it with the tour and run [the lesson checks](#checks) |
| Write a new lesson | Use the [Lesson Builder](https://upskillos.io/#/lesson-builder), or add a file to a course folder, as in [docs/contributing/catalog-discovery.md](docs/contributing/catalog-discovery.md); write it to [docs/standards/lesson-writing-standard.md](docs/standards/lesson-writing-standard.md) |
| Create a course from a guided template | Copy the [commented YAML course template](docs/templates/course-template.yaml), then follow [Create a course from YAML](docs/contributing/course-from-yaml.md) |
| Write a Project Studio series (build-a-real-project lessons) | Copy the [series template](docs/templates/project-studio-series/README.md), then follow [Write a Project Studio series](docs/contributing/project-studio-series.md) |
| Add a lab or a game | [docs/contributing/catalog-discovery.md](docs/contributing/catalog-discovery.md) |
| Add or change a learning path (an order through existing lessons) | [docs/contributing/learning-paths.md](docs/contributing/learning-paths.md) |
| Make a lab, tool or game follow the learner's theme | [docs/contributing/theming.md](docs/contributing/theming.md) |
| Add a standalone intuition experience | [docs/contributing/intuition-lessons.md](docs/contributing/intuition-lessons.md) |
| Report a bug or a content error | [Open an issue](https://github.com/g4m3rm1k3/upskillos/issues/new/choose) |
| Ask a question | [Discussions](https://github.com/g4m3rm1k3/upskillos/discussions) |

Lessons, courses, and labs are discovered from their folders and metadata. Games are added to `src/games/registry.js`. How many of each exist is listed in [docs/generated/project-inventory.md](docs/generated/project-inventory.md).

## Checks

Run the checks that match your change before opening a pull request:

| You changed | Run |
|---|---|
| A lesson file | `node scripts/validate-lesson-schema.mjs <file>` |
| Python cells in a lesson | `node scripts/check_python_cells.mjs --files <file>` |
| LaTeX in a lesson | `node scripts/check_latex.mjs --files <file>` |
| Code with tests next to it | `npx vitest run <folder>` |
| Code used in many places | `npm run typecheck` and `npm test -- --run` |
| Added, removed or renamed content | `npm run facts`, then commit the regenerated files |
| The contributor docs | `npm run docs:check` |
| Anything in `src/` that isn't content | `npm run health`: no file may grow past the size limit |
| Anything else | `npm run build` (takes a few minutes) |

Pull requests, and every push to `main`, run the same kinds of checks automatically.

## Pull requests

1. **Fork** the repository on GitHub, clone your fork, and add the original as `upstream`:
   ```bash
   git remote add upstream https://github.com/g4m3rm1k3/upskillos.git
   ```
2. **Sync before you start**, then branch:
   ```bash
   git checkout main
   git fetch upstream
   git merge --ff-only upstream/main
   git checkout -b short-description-of-change
   ```
3. **Keep one concern per pull request.** A fix and an unrelated refactor are easier to review, and to undo, as two pull requests.
4. **Sync again before opening it.** If `upstream/main` has moved, merge it into your branch. Don't rebase or force-push a branch someone may already be reviewing:
   ```bash
   git fetch upstream
   git merge upstream/main
   git push -u origin short-description-of-change
   ```
5. **Open the pull request** on GitHub. Say what changed and why, list the checks you ran, and add a screenshot for anything visible.

For what a branch, fetch and merge actually do, see the Git lessons in [src/docs/UpSkillOS work/git-fundamentals/](src/docs/UpSkillOS%20work/git-fundamentals/01-branch-before-you-change-anything.md).

## Rules worth knowing early

- **Never change a published lesson's `id`.** It's the key learners' progress is saved under.
- **Don't renumber lesson files** to reorder them unless you mean to change their order; moving a lesson to another chapter changes its URL.
- **Don't edit generated files** (`src/data/lessonTitles.json`, `src/data/lessonIds.json`, `src/data/projectFacts.json`, `docs/generated/`). Regenerate them with `npm run facts`.
- **Use router links** (`<Link to="/x">`) for links inside the app, not plain `href="/x"`.

## More

- [AGENTS.md](AGENTS.md): the same rules in more operational detail, written for coding agents.
- [docs/contributor-experience-and-lms-roadmap.md](docs/contributor-experience-and-lms-roadmap.md): the prioritized remaining-work checklist and longer-term LMS plan.
- [docs/plans/authoring-system-plan.md](docs/plans/authoring-system-plan.md): the plan for editing courses, SVGs, labs, and games from a shared Author mode.
- [ARCHITECTURE.md](ARCHITECTURE.md): how the app is put together, on one page.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [SECURITY.md](SECURITY.md) (report security problems privately, not in an issue).
- [docs/history/CONTRIBUTING-legacy.md](docs/history/CONTRIBUTING-legacy.md): the previous contributor guide. Its lesson-quality sections are still useful reference; its file layout and registration steps are out of date.
