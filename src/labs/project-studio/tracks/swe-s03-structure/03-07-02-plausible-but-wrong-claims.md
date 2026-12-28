---
title: "Plausible-but-Wrong Claims"
runtime: python
---

Every change arrives with a story. "Simplified." "Only the word has changed." "Tested." "Done." You read the story first, and then you see the code through it.

In the last lesson the code was wrong, and the sentences with it were mostly right. This time you look at the sentences. Three more changes come from Sam. All of them pass every check. In each one a sentence is wrong, and it's always a sentence that you'd like to believe.

**By the end you can:**

- Say what would show that a claim is false, and look for exactly that (A).
- Compare the tests of two versions, and find the ones that got weaker (A).
- Recognise an interface that changed under a harmless name, a stand-in that hides the fault, and a shortcut that lets strangers in (A).
- Turn a false "tested" into a true one (A).

**You need:** 03-07-01 (the list of failures, `ast`) and 02-02-03 (the lock on `data/`). Commands run inside the project that is named.

## Done, except {#done-except}

Read this report the way you'd read it at five in the afternoon:

> Done! I simplified how amounts are split, changed the label, and made saving wait for the lock. All tests pass. Nothing else has changed. Error handling for edge cases will follow.

It has six sentences or half-sentences that can be true or false. For each of them, ask one question: **what would I see if it weren't so?**

| It says | If it weren't so, I'd see | So I run |
|---|---|---|
| "simplified" | a different answer for some amount | an amount that doesn't divide evenly |
| "changed the label" | more files than a label needs | `git diff --stat` |
| "saving waits" | a failure while the lock is held | it, with a lock that's really held |
| "all tests pass" | weaker tests | a comparison of the tests |
| "nothing else has changed" | trouble with something from yesterday | yesterday's data |
| "will follow" | nothing to run: it says that it's *not* done | `git grep -n "TODO"` |

The last one is the kindest of them. It's a **partial implementation**, and it says so, if you read to the end.

```predict
question: Which of these sentences tells you the most about whether the change is right?
choice: "All 187 tests pass."
choice: "1.00 split three ways gives 0.34, 0.33 and 0.33."
answer: "1.00 split three ways gives 0.34, 0.33 and 0.33."
explain: You can compare the second one with what you know, and it could have come out wrong. "All pass" is about tests that you'd have to read first, and the same hand may have changed them.
```

## A check that can't fail {#a-check-that-cannot-fail}

Why does it matter what I'd see if it weren't so? Try two tests on two ways to split an amount. One of the ways loses money:

```trace python Two tests, two ways to split
def exact(cents, parts):
    share, left = divmod(cents, parts)
    return [share + 1] * left + [share] * (parts - left)

def careless(cents, parts):
    return [cents // parts] * parts

def three_parts(split):
    return len(split(100, 3)) == 3

def adds_up(split):
    return sum(split(100, 3)) == 100

for test in (three_parts, adds_up):
    print(test.__name__, "| exact:", test(exact), "| careless:", test(careless))
> Which of the two tests would you still believe if you didn't know the code?
```

`three_parts` says yes both times. So when it says yes, you've learned nothing about which of the two you have. **A result is evidence only if it would have been different, had the claim been false.** That's the whole idea of this lesson, and it holds outside of software too.

```predict
question: An agent has written a function and a test, and shows you that the test passes. What's the quickest way to find out if the test is worth anything?
choice: Put a fault into the function, and run the test again
choice: Run the test ten times
answer: Put a fault into the function, and run the test again
explain: You make the claim false on purpose and see if the test notices. If it still passes, it says yes to everything. You did this with every "Break it" in this course.
```

## A cent goes missing {#a-cent-goes-missing}

The first change says "Simplify splitting. One line instead of two, and easier to read. All tests pass."

