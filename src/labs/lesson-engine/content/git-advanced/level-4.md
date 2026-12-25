---
series: git-advanced
level: 4
title: Interactive Rebase — Rewriting History
lang: bash
---

# Interactive Rebase — Rewriting History

Commits are not permanent decisions. Before pushing, you can rewrite your local history into exactly the shape it should have been if you'd thought it through from the start. Interactive rebase is the tool for this: it opens your commits in an editor, lets you reorder, squash, rename, delete, split, or edit each one, then applies them in the new order.

The result is commit history that looks like careful, thoughtful engineering — even if reality involved "WIP", "fix typo", "actually this", and three `git reset`s. History should communicate intent, not record your process.

By the end of this lesson you will understand every interactive rebase command (pick, squash, fixup, reword, edit, drop, exec), be able to clean up any sequence of commits before a PR, and know how to split a commit and edit a commit mid-rebase.

## Starting an interactive rebase

```bash
# Rebase the last N commits interactively:
git rebase -i HEAD~4   # last 4 commits

# Rebase all commits since branching from main:
git rebase -i main

# Rebase all commits since a specific commit (that commit is NOT included):
git rebase -i a1b2c3d

# Git opens your $EDITOR with a list like:
# pick a1b2c3d feat: add user model
# pick b2c3d4e WIP: half-done auth
# pick c3d4e5f fix typo
# pick d4e5f6a feat: add auth endpoints

# Commits are listed oldest → newest (top to bottom)
# Save and close to apply. Git replays them in order.
```

## Every interactive rebase command

```text
pick (p)    — keep the commit as-is, no changes
reword (r)  — keep the commit's DIFF but open editor to change the message
edit (e)    — pause after applying this commit so you can amend it
squash (s)  — combine this commit with the one ABOVE it; merge both messages
fixup (f)   — combine this commit with the one ABOVE it; discard THIS message
drop (d)    — completely remove this commit (the diff is discarded)
exec (x)    — run a shell command at this point in the replay sequence
break (b)   — pause here (like edit, but without applying a commit)

Example transformation:
  BEFORE:                          AFTER:
  pick a1b2 feat: add user model   pick a1b2 feat: add user model
  pick b2c3 WIP: half-done auth    squash b2c3 WIP: half-done auth
  pick c3d4 fix typo               fixup c3d4 fix typo
  pick d4e5 feat: add endpoints    reword d4e5 feat: add endpoints

Result: 2 commits — "feat: add user model" (unchanged) +
        "feat: add auth endpoints" (with better message, squash absorbed b2c3 + c3d4)
```

```bash
# squash vs fixup in detail:
# squash — opens an editor combining BOTH commit messages so you can write a new one
# fixup  — silently discards the fixup commit's message (the upper commit's message wins)

# Use fixup when: the commit is just a correction to the one above it
# Use squash when: both commits' messages have content worth merging

# drop vs leaving a commit out:
# drop   — explicitly marks a commit for deletion (shows intent)
# Deleting the line — same result but less readable
```

```check
In the rebase list, what is the difference between `squash` and `fixup`?
- [ ] `fixup` keeps the commit separate :: Both join the commit into the one above it.
- [x] Both join the commit into the one above; `squash` keeps both messages, `fixup` throws the joined commit's message away :: Use fixup for "fix typo" commits whose message nobody needs.
- [ ] `squash` only works on the first commit :: The first commit has nothing above it to join into.
```

```check
You rewrote three commits that are already on the shared `main` branch. What happens to teammates who pulled them?
- [x] Their history still has the old commits, so their next pull meets copies with different hashes :: Rewrite only commits that nobody else has; on shared branches use `git revert`.
- [ ] Nothing: hashes stay the same after a rebase :: Rebasing creates new commits with new hashes.
- [ ] Git updates their copies automatically :: Git never changes someone else's repository.
```

## Editing and splitting commits mid-rebase

