---
title: 1.4 — Seeing What Changed
runtime: none
experiments: Stage it, and see the diff move
teaches: git diff, working tree
uses: git commit, staging area
---

### The story so far

The history has two commits (1.3): `hello.js`, and your playground README. Making one is two steps: `git add` copies a file's current content into the **staging area**, and `git commit` turns everything staged into a snapshot, with a message. `git log` lists the snapshots, and `git status` lists files that differ from the last one. The other sprint 0 files are still untracked.

### What this lesson builds

A change to `hello.js`, seen line by line before it's committed, then everything else committed too, so the history holds the whole project:

```text
0410cec (HEAD -> main) Add the sprint 0 examples and the playground
52f1fec Say how many cells the sheet starts with
a91c2e4 Add a README that explains the playground
dee5d6d Add hello.js, a first JavaScript program
```

The point of history is comparing: what's different now from the last snapshot? The tool for that is `git diff`, and its output format is how code changes are read and reviewed on every team.

## Change hello.js

Add two lines to `hello.js`, so it says how many cells the spreadsheet will start with:

```javascript file=hello.js
const name = "spreadsheet";
const cells = 26 * 100;
console.log("Hello from Node, building a", name);
console.log("It will have", cells, "cells to start with.");
```

26 columns (A to Z) by 100 rows: that's the grid you'll draw in sprint 2.

Run it to see it works: `node hello.js`.

```check
run "node hello.js" stdout="It will have 2600 cells to start with." -- Add the two lines shown, then run node hello.js.
```

## git status and git diff

```powershell
git status
```

```text
PS C:\Users\you\Documents\spreadsheet> git status
On branch main
Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
        modified:   hello.js

Untracked files:
  (use "git add <file>..." to include in what will be committed)
        exit-code.js
        greet.py
        hello.py
        playground/

no changes added to commit (use "git add" and/or "git commit -a")
```

`modified: hello.js` says *that* it changed. To see *how*:

```powershell
git diff
```

```text
PS C:\Users\you\Documents\spreadsheet> git diff
warning: in the working copy of 'hello.js', LF will be replaced by CRLF the next time Git touches it
diff --git a/hello.js b/hello.js
index f85e032..c8215ec 100644
--- a/hello.js
+++ b/hello.js
@@ -1,2 +1,4 @@
 const name = "spreadsheet";
+const cells = 26 * 100;
 console.log("Hello from Node, building a", name);
+console.log("It will have", cells, "cells to start with.");
```

This format is called a **diff**, and you'll read thousands of them: it's how code changes are reviewed on every team.

- `--- a/hello.js` is the old version (the last commit) and `+++ b/hello.js` the new one (your file now).
- `@@ -1,2 +1,4 @@` says where: the old file's lines 1–2 became the new file's lines 1–4.
- Lines starting with **`+`** were added. Lines starting with **`-`** were removed (none here). Lines starting with a space are unchanged; they're shown so you can see where the change sits.

(If the diff is long, it pages like `git log`: **Space** for more, **q** to quit.)

## How a diff is found {#how-a-diff-is-found}

Nobody told Git what you typed. It has two texts, before and after, and has to work out what happened between them. There are many possible answers. "All 2 old lines were deleted and 4 new ones written" would be correct too, and useless. Git looks for the answer with the **fewest** lines in it.

Fewest changes means most lines kept. So the real task is: find the longest list of lines that's in both texts, in the same order. This program does it with your change, each line shortened to a word:

```trace python The longest list in both
old = ["name", "hello"]
new = ["name", "cells", "hello", "will have"]

best = [[0] * (len(new) + 1) for _ in range(len(old) + 1)]
for i in range(len(old)):
    for j in range(len(new)):
        if old[i] == new[j]:
            best[i + 1][j + 1] = best[i][j] + 1
        else:
            best[i + 1][j + 1] = max(best[i][j + 1], best[i + 1][j])

i, j, out = len(old), len(new), []
while i > 0 or j > 0:
    if i > 0 and j > 0 and old[i - 1] == new[j - 1]:
        i, j = i - 1, j - 1
        out.append("  " + old[i])
    elif i == 0 or (j > 0 and best[i][j - 1] >= best[i - 1][j]):
        j = j - 1
        out.append("+ " + new[j])
    else:
        i = i - 1
        out.append("- " + old[i])
print("\n".join(reversed(out)))
> Change "hello" to "hi" in new. Is that shown as a change to a line?
> Swap "name" and "hello" in new. Which one counts as moved?
```

