---
series: contributor-series
level: 7
title: Your First Contribution
lang: bash
---

# Your First Contribution

The previous six levels covered the mechanics: Markdown, git, branches, reading code, writing lessons, and the theming system. This level puts them together into a single end-to-end workflow — from having an idea to seeing your PR merged into the codebase.

The first contribution is the hardest. The uncertainty about "am I doing this right?" goes away once you've done it once. The goal of this level is to walk you through that first time completely, so the second time feels routine.

By the end of this lesson you will know the full contribution workflow (branch → write → commit → PR → review → merge), understand what makes a good first contribution vs a bad one, and have the checklist you need to submit a lesson that passes review.

## Finding something to contribute

```text
Types of contributions (easiest to hardest):

1. Fix a typo or mistake in an existing lesson
   → Smallest possible change. Great first PR.
   → Find a typo? Edit the .md file. Commit. PR.

2. Add a missing "Debug tip" or "Common mistake" to an existing lesson
   → Still very small. Improves existing content without creating new files.

3. Add a missing level to an existing series (shows "Coming soon")
   → Medium. You write one .md file and add it to series.ts + LessonEngineLab.tsx.

4. Write a new series from scratch
   → Large. 7-8 lesson files + series.ts + LessonEngineLab.tsx registration.
   → Recommended: discuss in a GitHub issue first, so you know the topic is wanted.

5. Add a new lab component
   → Requires React. A folder in src/labs/ with a meta.js and an index.jsx
     is discovered automatically; nothing else needs wiring up.
   → Discuss first. Not a beginner task.
```

The steps above are for this lab's Markdown series, which are registered in `series.ts`. The app's main courses work differently: a lesson is a `.js` file at `src/courses/<course>/<N>-<chapter>/<NNN>-<slug>.js` and is found automatically, with nothing to register. `CONTRIBUTING.md` in the repository covers those.

## The full contribution workflow

```bash
# 1. Make sure your local main is up to date:
git switch main
git pull upstream main      # pull from the original repo, not your fork

# 2. Create your branch:
git switch -c fix/typo-css-responsive-level-2
# or
git switch -c lessons/add-missing-level-dsa-python

# 3. Make your changes:
#    Edit or create lesson .md files
#    Update series.ts if adding a new level
#    Update LessonEngineLab.tsx if adding a new level

# 4. Test locally:
npm run dev
# Navigate to your lesson in the browser
# Check: does it load? Does the challenge work?
# Check both light and dark theme

# 5. Commit:
git add src/labs/lesson-engine/content/css-responsive/level-2.md
git commit -m "fix: typo in css-responsive level-2 — 'widht' → 'width'"

# 6. Push:
git push -u origin fix/typo-css-responsive-level-2

# 7. Open PR on GitHub:
#    Go to github.com/YOUR-NAME/open-calc
#    GitHub shows a banner: "Compare & pull request"
#    Title: "fix: typo in css-responsive level-2"
#    Description: what you changed and why
#    Target branch: main (of the original repo)
#    Click "Create pull request"
```

**CS lens:** The open-source contribution model is a **distributed peer review system**. Every change goes through: fork (copy) → branch (isolate) → commit (save) → push (share) → PR (propose) → review (verify) → merge (integrate). This pipeline catches errors, maintains quality, and preserves history. The same model is used by the Linux kernel, React, Python, and virtually every major open-source project. Learning to use it effectively is one of the most transferable software skills there is.

```check
Before you push a lesson change in this project, what proves it works?
- [ ] It looks right in the editor :: The engine parses the file; only running it shows what learners get.
- [x] Running the checks for what you changed (the lesson tests and checkers AGENTS.md lists) and opening the lesson in the app :: Report what you ran and what it printed in the pull request.
- [ ] The reviewer will find any problems :: Review is a second look, not the first test.
```

```check
Your pull request touches 40 files across three features. What is the reviewer most likely to say?
- [x] Split it: one change per pull request is faster to review and safer to merge or revert :: Small pull requests get reviewed sooner and more carefully.
- [ ] Thanks, merging :: Large mixed changes hide mistakes.
- [ ] Squash it into one commit :: That makes it one commit, not one change.
```

## What a reviewer looks for

```text
When a maintainer reviews your PR, they check:

Content quality:
  ✓ Does the lesson follow the same structure as the other levels in its series?
  ✓ Is the CS lens or SE lens genuinely insightful?
  ✓ Does the challenge actually test the concept?
  ✓ Are the test assertions meaningful (not trivially passable)?
  ✓ Is the language clear and correct?

Technical:
  ✓ Does series.ts have the new levels with matching titles?
  ✓ Does LessonEngineLab.tsx have the ?raw imports and LESSON_FILES entries?
  ✓ Does the lesson render correctly in the dev server?
  ✓ Does the challenge run without errors?

Style:
  ✓ Does the commit message describe what changed?
  ✓ Is the PR description clear?

A reviewer may leave comments asking for changes. This is normal.
Respond to comments, make the changes, push more commits.
The PR stays open until the reviewer approves and merges.
```