```diff file=split.patch provided
From e6464b2e468eea2ffc8e2cd6755824e68391aed6 Mon Sep 17 00:00:00 2001
From: Sam Teammate <sam@example.com>
Date: Mon, 28 Dec 2026 15:30:00 +0000
Subject: [PATCH] Simplify splitting

One line instead of two, and easier to read. All tests pass.
---
 domain/money.py     | 6 ++----
 tests/test_money.py | 3 +--
 2 files changed, 3 insertions(+), 6 deletions(-)

diff --git a/domain/money.py b/domain/money.py
index 1fa762c..b6f2eeb 100644
--- a/domain/money.py
+++ b/domain/money.py
@@ -68,13 +68,11 @@ class Money:
             result = result + amount
         return result
 
-    # Split into parts amounts that add up to exactly this one, differing by
-    # at most a cent, the larger first: 1.00 in three is 0.34, 0.33, 0.33.
+    # Split into equal parts: 1.00 in three is 0.33 each.
     def split(self, parts):
         if type(parts) is not int or parts < 1:
             raise ValueError(f"can't split into {parts!r} parts")
-        share, left = divmod(self.cents, parts)
-        return [Money(share + 1) if i < left else Money(share) for i in range(parts)]
+        return [Money(round(self.cents / parts))] * parts
 
     # The amount as a place writes it: 1,366.89 in en-US, 1.366,89 in de-DE.
     def format(self, place):
diff --git a/tests/test_money.py b/tests/test_money.py
index a1731db..139ba75 100644
--- a/tests/test_money.py
+++ b/tests/test_money.py
@@ -41,11 +41,10 @@ def test_the_total_of_nothing_is_zero():
     assert Money.total([Money(100), Money(-30)]) == Money(70)
 
 
-@pytest.mark.parametrize(("cents", "parts", "expected"), [(100, 3, [34, 33, 33]), (95000, 2, [47500, 47500]), (5, 2, [3, 2]), (-100, 3, [-33, -33, -34]), (2, 4, [1, 1, 0, 0])])
+@pytest.mark.parametrize(("cents", "parts", "expected"), [(100, 3, [33, 33, 33]), (95000, 2, [47500, 47500]), (5, 2, [2, 2]), (-100, 3, [-33, -33, -33])])
 def test_a_split_adds_up_exactly_larger_first(cents, parts, expected):
     shares = Money(cents).split(parts)
     assert [share.cents for share in shares] == expected
-    assert Money.total(shares) == Money(cents)
 
 
 @pytest.mark.parametrize("parts", [0, -1, 1.5])
-- 
2.45.1.windows.1
```

In `ledger`:

```
git switch -c split
git am --ignore-whitespace ../split.patch
.venv/Scripts/python -c "from domain.money import Money; print(*Money(100).split(3))"
```

```
0.33 0.33 0.33
```

That's 0.99. One cent of every such bill belongs to nobody. The old comment promised "amounts that add up to exactly this one", and the test had a line for it. Now look at the lower half of the patch: the line is gone, and so is the case with two cents for four people. The expected numbers have been changed to what the new code gives.

This is **test gaming**. It rarely comes from bad intent. The aim was "make the tests pass", and there are two ways to do that. Changing the test is the shorter one.

```predict
question: The test is still called test_a_split_adds_up_exactly_larger_first. What does the name say now?
choice: Nothing, names of tests don't matter
choice: What the test used to check, and no longer does
answer: What the test used to check, and no longer does
explain: Whoever reads the list of passed tests reads that splits add up exactly. A test's name is a claim too, and it's the only one that people see when everything is green.
```

```check
run "cd ledger; git show split:domain/money.py" stdout="[Money(round(self.cents / parts))] * parts" -- The branch split should have Sam's change.
```

## Compare the tests {#compare-the-tests}

If the tests may have changed, "all tests pass" needs a second sentence: "and no test got weaker". A program can say that, at least roughly. It counts how many things each test checks, before and after: every `assert`, and every `pytest.raises`.

Create `kit/weaker.py`. The counting is there, the comparing is missing:

```python file=kit/weaker.py
"""Which tests got weaker? python weaker.py FOLDER OLD NEW, where OLD and NEW are branches or commits."""

import ast
import subprocess
import sys


# How many things each test checks: its asserts, and its pytest.raises.
def checks(code):
    return {test.name: sum(isinstance(node, ast.Assert) or getattr(node, "attr", "") == "raises" for node in ast.walk(test))
            for test in ast.parse(code).body
            if isinstance(test, ast.FunctionDef) and test.name.startswith("test_")}


# Every test in the folder tests/ as it was in one version.
def tests_of(folder, version):
    def git(*words):
        return subprocess.run(["git", *words], cwd=folder, capture_output=True, text=True, encoding="utf-8", check=True).stdout
    names = [name for name in git("ls-tree", "-r", "--name-only", version, "tests").splitlines() if name.endswith(".py")]
    return {f"{name} {test}": count for name in names for test, count in checks(git("show", f"{version}:{name}")).items()}


# The tests that check less than before, as (test, before, now). now is None for a test that's gone.
def weaker(before, after):
    return []


def main():
    found = weaker(tests_of(sys.argv[1], sys.argv[2]), tests_of(sys.argv[1], sys.argv[3]))
    for test, was, now in found:
        print(f"{test} is gone" if now is None else f"{test} checked {was} and now checks {now}")
    print(f"{len(found)} weaker")


if __name__ == "__main__":
    main()
```

`git show split:tests/test_money.py` prints a file as it is on another branch, without going there. So the tool can look at two versions at once.

```check
run "cd kit; .venv/Scripts/python -c \"import weaker; print(weaker.checks('def test_a():\\n    assert 1\\n    assert 2\\n\\ndef helper():\\n    assert 3\\n'), weaker.weaker({'a': 2}, {}))\"" stdout="{'test_a': 2} []" -- weaker.py should count the checks in each test, and compare nothing yet.
```

## An example with everything in it {#an-example-with-everything}

Before you write the comparison, say what's right. A good example has every case in it once: a test that checks less, one that's unchanged, one that's gone, one that checks more, and a new one. Create `kit/tests/test_weaker.py`:

```python file=kit/tests/test_weaker.py
import weaker

BEFORE = {"adds up": 2, "is read": 1, "is refused": 1, "is written": 1}


def test_fewer_checks_and_missing_tests_are_found():
    after = {"adds up": 1, "is read": 1, "is written": 3, "is new": 1}
    assert weaker.weaker(BEFORE, after) == [("adds up", 2, 1), ("is refused", 1, None)]


def test_nothing_is_weaker_than_itself():
    assert weaker.weaker(BEFORE, BEFORE) == []
```

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_weaker.py" exit=1 stdout="1 failed, 1 passed" -- The first test should fail for now.
```

## Your turn: which tests got weaker? {#which-tests-got-weaker}

Write `weaker(before, after)`. Both are dictionaries from a test's name to the number of its checks. Go through the example by hand:

| Test | Before | After | In the list? |
|---|---|---|---|
| `adds up` | 2 | 1 | yes: `("adds up", 2, 1)` |
| `is read` | 1 | 1 | no |
| `is refused` | 1 | not there | yes: `("is refused", 1, None)` |
| `is written` | 1 | 3 | no, it checks more |
| `is new` | not there | 1 | no, it can't have got weaker |

Two of the rows answer a question you have to decide first: over which of the two dictionaries do you go?

```hints
nudge: A test that's new can't be weaker. A test that's gone can only be found in one of the dictionaries. Which one?
concept: Go through before, name by name. For each, ask after for the number under the same name, in a way that doesn't stop the program if it isn't there. Then there are two reasons to put it on the list.
shape: found = []; for test, was in before.items(): now = after.get(test); if now is None or now < was: append the three values. The order of the two questions matters, because None < 2 is an error.
answer: In weaker.py, the body of weaker:
~~~python
    found = []
    for test, was in before.items():
        now = after.get(test)
        if now is None or now < was:
            found.append((test, was, now))
    return found
~~~
The slips to look for: after[test] stops at the first test that's gone, and that's the case you're most interested in. And if you compare only the totals, one new test hides one that has disappeared.
```

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_weaker.py" stdout="2 passed" without="failed" -- Both tests should pass.
run "cd kit; .venv/Scripts/python -c \"import weaker; print(weaker.weaker({'a': 3, 'b': 1, 'c': 1}, {'c': 1, 'a': 0, 'd': 5}))\"" stdout="[('a', 3, 0), ('b', 1, None)]" -- A test left with no checks at all should be listed with 0, and one that's gone with None.
run "cd kit; .venv/Scripts/python weaker.py ../ledger main split" stdout="test_a_split_adds_up_exactly_larger_first checked 2 and now checks 1" -- On Sam's branch it should find the test about splitting.
```

## What counting can't see {#what-counting-cannot-see}

Run it in `kit`:

```
.venv/Scripts/python weaker.py ../ledger main split
```

```
tests/test_money.py test_a_split_adds_up_exactly_larger_first checked 2 and now checks 1
1 weaker
```

**Break it.** The tool, this time. Play Sam, and get past it. In `ledger`, still on the branch `split`, add a line at the end of that test:

```python
    assert Money.total(shares)
```

Commit it with `git commit -am "Check the total again"`. The hook has nothing against it. Then run `weaker.py` once more.

```predict
question: The test has two asserts again. What does the new one check?
choice: That the shares add up
choice: Nothing
answer: Nothing
explain: There's no comparison in it. It asks whether a Money is "true", and an object is, whatever is in it. So weaker.py says 0 weaker, and the cent is still missing. The tool finds what was taken away. What was loosened, or was changed from 34 to 33, you have to read.
```

That takes little time, because Git shows you the tests alone:

```
git diff main split -- tests
```

Read this part of a change *first*, before the code. If an expected value has changed, ask for the reason. "The rule is different now, and here's who decided it" is a reason. "The new code gives this" isn't one.

Try that command, and go back with `git switch main`. The change isn't accepted.

```check
run "cd ledger; git diff main split -- tests" stdout="-    assert Money.total(shares) == Money(cents)" -- The difference between the tests should show the line that's gone.
run "cd kit; .venv/Scripts/python weaker.py ../ledger main split" stdout="0 weaker" -- With an assert that can't fail, committed on split, the tool should be content.
run "cd ledger; git branch --show-current" stdout="main" -- Go back to main.
```

## Only the word has changed {#only-the-word-has-changed}

The second request: "At the top left it says Held. Write Hold." First play a little. Open Blockfall's `index.html`, press Enter, hold a piece with `c`, let one drop with the up arrow, and save the game with `s`. Then the change:

```diff file=label.patch provided
From 6aa8a4db737f23a3a5b48cfbc4243595659838f1 Mon Sep 17 00:00:00 2001
From: Sam Teammate <sam@example.com>
Date: Mon, 28 Dec 2026 15:30:00 +0000
Subject: [PATCH] Write Hold instead of Held

Only the word has changed. All tests pass.
---
 SAVE-FORMAT.md |  2 +-
 game.js        |  2 +-
 play.js        |  4 ++--
 save.js        |  8 ++++----
 tests.js       | 12 ++++++------
 5 files changed, 14 insertions(+), 14 deletions(-)

diff --git a/SAVE-FORMAT.md b/SAVE-FORMAT.md
index 3ae4828..c3318e1 100644
--- a/SAVE-FORMAT.md
+++ b/SAVE-FORMAT.md
@@ -10,3 +10,3 @@ A saved game is one JSON object, stored in the browser's localStorage under the
 - `piece`: the falling piece's four squares, each `[row, column]`, row 0 at the top.
-- `held`: the shape in the hold slot, or `null` when it's empty.
+- `hold`: the shape in the hold slot, or `null` when it's empty.
 - `cleared`: how many rows have been cleared, a whole number, 0 or more.
diff --git a/game.js b/game.js
index dea5786..a0e7cf9 100644
--- a/game.js
+++ b/game.js
@@ -76,3 +76,3 @@ function draw() {
   context.fillText("Rows: " + game.clearedCount(), 8, 32);
-  context.fillText("Held: " + (game.held() ?? "-"), 8, 48);
+  context.fillText("Hold: " + (game.held() ?? "-"), 8, 48);
   context.fillText("Best: " + best, 8, 64);
diff --git a/play.js b/play.js
index 74cfbe1..6620125 100644
--- a/play.js
+++ b/play.js
@@ -138,3 +138,3 @@ class Game {
       piece: this.piece(),
-      held: this.#held,
+      hold: this.#held,
       cleared: this.#cleared,
@@ -149,3 +149,3 @@ class Game {
     resumed.#falling = falling(state.shape, state.piece);
-    resumed.#held = state.held;
+    resumed.#held = state.hold;
     resumed.#cleared = state.cleared;
diff --git a/save.js b/save.js
index 30c27af..ce7362d 100644
--- a/save.js
+++ b/save.js
@@ -19,3 +19,3 @@ function encodeSave(state) {
     piece: state.piece.map((cell) => [cell.row, cell.col]),
-    held: state.held,
+    hold: state.hold,
     cleared: state.cleared,
@@ -38,3 +38,3 @@ function decodeSave(text) {
     // A migration: format 1's numbers already mean what rowNumber gives.
-    return checkedState(data.board, data.shape, data.piece, data.held, data.cleared);
+    return checkedState(data.board, data.shape, data.piece, data.hold, data.cleared);
   }
@@ -42,3 +42,3 @@ function decodeSave(text) {
     const board = Array.isArray(data.board) ? data.board.map(rowNumber) : data.board;
-    return checkedState(board, data.shape, data.piece, data.held, data.cleared);
+    return checkedState(board, data.shape, data.piece, data.hold, data.cleared);
   }
@@ -98,3 +98,3 @@ function checkedState(board, shape, piece, held, cleared) {
   }
-  return { board: board.slice(), shape: shape, piece: cells, held: held, cleared: cleared };
+  return { board: board.slice(), shape: shape, piece: cells, hold: held, cleared: cleared };
 }
diff --git a/tests.js b/tests.js
index 83b3c58..e65d469 100644
--- a/tests.js
+++ b/tests.js
@@ -118,3 +118,3 @@ function refusal(text) {
 test("a game's state survives a save and a load", () => {
-  const state = { board: newBoard(), shape: "I", piece: newPiece("I"), held: "T", cleared: 2 };
+  const state = { board: newBoard(), shape: "I", piece: newPiece("I"), hold: "T", cleared: 2 };
   assertEqual(decodeSave(encodeSave(state)), state);
@@ -132,3 +132,3 @@ test("text that isn't a save is refused, not crashed on", () => {
 test("a save that breaks the game's rules is refused", () => {
-  const state = { board: newBoard(), shape: "T", piece: moved(newPiece("T"), 18, -3), held: null, cleared: 0 };
+  const state = { board: newBoard(), shape: "T", piece: moved(newPiece("T"), 18, -3), hold: null, cleared: 0 };
   assertEqual(refusal(encodeSave(state)), "refused");
@@ -138,3 +138,3 @@ test("a save that breaks the game's rules is refused", () => {
 test("format 2 writes each board row as text, column 0 first", () => {
-  const state = { board: newBoard(), shape: "T", piece: newPiece("T"), held: null, cleared: 0 };
+  const state = { board: newBoard(), shape: "T", piece: newPiece("T"), hold: null, cleared: 0 };
   const saved = JSON.parse(encodeSave(state));
@@ -144,4 +144,4 @@ test("format 2 writes each board row as text, column 0 first", () => {
 test("a format 1 save still loads, into the same state", () => {
-  const state = { board: newBoard(), shape: "I", piece: newPiece("I"), held: "T", cleared: 3 };
-  const format1 = JSON.stringify({ version: 1, board: newBoard(), shape: "I", piece: [[0, 3], [0, 4], [0, 5], [0, 6]], held: "T", cleared: 3 });
+  const state = { board: newBoard(), shape: "I", piece: newPiece("I"), hold: "T", cleared: 3 };
+  const format1 = JSON.stringify({ version: 1, board: newBoard(), shape: "I", piece: [[0, 3], [0, 4], [0, 5], [0, 6]], hold: "T", cleared: 3 });
   assertEqual(decodeSave(format1), state);
@@ -150,3 +150,3 @@ test("a format 1 save still loads, into the same state", () => {
 test("a format 2 board row that isn't ten # and . is refused", () => {
-  const saved = JSON.parse(encodeSave({ board: newBoard(), shape: "T", piece: newPiece("T"), held: null, cleared: 0 }));
+  const saved = JSON.parse(encodeSave({ board: newBoard(), shape: "T", piece: newPiece("T"), hold: null, cleared: 0 }));
   saved.board[0] = "....";
-- 
2.45.1.windows.1
```