`best[i][j]` answers a smaller question: how many lines can be kept, looking only at the first `i` old lines and the first `j` new ones? If the two last lines are equal, keep them, and that's one more than without both. If not, one of them has to go, so take the better of the two ways. At the end, the second loop walks back through the table and reads off what was kept.

This explains two things that look strange in real diffs:

- **There is no "changed" line.** An edited line is one `-` and one `+`, because the lines are only ever compared as equal or not equal.
- **A moved line is deleted here and added there**, because the kept lines must stay in order.

```predict
question: A file has 50 lines. You change 3 of them and add 2 new ones. How many lines of the diff start with +?
answer: 5
explain: Each changed line is a - and a +, which makes 3 of each, and the 2 new lines are + as well: 5 plus lines and 3 minus lines.
verify: python -c "import difflib; old = [str(n) for n in range(50)]; new = ['x' if n in ('5', '20', '30') else n for n in old] + ['a', 'b']; print(sum(line[0] == '+' for line in difflib.ndiff(old, new)))"
```

And the numbers in the `@@` line are a sum you can check. The old side is made of the unchanged lines and the `-` lines. The new side is the unchanged lines and the `+` lines. Yours says `-1,2 +1,4`: 2 unchanged + 0 removed = 2, and 2 unchanged + 2 added = 4.

```predict
question: A diff starts with @@ -10,6 +10,8 @@ and has one - line. How many + lines does it have?
answer: 3
explain: The old side is 6 lines, one of them removed, so 5 are unchanged. The new side is 8 lines: 5 unchanged and 3 added.
verify: $old = 6; $new = 8; $removed = 1; $new - ($old - $removed)
```

## Stage it, and see the diff move

```powershell
git add hello.js
git diff
git diff --staged
```

Before you run the last two lines, predict:

```predict
question: You've just staged the change with `git add`. What does plain `git diff` print now?
choice: The same two + lines as before
choice: Nothing
choice: An error, because there's nothing unstaged
answer: Nothing
explain: `git diff` compares your files with the staging area, and the staging area now holds exactly what's in the file. To see what's staged compared with the last commit, ask for `git diff --staged`.
verify: if (-not (git diff)) { 'Nothing' }
```

After `git add`, plain `git diff` prints **nothing**. That surprises everyone once. `git diff` compares your files with the **staging area**, and you just put the change there. To see what's staged, compared with the last commit, use `git diff --staged`; it shows the same two `+` lines.

So there are three versions of a file to keep in mind: the last commit, the staging area, and the file in your folder. `git diff` compares the last two; `git diff --staged` compares the first two. Here's what each shows for `hello.js` as you go:

| moment | last commit | staging area | your file | `git diff` | `git diff --staged` |
|---|---|---|---|---|---|
| after you typed the two lines | 2 lines | 2 lines (staging starts as a copy of the commit) | 4 lines | the two `+` lines | nothing |
| after `git add hello.js` | 2 lines | 4 lines | 4 lines | nothing | the two `+` lines |
| after `git commit` | 4 lines | 4 lines | 4 lines | nothing | nothing |

`git status` needs no knowledge of its own. It makes the same two comparisons and prints their results:

```trace python What git status compares
def status(commit, staged, file):
    lines = []
    if staged != commit:
        lines.append("to be committed")
    if file != staged:
        lines.append("not staged")
    return lines or ["clean"]

print("typed:     ", status(commit=2, staged=2, file=4))
print("added:     ", status(commit=2, staged=4, file=4))
print("typed more:", status(commit=2, staged=4, file=5))
print("committed: ", status(commit=5, staged=5, file=5))
> Which three values give "to be committed" and "not staged", although the file is the same as in the last commit?
```

Each command answers one question. `git diff`: "what have I changed that isn't staged yet?" `git diff --staged`: "what will the next commit change?"

```powershell
git commit -m "Say how many cells the sheet starts with"
```

```text
PS C:\Users\you\Documents\spreadsheet> git commit -m "Say how many cells the sheet starts with"
[main 52f1fec] Say how many cells the sheet starts with
 1 file changed, 2 insertions(+)
```

