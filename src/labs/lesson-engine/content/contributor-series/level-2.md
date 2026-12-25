---
series: contributor-series
level: 2
title: Branches and Pull Requests
lang: bash
---

# Branches and Pull Requests

If you commit directly to `main`, your half-finished work is immediately visible to everyone. If two contributors both edit `main` at the same time, their changes collide. In a project with multiple contributors, working directly on `main` is like editing a shared document in real time with no coordination — chaos.

Branches solve this: your work happens in isolation until it's ready. A pull request is then the formal proposal to merge your isolated work into `main`, with a built-in review step. This is the workflow used by every open-source project on GitHub.

By the end of this lesson you will know how to create a branch, commit to it, push it to GitHub, and open a pull request — the complete contribution workflow from start to finish.

## What a branch is

```bash
# A branch is like a personal copy of the codebase where you can
# make changes freely without affecting the original.

# See all branches:
git branch
# → * main          ← the star shows where you are

# Create a new branch and switch to it:
git switch -c lessons/add-react-fundamentals
# → Switched to a new branch 'lessons/add-react-fundamentals'

# Your branch starts as a copy of wherever you branched from (main).
# Now changes you make are only on THIS branch.
# main is untouched until you (or someone else) merges your branch.
```

```text
Why branch names matter:
  lessons/add-react-fundamentals  ← clear: adding React lessons
  fix/typo-python-level-3         ← clear: fixing a typo
  my-stuff                        ← unclear: what? for what?

Naming conventions in this project:
  lessons/  → new lesson content
  fix/      → corrections to existing content
  chore/    → config or script changes
```

**CS lens:** A branch is a **pointer** — a file in `.git/refs/heads/` containing a single commit hash. When you commit on a branch, the pointer moves to the new commit. When you switch branches (`git switch`), git changes your working files to match the commit the other branch points to. The entire codebase lives in one DAG; branches are just entry points into different parts of it.

## The contribution workflow

```bash
# Full workflow, start to finish:

# 1. Start from a clean main:
git switch main
git pull

# 2. Create your branch:
git switch -c lessons/add-react-fundamentals

# 3. Do your work:
#    Write lesson files, register in series.ts, etc.

# 4. Stage and commit as you go:
git add src/labs/lesson-engine/content/react-fundamentals/level-0.md
git commit -m "add: react-fundamentals level-0 — What React Is"
#    Repeat for each level.

# 5. Push your branch to GitHub (your fork):
git push -u origin lessons/add-react-fundamentals
# → Branch 'lessons/add-react-fundamentals' set up to track remote

# 6. Open a pull request on GitHub:
#    GitHub shows: "lessons/add-react-fundamentals had recent pushes → Compare & pull request"
#    Click it → fill in the PR title and description → Create pull request
```

```check
Why make a branch for a lesson fix instead of committing to `main`?
- [x] The branch keeps your change separate until it is reviewed, and `main` stays what everyone agreed on :: A pull request is a request to merge your branch into `main`.
- [ ] Git can't push `main` :: It can; projects protect `main` so changes arrive by review.
- [ ] Branches make the change smaller :: The change is the same size; the branch only gives it a name.
```

```check
A reviewer asks for a change to your open pull request. What do you do?
- [ ] Close it and open a new one :: The discussion would be split in two.
- [x] Commit the change on the same branch and push: the pull request updates itself :: A pull request follows its branch.
- [ ] Email the reviewer the new file :: The review lives on the pull request.
```

## Writing a good pull request

```text
When you open a PR, you fill in a title and description.

Good PR title:
  "Add React Fundamentals series (8 levels)"

Bad PR title:
  "Lessons"
  "My contribution"
  "stuff"

Good PR description:
  ## What's in this PR
  - 8-level React Fundamentals series
  - Covers components, props, state, effects, hooks, context, and performance
  - All levels pass the lesson contract

  ## How to review
  1. Open the dev server: npm run dev
  2. Navigate to Labs → Learn to Code → React Fundamentals
  3. Click through each level and verify the challenges run

Bad PR description:
  (empty)
  "Added the lessons"
```

**SE lens:** A pull request is a **proposal** — you're proposing that your changes be merged. The description is your pitch. A good PR description answers: what did you add, why, and how should the reviewer verify it works? The reviewer is a human with limited time — the easier you make it to understand and verify your work, the faster your PR gets merged.

**Common mistakes:**
- Pushing directly to `main` — you can't do this on the main repo (branch protection prevents it), but you could on your fork. Don't. Keep `main` clean as a reference point.
- Opening a PR before the work is done — that's fine if you mark it as a Draft PR (GitHub has this option). It lets maintainers see work-in-progress without expecting it to be merge-ready.

**Debug tip:** After pushing your branch, run `git log --oneline origin/lessons/add-react-fundamentals` to verify the commits on the remote match what you expect. If something is missing, you may have forgotten to push.

**Next:** Reading code you didn't write — how to understand an unfamiliar codebase.

## Challenge: branch_workflow

Make the hint fix the way contributors do: on a branch, pushed for a pull request.

1. Create and switch to a branch `fix/level-3-hint`.
2. Make `hint.md` contain `Level 3 hint: use grid-template` and commit it as `Fix typo in level 3 hint`.
3. Push the branch to `origin` and set it as the branch's upstream, so later `git push` and `git pull` need no names.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged or untracked. Use the commit messages given; the grader reads them.

```hint
`git switch -c fix/level-3-hint`.
---
Write the file, `git add hint.md`, `git commit -m "…"`.
---
`git push -u origin fix/level-3-hint`.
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
git switch -c fix/level-3-hint
echo "Level 3 hint: use grid-template" > hint.md
git add hint.md
git commit -m "Fix typo in level 3 hint"
git push -u origin fix/level-3-hint
```

## Challenge: update_branch

You are on `fix/level-3-hint` with one commit that is **not pushed yet**. Meanwhile a teammate pushed to `main` on the server. Before opening your pull request:

1. bring your local `main` up to date with the server;
2. replay your branch on top of the new `main`, so the pull request has no merge commit;
3. finish on `fix/level-3-hint`.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged or untracked. Use the commit messages given; the grader reads them.

```hint
`git switch main`, then `git pull`.
---
Back on your branch, `git rebase main` puts your commit after the teammate's.
---
Your branch isn't pushed, so rewriting it is safe.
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
git switch -c fix/level-3-hint
echo "Level 3 hint: use grid-template" > hint.md
git commit -am "Fix typo in level 3 hint"
teammate
compare: head branches files staged remote
```

```solution
git switch main
git pull
git switch fix/level-3-hint
git rebase main
```

## Challenge: answer_review

Your pull request branch `fix/level-3-hint` is pushed. The reviewer asks for the hint to be clearer. Make `hint.md` contain `Level 3 hint: use grid-template-columns`, commit it as `Make level 3 hint clearer`, and update the pull request. Don't rewrite the commit that is already pushed.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged or untracked. Use the commit messages given; the grader reads them.

```hint
A pull request follows its branch: a new commit pushed to it shows up in the review.
---
Edit, `git commit -am "Make level 3 hint clearer"`.
---
The upstream is set, so plain `git push` works.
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
git switch -c fix/level-3-hint
echo "Level 3 hint: use grid-template" > hint.md
git commit -am "Fix typo in level 3 hint"
git push -u origin fix/level-3-hint
compare: head branches files staged remote
```

```solution
echo "Level 3 hint: use grid-template-columns" > hint.md
git commit -am "Make level 3 hint clearer"
git push
```
