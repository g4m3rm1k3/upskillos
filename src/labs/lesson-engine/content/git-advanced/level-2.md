---
series: git-advanced
level: 2
title: git bisect — Binary Search Debugging
lang: bash
---

# git bisect — Binary Search Debugging

A bug appears in production. You don't know when it was introduced. The codebase has 800 commits since the last known-good release. You can test each commit manually, but that's 800 tests in the worst case.

`git bisect` solves this in at most 10 tests. It implements binary search over the commit graph: you tell it a good commit and a bad commit, it checks out the midpoint, you test, you tell it good or bad. Each answer cuts the search space in half. 800 commits: at most 10 bisect steps (log₂(800) ≈ 10). It is one of the most powerful debugging tools in software engineering and almost no one outside of Linux kernel development uses it.

By the end of this lesson you will understand the binary search algorithm applied to a commit graph, be able to run a full bisect session manually and automatically, and know how to write a bisect test script.

## How bisect works

```text
Commit history (simplified, oldest left):
A - B - C - D - E - F - G - H - I - J (current, bad)
                            ↑
                        bug introduced somewhere here

You know: A is good, J is bad.
Git bisect checks out the midpoint: E

You test E: GOOD
→ Bug introduced in F-J range. New midpoint: H.

You test H: BAD
→ Bug introduced in F-H range. New midpoint: G.

You test G: BAD
→ Bug introduced in F-G range. New midpoint: F.

You test F: GOOD
→ Bug introduced in G. That's the culprit commit.

Result: 4 tests to find the bug in 10 commits. (Not 10.)
Log₂(10) ≈ 3.3, so 4 steps. For 1,000 commits: 10 steps.
```

## Manual bisect session

```bash
# Start bisect
git bisect start

# Tell Git the current state is bad:
git bisect bad                    # current HEAD is bad
# or: git bisect bad HEAD         # same thing
# or: git bisect bad a1b2c3d     # specific bad commit

# Tell Git a known good commit (a tag, hash, or relative ref):
git bisect good v2.0.0           # tag from last working release
# or: git bisect good a7b8c9d    # specific good commit hash

# Git checks out the midpoint. Test your code, then:
git bisect good   # if this checkout works fine
# or
git bisect bad    # if the bug is present in this checkout

# Repeat until Git reports:
# → a1b2c3d is the first bad commit
#   commit a1b2c3d
#   Author: Jane Smith <jane@example.com>
#   Date:   Mon Jan 15 10:23:45 2024 +0000
#   feat: refactor database connection pool

# When done (restores HEAD to original position):
git bisect reset
```

```bash
# During bisect, skip a commit you can't test (compile error, unrelated breakage):
git bisect skip

# See a log of the bisect session:
git bisect log

# If you made a mistake marking good/bad, start over:
git bisect reset
git bisect start
```

```check
There are 1,000 commits between the last good release and today. About how many commits will bisect ask you to test?
- [ ] About 500 :: Each answer halves the range, it doesn't remove one commit.
- [x] About 10 :: 2¹⁰ = 1,024, so ten halvings narrow 1,000 suspects to one.
- [ ] All 1,000 in the worst case :: That is a linear search; bisect is binary search.
```

```check
Bisect checks out a commit where the project doesn't build, for a reason unrelated to your bug. What do you tell it?
- [ ] `git bisect bad` :: That claims the bug is there, which you couldn't test; the answer may then be wrong.
- [ ] `git bisect good` :: Same problem the other way round.
- [x] `git bisect skip` :: Bisect picks a nearby commit instead. If the culprit ends up next to skipped commits, it lists all of them as candidates.
```

## Automated bisect with a test script

```bash
# Write a script that exits 0 (success) if good, non-zero if bad:
cat > /tmp/test-script.sh << 'EOF'
#!/bin/bash
# Test if the login endpoint responds correctly
npm run build --silent
curl -s http://localhost:3000/login | grep -q '"status":"ok"'
EOF
chmod +x /tmp/test-script.sh

# Run automated bisect:
git bisect start
git bisect bad HEAD
git bisect good v2.0.0
git bisect run /tmp/test-script.sh

# Git runs your script at each midpoint.
# Exit 0 → marks good.
# Exit 1-127 → marks bad.
# Exit 125 → marks skip (use for commits that can't be tested).
# Git finishes automatically and reports the first bad commit.
```

```text
Writing a good bisect test script:

Requirements:
  • Must be deterministic — same commit, same result, every run
  • Must exit 0 for working code, non-zero for broken code
  • Must handle build failures gracefully (exit 125 to skip)
  • Should be fast — bisect runs it log₂(n) times

Shell script template:
  #!/bin/bash
  set -e           # exit on any error
  npm run build 2>/dev/null || exit 125   # skip if can't build
  npm test -- --testPathPattern="auth"    # run specific test
  # (exits 0 if test passes, non-zero if fails)

Python unit test:
  #!/bin/bash
  python -m pytest tests/test_auth.py -q || exit 1

Binary search is only as good as your test.
A flaky test produces wrong bisect results.
```

## Bisect with log and visualization

```bash
# See what commits are in scope before starting:
git log --oneline v2.0.0..HEAD | wc -l
# → 847 commits — log₂(847) ≈ 10 bisect steps

# Visualize the bisect session as it runs:
git bisect visualize
# or: git bisect view
# Opens gitk (or git log --graph) showing remaining candidate commits

# After bisect finds the culprit commit, inspect it:
git show a1b2c3d
# Read the diff to understand exactly what changed

# Find all files changed in the culprit:
git diff a1b2c3d^..a1b2c3d --name-only

# See all commits from that author in the range:
git log --author="Jane Smith" v2.0.0..HEAD --oneline
```

