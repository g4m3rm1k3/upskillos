---
title: 1.7 — Branches: Trying Something on the Side
runtime: none
experiments: Switch back and forth
teaches: branches, git switch, git merge, fast-forward
uses: git commit, git alias
---

### The story so far

The history holds the whole project, one commit after another (1.3–1.5), and you can throw away changes you haven't committed with `git restore` (1.6). Every commit so far went on one line of history, called `main`, which Git created when the repository started (1.1 named it).

### What this lesson builds

A second line of history, a **branch** called `say-goodbye`, with one commit on it that `main` doesn't have, and then that commit brought into `main`:

```text
 while you work:   … ── 5b0e7d1 ── 363fc14
                         ▲           ▲
                        main    say-goodbye (HEAD)

 after the merge:  … ── 5b0e7d1 ── 363fc14
                                     ▲
                                main (HEAD), say-goodbye
```

A branch is just a name pointing at a commit. The merge moved the name `main` forward along the line; no files were copied and no new commit was made. Then the name `say-goodbye` is deleted, and the commit stays, on `main`.

### Why branches

So far every commit went in a line, one after another, on `main`. Real work doesn't go in a line. You start a feature, and halfway through you need to fix something urgent in the version that works. Or you want to try an idea without risking the code that runs.

A **branch** is a separate line of commits. You make one, work on it, and `main` doesn't change until you decide to bring the work in. Every feature in this series will be built on its own branch.

## Make a branch

```powershell
git switch -c say-goodbye
git branch
```

```text
PS C:\Users\you\Documents\spreadsheet> git switch -c say-goodbye
Switched to a new branch 'say-goodbye'
PS C:\Users\you\Documents\spreadsheet> git branch
  main
* say-goodbye
```

`git switch` moves you to a branch; `-c` creates it first. The new branch starts at the commit you were on. `git branch` lists branches, with `*` marking the one you're on.

A branch is cheap: it's just a name pointing at a commit. Making one copies no files. You can see that with your own eyes:

```powershell
cat .git/refs/heads/say-goodbye
cat .git/refs/heads/main
cat .git/HEAD
```

The first two print the same hash, and `HEAD` says `ref: refs/heads/say-goodbye`. That's the whole branch: a file with 40 digits and a line ending.

```predict
question: A project has 3,000 files, 500 MB in all. How many bytes does Git write into the file for a new branch?
answer: 41
explain: 40 hexadecimal digits and one line feed. The size of the project doesn't come into it, since a branch only says where to start reading. That's why people make a branch for an idea that may last ten minutes.
verify: (Get-Item .git/refs/heads/main).Length
```

What happens to those names when you commit, switch and merge? Here's this whole lesson in small. Before each command, say which name will move:

```figure
name: git/Graph
caption: Your next few steps. B is where main is now, C will be the goodbye. The name with HEAD is the one that moves when you commit.
props: {"before": ["git commit", "git commit"], "commands": ["git switch -c say-goodbye", "git commit", "git switch main", "git merge say-goodbye", "git branch -d say-goodbye"]}
```

```check
git-branch say-goodbye -- Run git switch -c say-goodbye
```

## Commit on the branch

Add a goodbye line to `hello.js`:

```javascript file=hello.js
const name = "spreadsheet";
const cells = 26 * 100;
console.log("Hello from Node, building a", name);
console.log("It will have", cells, "cells to start with.");
console.log("Goodbye for now.");
```

Commit it:

```powershell
git commit -am "Say goodbye at the end"
git log --oneline
```

`-a` stages every *tracked* file that changed before committing, so you can skip `git add` for files Git already knows. It never adds new files; those always need `git add`.

```text
PS C:\Users\you\Documents\spreadsheet> git log --oneline
363fc14 (HEAD -> say-goodbye) Say goodbye at the end
5b0e7d1 (main) Never commit log files
7352ff0 Store and check out text files with LF line endings
0d7b9c3 Never commit .env, where secrets will live
c48a2f0 End every shout with an exclamation mark
0410cec Add the sprint 0 examples and the playground
52f1fec Say how many cells the sheet starts with
a91c2e4 Add a README that explains the playground
dee5d6d Add hello.js, a first JavaScript program
```