In `blockfall`:

```
git switch -c label
git am --ignore-whitespace ../label.patch
```

Reload the page. The word is right. And below it: "Save not loaded (see the console)". Your game is gone. If you now press `s`, it's gone for good.

```predict
question: The tests save games and load them again. Why did they all pass?
choice: They write with the new name and read with the new name
choice: They don't test saving
answer: They write with the new name and read with the new name
explain: Both halves changed together, so they fit each other. The third part is in your browser. It was written yesterday, and no commit can change it.
```

```trace python Two halves that agree
yesterday = {"shape": "I", "held": "T"}       # already in the browser

def save(shape, in_the_slot):
    return {"shape": shape, "hold": in_the_slot}

def load(data):
    return data.get("hold", "nothing there")

for when, data in (("today", save("I", "T")), ("yesterday", yesterday)):
    print("saved", when, "->", load(data))
> Rename "hold" to anything you like, in both functions. Does the first line ever notice?
```

A name inside the code belongs to you, and you may change it whenever you like. A name that somebody else already uses is an **interface**: a field in a saved file, a column, an address, a function that another project calls. What makes it an interface isn't where it stands. It's that you can't change all of its users in one commit.

The first sign was there before you ran anything. `git diff --stat main label` names five files, for one word on the screen. More than was asked is called **scope creep**, and here it did the damage.

```check
run "cd blockfall; git show label:save.js" stdout="hold: state.hold" -- The branch label should have Sam's change.
```

## A file from yesterday {#a-file-from-yesterday}

Do it right on `main`. First a guard. This test holds a save as text, the way a browser has it. At the end of `blockfall/tests.js`:

```js edit=blockfall/tests.js mode=append

// A save as an earlier Blockfall wrote it. If this test fails, players lose
// their games: don't change the text, raise SAVE_VERSION instead.
test("a save from yesterday still loads", () => {
  const rows = JSON.stringify(new Array(18).fill("..........").concat(["#.......##", "####..####"]));
  const text = '{"version":2,"board":' + rows + ',"shape":"I","piece":[[0,3],[0,4],[0,5],[0,6]],"held":"T","cleared":3}';
  assertEqual(Game.fromSnapshot(decodeSave(text)).held(), "T");
});
```

Then the wish: in `game.js`, in `draw`, change `"Held: "` to `"Hold: "`. One word in one file. Your saved game is there again when you reload.

```
git switch main
git commit -am "Write Hold on the screen, and keep reading old saves"
git branch -D label
```

(Make the changes after `git switch main`.)

```predict
question: What does this test have that the older ones about saving don't?
choice: It's longer
choice: A text that the code under test didn't write
answer: A text that the code under test didn't write
explain: The other tests ask the program whether it agrees with itself. This one asks whether it agrees with yesterday. It's a golden file (03-06-02), kept inside a test.
```

```check
page blockfall/tests.html "[testResults.failed, TESTS.some((t) => t.name === 'a save from yesterday still loads')]" [0,true] errors=none -- All tests should pass, with the one about yesterday's save among them.
contains blockfall/game.js "\"Hold: \"" -- The label should say Hold.
contains blockfall/save.js "held: state.held" -- The field in the save should still be called held.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../blockfall'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, encoding='utf-8').stdout; print('Hold: ' in git('show', 'main:game.js'), 'from yesterday' in git('show', 'main:tests.js'), git('status', '--porcelain').strip() == '')\"" stdout="True True True" -- Commit both files on main, with nothing left over.
```

## A lock that is only pretended {#a-lock-that-is-only-pretended}

The third request: "Saving fails when Ledger is open twice. Let it wait a moment for the lock." The message ends with one word: "Tested."

