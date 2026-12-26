---
title: 1.2 — Make the Folder a Repository
runtime: none
experiments: Before: not a repository
teaches: repository, git init, git status, hidden files, markdown
uses: git
---

### The story so far

Lesson 1.1 installed **Git**, the tool that records snapshots of a project, and told it your name and email. Those settings live in a plain text file, `.gitconfig`, in your user folder. Git hasn't recorded anything yet: it doesn't know about the project folder.

### What this lesson builds

The project folder, turned into a **repository**: a folder whose history Git keeps. Nothing visible changes. One hidden folder appears, and `git status` stops saying *fatal* and starts reporting:

| | before `git init` | after |
|---|---|---|
| `ls -Force` | your four files and `playground` | the same, plus a hidden `.git` folder |
| `git status` | `fatal: not a git repository` | `On branch main`, `No commits yet`, and your files listed as **untracked** |

Git doesn't watch every folder on your computer. It keeps history only for folders you turn into **repositories** (often shortened to *repo*), and all of that history lives inside `.git`.

## Before: not a repository

Ask Git about the folder:

```powershell
git status
```

```text
PS C:\Users\you\Documents\spreadsheet> git status
fatal: not a git repository (or any of the parent directories): .git
```

Read it as you learned in lesson 0.1. `fatal:` means Git stopped without doing anything. The rest says why: it looked for a folder called `.git` here, then in each folder above this one, and found none. `.git` is where a repository keeps its history, so no `.git` means no repository.

## git init

```powershell
git init
```

```text
PS C:\Users\you\Documents\spreadsheet> git init
Initialized empty Git repository in C:/Users/you/Documents/spreadsheet/.git/
```

```predict
question: You just ran `git init`. What does `ls` show now?
choice: Nothing new: the .git folder is hidden
choice: A new folder called .git
choice: A new folder called repository
answer: Nothing new: the .git folder is hidden
explain: `git init` made a folder called `.git`, but it's marked **hidden**, so `ls` and the file tree don't show it. The next step shows how to see it.
verify: if (-not (ls | Where-Object Name -eq '.git')) { 'Nothing new: the .git folder is hidden' }
```

`init` means "initialize": start a new, empty repository here. Your files haven't changed and nothing is recorded yet. Git has only made its `.git` folder. (Git prints the path with `/` even on Windows; Git came from Linux, and Windows accepts both.)

```check
git-repo -- Run git init in the terminal (in your spreadsheet folder).
```

## How Git finds the repository {#how-git-finds-it}

The message said "or any of the parent directories". So Git doesn't only look where you are. Here's the search:

```trace python Where is the repository?
folders_with_git = ["C:/Users/you/Documents/spreadsheet"]

def find_repository(here):
    while True:
        if here in folders_with_git:
            return here
        if "/" not in here:
            return "fatal: not a git repository"
        here = here.rsplit("/", 1)[0]

print(find_repository("C:/Users/you/Documents/spreadsheet/playground"))
print(find_repository("C:/Users/you/Documents/photos"))
> How many folders did the second search look into before it gave up?
> Add "C:/Users/you" to folders_with_git. What happens to the photos?
```

It looks here, then takes one name off the end and looks again, until there are no names left. That's why every Git command works from inside `playground` too, and why one `.git` at the top is enough for all the folders below it. Try it:

```powershell
cd playground
git rev-parse --show-toplevel
cd ..
```

It prints the project folder: that's where the search ended.

```predict
question: You run git init in your user folder by mistake. Later you run git status in Documents/photos, which has no .git of its own. What happens?
choice: fatal: not a git repository
choice: Git reports on your whole user folder
answer: Git reports on your whole user folder
explain: The search climbs from photos to Documents to your user folder and finds a .git there. So suddenly every file you own is "untracked". If git status ever lists things that have nothing to do with your project, ask git rev-parse --show-toplevel which repository you're in.
```

## The hidden .git folder

`ls` doesn't show `.git`, and neither does the file tree, because it's a **hidden** folder. Ask `ls` to show everything with `-Force`:

```powershell
ls -Force
```

```text
PS C:\Users\you\Documents\spreadsheet> ls -Force


    Directory: C:\Users\you\Documents\spreadsheet


Mode                 LastWriteTime         Length Name
----                 -------------         ------ ----
d--h--         10/2/2026   8:11 PM                .git
-a----         10/2/2026   8:08 PM             61 exit-code.js
-a----         10/2/2026   8:05 PM             84 greet.py
-a----         10/2/2026   8:06 PM             78 hello.js
-a----         10/2/2026   8:06 PM             66 hello.py
d-----         10/2/2026   8:10 PM                playground
```

The `h` in `d--h--` marks it hidden. (On macOS: `ls -a`.)

Everything Git knows about your project lives inside `.git`: every snapshot, every message, every branch. Two rules follow from that:

- **Don't edit anything inside `.git` by hand.** Git manages it; you use `git` commands.
- **Deleting `.git` deletes the history.** Your current files stay, but every snapshot is gone. Copying the project folder *with* `.git` copies the history too.

## What git init made {#what-init-made}

Never editing `.git` doesn't mean never looking:

```powershell
ls .git
cat .git/HEAD
```

```text
PS C:\Users\you\Documents\spreadsheet> cat .git/HEAD
ref: refs/heads/main
```

There's no database in there and no program running. It's files and folders. Three of them do nearly all the work:

- **`objects`** will hold the snapshots. It's empty now, apart from two empty folders.
- **`refs`** will hold names that point at snapshots, such as `main`.
- **`HEAD`** is one line of text that says where you are.

```predict
question: HEAD says you're on refs/heads/main. Does the file .git/refs/heads/main exist yet?
choice: Yes: git init created the branch
choice: No: a branch points at a commit, and there isn't one
answer: No: a branch points at a commit, and there isn't one
explain: The folder .git/refs/heads is empty. HEAD already says which branch the first commit will go on, and that commit will create it. That's what "No commits yet" means underneath.
verify: if (-not (Test-Path .git/refs/heads/main)) { "No: a branch points at a commit, and there isn't one" }
```

**Break it.** If the history is only a folder, then hiding that folder from Git should make it forget everything. Give it another name:

```powershell
Rename-Item .git .git-away
git status
```

`fatal: not a git repository` again. Your files haven't changed. Now give the name back, and check that it's a repository again:

```powershell
Rename-Item .git-away .git
git status
```

Git didn't notice that it was gone. It keeps no list of repositories anywhere: the folder *is* the repository. So you can move the project to another disk or copy it to a USB stick, and the history goes along.

## git status, again

```powershell
git status
```

```text
PS C:\Users\you\Documents\spreadsheet> git status
On branch main

No commits yet

Untracked files:
  (use "git add <file>..." to include in what will be committed)
        exit-code.js
        greet.py
        hello.js
        hello.py
        playground/

nothing added to commit but untracked files present (use "git add" to track)
```

Line by line:

- **On branch main**: you're on the branch called `main` (lesson 1.1 set that name).
- **No commits yet**: no snapshots have been recorded.
- **Untracked files**: files Git can see in the folder but has never recorded. `playground/` with a `/` is a whole folder of untracked files, listed once. (The empty `terminal\deep\deeper` folders from lesson 0.1 aren't counted: Git tracks files, and a folder with no files in it is invisible to Git.) Git doesn't record a file until you tell it to, so that nothing ends up in your history by accident.
- The lines in brackets are hints: the command that would act on what's listed.

Where does the list of untracked files come from? Git compares two lists, the files it finds and the files it knows:

```trace python What git status calls untracked
found = ["exit-code.js", "greet.py", "hello.js", "playground/shout.py"]
tracked = []

def untracked():
    names = []
    for file in found:
        if file not in tracked:
            names.append(file)
    return names

print(untracked())
tracked.append("hello.js")
print(untracked())
> A new empty folder: which line of found does it add?
```

The last question has the reason why Git doesn't see empty folders: the lists are lists of **files**. A folder is only the first part of a file's path, so a folder without files isn't on any list. (Teams that need an empty folder in a project put a small file in it, often called `.gitkeep`.)

```predict
question: A project has 12 files. Git tracks 9 of them, and you delete one of those 9 from the disk. How many files does git status call untracked?
answer: 3
explain: Untracked means found on the disk and not known to Git: 12 − 9 = 3. The one you deleted was known, so it isn't untracked; it's listed separately, as deleted. Two lists can differ in two directions, and each direction has its own name.
verify: $d = Join-Path $env:TEMP ('try' + (Get-Random)); git init -q $d; 1..12 | ForEach-Object { Set-Content "$d/$_.txt" $_ }; 1..9 | ForEach-Object { git -C $d add "$_.txt" }; Remove-Item "$d/9.txt"; @(git -C $d status --porcelain | Select-String '^\?\?').Count; Remove-Item -Recurse -Force $d
```

`git status` is the command you'll run most. Whenever you're unsure what state the project is in, run it. It never changes anything.

```check
git-repo
```

## Your turn: a README for your playground

Almost every repository has a file called `README.md` that says what it is. The `.md` means **Markdown**: plain text where a line starting with `# ` is a heading and a blank line separates paragraphs. GitHub shows a folder's README as a formatted page.

Create `playground/README.md`. Give it a heading and a sentence or two, in your own words, saying what the playground is for. Then predict what `git status` will list, and run it to see.

```check
file playground/README.md -- Create README.md inside the playground folder.
matches playground/README.md "^# \S" label="it starts a line with a heading" -- Start a line with # and a space, then the heading's text.
run "git status --porcelain" stdout="?? playground/" label="git sees the playground as untracked"
```

The checks look for a heading. Whether the sentence explains the playground well is up to you.

```hints
nudge: The editor makes the file as soon as you type into it. Type the path, with the folder, when you create it.
concept: Markdown is just text. `# Playground` on a line of its own is a heading; ordinary lines are paragraphs. `git status` lists the new file inside the `playground/` folder it's already listing, so the list doesn't get longer.
shape: A heading line, a blank line, then a sentence.
answer: ~~~markdown
# Playground

Experiments: small files I change, run and break to see how things work, apart from the real project.
~~~
```