```check
run "git show HEAD:hello.js" stdout="cells to start with" label="the last commit has the new hello.js" -- Stage hello.js and commit it.
git-message "cells" label="a commit message mentions the cells" -- Commit with a message that says what changed, e.g. "Say how many cells the sheet starts with".
```

## Commit the rest

The other three files from sprint 0 belong in the history too, and so does your playground: experiments are worth keeping, and their history shows what you tried. `git add` accepts several names, and a folder's name adds every file inside it:

```powershell
git add hello.py greet.py exit-code.js playground
git commit -m "Add the sprint 0 examples and the playground"
git log --oneline
```

`git add` prints the line-ending warning once for each file; that's expected until the next lesson.

```text
PS C:\Users\you\Documents\spreadsheet> git log --oneline
0410cec (HEAD -> main) Add the sprint 0 examples and the playground
52f1fec Say how many cells the sheet starts with
a91c2e4 Add a README that explains the playground
dee5d6d Add hello.js, a first JavaScript program
```

`--oneline` shows one line per commit, newest first: the short hash and the message. It's the quickest way to see the shape of your history.

```check
git-tracked hello.py
git-tracked greet.py
git-tracked exit-code.js
git-tracked playground/shout.py label="the playground is committed" -- Add the playground folder too: git add playground
git-clean -- Commit everything; git status should say "nothing to commit, working tree clean".
```

`git status` now says:

```text
On branch main
nothing to commit, working tree clean
```

**Working tree** is Git's name for your project folder as it is on disk. *Clean* means it matches the last commit exactly. That's a good state to be in before starting something new.

## Break it: a change you can't see {#break-it}

**Break it.** Go to the end of the first line of `hello.js`, after the semicolon, and type one space. Save, then:

```powershell
git diff
```

```text
@@ -1,4 +1,4 @@
-const name = "spreadsheet";
+const name = "spreadsheet";
 const cells = 26 * 100;
 console.log("Hello from Node, building a", name);
 console.log("It will have", cells, "cells to start with.");
```

```predict
question: The program runs exactly as before. Why does the diff show the line twice?
choice: It's a bug in git diff
choice: The two lines aren't equal: one has a character more
choice: Git shows every line you clicked on
answer: The two lines aren't equal: one has a character more
explain: The comparison is equal or not equal, character by character. A space counts like any other. In a terminal, Git usually marks it with a coloured block at the end of the + line.
```

When a diff shows two lines that look the same, the difference is something you can't see: a space at the end, a tab in place of spaces, or a line ending (next lesson). Ask for it directly:

```powershell
git diff --check
```

```text
hello.js:1: trailing whitespace.
+const name = "spreadsheet";
```

Harmless for the program, but not for the people who read it. In a review, everybody has to look at that line and wonder what they're missing, and the real change next to it gets less attention. Take the space out again, and `git diff` prints nothing.

## Your turn: a change, read before it's committed

Change `playground/shout.py` so the shout ends with an exclamation mark: `HELLO!` instead of `HELLO`, and `NOTHING TO SHOUT!` when the variable isn't set.

Before committing, look at your change with `git diff` and check that it shows exactly what you meant, nothing more. Then commit it.

```check
run "$env:SHOUT_TEXT = 'hi'; python playground/shout.py" stdout="HI!" os=windows label="with SHOUT_TEXT=hi it prints HI!"
run "SHOUT_TEXT=hi python3 playground/shout.py" stdout="HI!" os=mac label="with SHOUT_TEXT=hi it prints HI!"
run "SHOUT_TEXT=hi python3 playground/shout.py" stdout="HI!" os=linux label="with SHOUT_TEXT=hi it prints HI!"
git-clean -- Commit the change: git commit -am "your message"
```

```hints
nudge: The change is to the line that prints.
concept: `+` joins two strings in Python, as in JavaScript. `git diff` shows your edited line as one `-` line (before) and one `+` line (after).
shape: Print the capitals with `"!"` joined on the end, then `git diff`, then `git commit -am` with a message.
answer: ~~~python
import os

text = os.environ.get("SHOUT_TEXT", "nothing to shout")
print(text.upper() + "!")
~~~
~~~powershell
git diff
git commit -am "End every shout with an exclamation mark"
~~~
```