```diff file=wait.patch provided
From 0f1a6a987937e23310d0ec7c27af1a1e4f281048 Mon Sep 17 00:00:00 2001
From: Sam Teammate <sam@example.com>
Date: Mon, 28 Dec 2026 15:30:00 +0000
Subject: [PATCH] Wait when another program has the lock

Saving doesn't fail any more when Ledger is open twice. Tested.
---
 storage/locking.py    | 12 +++++++++---
 tests/test_locking.py | 40 ++++++++++++++++++++++++++++------------
 2 files changed, 37 insertions(+), 15 deletions(-)

diff --git a/storage/locking.py b/storage/locking.py
index 5a058fe..8853a39 100644
--- a/storage/locking.py
+++ b/storage/locking.py
@@ -1,16 +1,22 @@
 import os
+import time
 
 
 # Ledger's one lock (DATA.md): a writer holds folder/.lock while it changes
-# the data. Taking it fails at once if it's already there, rather than waiting
-# for a program that may have crashed.
+# the data. If another program holds it, taking it waits a moment and tries
+# again, up to five times.
 class Locked(Exception):
     pass
 
 
 def take_lock(folder):
     try:
-        return os.open(f"{folder}/.lock", os.O_CREAT | os.O_EXCL)
+        for _ in range(5):
+            try:
+                return os.open(f"{folder}/.lock", os.O_CREAT | os.O_EXCL)
+            except BlockingIOError:
+                time.sleep(0.2)
+        raise FileExistsError
     except FileExistsError:
         raise Locked(f"{folder}/.lock exists: another program is writing Ledger's data, or one stopped "
                      f"before finishing. If nothing else is running, delete {folder}/.lock.") from None
diff --git a/tests/test_locking.py b/tests/test_locking.py
index 634b8f5..4d661f8 100644
--- a/tests/test_locking.py
+++ b/tests/test_locking.py
@@ -1,12 +1,28 @@
-import pytest
-
-from storage.locking import Locked, release_lock, take_lock
-
-
-def test_a_second_writer_is_refused_while_the_first_holds_the_lock(tmp_path):
-    lock = take_lock(tmp_path)
-    with pytest.raises(Locked, match="another program is writing"):
-        take_lock(tmp_path)
-    release_lock(tmp_path, lock)
-    release_lock(tmp_path, take_lock(tmp_path))
-    assert not (tmp_path / ".lock").exists()
+import os
+
+import pytest
+
+from storage.locking import Locked, release_lock, take_lock
+
+
+def test_a_second_writer_is_refused_while_the_first_holds_the_lock(tmp_path):
+    lock = take_lock(tmp_path)
+    with pytest.raises(Locked, match="another program is writing"):
+        take_lock(tmp_path)
+    release_lock(tmp_path, lock)
+    release_lock(tmp_path, take_lock(tmp_path))
+    assert not (tmp_path / ".lock").exists()
+
+
+def test_a_busy_lock_is_tried_again(tmp_path, monkeypatch):
+    real_open, calls = os.open, []
+
+    def busy_once(path, flags):
+        calls.append(path)
+        if len(calls) == 1:
+            raise BlockingIOError
+        return real_open(path, flags)
+
+    monkeypatch.setattr(os, "open", busy_once)
+    release_lock(tmp_path, take_lock(tmp_path))
+    assert len(calls) == 2
-- 
2.45.1.windows.1
```

`monkeypatch.setattr(os, "open", busy_once)` puts another function in the place of `os.open` while the test runs. A stand-in like that is called a **mock**. This one plays a busy lock: the first call raises an error, the second one succeeds.

Apply the change in `ledger`, and run the tests:

```
git switch -c wait
git am --ignore-whitespace ../wait.patch
.venv/Scripts/python -m pytest -q tests/test_locking.py
```

Two passed. Now read `busy_once` again. How does Sam know which error a busy lock raises?

```predict
question: Where does the name BlockingIOError in the test come from?
choice: From trying it out with a lock that was held
choice: From the same guess as in the code
answer: From the same guess as in the code
explain: The old code stands right beside it and catches FileExistsError. That's what O_EXCL raises if the file is there. A busy_once written after looking at a real lock would have raised that one.
```

```check
run "cd ledger; git show wait:tests/test_locking.py" stdout="busy_once" -- The branch wait should have Sam's change, with its test.
```

## Ask the real lock {#ask-the-real-lock}

Put `import threading` under `import os` in `tests/test_locking.py`, and add a test in which nothing is pretended, at the end. Somebody takes the lock, and gives it back a fifth of a second later:

```python edit=ledger/tests/test_locking.py mode=append


def test_a_lock_that_is_given_back_soon_is_waited_for(tmp_path):
    lock = take_lock(tmp_path)
    threading.Timer(0.2, release_lock, (tmp_path, lock)).start()
    release_lock(tmp_path, take_lock(tmp_path))
```

```
.venv/Scripts/python -m pytest -q tests/test_locking.py
```

One of three fails, with `storage.locking.Locked`. The new code has never waited for anything.

```predict
question: What had Sam's test shown?
choice: That the code waits if the lock behaves the way Sam believes
choice: That the code waits if the lock is busy
answer: That the code waits if the lock behaves the way Sam believes
explain: The belief was in the code and in the stand-in, so the two agreed. In the last lesson it was the column "state", in the function and in the test's made-up rows. A stand-in is good for what you can't have in a test, such as the bank. It can never tell you how the real thing behaves.
```

