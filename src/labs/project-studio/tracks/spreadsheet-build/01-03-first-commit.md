---
title: 1.3 — The First Commit
runtime: none
experiments: Stage hello.js
teaches: staging area, git add, git commit, commit messages, git log
uses: repository, git status
---

### The story so far

The project folder is a Git **repository** now (1.2): it has a hidden `.git` folder where the history will live. `git status` reports on it, and so far it lists every file as **untracked**, meaning seen but never recorded. Nothing has been recorded yet: `No commits yet`.

### What this lesson builds

The first snapshot in the history. Git keeps a file in up to three places, and this lesson moves `hello.js` through all three:

| after | your folder | the staging area (the "box") | the history |
|---|---|---|---|
| now | `hello.js` | empty | no commits |
| `git add hello.js` | `hello.js` | a copy of `hello.js` | no commits |
| `git commit -m "…"` | `hello.js` | (emptied into the commit) | one commit, holding `hello.js` |

By the end, `git log` shows that commit, with your name and its message, and your Your turn adds a second.

A **commit** is a snapshot of your project that Git keeps forever, with your name, the time, and a message saying what changed. Making one is a two-step move, and the two steps are the most important idea in Git.

## Two steps: stage, then commit

Think of packing a box to post. First you choose what goes in the box. Then you seal it and write a label. In Git:

1. **`git add`** puts a file's current content into the box. The box is called the **staging area**.
2. **`git commit`** seals the box: everything in the staging area becomes one snapshot, with a message.

Why not just "save everything"? Because you often change several things at once, and a good history keeps them apart: one commit for the bug fix, another for the new feature. The staging area lets you choose what goes into each snapshot.

## Stage hello.js

```powershell
git add hello.js
```

You'll see this:

```text
PS C:\Users\you\Documents\spreadsheet> git add hello.js
warning: in the working copy of 'hello.js', LF will be replaced by CRLF the next time Git touches it
```

It's a **warning**, not an error: the file was staged. It's about **line endings**. Every line of a text file ends with an invisible marker. Windows traditionally uses two characters (called CR and LF), while macOS and Linux use one (LF). Git for Windows is set up to convert between them, and it's telling you it would convert this file. Nothing is wrong. Lesson 1.5 settles line endings for the whole project, and the warning stops.

Now look at the state:

```powershell
git status
```

```text
PS C:\Users\you\Documents\spreadsheet> git status
On branch main

No commits yet

Changes to be committed:
  (use "git rm --cached <file>..." to unstage)
        new file:   hello.js

Untracked files:
  (use "git add <file>..." to include in what will be committed)
        exit-code.js
        greet.py
        hello.py
        playground/
```

`hello.js` moved from *Untracked* to **Changes to be committed**: it's in the box.

The box holds the file **as it was when you ran `git add`**, not a link to the file. Predict what that means:

```predict
question: You stage a file, then change it again in the editor before committing. What goes into the commit?
choice: The version you staged
choice: The version in the file now
choice: Both versions
answer: The version you staged
explain: `git add` copies the file's content into the staging area at that moment. Later edits stay in your folder, unstaged, until you `git add` again: `git status` would list the file twice, once under *Changes to be committed* and once under *Changes not staged*. It's how you commit part of your work and keep going.
verify: $d = Join-Path $env:TEMP ('box' + (Get-Random)); git init -q $d; Set-Content "$d/f.txt" 'first'; git -C $d add f.txt; Set-Content "$d/f.txt" 'second'; git -C $d -c user.name=x -c user.email=x@example.com commit -qm t; if ((git -C $d show HEAD:f.txt) -eq 'first') { 'The version you staged' } else { 'The version in the file now' }; Remove-Item -Recurse -Force $d
```

## The three places, as a program {#three-places}

Here are the folder, the box and the history as three small collections. `add` copies from the first to the second, and `commit` copies the whole second into the third:

```trace python Edit, add, commit
folder = {"hello.js": "first version"}
box = {}
history = []

def add(name):
    box[name] = folder[name]

def commit(message):
    history.append((message, dict(box)))

add("hello.js")
folder["hello.js"] = "second version"
commit("Add hello.js")
print(history[0])
print(folder["hello.js"], "|", box["hello.js"])
> Put add("hello.js") after the change as well. What's in the commit now?
> Commit twice without an add in between. What does the second commit hold?
```

Look at the second line of output. The box still has its copy after the commit: it isn't emptied. "Emptied" was the picture with the parcel, and here's what's really true: after a commit the box **equals** the last commit, so there's nothing left to report. That matters for one reason. Every commit holds *all* the tracked files, not only the ones you changed.

