---
title: 1.8 — Put the Project on GitHub
runtime: none
experiments: Ahead and behind
teaches: github, remotes, git push, upstream
uses: branches
---

### The story so far

The project has a full history on `main` (1.3–1.5). You can undo uncommitted changes (1.6), and you've built a change on a **branch**, `say-goodbye`, and merged it into `main` (1.7). All of it lives in one place: the `.git` folder on your computer.

### What this lesson builds

A second copy of the repository, on GitHub, and a connection between the two:

```text
 your computer                            GitHub
 ─────────────                            ──────
 main ── commit, commit ──  git push  ──▶  main
 origin/main: Git's memory of GitHub's main, as of the last push
```

| after | `git status` says |
|---|---|
| the first push | `Your branch is up to date with 'origin/main'.` |
| one more commit, not pushed | `Your branch is ahead of 'origin/main' by 1 commit.` |
| `git push` | up to date again |

That last rhythm (commit, commit, push) is how you'll work every day from here on.

### Why a remote

Your history lives in the `.git` folder on one computer. If the disk fails, it's gone. **GitHub** is a website that keeps a copy of Git repositories online. You **push** your commits to it, and you can get them back on any computer. It's also where other people can see your work and where, later in this series, a robot will test every push.

A copy of your repository somewhere else is called a **remote**.

## A GitHub account and an empty repository

1. If you don't have a GitHub account, create one at **https://github.com**.
2. Click **+** at the top right, then **New repository**.
3. Name it `spreadsheet`. Choose **Public** (anyone can see it, useful for showing your work) or **Private** (only you).
4. **Leave every "Initialize this repository with" option off**: no README, no .gitignore, no license. Your project already has history; a repository GitHub starts with its own first commit would have a different history, and the two wouldn't fit together on the first push.
5. Click **Create repository**.

GitHub shows a page headed *Quick setup*, with an address like `https://github.com/your-username/spreadsheet.git`. Copy it with the copy button next to it.

## Connect the remote

Paste your own address in place of this one:

```powershell
git remote add origin https://github.com/your-username/spreadsheet.git
git remote -v
```

`git remote add` gives a remote a short name, so you don't type the address every time. **`origin`** is the conventional name for "the main copy on the internet". `git remote -v` lists remotes; you'll see the address twice, once for fetching (downloading) and once for pushing (uploading).

```check
git-remote origin -- Run git remote add origin <the address GitHub showed you>
```

## Break it: the wrong address {#break-it}

**Break it.** What does a wrong address look like? Find out now, while you know that it's wrong. Add a letter to the name, and ask the remote which branches it has:

```powershell
git remote set-url origin https://github.com/your-username/spreadsheeet.git
git remote -v
git ls-remote origin
```

```text
remote: Repository not found.
fatal: repository 'https://github.com/your-username/spreadsheeet.git/' not found
```

(A sign-in window may open first; the next step explains it.) Two lessons in one message. `git remote add` accepted your address without a word, because it only writes it into a file, `.git/config`. An address is first used when Git talks to it. And GitHub gives the same answer for a private repository you may not see: it won't even tell you that the repository exists. So "not found" means *wrong address, or signed in as somebody else*.

Put the right one back:

```powershell
git remote set-url origin https://github.com/your-username/spreadsheet.git
```

## Push

```powershell
git push -u origin main
```

The first time you push, Git needs to know you're allowed to. A **GitHub sign-in window** opens (from Git Credential Manager, which came with Git for Windows). Choose to sign in with your browser, approve it on GitHub's page, and the push continues. Git remembers this, so later pushes don't ask again.

Then Git reports the upload:

```text
PS C:\Users\you\Documents\spreadsheet> git push -u origin main
Enumerating objects: 20, done.
Counting objects: 100% (20/20), done.
Delta compression using up to 28 threads
Compressing objects: 100% (16/16), done.
Writing objects: 100% (20/20), 1.90 KiB | 973.00 KiB/s, done.
Total 20 (delta 4), reused 0 (delta 0), pack-reused 0 (from 0)
To https://github.com/your-username/spreadsheet.git
 * [new branch]      main -> main
branch 'main' set up to track 'origin/main'.
```