Look at the first two lines: you (`HEAD`) are on `say-goodbye`, one commit ahead of `main`.

```check
git-branch say-goodbye
git-message "goodbye" label="a commit on this branch mentions the goodbye"
git-clean
```

## Switch back and forth

```predict
question: You switch to `main` and run `node hello.js`. What's the last line it prints?
choice: Goodbye for now.
choice: It will have 2600 cells to start with.
answer: It will have 2600 cells to start with.
explain: The goodbye line was committed on `say-goodbye` only. `git switch main` rewrites your files to match `main`'s latest commit, which never had it.
verify: if ((git show main:hello.js) -notmatch 'Goodbye') { 'It will have 2600 cells to start with.' }
```

```powershell
git switch main
node hello.js
git switch say-goodbye
node hello.js
```

```text
PS C:\Users\you\Documents\spreadsheet> git switch main
Switched to branch 'main'
PS C:\Users\you\Documents\spreadsheet> node hello.js
Hello from Node, building a spreadsheet
It will have 2600 cells to start with.
PS C:\Users\you\Documents\spreadsheet> git switch say-goodbye
Switched to branch 'say-goodbye'
PS C:\Users\you\Documents\spreadsheet> node hello.js
Hello from Node, building a spreadsheet
It will have 2600 cells to start with.
Goodbye for now.
```

Watch `hello.js` in the editor while you switch: the goodbye line disappears and comes back. `git switch` rewrites the files in your folder to match the branch's latest commit. Your folder always shows one branch at a time.

That's why Git refuses to switch if you have uncommitted changes that would be overwritten. Commit (or `git restore`) first.

## Break it: switch with work on the table {#break-it}

**Break it.** You're on `say-goodbye`. Change the last line of `hello.js` to `console.log("See you.");`, save, and don't commit. Then try to leave:

```powershell
git switch main
```

```text
error: Your local changes to the following files would be overwritten by checkout:
        hello.js
Please commit your changes or stash them before you switch branches.
Aborting
```

Work it out with the three places from lesson 1.6. Switching has to put `main`'s `hello.js` into your folder. Your folder has a version that no commit and no box has. Writing over it would destroy the only copy, so Git stops *before* doing anything.

```predict
question: You've changed only greet.py, which is the same on both branches. Does git switch main work?
choice: Yes, and the change to greet.py comes along
choice: No: any uncommitted change stops it
answer: Yes, and the change to greet.py comes along
explain: The switch doesn't need to write greet.py at all, so nothing would be lost. Your change stays in the folder, and a commit made now would go to main. Look at git status after every switch: this is how work ends up on the wrong branch.
```

Throw the change away and carry on:

```powershell
git restore hello.js
```

(*Stash*, in the message, is a third way: `git stash` puts uncommitted changes aside, and `git stash pop` brings them back.)

## Merge the branch into main

The goodbye works, so bring it into `main`. You merge *into* the branch you're on, so switch to `main` first:

```powershell
git switch main
git merge say-goodbye
```

```text
PS C:\Users\you\Documents\spreadsheet> git merge say-goodbye
Updating 5b0e7d1..363fc14
Fast-forward
 hello.js | 1 +
 1 file changed, 1 insertion(+)
```

**Fast-forward** is the simplest kind of merge: `main` hadn't moved since the branch started, so Git just moved the name `main` forward to the branch's commit. No new commit was needed. (When both branches have new commits, Git has to combine them; lesson 1.9 does that, conflicts and all.)

How does Git know that moving the name is enough? It asks one question: **can I get from the other branch back to where `main` is, by following parents?**

```trace python May the name just move?
parent = {"363fc14": "5b0e7d1", "5b0e7d1": "7352ff0", "7352ff0": None, "c0ffee1": "5b0e7d1"}

def behind(commit):
    found = []
    while commit:
        found.append(commit)
        commit = parent[commit]
    return found

def merge(main, other):
    if other in behind(main):
        return "Already up to date"
    if main in behind(other):
        return "Fast-forward to " + other
    return "Two histories: a merge commit is needed"

print(merge("5b0e7d1", "363fc14"))
print(merge("363fc14", "5b0e7d1"))
print(merge("c0ffee1", "363fc14"))
> In the last one, which commit do both sides have?
```

