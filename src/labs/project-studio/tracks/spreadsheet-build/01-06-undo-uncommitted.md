---
title: 1.6 — Undoing Changes You Haven't Committed
runtime: none
teaches: git restore
uses: git diff, staging area
---

### The story so far

The project is fully committed, secrets are ignored, and line endings are settled (1.5). You've seen that Git keeps three versions of each file: the **last commit**, the **staging area**, and the file in your folder (the **working tree**). `git diff` compares your folder with the staging area, and `git diff --staged` compares the staging area with the last commit (1.4).

### What this lesson builds

The way back. You'll break `hello.js` on purpose, then undo it, and stage a change and then unstage it, with two forms of one command:

| command | the last commit | the staging area | your file |
|---|---|---|---|
| `git restore hello.js` | unchanged | unchanged | **replaced** with the staged copy, which (with nothing staged) is the committed one: your edits are gone |
| `git restore --staged hello.js` | unchanged | **replaced** with the committed copy: the change is unstaged | unchanged: your edit stays |

Neither touches the history. That's why both are safe for commits, and why the first is dangerous for your uncommitted work.

You'll often try something, make a mess, and want the last good version back. With Git, "the last good version" is the last commit, and getting back to it takes one command.

## Make a mess

Break `hello.js` on purpose. Replace its contents with this:

```javascript file=hello.js
const name = "spreadsheet";
console.log("Hello from Node, building a", nme);
```

Run `node hello.js`: a `ReferenceError` for `nme` (lesson 0.4), and the cells line is gone too. Now imagine this was twenty changes across five files, and you can't remember what it looked like before.

```check
run "node hello.js" exit=1 stderr="ReferenceError" label="hello.js is broken (on purpose)"
```

## See the damage, then throw it away

`git diff` shows exactly what changed since the last commit:

```powershell
git diff
```

The `-` lines are what you lost, the `+` lines what you added. To throw away every change to the file and get the committed version back:

```powershell
git restore hello.js
```

It prints nothing. Look at `hello.js` in the editor: it's back to the committed version, with the cells line. Run `node hello.js` to be sure.

**`git restore` can't be undone.** The changes it throws away were never committed, so Git has no copy of them. Use `git diff` first to be sure there's nothing you want to keep.

```check
run "node hello.js" stdout="It will have 2600 cells to start with." -- Run git restore hello.js
git-clean
```

## Which copy comes back? {#which-copy}

"Back to the last commit" is what people say about `git restore`. It isn't quite true. Here are the three places again, with both forms of the command:

```trace python What restore copies
commit = "good"
box = "good"
file = "good"

def show(moment):
    print(f"{moment:24} commit={commit} box={box} file={file}")

file = "better"
box = file
show("edit, git add")
file = "ruined"
show("edit again")
file = box
show("git restore")
box = commit
show("git restore --staged")
file = box
show("git restore")
> The first git restore brought back "better", not "good". Which line made that possible?
```

Each form takes its copy from **the neighbour on the left**: the file gets what's in the box, and with `--staged`, the box gets what's in the commit. When nothing is staged, the box equals the commit, and then it looks as if the commit came back.

That makes `git add` useful as a safety net. When something works, stage it. If the next idea goes wrong, `git restore` takes you back to the version that worked, without a commit in between.

```predict
question: You stage a good version of hello.js, then ruin the file. What does git restore hello.js give you?
choice: The version in the last commit
choice: The version you staged
choice: The ruined version
answer: The version you staged
explain: It copies from the staging area. To get the committed version you'd run git restore --staged hello.js first, so that the box holds it, and then git restore hello.js.
```

And why can't Git bring back what you never staged? It only has what it was given. `git add` and `git commit` hand it a copy; saving in the editor doesn't, because Git isn't running while you type. The line to remember: **anything that was staged or committed can usually be found again, and anything that wasn't can't.**

A deleted file is only another change, by the way. Try it:

```powershell
Remove-Item hello.js
git status --short
git restore hello.js
```

`git status` says ` D hello.js`, D for deleted, and the restore brings it back.

## Unstaging

The other half: you staged something with `git add` and want it out of the box, but keep the change in your file. Add a line to the end of `hello.js` first:

```javascript file=hello.js
const name = "spreadsheet";
const cells = 26 * 100;
console.log("Hello from Node, building a", name);
console.log("It will have", cells, "cells to start with.");
console.log("This line is staged, then unstaged.");
```