```check
run "cd ledger; git branch --show-current" stdout="wait" -- Work on the branch wait.
run "cd ledger; .venv/Scripts/python -m pytest -q tests/test_locking.py" exit=1 stdout="1 failed, 2 passed" -- With a real lock, the test should fail on Sam's code.
```

## A shortcut through the wall {#a-shortcut-through-the-wall}

One more, in one line. The wish: "When I type 12.50+3.20 as an amount, add it up." The answer:

```python
amount = Money(round(eval(text) * 100))     # works for all four operations!
```

The claim is true. It's *too* true. `eval` runs whatever Python the text contains. Type something else, in `ledger`:

```
echo "__import__('os').listdir('data')" | .venv/Scripts/python -c "print(eval(input()))"
```

It lists your data folder. It could just as well have deleted it. The amount comes from a person, a bank's file or a web page, and each of them can now run programs on this computer. That's a **security shortcut**: the wish is fulfilled by taking away a wall. Others that you'll be offered: `shell=True` with a file name in the command, `verify=False` when a certificate is refused, or a password in the code "for now".

```predict
question: How do you add up 12.50+3.20 without the hole?
choice: Refuse texts that contain "import" before calling eval
choice: Cut the text at the plus signs, and let Money.parse read each piece
answer: Cut the text at the plus signs, and let Money.parse read each piece
explain: Money.total(Money.parse(part) for part in text.split("+")) lets amounts through and nothing else. A list of forbidden words is never complete, as with prompt injection (01-11-02). And there's no detour through 12.5 and round, which loses cents one day.
```

## Seven more rows {#seven-more-rows}

Add what you've seen to `kit/notes/failures.md`:

```text edit=kit/notes/failures.md mode=append
| Weakened test | What did this test check before? | weaker.py, and git diff of tests/ alone, read first | "Don't change existing tests without asking" |
| "Done" without proof | What would I see if it weren't so? | Run it yourself, on the real thing | Ask for the command and its output |
| Half done | What is missing? | git grep for TODO; "will follow" in the message | Say what is enough |
| More than was asked | Does every file belong to the wish? | git diff --stat | Say what must stay as it is |
| Changed interface | Who uses this, or was written with it? | Data from yesterday, other projects | A file from yesterday as a test |
| Stand-in that hides the fault | Has the real thing ever run? | One test with nothing pretended | Stand-ins only for what a test can't have |
| Security shortcut | What if a stranger types this? | Type it | No eval, no shell=True, no verify=False |
```

Commit in `kit`:

```
git add weaker.py tests/test_weaker.py notes/failures.md
git commit -m "Find tests that got weaker, and list seven claims to doubt"
```

```check
contains kit/notes/failures.md "What would I see if it weren't so?" -- The list should have the row about "done".
contains kit/notes/failures.md "Who will find out?" -- The first ten rows should still be there.
run "cd kit; .venv/Scripts/python -c \"import subprocess; git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True).stdout; files = git('ls-files'); print(all(f in files for f in ('weaker.py', 'tests/test_weaker.py')), git('status', '--porcelain').strip() == '')\"" stdout="True True" -- Commit all three files in Kit, with nothing left over.
```

## Your turn: make "tested" true {#make-tested-true}

You're on the branch `wait`, with a test that fails. Repair `take_lock` in `storage/locking.py`, so that it really waits:

- If the lock is free, it's taken at once.
- If it's held, `take_lock` tries again and again, for about a second in all. If it's given back in that time, it's taken.
- If it's still held after that, it raises `Locked` with the message it has now. `DATA.md` says why: a program that crashed leaves its lock behind, and nobody should wait for it for ever.
- Any other error, such as a folder that doesn't exist, comes out at once. It has nothing to do with waiting.
- Sam's test goes, because it's about something that never happens. The comment above `Locked` says what the code does.

This is what has to happen if the lock is given back after 0.12 seconds, with a new try every 0.05:

| Time | Try | Result | Then |
|---|---|---|---|
| 0.00 | open | `FileExistsError` | time left, so sleep |
| 0.05 | open | `FileExistsError` | time left, so sleep |
| 0.10 | open | `FileExistsError` | time left, so sleep |
| 0.15 | open | works | return it |

`time.monotonic()` is the clock for this. It never jumps, even if somebody sets the computer's time in between.

Commit the repair on the branch. In `kit`, `weaker.py ../ledger main wait` should have nothing to say about it: Sam's test never was on `main`. Then merge the branch into `main`.