```predict
question: Your project tracks 40 files. You change one, stage it and commit. How many files does the new snapshot contain?
answer: 40
explain: The box held all 40 already. git add replaced one of them, and git commit recorded the box as it was. So any commit can be read on its own, without going back through the ones before it.
verify: $d = Join-Path $env:TEMP ('try' + (Get-Random)); git init -q $d; 1..40 | ForEach-Object { Set-Content "$d/$_.txt" $_ }; git -C $d add .; git -C $d -c user.name=x -c user.email=x@example.com commit -qm one; Set-Content "$d/7.txt" 'changed'; git -C $d add 7.txt; git -C $d -c user.name=x -c user.email=x@example.com commit -qm two; @(git -C $d ls-tree HEAD).Count; Remove-Item -Recurse -Force $d
```

Forty files again for every commit, doesn't that fill the disk? No, and the reason is in the way Git names things, which comes right after your first commit.

## Commit

```powershell
git commit -m "Add hello.js, a first JavaScript program"
```

```text
PS C:\Users\you\Documents\spreadsheet> git commit -m "Add hello.js, a first JavaScript program"
[main (root-commit) dee5d6d] Add hello.js, a first JavaScript program
 1 file changed, 2 insertions(+)
 create mode 100644 hello.js
```

`-m` gives the message on the command line. (Without `-m`, Git opens the editor you chose in lesson 1.1 for you to type one.)

What Git printed:

- **`main`**: the branch the commit was added to.
- **`(root-commit)`**: it's the first commit, the root of the history.
- **`dee5d6d`**: the start of the commit's **hash**, its unique ID. Yours will be different: it's computed from the content, your name and the exact time.
- **`1 file changed, 2 insertions(+)`**: one file, two new lines.

**Writing good messages.** A message says what the commit does, as if finishing the sentence "This commit will…": *Add hello.js*, not *added stuff* or *changes*. Months from now, the messages are how you find things.

```check
git-commits 1 -- Stage hello.js with git add, then git commit -m "your message".
git-tracked hello.js -- Commit hello.js: git add hello.js, then git commit.
git-untracked hello.py -- Only hello.js goes in this commit; hello.py comes in the next lesson.
```

## Where the hash comes from {#where-the-hash-comes-from}

`dee5d6d` looks random. It isn't. Ask Git for the hash of your file:

```powershell
git hash-object hello.js
```

```text
PS C:\Users\you\Documents\spreadsheet> git hash-object hello.js
f85e032689e928df7c673904478a7810ce50fce7
```

If you typed `hello.js` exactly as in lesson 0.4, yours is the same, to the last digit. It's computed from the content, and anybody can do the sum:

```trace python Git's name for a file
import hashlib

content = b'''const name = "spreadsheet";
console.log("Hello from Node, building a", name);
'''

def git_name(content):
    header = f"blob {len(content)}\0".encode()
    return hashlib.sha1(header + content).hexdigest()

print(len(content), git_name(content))
print(len(content), git_name(content.replace(b"Hello", b"Hallo")))
> One letter changed. How many of the 40 digits stayed the same in the same place?
> Is it still the same when you change the letter back?
```

**SHA-1** is a recipe that turns any amount of data into a number of 160 bits. One hexadecimal digit stands for 4 bits, and 160 / 4 = 40: that's why a hash has 40 digits. The word `blob` and the length in front say what kind of thing it is, so that a file and a commit can never be mixed up.

Naming things by their content gives Git three properties for free:

- **The same content is stored once.** The other 39 files of a snapshot have the same hashes as before, so the new snapshot just names them again.
- **Damage shows.** Git can compute the hash again at any time. If a disk error changed one bit, name and content don't fit.
- **No server hands out numbers.** Two people without a connection can both commit, and their names won't clash.

```predict
question: You copy hello.js to hello-copy.js and stage both. How many contents does Git store?
answer: 1
explain: The name of a file isn't part of its content, so both have the same hash, and Git has that one already. The two names are written in the list of files, both pointing to the same content.
verify: $d = Join-Path $env:TEMP ('try' + (Get-Random)); git init -q $d; Set-Content "$d/hello.js" 'hi'; Copy-Item "$d/hello.js" "$d/hello-copy.js"; git -C $d add .; @(git -C $d ls-files --stage | ForEach-Object { $_.Split(' ')[1] } | Select-Object -Unique).Count; Remove-Item -Recurse -Force $d
```

## Why seven digits are enough {#why-seven}

You can write `dee5d6d` for all 40 digits as long as no other hash in the project starts the same way. How likely is that? Seven digits with 16 possible values each make 16⁷, about 268 million different starts.

A clash needs a **pair**, so count the pairs: with n things, each can be paired with n − 1 others, and that counts each pair twice.