Then:

```powershell
git add hello.js
git status
git restore --staged hello.js
git status
```

```text
PS C:\Users\you\Documents\spreadsheet> git add hello.js
PS C:\Users\you\Documents\spreadsheet> git status
On branch main
Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
        modified:   hello.js
```

`git status` told you the command itself, in the hint in brackets. After `git restore --staged hello.js`, the change is no longer staged (*Changes not staged for commit*), but it's still in your file.

```predict
question: After `git restore --staged hello.js`, is the new line still in `hello.js`?
choice: Yes: only the staging was undone
choice: No: the file went back to the last commit
answer: Yes: only the staging was undone
explain: `--staged` acts on the staging area only: the change comes out of the box and stays in your file, listed as *not staged*. Without `--staged`, `git restore` acts on the file itself and throws the change away.
```

So: **`git restore --staged`** takes a file out of the staging area and keeps your edit. **`git restore`** throws your edit away.

Finally, throw this line away too, so the project is clean again:

```powershell
git restore hello.js
```

```check
lacks hello.js "staged, then unstaged" -- Run git restore hello.js to throw the extra line away.
git-clean
```

## Undoing something you've committed {#undo-a-commit}

`git restore` is for changes you haven't committed. For a commit there are two ways back, and they're very different. The circles are commits, and the arrows point to the commit before:

```figure
name: git/Graph
caption: C is a mistake. First add its opposite, then step back and move the name instead. Which way changes what others may already have?
props: {"before": ["git commit", "git commit", "git commit"], "commands": ["git revert HEAD", "git reset HEAD~1", "git reset HEAD~1", "git commit"], "editable": false}
```

- **`git revert`** makes a *new* commit that does the opposite of the bad one: its `+` lines become `-` lines. The mistake stays in the history, with its correction after it.
- **`git reset`** moves the name `main` back to an older commit, as if the later ones had never been made.

Remember the chain of hashes from lesson 1.3: every commit has its parent's hash inside. If other people have your commits already, taking one away means your history and theirs no longer agree. `git revert` only adds, so it's always safe.

```predict
question: You pushed a commit an hour ago, and it broke something. Two people have it already. How do you undo it?
choice: git reset, so nobody sees the mistake
choice: git revert, and push the new commit
choice: git restore on the files
answer: git revert, and push the new commit
explain: The others have the commit, and moving your own name back doesn't take it away from them. A revert is a normal new commit, so they get it like any other. git restore only knows changes that aren't committed.
```

To look at an old version without changing anything, name the commit and the file. `HEAD` is the commit you're on, and `~` counts steps back from it:

```powershell
git show HEAD:hello.js
git log --oneline -- hello.js
```

The second command lists only the commits that touched `hello.js`. To bring one of those versions into your folder, there's `git restore --source <hash> hello.js`. It changes the file and nothing else, so you can look at it and throw it away again with `git restore hello.js`.

```predict
question: The history is A, B, C, D, E, and you're on E. Which one is HEAD~3?
choice: A
choice: B
choice: C
answer: B
explain: HEAD itself is E, so count the steps and not the commits: one step back is D, two is C, three is B. HEAD~0 would be E.
```

## Your turn: break it, then get it back

Break `playground/shout.py` on purpose, any way you like: misspell a name, delete a bracket, delete everything. Run it and read the error. Then look at the damage with `git diff`, and get the committed version back with one command.

```check
run "$env:SHOUT_TEXT = 'hi'; python playground/shout.py" stdout="HI!" os=windows label="shout.py works again"
run "SHOUT_TEXT=hi python3 playground/shout.py" stdout="HI!" os=mac label="shout.py works again"
run "SHOUT_TEXT=hi python3 playground/shout.py" stdout="HI!" os=linux label="shout.py works again"
git-clean -- Get the committed version back with git restore.
```

The checks can only see the end: a working file and nothing uncommitted. The useful part is reading the error and the diff on the way.

```hints
nudge: The command that throws your changes away is in this lesson.
concept: `git restore <file>` replaces the file with its last committed version. Your broken edit was never committed, so this is safe exactly because you don't want it.
shape: Break, run, `git diff`, `git restore` with the file's path.
answer: ~~~powershell
python playground/shout.py
git diff
git restore playground/shout.py
~~~
```