```bash
# Mark a commit as "edit":
# edit a1b2c3d feat: two things in one commit

# Git applies that commit and PAUSES. You are now detached at that commit.
# To split it into two:

# Undo the commit but keep the changes staged:
git reset HEAD~1   # (--mixed, unstages everything)

# Stage and commit the first logical piece:
git add src/models/user.js
git commit -m "feat: add user model"

# Stage and commit the second piece:
git add src/routes/auth.js
git commit -m "feat: add auth routes"

# Resume the rebase:
git rebase --continue
```

```bash
# Amending a specific commit mid-rebase:
# edit b2c3d4e fix: authentication

# Git pauses here. Make your changes:
# Edit files...
git add .
git commit --amend --no-edit   # update the paused commit
git rebase --continue

# OR: add entirely new commits between existing ones:
# Git is paused at b2c3d4e — you can make new commits here.
# git add, git commit — these become commits BETWEEN b2c3d and the next commit.
# git rebase --continue resumes.
```

## exec — running commands during rebase

```bash
# Run tests after every commit to catch which commit broke them:
git rebase -i main --exec "npm test"

# This inserts "exec npm test" after every pick automatically:
# pick a1b2 feat: add user model
# exec npm test
# pick b2c3 feat: add auth
# exec npm test
# ...

# If any exec command exits non-zero, rebase pauses.
# Fix the issue, then git rebase --continue.

# Custom exec sequence:
# pick a1b2 feat: add user model
# exec npm test -- --testPathPattern=user
# exec eslint src/models/user.js
# pick b2c3 feat: add auth
# exec npm test -- --testPathPattern=auth
```

```text
Rebase --autosquash — skipping the editor for fixups:

If your commit message starts with "fixup!" or "squash!" followed by
the message of another commit, rebase -i --autosquash sorts them automatically.

git add forgotten-file.js
git commit --fixup a1b2c3d
# → Creates: "fixup! feat: add user model"

git rebase -i --autosquash main
# Git automatically places the fixup! commit directly under its target.
# No manual reordering required.

# Set as default: git config --global rebase.autoSquash true
```

**CS lens:** Interactive rebase is a **controlled replay** of a sequence of patch operations — the same concept as a database transaction log replay or event sourcing replay. The interactive editor is a declarative description of a transformation: "given this list of patches, apply them in this order, combining/modifying/dropping as specified." This is structurally identical to a compiler's intermediate representation (IR) optimization passes: the source (original commits) is transformed through a series of operations to produce a more efficient output (clean commits) while preserving semantic equivalence.

**SE lens:** The ability to rewrite history before pushing is one of Git's most professionally significant features. In practice, experienced developers commit frequently with rough messages ("wip auth", "fix test", "actually no") and then clean up with interactive rebase before opening a PR. The PR history then reads as intentional engineering decisions rather than a debugging session. This is how Linux kernel contributors work: hundreds of local iterations, one clean patch set submitted for review. Reviewers can understand each commit in isolation, `git bisect` works cleanly, and `git blame` gives meaningful attribution.

**Common mistakes:**
- Rebasing after push to a shared branch — teammates who pulled those commits now have divergent history. Force-push is required, which is destructive. Rule: only rebase commits that exist only on your machine.
- Using squash when fixup is appropriate — `squash` opens an editor to write a combined message, which is only valuable when both messages have content. For "fix typo" and "fix: accidentally removed return", use `fixup`.
- Forgetting `git rebase --continue` after resolving a conflict — the rebase stays paused indefinitely. Check `git status` which shows you're in the middle of a rebase.

**Debug tip:** If an interactive rebase goes badly wrong: `git rebase --abort` returns everything to the pre-rebase state (Git also saves the pre-rebase ref as `ORIG_HEAD`). If you've already `--continue`d past the point of no return, `git reflog show <branch>` shows every state the branch was in during the rebase; pick the pre-rebase entry and `git reset --hard` to it.

## Challenge: interactive_rebase