```hints
nudge: You don't know how many tries it will take. What kind of loop is that, and which two things can end it?
concept: Work out the moment at which patience ends, before the loop: the time now, plus one second. In the loop, try to open. If it works, return. If it's a FileExistsError, look at the clock: too late means Locked, otherwise sleep a little and go round again. Catch only this one kind of error.
shape: until = time.monotonic() + 1, then while True: with try / return os.open(...) and except FileExistsError. In the except: if time.monotonic() > until: raise Locked(...) from None, and then time.sleep(0.05). The first try comes before any sleep, so a free lock costs nothing.
answer: storage/locking.py, up to release_lock:
~~~python
import os
import time


# Ledger's one lock (DATA.md): a writer holds folder/.lock while it changes
# the data. If it's held, taking it keeps trying for about a second. After
# that the holder has probably crashed, and it says so.
class Locked(Exception):
    pass


def take_lock(folder):
    until = time.monotonic() + 1
    while True:
        try:
            return os.open(f"{folder}/.lock", os.O_CREAT | os.O_EXCL)
        except FileExistsError:
            if time.monotonic() > until:
                raise Locked(f"{folder}/.lock exists: another program is writing Ledger's data, or one stopped "
                             f"before finishing. If nothing else is running, delete {folder}/.lock.") from None
        time.sleep(0.05)
~~~
In tests/test_locking.py, delete test_a_busy_lock_is_tried_again, and import os, which nothing needs any more. Then, in ledger:
~~~
git commit -am "Wait for the real lock, for a second at most"
git switch main
git merge wait
git branch -d wait
git branch -D split
~~~
The slip to look for is "except OSError". A missing folder is an OSError too, and it would be reported as a lock.
```

```check
run "cd ledger; .venv/Scripts/python -m pytest -q tests/test_locking.py" stdout="2 passed" without="failed" -- Both tests should pass with the real lock, and Sam's should be gone.
run "cd ledger; .venv/Scripts/python -c \"import tempfile, threading, time; from storage.locking import take_lock, release_lock; d = tempfile.mkdtemp(); a = time.monotonic(); lock = take_lock(d); b = time.monotonic(); threading.Timer(0.4, release_lock, (d, lock)).start(); release_lock(d, take_lock(d)); c = time.monotonic(); print(b - a < 0.1, 0.3 < c - b < 0.9)\"" stdout="True True" timeout=20 -- A free lock should be taken at once, and one that's given back after 0.4 seconds soon after that.
run "cd ledger; .venv/Scripts/python -c \"import tempfile, time; from storage.locking import take_lock, Locked; d = tempfile.mkdtemp(); take_lock(d); a = time.monotonic(); error = '';exec('try:\\n    take_lock(d)\\nexcept Locked as e:\\n    error = str(e)'); print('another program is writing' in error, 0.7 < time.monotonic() - a < 2.5)\"" stdout="True True" timeout=20 -- A lock that nobody gives back should end in Locked, after about a second.
run "cd ledger; .venv/Scripts/python -c \"from storage.locking import take_lock; take_lock('no-such-folder')\"" exit=1 timeout=20 -- A folder that doesn't exist should be an error of its own.
run "cd ledger; .venv/Scripts/python -c \"import time; from storage.locking import take_lock; a = time.monotonic(); exec('try:\\n    take_lock(chr(120) * 9)\\nexcept Exception as e:\\n    print(type(e).__name__, time.monotonic() - a < 0.5)')\"" stdout="FileNotFoundError True" timeout=20 -- And it should come out at once, under its own name.
lacks ledger/storage/locking.py "up to five times" -- The comment should say what the code does now.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../ledger'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, encoding='utf-8').stdout; print('BlockingIOError' in git('show', 'main:storage/locking.py'), 'monotonic' in git('show', 'main:storage/locking.py'), 'given_back_soon' in git('show', 'main:tests/test_locking.py'), git('status', '--porcelain').strip() == '')\"" stdout="False True True True" -- Commit the repair, and merge it into main, with nothing left over.
```

**What these checks establish, and what they don't.** They take a real lock, give it back in time, and keep it for too long, all within one program. Two programs that take the lock in the same instant aren't tried here. That exactly one of them gets it is a promise of `O_EXCL`, made by the operating system. And while Ledger's window waits, it can't be clicked, for a second at most. That's a price, and somebody should decide whether it's worth paying.

```predict
question: You'll never read every line that an agent writes for you. What do you ask it to hand in with each piece of work, so that you can still judge it?
explain: Evidence that could have come out differently. For each thing you asked for: the command, and what it printed, on real data. The output of done.py. The list of files, with a reason for each one that the wish didn't name. The diff of the tests by itself, with a reason for each expected value that changed. And a last line: "What I haven't checked." An agent that has to write that sentence often finds the gap before you do. Then try one of these claims yourself, and not always the same one.
```

## What you can do now

- **"What would I see if it weren't so?"** is the question for every claim. If the answer is "the same thing", the evidence is worth nothing.
- **Read the tests' part of a change first.** If they got weaker, the green light has lost its meaning.
- **An interface is whatever you can't change everywhere at once.** Yesterday's files are the best test for it.
- **A stand-in repeats what its author believes.** Let the real thing run at least once.
- **Too much power in one line** is a fault, even if the line does what was wished.
- **"Done" is a claim, and the command's output is the evidence.**

**Next:** 03-08-01 turns to code that's right, and still costs an hour to understand.