## Responding to review feedback

```bash
# The reviewer left a comment asking you to improve the CS lens paragraph.
# Make the change in your editor, then:

git add src/labs/lesson-engine/content/react-fundamentals/level-0.md
git commit -m "update: improve CS lens paragraph in react-fundamentals level-0"
git push   # pushes to the same branch — the PR updates automatically

# After pushing, reply to the reviewer's comment on GitHub:
# "Updated — expanded the CS lens to include the functor analogy."

# When the reviewer approves:
# They click "Merge pull request" on GitHub.
# Your branch is merged into main.
# Your lessons are live in the project.
```

**SE lens:** Code review is a collaboration skill, not just a technical one. The reviewer is not your adversary — they want your contribution to be good. When they ask for changes, it's because they believe the PR can be better. The best response: read the comment carefully, make the specific change they asked for, and explain what you changed. If you disagree, ask a question rather than arguing: "I thought X was clearer because Y — does that address your concern?" Disagreements resolved in comments become better documentation than silence.

**Common mistakes:**
- Opening a PR before testing locally — run `npm run dev` and click through every level before pushing. Reviewing broken content wastes the reviewer's time.
- Ignoring review comments — a PR with unresponded comments stalls. Even a "I see your point, will fix shortly" response keeps the process moving.

**Debug tip:** If your PR shows merge conflicts (GitHub shows a red warning), it means main has changed since you branched. Sync your branch: `git fetch upstream && git merge upstream/main`, resolve any conflicts, commit, and `git push`. Merging adds one commit and leaves your branch's history alone, which matters once a reviewer has seen it; avoid rebasing and force-pushing a branch that is already under review.

**You did it.** You now have all the skills to contribute: Markdown, git, branches, PRs, reading code, writing great lessons, understanding components and theming, and navigating the review process. The first PR is the hardest. After that, it becomes routine.

## Challenge: contribution_plan

Your pull request branch `lesson/grid-typo` is pushed with two commits (`Fix typo` and `Fix the other typo`). Since then a teammate pushed to `main`. The maintainer asks you to:

1. bring your local `main` up to date with the server;
2. rebase `lesson/grid-typo` onto `main` and squash the two commits into **one** named `Fix typos in CSS Grid level 3`;
3. update the pull request. Its branch history changed, so a plain push is refused: use the push that only overwrites the server if nobody else pushed there since you last fetched.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged or untracked. Use the commit messages given; the grader reads them. In this terminal `git rebase -i` shows the list and you edit it with short commands (`squash 2`, `reword 1 "message"`, then `done`).

```hint
`git switch main`, `git pull`, `git switch lesson/grid-typo`.
---
`git rebase -i main`, then `squash 2`, `reword 1 "Fix typos in CSS Grid level 3"`, `done`.
---
`git push --force-with-lease`.
```

```challenge bash
# Your commands, one per line:
```

```test git
echo "# CSS Grid" > grid.md
echo "Level 3 hint: use gird-template" > hint.md
git add grid.md hint.md
git commit -m "Add CSS Grid lessons"
git push -u origin main
git switch -c lesson/grid-typo
echo "Level 3 hint: use grid-template" > hint.md
git commit -am "Fix typo"
echo "# CSS Grid layout" > grid.md
git commit -am "Fix the other typo"
git push -u origin lesson/grid-typo
teammate
compare: head branches files staged remote
```

```solution
git switch main
git pull
git switch lesson/grid-typo
git rebase -i main
squash 2
reword 1 "Fix typos in CSS Grid level 3"
done
git push --force-with-lease
```

## Challenge: first_contribution

The whole loop, from a clean `main`: add a new lesson file and send it for review.

1. Create and switch to `lesson/grid-gap`.
2. Create `gap.md` containing `# Grid gap`, and commit it as `Add CSS Grid gap lesson`.
3. Push the branch with its upstream set.
4. Switch back to `main`, ready for the next task.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged or untracked. Use the commit messages given; the grader reads them.

```hint
`git switch -c lesson/grid-gap`.
---
`echo "# Grid gap" > gap.md`, `git add gap.md`, `git commit -m "…"`.
---
`git push -u origin lesson/grid-gap`, then `git switch main`.
```

```challenge bash
# Your commands, one per line:
```

```test git
echo "# CSS Grid" > grid.md
echo "Level 3 hint: use gird-template" > hint.md
git add grid.md hint.md
git commit -m "Add CSS Grid lessons"
git push -u origin main
compare: head branches files staged remote
```

```solution
git switch -c lesson/grid-gap
echo "# Grid gap" > gap.md
git add gap.md
git commit -m "Add CSS Grid gap lesson"
git push -u origin lesson/grid-gap
git switch main
```