Your numbers will differ. The lines that matter are the last two:

- **`* [new branch] main -> main`**: your `main` was copied to a new `main` on GitHub.
- **`set up to track 'origin/main'`**: that's what `-u` did. Your `main` now remembers its partner on GitHub, so from now on plain `git push` (and `git pull`) know where to go.

What are the "objects"? The things from lesson 1.3 that have a hash: the contents of files, the lists of files, and the commits. Git asks GitHub what it has, and sends only the rest. **Delta compression** means that two similar versions of a file are sent as one version and the difference.

```predict
question: You change one line in a file and push again. What does Git upload?
choice: The whole project, since each commit is a full snapshot
choice: The new commit, the new list of files and the changed file's content
choice: Only the one line
answer: The new commit, the new list of files and the changed file's content
explain: A snapshot names its files by hash, and GitHub has all the unchanged ones already. That's the reward for naming things by their content: to find out what's missing, the two sides only have to compare names.
```

Refresh the GitHub page: your files are there, and so is your history (click the commit count). `.env` is **not** there, because `.gitignore` kept it out.

```check
git-pushed -- Run git push -u origin main
```

## Ahead and behind

`git status` now compares with GitHub's copy too:

```powershell
git status
```

```text
PS C:\Users\you\Documents\spreadsheet> git status
On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean
```

```predict
question: You make one more commit and don't push it. What does `git status` say about GitHub?
choice: Your branch is up to date with 'origin/main'
choice: Your branch is ahead of 'origin/main' by 1 commit
choice: Nothing about GitHub at all
answer: Your branch is ahead of 'origin/main' by 1 commit
explain: Git compares your `main` with its memory of GitHub's, `origin/main`. Your new commit is on one and not the other, so your branch is one commit ahead, and `git push` would send it.
```

"Ahead" and "behind" are two subtractions. Take all the commits that each name leads to, and see what's left on either side:

```trace python Ahead and behind
parent = {"A": None, "B": "A", "C": "B", "D": "C", "X": "B"}

def leads_to(commit):
    found = set()
    while commit:
        found.add(commit)
        commit = parent[commit]
    return found

def compare(mine, theirs):
    ahead = leads_to(mine) - leads_to(theirs)
    behind = leads_to(theirs) - leads_to(mine)
    return f"ahead {len(ahead)}, behind {len(behind)}"

print("two commits not pushed:", compare("D", "B"))
print("after git push:        ", compare("D", "D"))
print("someone else pushed X: ", compare("D", "X"))
> When is a push only a move of the name forward? Say it with ahead and behind.
```

Behind 0: the push is a fast-forward (lesson 1.7) on GitHub's side. Behind more than 0: it would drop somebody's commits, and GitHub refuses.

```predict
question: You're ahead 2 and behind 1. You merge origin/main into your main, which makes a merge commit. How many commits ahead are you now?
answer: 3
explain: Your two, plus the merge commit itself, which GitHub doesn't have either. Behind is 0 now, because the merge brought the missing commit in. So the push will be accepted.
verify: $d = Join-Path $env:TEMP ('try' + (Get-Random)); git init -q $d; $c = { param($m) git -C $d -c user.name=x -c user.email=x@example.com commit -q --allow-empty -m $m }; & $c base; git -C $d branch theirs; & $c one; & $c two; git -C $d switch -q theirs; & $c other; git -C $d switch -q -; git -C $d -c user.name=x -c user.email=x@example.com merge -q --no-edit theirs; git -C $d rev-list --count 'theirs..HEAD'; Remove-Item -Recurse -Force $d
```

Make one more commit and run `git status` before pushing: it says *Your branch is ahead of 'origin/main' by 1 commit*. `git push` uploads it. That rhythm (commit, commit, push) is your everyday workflow from here on.

