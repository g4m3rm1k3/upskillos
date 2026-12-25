---
series: contributor-series
level: 1
title: Git Basics — Saving Your Work
lang: bash
---

# Git Basics — Saving Your Work

Without version control, "save" means one file with today's content. Yesterday's version is gone. If you make a mistake, you either notice immediately or lose the earlier state forever. Most people solve this by creating files named `lesson-v2-FINAL-final.md`. It doesn't scale.

Git solves this by tracking every change to every file, forever, with a message explaining why the change was made. Every lesson contribution goes through git — which means it's backed up, reviewable, and reversible. Before contributing, you need to understand the basics.

By the end of this lesson you will understand the three git states (working directory, staging area, repository), be able to use `git add`, `git commit`, and `git status` to save changes, and understand what a commit message should say and why it matters.

## The three states

```bash
# Every file in a git repo is in one of three states:
#
# Working Directory    Staging Area      Repository
#      (edit)         (git add)         (git commit)
#         │                │                 │
# Your files live here. You git add them here. git commit saves them here permanently.
#
# Check the current state of all files:
git status

# Example output after editing a file:
# On branch main
# Changes not staged for commit:
#   modified:   src/labs/lesson-engine/content/my-series/level-0.md
#
# Untracked files:
#   src/labs/lesson-engine/content/my-series/level-1.md
```

**CS lens:** Git stores your project as a **DAG** (Directed Acyclic Graph) of commits. Each commit is a snapshot of all tracked files at a point in time, plus a pointer to the previous commit (its parent). `git log` shows the commits as a linear list, but the underlying structure is a graph — multiple branches can share ancestors, and merges create commits with two parents. This graph structure is what makes branching and merging so powerful.

```check
You changed `hint.md` and also have a scratch file `notes.txt` you never meant to share. Which command stages only the lesson fix?
- [ ] `git add .` :: That stages everything in the folder, `notes.txt` included.
- [x] `git add hint.md` :: Name the files you mean; `git status` shows what is staged before you commit.
- [ ] `git commit -am "…"` :: `-a` only adds files Git already tracks, so `notes.txt` stays out, but so would any new lesson file; naming files is clearer.
```

```check
Which message is most useful six months from now?
- [ ] `fix stuff` :: It doesn't say what was fixed or where.
- [ ] `WIP` :: Nobody reading the history can tell what changed.
- [x] `Fix typo in CSS Grid level 3 hint` :: It says what changed and where, in one line.
```

## Adding and committing

```bash
# Stage a file (move it to the staging area):
git add src/labs/lesson-engine/content/my-series/level-0.md

# Stage all changed files at once (use carefully):
git add .

# Commit the staged files (save them to the repository):
git commit -m "add: python-fundamentals level-0 — What Programming Is"

# Check the result:
git log --oneline
# → a1b2c3d add: python-fundamentals level-0 — What Programming Is
# → e4f5a6b Previous commit
```

## Writing good commit messages

```bash
# Good commit messages: short, specific, describe what changed
git commit -m "add: css-responsive level-3 — Responsive Typography"
git commit -m "fix: typo in python-fundamentals level-7 challenge test"
git commit -m "update: contributor-series level-0 — expand Markdown section"

# Bad commit messages:
git commit -m "stuff"          # what stuff?
git commit -m "wip"            # not useful to anyone else
git commit -m "fixed it"       # fixed what?
git commit -m "changes"        # changes to what?

# The test: if someone reads your commit message 6 months from now,
# do they know exactly what changed without looking at the code?
```

```text
Conventional commit prefixes (used in this project):
  add:     new content (new lesson, new series, new file)
  fix:     bug fix or correction
  update:  improvement to existing content
  chore:   non-content changes (config, scripts, etc.)

Format: <prefix>: <what changed> — <details if needed>
Example: add: sql-fundamentals level-5 — Subqueries and CTEs
```