Before opening a pull request, tidy `feature` (4 commits on top of `main`):

- `Fix inventory typo` should be folded into `Add inventory`, keeping the message `Add inventory`.
- `Debug prints` should disappear completely, file and all.
- `Add item sorting` stays.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged. Commit hashes in this terminal are the same every time the repository is built, so a hash you read from `git log` or `git blame` can be typed into a later command. In this terminal `git rebase -i` shows the list and you edit it with short commands (`fixup 2`, `drop 3`, `move 3 1`, `reword 1 "message"`, then `done`), where real Git would open the list in your editor.

```hint
`git rebase -i main` lists the 4 commits oldest first.
---
`fixup 2` folds commit 2 into commit 1 and drops its message; `drop 3` removes commit 3.
---
Then `done`. Check with `git log --oneline`.
```

```challenge bash
# Your commands:
```

```test git
echo "a" > a.txt
git add a.txt
git commit -m "Add game"
git switch -c feature
echo "slots = 10" > inv.js
git add inv.js
git commit -m "Add inventory"
echo "slots = 12" > inv.js
git commit -am "Fix inventory typo"
echo "debug" > debug.log
git add debug.log
git commit -m "Debug prints"
echo "sort" > sort.js
git add sort.js
git commit -m "Add item sorting"
compare: head branches files staged
```

```solution
git rebase -i main
fixup 2
drop 3
done
```

## Challenge: reorder_and_reword

On `feature` the tests were committed before the code they test, and one message is too vague. Rewrite the branch so it reads, oldest first:

1. `Add save`
2. `Add save tests`
3. `Add load game` (now called `Add load`)

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged. Commit hashes in this terminal are the same every time the repository is built, so a hash you read from `git log` or `git blame` can be typed into a later command. In this terminal `git rebase -i` shows the list and you edit it with short commands (`fixup 2`, `drop 3`, `move 3 1`, `reword 1 "message"`, then `done`), where real Git would open the list in your editor.

```hint
`git rebase -i main`, then look at the numbers.
---
`move 2 1` puts commit 2 at place 1. The numbers refer to the list as it is now, so look at it again after each change.
---
`reword 3 "Add load game"`, then `done`.
```

```challenge bash
# Your commands:
```

```test git
echo "a" > a.txt
git add a.txt
git commit -m "Add game"
git switch -c feature
echo "t" > save.test.js
git add save.test.js
git commit -m "Add save tests"
echo "s" > save.js
git add save.js
git commit -m "Add save"
echo "l" > load.js
git add load.js
git commit -m "Add load"
compare: head branches files staged
```

```solution
git rebase -i main
move 2 1
reword 3 "Add load game"
done
```

## Challenge: squash_feature

The team merges each feature as **one** commit. Turn the three commits on `feature` (`Editor grid`, `Editor tools`, `Editor save`) into a single commit with the message `Add map editor`.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged. Commit hashes in this terminal are the same every time the repository is built, so a hash you read from `git log` or `git blame` can be typed into a later command. In this terminal `git rebase -i` shows the list and you edit it with short commands (`fixup 2`, `drop 3`, `move 3 1`, `reword 1 "message"`, then `done`), where real Git would open the list in your editor.

```hint
Squash commits 2 and 3 into commit 1.
---
`squash 2` and `squash 3`; give the joined commit its message with `reword 1 "…"`.
---
`git rebase -i main`, `squash 2`, `squash 3`, `reword 1 "Add map editor"`, `done`.
```

```challenge bash
# Your commands:
```

```test git
echo "a" > a.txt
git add a.txt
git commit -m "Add game"
git switch -c feature
echo "1" > ed.js
git add ed.js
git commit -m "Editor grid"
echo "2" >> ed.js
git commit -am "Editor tools"
echo "3" >> ed.js
git commit -am "Editor save"
compare: head branches files staged
```

```solution
git rebase -i main
squash 2
squash 3
reword 1 "Add map editor"
done
```