If `main` is somewhere behind the other branch, that branch already contains everything `main` has. Moving the name forward loses nothing. If it isn't, each side has something the other lacks, and one name can't point to both.

The branch has done its job. Delete the name:

```powershell
git branch -d say-goodbye
```

```text
PS C:\Users\you\Documents\spreadsheet> git branch -d say-goodbye
Deleted branch say-goodbye (was 363fc14).
```

Only the name is deleted. The commit is part of `main` now. (`-d` refuses to delete a branch whose commits aren't merged anywhere, so you can't lose work this way by accident.)

```check
git-branch main -- Switch back with git switch main.
contains hello.js "Goodbye for now." label="main has the goodbye line" -- Run git merge say-goodbye while on main.
git-clean
git-no-branch say-goodbye -- Run git branch -d say-goodbye
```

## Lose a commit, and find it again {#lose-a-commit}

`-d` protects you. There's also `-D`, which doesn't. Lose something on purpose while nothing depends on it. `--allow-empty` makes a commit with no change in it, which is enough here:

```powershell
git switch -c mistake
git commit --allow-empty -m "An idea worth keeping"
git switch main
git branch -d mistake
git branch -D mistake
```

```text
PS C:\Users\you\Documents\spreadsheet> git branch -d mistake
error: the branch 'mistake' is not fully merged
hint: If you are sure you want to delete it, run 'git branch -D mistake'
hint: Disable this message with "git config advice.forceDeleteBranch false"
PS C:\Users\you\Documents\spreadsheet> git branch -D mistake
Deleted branch mistake (was 467d32e).
```

`-d` asked the same question as the merge: is `mistake` behind the branch I'm on? No, so it refused.

```predict
question: The branch is gone. Is the commit gone too?
choice: Yes: it was only on that branch
choice: No: only the name is gone
answer: No: only the name is gone
explain: A commit sits in .git/objects under its hash, and no name owns it. What you've lost is the way to find it, unless you know the hash.
```

Git keeps a diary of where `HEAD` has been, the **reflog**:

```powershell
git reflog -5
```

One line reads `467d32e HEAD@{1}: commit: An idea worth keeping` (with your own hash). Give that commit a name again, look at it, and delete it for good:

```powershell
git branch rescued <your hash>
git log --oneline -1 rescued
git branch -D rescued
```

Commits that no name leads to are cleaned away some day: after about 30 days, with the default settings. Until then a "lost" commit is one command away. Knowing that takes most of the fear out of Git: **commit early, and almost nothing can be lost.**

## Your turn: a branch of your own

Make `shout.py` louder, the way a team would: on a branch.

1. Make a branch called `louder` and switch to it.
2. Change `playground/shout.py` so the shout ends with `!!!` instead of `!`.
3. Commit it on the branch.
4. Merge it into `main`, and delete the branch.

Then run `git lg`: your alias shows where the branch was.

```check
git-branch main -- Finish on main: git switch main
run "$env:SHOUT_TEXT = 'hi'; python playground/shout.py" stdout="HI!!!" os=windows label="main has the louder shout"
run "SHOUT_TEXT=hi python3 playground/shout.py" stdout="HI!!!" os=mac label="main has the louder shout"
run "SHOUT_TEXT=hi python3 playground/shout.py" stdout="HI!!!" os=linux label="main has the louder shout"
git-no-branch louder -- Delete the branch once it's merged: git branch -d louder
git-clean
```

The checks see the result on `main`. They can't tell whether the change went through a branch: that's what `git lg` shows you.

```hints
nudge: It's the same five commands as the goodbye line, with different names.
concept: `git switch -c` makes a branch and moves to it. Commits go on the branch you're on. You merge **into** the branch you're on, so go back to `main` before `git merge louder`.
shape: switch -c, edit, commit -am, switch main, merge, branch -d.
answer: ~~~powershell
git switch -c louder
# edit shout.py: "!" becomes "!!!"
git commit -am "Shout louder"
git switch main
git merge louder
git branch -d louder
~~~
```
