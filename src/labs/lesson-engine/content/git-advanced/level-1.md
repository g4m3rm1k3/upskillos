---
series: git-advanced
level: 1
title: Reflog — Git's Safety Net
lang: bash
---

# Reflog — Git's Safety Net

Every experienced Git user has a moment where they think they've lost work permanently — an accidental `git reset --hard`, a deleted branch, a botched rebase. The developers who recover in two minutes are not lucky. They know about `git reflog`.

Reflog (the reference log) records every position HEAD has been in the last 90 days. It is local to your machine and completely separate from the object store's garbage collection. As long as you haven't waited 90 days and run `git gc`, every commit you've ever created is recoverable, regardless of what commands you ran afterward.

By the end of this lesson you will understand how reflog works and why it exists, be able to recover from `git reset --hard`, accidental branch deletion, and botched rebases, and know when work is genuinely unrecoverable (before you commit it).

## What reflog is and how to read it

```bash
git reflog
# or: git log -g

# Output:
# a1b2c3d HEAD@{0}: commit: feat: add payment service
# b2c3d4e HEAD@{1}: rebase finished: returning to refs/heads/feature/payments
# c3d4e5f HEAD@{2}: rebase: fix: validation logic
# d4e5f6a HEAD@{3}: rebase: feat: add payment model
# e5f6a7b HEAD@{4}: checkout: moving from main to feature/payments
# f6a7b8c HEAD@{5}: pull: Fast-forward
# a7b8c9d HEAD@{6}: commit: fix: remove debug log
```

```text
Reading reflog output:

HEAD@{0}    — where HEAD is right now
HEAD@{1}    — where HEAD was one operation ago
HEAD@{2}    — two operations ago
...

Each line = one time HEAD moved (commit, checkout, reset, rebase, merge, pull)

The hash on the left is the commit SHA that HEAD pointed to at that moment.
You can use HEAD@{N} anywhere you'd use a commit hash.

Reflog per branch (not just HEAD):
git reflog show main
git reflog show feature/payments
```

## Recovering from git reset --hard

```bash
# DISASTER: you ran git reset --hard HEAD~3 and lost 3 commits
git reset --hard HEAD~3   # ← the mistake

# RECOVERY:
git reflog
# a1b2c3d HEAD@{0}: reset: moving to HEAD~3   ← this is where you are now
# b2c3d4e HEAD@{1}: commit: feat: add search   ← this is what you want
# c3d4e5f HEAD@{2}: commit: feat: add filter
# d4e5f6a HEAD@{3}: commit: feat: add sort

# Option 1: jump back to where you were
git reset --hard HEAD@{1}   # or use the hash: git reset --hard b2c3d4e

# Option 2: create a new branch at the lost point
git branch recovery/my-lost-work b2c3d4e
git switch recovery/my-lost-work
```

```text
Why this works:
  git reset --hard moves the branch ref and HEAD — it doesn't delete objects.
  The commits still exist in .git/objects/.
  Reflog shows that HEAD@{1} pointed to b2c3d4e before the reset.
  Git only removes unreferenced objects when git gc runs (default: 90 days).

What can't be recovered:
  • Changes you NEVER committed — they're only in your working directory.
    Once you run git reset --hard or git checkout ., they're gone.
  • Objects older than 90 days with no refs pointing to them (after git gc).
  • Stashes you ran git stash drop on (also tracked in reflog — check first).
```

```check
You run `git reset --hard HEAD~3` by mistake. What happened to the three commits?
- [x] They still exist; no branch points at them, and the reflog remembers where HEAD was :: `git reflog` lists them; `git reset --hard HEAD@{1}` goes back.
- [ ] They are deleted :: Git only removes unreachable commits much later, during garbage collection (about 90 days for reflog entries).
- [ ] They moved to the stash :: The stash only holds what you `git stash`.
```

```check
You reset twice: `git reset --hard HEAD~1`, then again. Where does `ORIG_HEAD` point now?
- [ ] At the commit from before the first reset :: Git rewrites ORIG_HEAD before every reset, merge and rebase.
- [x] At the commit from before the second reset :: ORIG_HEAD holds only the most recent "before". For older states, read the reflog.
- [ ] Nowhere: resets don't set it :: `reset` is one of the commands that sets ORIG_HEAD.
```

## Recovering a deleted branch

```bash
# DISASTER: you deleted a branch you needed
git branch -d feature/oauth   # or -D for force delete

# RECOVERY: find where the branch tip was
git reflog
# e5f6a7b HEAD@{4}: checkout: moving from feature/oauth to main
# The commit hash at HEAD@{4} was the last commit on feature/oauth

# Restore it:
git branch feature/oauth e5f6a7b
# or: git checkout -b feature/oauth e5f6a7b

# Alternative: search all recent commits for the one you need
git log --all --oneline --graph | head -20
# or: git fsck --lost-found
# (git fsck scans all objects and lists any with no ref pointing to them)
```

## Recovering from a bad rebase

```bash
# DISASTER: a rebase went wrong and your branch history is mangled
git switch feature/x
git rebase main   # conflicts everywhere, you accepted wrong changes

# RECOVERY: find where feature/x was before the rebase
git reflog show feature/x
# a1b2c3d feature/x@{0}: rebase finished: returning to refs/heads/feature/x
# b2c3d4e feature/x@{1}: rebase: fix: validation
# c3d4e5f feature/x@{2}: commit: feat: add validation   ← BEFORE rebase
# d4e5f6a feature/x@{3}: commit: feat: add model

# Reset to pre-rebase state
git reset --hard feature/x@{2}
# or: git reset --hard c3d4e5f

# OR: the ORIG_HEAD shortcut
# Git saves the pre-rebase HEAD in ORIG_HEAD automatically
git reset --hard ORIG_HEAD
```