**CS lens:** `git bisect` implements **binary search** (O(log n)) on the commit DAG. Binary search is only correct when the search space has a monotonic property: commits before the bug are all "good", commits after are all "bad". In practice this is usually true (bugs don't fix themselves). When it's not — a bug was introduced and then partially reverted — use `git bisect skip` on ambiguous commits and inspect the range manually afterward. The automated `bisect run` is essentially a **property-based test** over the commit history: "find the commit where this property first became false."

**SE lens:** In the Linux kernel project, which has tens of thousands of commits and contributors worldwide, `git bisect` is standard procedure for regression reports. Linus Torvalds designed bisect into Git specifically because manual regression hunting in large histories is intractable. The discipline that makes bisect effective is the same discipline that makes code review effective: small, atomic commits with clear messages. A 47-file "refactor everything" commit is the worst possible bisect target — you've found the commit, but it doesn't tell you what changed.

**Common mistakes:**
- Not running `git bisect reset` after a session — leaves Git in bisect mode, causing confusing behavior on subsequent commands.
- Using a flaky test as the bisect script — non-deterministic tests cause bisect to mark commits incorrectly, finding the wrong culprit.
- Bisecting when there's an obvious path — bisect is for when you don't know where to look. If the last 3 commits are suspicious, just read them. Bisect shines for 50+ commits.

**Debug tip:** If `git bisect run` finds a wrong commit (because a test was flaky), replay the session: `git bisect log > /tmp/session.txt` to save it, then `git bisect replay /tmp/session.txt` to replay it step by step with manual checks. This lets you override individual good/bad decisions.

## Challenge: git_bisect

`speed = -5` in `physics.js` makes the player run backwards; `v1.0` had `speed = 5` and worked. Find the commit that broke it with bisect, then undo that commit.

- A commit is **bad** if `physics.js` says `speed = -5`, **good** if it says `speed = 5`.
- If `build.txt` says `BROKEN`, that commit can't be tested: **skip** it.
- When bisect names the first bad commit, end the session (`git bisect reset`), then `git revert` that commit with `--no-edit`.

This terminal can't run test scripts, so check each commit by hand with `cat`.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged. Commit hashes in this terminal are the same every time the repository is built, so a hash you read from `git log` or `git blame` can be typed into a later command.

```hint
Start with `git bisect start`, `git bisect bad` (today is broken) and `git bisect good v1.0`.
---
At each step run `cat build.txt` and `cat physics.js`, then answer `skip`, `bad` or `good`.
---
Bisect will name `Add sound`. Copy its hash from that message: `git bisect reset`, then `git revert <hash> --no-edit`.
```

```challenge bash
# Your commands:
```

```test git
echo "speed = 5" > physics.js
git add physics.js
git commit -m "Add physics"
git tag v1.0
echo "jump = 2" > jump.js
git add jump.js
git commit -m "Add jumping"
echo "ok" > build.txt
git add build.txt
git commit -m "Add build script"
echo "score = 0" > score.js
git add score.js
git commit -m "Add score"
echo "BROKEN" > build.txt
git commit -am "Rework build script"
echo "ok" > build.txt
git commit -am "Finish build script"
echo "beep" > sound.js
echo "speed = -5" > physics.js
git add sound.js physics.js
git commit -m "Add sound"
echo "menu" > menu.js
git add menu.js
git commit -m "Add menu"
echo "pause" > pause.js
git add pause.js
git commit -m "Add pause screen"
compare: head branches files staged
```

```solution
git bisect start
git bisect bad
git bisect good v1.0
cat build.txt
# BROKEN: this commit can't be tested
git bisect skip
cat build.txt
cat physics.js
git bisect good
cat physics.js
git bisect bad
cat physics.js
git bisect bad
# 5072f39 is the first bad commit: Add sound
git bisect reset
git revert 5072f39 --no-edit
```

## Challenge: tag_the_regression

Players report that release `v2.0` starts with no lives; `v1.0` was fine. It has since been fixed on `main`, but the team wants the commit that caused it marked for the postmortem.

Bisect **between the two tags** (`lives = 0` in `game.js` is bad, `lives = 3` is good), end the session, then put a lightweight tag `regression` on the first bad commit. Don't change `main`.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits (with their messages), the files, and what is staged. Commit hashes in this terminal are the same every time the repository is built, so a hash you read from `git log` or `git blame` can be typed into a later command.

```hint
`git bisect bad v2.0` and `git bisect good v1.0` give bisect the two ends; HEAD doesn't have to be one of them.
---
`cat game.js` at each step.
---
After `git bisect reset`, `git tag regression <hash>` with the hash bisect printed.
```

```challenge bash
# Your commands:
```

```test git
echo "lives = 3" > game.js
git add game.js
git commit -m "Add game"
git tag v1.0
echo "map" > map.js
git add map.js
git commit -m "Add map"
echo "boss" > boss.js
git add boss.js
git commit -m "Add boss"
echo "lives = 0" > game.js
git commit -am "Rebalance difficulty"
echo "fx" > fx.js
git add fx.js
git commit -m "Add effects"
git tag v2.0
echo "lives = 3" > game.js
git commit -am "Fix lives"
compare: head branches files tags
```

```solution
git bisect start
git bisect bad v2.0
git bisect good v1.0
cat game.js
git bisect good
cat game.js
git bisect bad
# 41651c6 is the first bad commit: Rebalance difficulty
git bisect reset
git tag regression 41651c6
```