**SE lens:** Commit messages are communication. In a solo project, they're messages to your future self. In a team project, they're messages to everyone who will ever work on the codebase. A well-written commit history lets you answer questions like "when did this change?" and "why was this added?" without reading code. `git log --oneline` should read like a changelog — a human-readable history of decisions.

**Common mistakes:**
- Committing too much at once — "add entire react series" in one commit means if there's a problem with level-3, it's buried with levels 0-7. One commit per level (or per small group of related changes) makes history easier to read and review easier for others.
- Using `git add .` carelessly — this stages everything including files you didn't mean to include. Check `git status` first to see exactly what will be staged.

**Debug tip:** `git diff` shows the exact changes in unstaged files. `git diff --staged` shows what's in the staging area about to be committed. Read these before every commit — they show you exactly what you're about to save.

**Next:** Branches and pull requests — how to submit your work for review.

## Challenge: git_workflow

You fixed the typo in `hint.md` (it should say `grid-template`) and you also have a scratch file, `notes.txt`, that must **not** be committed.

1. Write the fixed hint: `hint.md` should contain `Level 3 hint: use grid-template`.
2. Commit only `hint.md`, with the message `Fix typo in level 3 hint`.

Afterwards `notes.txt` is still untracked.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged or untracked. Use the commit messages given; the grader reads them.

```hint
`echo "Level 3 hint: use grid-template" > hint.md` writes the fix.
---
Stage by name: `git add hint.md`. Run `git status` to see `notes.txt` still untracked.
---
`git commit -m "Fix typo in level 3 hint"`.
```

```challenge bash
# Your commands, one per line:
```

```test git
echo "# CSS Grid" > grid.md
echo "Level 3 hint: use gird-template" > hint.md
git add grid.md hint.md
git commit -m "Add CSS Grid lessons"
echo "ideas" > notes.txt
compare: head branches files staged
```

```solution
echo "Level 3 hint: use grid-template" > hint.md
git add hint.md
git commit -m "Fix typo in level 3 hint"
```

## Challenge: two_commits

You made two unrelated changes, and they belong in **two commits** so either can be reviewed or undone alone. Both files are already edited:

- `hint.md` has a typo fix → commit it first, as `Fix typo in level 3 hint`;
- `grid.md` has a new heading → commit it second, as `Add heading to CSS Grid lesson`.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged or untracked. Use the commit messages given; the grader reads them.

```hint
Stage one file, commit, then the other.
---
`git add hint.md` then `git commit -m "Fix typo in level 3 hint"`.
---
Then `git add grid.md` and `git commit -m "Add heading to CSS Grid lesson"`.
```

```challenge bash
# Your commands, one per line:
```

```test git
echo "# CSS Grid" > grid.md
echo "Level 3 hint: use gird-template" > hint.md
git add grid.md hint.md
git commit -m "Add CSS Grid lessons"
echo "Level 3 hint: use grid-template" > hint.md
echo "# CSS Grid layouts" > grid.md
compare: head branches files staged
```

```solution
git add hint.md
git commit -m "Fix typo in level 3 hint"
git add grid.md
git commit -m "Add heading to CSS Grid lesson"
```

## Challenge: fix_last_message

You just committed with the message `Fix tpyo in level 3 hint` (a typo in the message about a typo). You haven't pushed it. Change the last commit's message to `Fix typo in level 3 hint`, without making a new commit.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged or untracked. Use the commit messages given; the grader reads them.

```hint
Unpushed commits can be rewritten safely: nobody else has them.
---
`git commit --amend` replaces the last commit.
---
`git commit --amend -m "Fix typo in level 3 hint"`.
```

```challenge bash
# Your commands, one per line:
```

```test git
echo "# CSS Grid" > grid.md
echo "Level 3 hint: use gird-template" > hint.md
git add grid.md hint.md
git commit -m "Add CSS Grid lessons"
echo "Level 3 hint: use grid-template" > hint.md
git commit -am "Fix tpyo in level 3 hint"
compare: head branches files staged
```

```solution
git commit --amend -m "Fix typo in level 3 hint"
```