```text
Git's automatic safety refs:
  ORIG_HEAD  — set before: merge, rebase, reset (the "previous HEAD")
  MERGE_HEAD — the commit being merged in (during an in-progress merge)
  REBASE_HEAD — the current commit being applied (during in-progress rebase)
  CHERRY_PICK_HEAD — the commit being cherry-picked
  FETCH_HEAD — the tip of the last-fetched branch

These are files in .git/ that Git manages automatically.
They are your first recovery option before reaching for reflog.
```

**CS lens:** Reflog is an **append-only log** of HEAD state transitions — the same data structure used in database write-ahead logs (WAL), event sourcing systems, and the Kafka message queue. An append-only log is trivially recoverable to any past state because no information is discarded. The only difference from a database WAL is that reflog has a TTL (default 90 days for reachable refs, 30 days for unreachable) after which entries are eligible for garbage collection. The combination of content-addressing (objects never modified) and append-only reflog makes Git a time machine for code.

**SE lens:** Professional Git workflows are designed knowing that reflog exists. The advice "commit early and often, even WIP commits" is partly motivated by this: anything in a commit can be recovered from reflog. Anything only in the working directory cannot. The difference between a 10-minute recovery and permanent data loss is whether the work was committed at least once. This is also why CI systems run on pushed branches rather than local branches — local branches are protected by your reflog, but a hardware failure takes everything local with it.

**Common mistakes:**
- Running `git clean -fd` or `git checkout .` on untracked/uncommitted changes — these bypass reflog entirely. Untracked files are not Git objects and have no history.
- Confusing `git reflog` (local HEAD history) with `git log` (commit graph history). Reflog shows operations; log shows commits.
- Not checking `ORIG_HEAD` first before digging into reflog — Git sets it automatically before any destructive operation.

**Debug tip:** `git fsck --lost-found` scans the entire object database for objects that have no refs pointing to them ("dangling" objects). It writes them to `.git/lost-found/`. Useful when you can't find the hash in reflog but you know you committed the work.

## Challenge: git_reflog

You deleted `feature/map` with `git branch -D` while it still had two commits that were never merged (`Add map`, `Add fog of war`). You are on `main`.

Bring the branch back exactly as it was, and stay on `main`.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged. Commit hashes in this terminal are the same every time the repository is built, so a hash you read from `git log` or `git blame` can be typed into a later command.

```hint
`git reflog` lists every place HEAD has been, newest first.
---
Before you switched to `main`, HEAD was at the tip of `feature/map`: that is one entry back.
---
`git branch feature/map HEAD@{1}` (or use the hash from the reflog).
```

```challenge bash
# Your commands:
```

```test git
echo "a" > a.txt
git add a.txt
git commit -m "Add game"
git switch -c feature/map
echo "map" > map.js
git add map.js
git commit -m "Add map"
echo "fog" > map.js
git commit -am "Add fog of war"
git switch main
git branch -D feature/map
compare: head branches files staged
```

```solution
git reflog
git branch feature/map HEAD@{1}
```

## Challenge: undo_the_rebase

On `feature/map` you just ran `git rebase main`, and now you want the branch back exactly where it was before the rebase (its old commits, not copies of them).

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged. Commit hashes in this terminal are the same every time the repository is built, so a hash you read from `git log` or `git blame` can be typed into a later command.

```hint
Git saved where you were before the rebase.
---
That place is called `ORIG_HEAD`; the reflog has it too.
---
`git reset --hard ORIG_HEAD`.
```

```challenge bash
# Your commands:
```

```test git
echo "a" > a.txt
git add a.txt
git commit -m "Add game"
git switch -c feature/map
echo "map" > map.js
git add map.js
git commit -m "Add map"
echo "fog" > map.js
git commit -am "Add fog of war"
git switch main
echo "menu" > menu.js
git add menu.js
git commit -m "Add menu"
git switch feature/map
git rebase main
compare: head branches files staged
```

```solution
git reset --hard ORIG_HEAD
```

## Challenge: two_resets_back

`main` had three commits, `A`, `B` and `C`. Someone ran `git reset --hard HEAD~1` **twice**, so `main` is at `A`. Put `main` back at `C`.

`ORIG_HEAD` won't do it here: work out why from the reflog.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged. Commit hashes in this terminal are the same every time the repository is built, so a hash you read from `git log` or `git blame` can be typed into a later command.

```hint
Run `git reflog` and read it from the top: each reset is one entry.
---
`HEAD@{0}` is now (A), `HEAD@{1}` is before the second reset (B), `HEAD@{2}` is before the first (C).
---
`git reset --hard HEAD@{2}`.
```

```challenge bash
# Your commands:
```

```test git
echo "a" > a.txt
git add a.txt
git commit -m "A"
echo "b" > b.txt
git add b.txt
git commit -m "B"
echo "c" > c.txt
git add c.txt
git commit -m "C"
git reset --hard HEAD~1
git reset --hard HEAD~1
compare: head branches files staged
```

```solution
git reflog
git reset --hard HEAD@{2}
```
