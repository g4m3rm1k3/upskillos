---
series: git-version-control
level: 0
title: What Git Is
lang: bash
---

# What Git Is

Every developer, at some point before discovering Git, has had a folder called `project_FINAL_v2_ACTUALLY_FINAL/`. Copying folders to "save" a state of working code is the pre-Git instinct. It fails because there is no history, no way to understand what changed between versions, and no safe way for two people to work on the same project simultaneously.

Git is a **version control system** — it records every change made to a project as a sequence of snapshots called commits. You can see who changed what, when, and why. You can return to any previous state instantly. You can work on two different features in parallel and merge them. For any serious software project, Git is not optional.

By the end of this lesson you will understand the three states files live in (working directory, staging area, repository), know why the staging area exists, and be able to configure Git on your machine.

## Why version control exists

```bash
# Without version control — what developers actually do wrong:
project/
  app.js
  app_old.js
  app_backup.js
  app_final.js
  app_final_v2.js
  app_ACTUALLY_FINAL.js

# With version control — one file, full history:
project/
  app.js     ← the only copy; every previous version is in git's history
```

```text
Git records a history of snapshots called commits.
Each commit is a complete picture of the project at one point in time.

Benefits:
1. Undo: return to any previous commit if you break something
2. History: see what changed, when, and (with good commit messages) why
3. Parallel work: branches let you work on two features simultaneously
4. Collaboration: multiple developers merge their changes
5. Safety net: experiment freely — you can always go back
```

## The three states of a file

Git tracks files through three states. Understanding this model is the key to understanding every Git command.

```bash
# 1. Working directory — files as they are on disk
#    (you just edited app.js — git doesn't know yet)

# 2. Staging area (Index) — changes you've selected for the next commit
git add app.js
#    (now app.js changes are staged — "I want to commit this")

# 3. Repository — committed history
git commit -m "Add login endpoint"
#    (now the changes are permanently recorded with a message)
```

```text
State diagram:
[Working directory] --git add--> [Staging area] --git commit--> [Repository]

The staging area lets you commit only part of your changes.
If you edited 5 files but only want to commit 2 of them:
  git add file1.js file2.js
  git commit -m "Fix the login bug"
  (file3, file4, file5 stay in the working directory, not committed)

This is why git add exists — it's not about "saving", it's about choosing.
```

**CS lens:** Git uses a **directed acyclic graph** (DAG) to store history. Each commit is a node pointing to its parent commit. A branch is just a pointer to a node. This makes branching and merging O(1) operations — creating a branch is just writing a pointer. Git stores file content as **content-addressable objects** — each file version is stored by the SHA-1 hash of its content. If two files have identical content, Git stores one copy.

```check
You edit `app.js` and run `git add app.js`. Where is the change now?
- [ ] Committed to the repository :: Nothing is committed until `git commit`.
- [x] In the staging area: it will go into the next commit :: `add` copies the file as it is now into the index.
- [ ] Still only in the working folder :: `add` has moved it into the staging area.
```

```check
After `git add app.js`, you edit `app.js` again. What does the next commit contain?
- [x] The version from when you ran `git add` :: The staging area holds a copy; later edits stay in the working folder until you add again.
- [ ] The newest version :: Git commits what is staged, not what is on disk.
- [ ] Nothing, the file changed :: The staged copy is still committed.
```

## Installing and configuring Git

```bash
# Check if Git is installed:
git --version
# → git version 2.43.0

# Configure your identity (required before first commit):
git config --global user.name "Alice Smith"
git config --global user.email "alice@example.com"

# Set default editor for commit messages:
git config --global core.editor "code --wait"  # VSCode

# View your configuration:
git config --list
```

```text
--global means this config applies to all repos on your machine.
Without --global, config applies only to the current repo.

user.name and user.email appear in every commit.
In a team, this is how you see who made each change.
These don't have to match your GitHub account, but they typically should.
```

**SE lens:** Git is the foundation of professional software development. GitHub, GitLab, Bitbucket — all are Git hosting services. CI/CD pipelines trigger on Git events (push to main = deploy). Code review happens on Git branches (pull requests). Understanding Git is understanding how professional software teams work, regardless of the company or codebase.

**Common mistakes:**
- `git add .` without checking what's staged — use `git status` first to see what will be committed.
- Not configuring `user.name` and `user.email` — commits show "unknown" author, which is unprofessional and breaks blame tools.

**Debug tip:** `git status` is the first command to run when confused. It shows the state of every file: staged, modified, untracked. Run it constantly during development.

**Next:** The core workflow — init, add, commit, log, and diff.

## Challenge: git_three_states

The repository has one commit containing `app.js`. Put files into each of the three states:

1. Create `notes.txt` containing `todo` and **stage** it.
2. Change `app.js` to contain `console.log('bye')` but **don't** stage it.
3. Don't commit.

Afterwards `notes.txt` is staged, `app.js` is modified but not staged, and the history still has one commit.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits, the files, and what is staged. Use the commit messages given; the grader reads them.

```hint
`echo "todo" > notes.txt` writes a file in this terminal.
---
`git add notes.txt` stages it. Leave `app.js` out of `git add`.
---
Run `git status` to see the states before you run the tests.
```

```challenge bash
# Your commands, one per line:
```

```test git
echo "console.log('hi')" > app.js
git add app.js
git commit -m "Add app"
```

```solution
echo "todo" > notes.txt
git add notes.txt
echo "console.log('bye')" > app.js
```

## Challenge: first_commit

Start a history from nothing: create `readme.md` containing `# Dungeon Explorer`, stage it and commit it with the message `Add readme`.

Your commands run in a practice Git terminal, one per line, in an empty repository. **▶ Run Tests** shows what each command printed, then compares the repository with the answer's.

```hint
Three steps: write the file, `git add`, `git commit -m "…"`.
---
`echo "# Dungeon Explorer" > readme.md`
---
`git commit -m "Add readme"`
```

```challenge bash
# Your commands:
```

```test git
git status
```

```solution
echo "# Dungeon Explorer" > readme.md
git add readme.md
git commit -m "Add readme"
```