```trace python How likely is a clash?
starts = 16 ** 7

for things in [20, 1000, 20000, 1000000]:
    pairs = things * (things - 1) // 2
    print(things, "things,", pairs, "pairs, about", round(pairs / starts, 4), "clashes")
> From 1,000 to 20,000 is 20 times as many things. How many times as many pairs is it?
> How many digits does a project with a million things need, to stay under 0.01?
```

A thousand things: 0.0019, so about one project in 500 has such a clash. Twenty thousand: 0.745, so a clash is as likely as not. Pairs grow with the **square**, which surprises everybody the first time. So Git doesn't always print seven digits. In a large project it shows more by itself, and if a short form fits two things, it says so instead of guessing.

## Read the history

```powershell
git log
```

```text
PS C:\Users\you\Documents\spreadsheet> git log
commit dee5d6d8d43f2490414b20065ca7aade101a6c3c (HEAD -> main)
Author: Ada Lovelace <ada@example.com>
Date:   Sat Oct 3 04:46:49 2026 -0400

    Add hello.js, a first JavaScript program
```

The full hash is 40 characters; the 7 Git showed earlier are its start, and that's enough to identify it. `(HEAD -> main)` means this is where you are now: **HEAD** is Git's name for "the commit you're on", and it points at the branch `main`.

There's one more thing inside a commit. Look at the thing itself:

```powershell
git cat-file -p HEAD
```

You'll see lines called `tree` (the hash of the list of files), `author` and `committer`, then your message. From the second commit on there's one more line, **`parent`**: the hash of the commit before it. The commit's own hash is computed from *all* of that text, the parent's hash included. Here's what follows from that:

```trace python Each hash holds the one before
import hashlib

def chain(messages):
    parent = "none"
    hashes = []
    for message in messages:
        text = parent + message
        parent = hashlib.sha1(text.encode()).hexdigest()[:7]
        hashes.append(parent)
    return hashes

print(chain(["Add hello.js", "Add README", "Say how many"]))
print(chain(["Add hello.js!", "Add README", "Say how many"]))
> Change only the last message instead. Which hashes change?
```

```predict
question: A project has 100 commits. Somebody changes one letter in the message of commit 40. How many commits get a new hash?
answer: 61
explain: Commit 40 itself, and then every later one, because each has its parent's hash inside: 40 to 100 is 61 commits. So a history can't be changed quietly. One hash at the end vouches for everything before it.
verify: python -c "import hashlib, itertools; h = lambda p, m: hashlib.sha1((p + m).encode()).hexdigest(); run = lambda ms: list(itertools.accumulate(ms, h, initial='')); a = [str(n) for n in range(1, 101)]; b = a[:39] + ['40!'] + a[40:]; print(sum(x != y for x, y in zip(run(a), run(b))))"
```

If the log is longer than the terminal, Git shows one screen at a time: press **Space** for more and **q** to quit.

Run `git status` once more. `hello.js` isn't listed at all now, because it's committed and hasn't changed since. Git only lists files that differ from the last commit.

## Break it: a commit of nothing {#break-it}

**Break it.** Nothing is staged now. Commit anyway:

```powershell
git commit -m "Nothing at all"
echo $LASTEXITCODE
```

```text
On branch main
Untracked files:
  (use "git add <file>..." to include in what will be committed)
        exit-code.js
        greet.py
        hello.py
        playground/

nothing added to commit but untracked files present (use "git add" to track)
1
```

No commit was made, and the exit code says so. Four files are waiting in the folder, but the box equals the last commit, and the box is all that `git commit` looks at.

This is the most common puzzle in the first weeks: "I committed, but my change isn't there." The message has the answer every time. Read it from the end: *nothing added to commit*. A step is missing, and the hint in the brackets names it.

## Your turn: commit one file on its own

Commit `playground/README.md`, and **only** that file, in a commit of its own. Write a message that finishes the sentence "This commit will…".

Then try your alias from lesson 1.1: `git lg`.

```check
git-tracked playground/README.md -- Stage the README (git add playground/README.md), then commit.
git-untracked playground/shout.py label="nothing else from the playground is committed yet" -- Stage just the README, not the whole playground folder.
git-untracked hello.py label="hello.py is still waiting for the next lesson"
```

The checks see which files are in the last commit. They can't judge your message: read it in `git lg` and ask whether it would make sense to someone else in six months.

```hints
nudge: The same two steps as `hello.js`: stage, then commit.
concept: `git add` takes a path, and a path can go inside a folder: `git add playground/README.md` stages that one file. `git add playground` would stage the whole folder.
shape: `git add` with the README's path, then `git commit -m` with your message.
answer: ~~~powershell
git add playground/README.md
git commit -m "Add a README that explains the playground"
git lg
~~~
```