Be careful with one detail: `origin/main` is your Git's **memory** of GitHub's `main` as of the last time it talked to GitHub. `git status` doesn't go online to check, so *up to date* means "up to date with what I last saw".

## Two computers in one {#two-computers}

Sooner or later you'll push and be refused, because a commit is up there that you don't have. It happens to people who work alone too, with a laptop and a desktop. Rehearse it now. A remote doesn't have to be a website: any folder with a repository will do.

```powershell
Push-Location $env:TEMP
git init --bare hub.git
git clone hub.git laptop
git -C laptop commit --allow-empty -m "Start"
git -C laptop push
git clone hub.git desktop
```

`hub.git` plays GitHub. `--bare` means only the `.git` part, with no working files, since nobody edits there. `git clone` makes a full copy with the history and sets up `origin` for you. (The first clone warns that the repository is empty. It is.) `-C laptop` means "in that folder".

Now both computers make a commit, and the laptop pushes first:

```powershell
git -C laptop commit --allow-empty -m "From the laptop"
git -C laptop push
git -C desktop commit --allow-empty -m "From the desktop"
git -C desktop status
```

```predict
question: The hub has one commit that the desktop doesn't. What does git status say on the desktop?
choice: ahead 1 and behind 1
choice: ahead of 'origin/main' by 1 commit
answer: ahead of 'origin/main' by 1 commit
explain: It's comparing with its memory of the hub, and that memory is from the moment of cloning. Nothing has told it about the laptop's commit yet.
```

```powershell
git -C desktop push
```

```text
 ! [rejected]        main -> main (fetch first)
error: failed to push some refs to 'C:/Users/you/AppData/Local/Temp/hub.git'
hint: Updates were rejected because the remote contains work that you do not
hint: have locally.
```

The way out is in the brackets, *fetch first*. `git fetch` updates the memory, and `git merge origin/main` brings the commits in. **`git pull`** does both in a row:

```powershell
git -C desktop pull --no-rebase --no-edit
git -C desktop push
git -C desktop log --oneline --graph
```

The graph shows the two lines and the merge commit that joins them. The desktop now has everything the hub had, plus its own, so the push goes through. `--no-rebase` says to join with a merge, and `--no-edit` takes the message Git suggests.

So the habit for more than one computer is: **pull before you start, push when you stop.** And when a push is refused, pull. There's an option that forces a push through (`--force`). It does exactly what the refusal protected you from.

Tidy up:

```powershell
Pop-Location
Remove-Item -Recurse -Force $env:TEMP\hub.git, $env:TEMP\laptop, $env:TEMP\desktop
```

## Sprint 1, almost done

Your project has a history, ignores its secrets, has settled line endings, and is backed up on GitHub. You've used a branch and merged it. One thing is left before the sprint is finished: what happens when two branches change the same line. That's lesson 1.9. Before you go on, look at the names once more. Say what each command moves, and try to get refused:

```figure
name: git/Graph
caption: origin/main is the shared name. It only moves when you push. Why is the last push refused?
props: {"before": ["git commit", "git push"], "commands": ["git commit", "git commit", "git push", "git reset HEAD~1", "git commit", "git push"]}
```

First, the rhythm you'll use every day from here on.

## Your turn: the everyday rhythm

Add a line to `playground/README.md` saying what you've used the playground for so far. Commit it, check `git status` says you're *ahead* by one commit, push it, and refresh your repository's page on GitHub to see the README with your new line.

```check
git-clean -- Commit the README change.
git-pushed -- Push it: git push
run "git log -1 --name-only --format=" stdout="playground/README.md" label="the last commit changed the playground README" -- Edit playground/README.md, then commit it.
```

```hints
nudge: Edit, commit, push: three moves you've made before, in a row.
concept: `git commit -am` stages tracked files that changed and commits them. The README is tracked since lesson 1.3. Plain `git push` works because `-u` connected `main` to `origin/main` earlier in this lesson.
shape: Edit the file, `git commit -am "..."`, `git status`, `git push`.
answer: ~~~powershell
git commit -am "Say what the playground has been used for"
git status
git push
~~~
```
