---
title: "Plausible-but-Wrong Code"
runtime: python
---

A colleague sends you four changes for Ledger. In each one the tests pass, the types are right, the layers are kept, and `done.py` says "done". All four are wrong.

They aren't careless either. They look the way good code looks, and that's the difficulty. You'll meet this kind of fault wherever somebody knows programming well and your project badly: a new colleague, you on a tired evening, and above all an agent, which begins every session as a newcomer.

The good news is that it's always the same few faults. In this lesson you look for them in code that somebody else wrote, write a small tool that finds one of them, and begin a list that you'll keep adding to.

**By the end you can:**

- Explain why wrong code can look right, and where to expect it (A).
- Recognise ten kinds of plausible fault, with one question for each (A).
- Prove that a change is wrong, in place of having a bad feeling about it (A).
- Take a change with good ideas and bad spots, and repair it (A).

**You need:** 03-06-02 (`done.py`) and 01-08-02 (patches and the review checklist). Commands run inside the project that is named.

## A change that makes things robust {#a-change-that-makes-things-robust}

The request was: "The report crashed because a category was missing. Make it robust." This came back. Create the supplied file:

```diff file=robust.patch provided
From 9360efea60c4965177e529e8736fe61b469843a5 Mon Sep 17 00:00:00 2001
From: Sam Teammate <sam@example.com>
Date: Mon, 28 Dec 2026 09:30:00 +0000
Subject: [PATCH] Make reports robust

Reports no longer crash when a transaction is incomplete. All tests pass.
---
 storage/store.py | 11 +++++++----
 1 file changed, 7 insertions(+), 4 deletions(-)

diff --git a/storage/store.py b/storage/store.py
index dee3834..818341c 100644
--- a/storage/store.py
+++ b/storage/store.py
@@ -19,10 +19,13 @@ def read(table, folder=FOLDER):
 def transactions(folder=FOLDER):
     holders = {row["id"]: row["holder"] for row in read("accounts", folder)}
     names = {row["id"]: row["name"] for row in read("categories", folder)}
-    return [
-        {**row, "who": holders[row["account_id"]], "category": names[row["category_id"]]}
-        for row in read("transactions", folder)
-    ]
+    result = []
+    for row in read("transactions", folder):
+        try:
+            result.append({**row, "who": holders[row["account_id"]], "category": names[row["category_id"]]})
+        except KeyError:
+            continue  # skip incomplete rows, so that a report never crashes
+    return result
 
 
 # Ledger's books (books.Books) kept as CSV files in a folder. The folder, the
-- 
2.45.1.windows.1
```

Put it on a branch of its own, in `ledger`, and ask whether it's done:

```
git switch -c robust
git am --ignore-whitespace ../robust.patch
../kit/.venv/Scripts/python ../kit/done.py .
```

(`--ignore-whitespace` is for line endings, which may be different on your computer. `git am` doesn't run the `pre-commit` hook, so you have to ask `done.py` yourself.)

The last line says `done`. The commit message is right too: reports don't crash any more.

```predict
question: What will this report do from now on, if the category "rent" is missing?
choice: Stop, and say which category is missing
choice: Leave the rent out of the total, and say nothing
answer: Leave the rent out of the total, and say nothing
explain: names[...] raises a KeyError for the rent, and "except KeyError" goes on with the next row. The report no longer crashes, exactly as requested. It has become wrong instead.
```

```check
run "cd ledger; git log robust -1 --format=%an" stdout="Sam Teammate" -- The branch robust should have Sam's change as its last commit.
run "cd kit; .venv/Scripts/python done.py ../ledger" stdout="done" without="not done" -- All of Ledger's guards should agree to it.
```

## Who will find out? {#who-will-find-out}

**Break it.** On the branch `robust`, delete the line `1,rent` from `data/categories.csv`, and ask for the report:

```
.venv/Scripts/python -m ui.total
```

```
groceries       277.45
bills           111.29
transport        60.00
eating out       59.80
total           508.54
```

It was 1458.54. The household's largest payment has gone, and the report looks as tidy as ever. Before the change, the same fault ended in `KeyError: '1'`. That's ugly, and it's the truth.

This is a **swallowed error**. Its close relative is the **fallback that hides**: `names.get(category_id, "other")` wouldn't lose the money, but it would call the rent "other", and nobody would hear that something is broken.

So ask of every `except`, and of every default value: **if this happens, who will find out?** Ledger has a good answer elsewhere. The importer skips bad rows as well, but it gives them back in `problems`, and prints them. Skipping isn't the fault. Keeping quiet is.

```predict
question: The household wants a report even if one row is broken. Which version would you accept?
choice: The report, and below it "1 transaction left out: category 1 doesn't exist"
choice: The report, with the error written to a log file
answer: The report, and below it "1 transaction left out: category 1 doesn't exist"
explain: The person who reads the total has to know that it isn't the total. Nobody in this household reads log files, so there it's as good as silent.
```

Put the data back, and leave the branch. This change isn't accepted:

```
git restore data
git switch main
```

```check
contains ledger/data/categories.csv "1,rent" -- Put the category back: git restore data
run "cd ledger; git branch --show-current" stdout="main" -- Go back to main.
lacks ledger/storage/store.py "except KeyError" -- main shouldn't have Sam's change.
```

## Why wrong code looks right {#why-wrong-code-looks-right}

A language model writes what is most likely to come next (01-11-01). What's likely is learned from a very large number of *other* projects. Here's the idea with invented numbers: how often do other people use each name for an amount of money?

```trace python The likeliest name
from collections import Counter

elsewhere = Counter(amount=60, price=25, cents=15)

for lines_seen in (0, 20, 50):
    names = elsewhere + Counter(cents=lines_seen)      # your own code counts too
    likeliest, _ = names.most_common(1)[0]
    print("lines of Ledger seen:", lines_seen, "-> it writes", likeliest)
> How many lines of Ledger does it have to see before it writes cents?
```

A real model weighs your code far more cleverly than by counting, but the direction is right. Where it hasn't seen your project, it writes what's usual. And "usual" is another word for *plausible*. The code looks right to you for the same reason: you've seen a lot of code like it as well.

That tells you where to look. The fault won't be in the parts that are the same in every project. It'll be where **your project differs from the usual one**.

```predict
question: In which part of a change for Ledger do you expect a plausible fault?
choice: In the loop that adds up numbers
choice: In the names of the columns, and in what counts as spent
answer: In the names of the columns, and in what counts as spent
explain: A loop over numbers is the same everywhere. That Ledger stores cents, calls the column cents, and counts spending as positive is a decision of this household. If it wasn't said, it was guessed.
```

## Nothing left to compare {#nothing-left-to-compare}

The second request: "Tell us how many transactions we still have to compare with the bank's statement."

```diff file=open.patch provided
From 611f6212658e3ef00545e54b9a5d09de139a4a4c Mon Sep 17 00:00:00 2001
From: Sam Teammate <sam@example.com>
Date: Mon, 28 Dec 2026 09:30:00 +0000
Subject: [PATCH] Count what is still to be compared

Run it with python -m storage.open_items. Tested.
---
 MODULES.md               |  1 +
 storage/open_items.py    | 10 ++++++++++
 tests/test_open_items.py |  6 ++++++
 3 files changed, 17 insertions(+)
 create mode 100644 storage/open_items.py
 create mode 100644 tests/test_open_items.py

diff --git a/MODULES.md b/MODULES.md
index c4be025..74a4d19 100644
--- a/MODULES.md
+++ b/MODULES.md
@@ -37,2 +37,3 @@
 | storage/locking.py | The one lock on data/, for every writer |
+| storage/open_items.py | Transactions still to compare with the statement |
 | scale.py | Estimating Ledger at other sizes |
diff --git a/storage/open_items.py b/storage/open_items.py
new file mode 100644
index 0000000..b272d71
--- /dev/null
+++ b/storage/open_items.py
@@ -0,0 +1,10 @@
+from storage import store
+
+
+# The transactions that still have to be compared with the bank's statement.
+def open_items(rows):
+    return [row for row in rows if row.get("state", "closed") == "open"]
+
+
+if __name__ == "__main__":
+    print(len(open_items(store.read("transactions"))), "still to compare with the statement")
diff --git a/tests/test_open_items.py b/tests/test_open_items.py
new file mode 100644
index 0000000..78a9ef0
--- /dev/null
+++ b/tests/test_open_items.py
@@ -0,0 +1,6 @@
+from storage.open_items import open_items
+
+
+def test_only_open_items_are_listed():
+    rows = [{"id": "1", "state": "open"}, {"id": "2", "state": "closed"}, {"id": "3"}]
+    assert open_items(rows) == [{"id": "1", "state": "open"}]
-- 
2.45.1.windows.1
```

In `ledger`:

```
git switch -c open
git am --ignore-whitespace ../open.patch
.venv/Scripts/python -m storage.open_items
```

```
0 still to compare with the statement
```

Zero, so there's nothing to do this weekend. It even has a test. Follow a row from the test through the function, and then a real one:

```trace python A row from the test, and a row from Ledger
made_up = {"id": "1", "state": "open"}
real = {"id": "7", "cents": "5590", "status": "cleared"}

for row in (made_up, real):
    found = row.get("state", "closed")
    print("state is", found, "->", "listed" if found == "open" else "left out")
> What would row["state"] have done with the second row, in place of row.get?
```

No table has a column `state`. It's called `status`, and "open" isn't one of its values. The function and its test were made up by the same person, so they agree with each other. Neither has ever met Ledger's data.

```predict
question: How would you find this fault most quickly, without reading the code?
choice: Open transactions.csv and count the rows that aren't reconciled
choice: Run the tests once more
answer: Open transactions.csv and count the rows that aren't reconciled
explain: You see "cleared" in nine rows, and the program says 0. An answer that you've worked out yourself is the best check there is. A test helps only if somebody who knows the project has written down what's right.
```

```check
run "cd ledger; git show open:storage/open_items.py" stdout="row.get(\"state\", \"closed\")" -- The branch open should have Sam's change.
```

## Names that no table has {#names-that-no-table-has}

mypy didn't find `"state"`. To mypy it's a piece of text like any other. But *you* know what it has to be: a column of some table. So a program can look it up. You need two lists, and the names that are in only one of them:

- the columns, from the first line of each file in `data`;
- the names that the code looks up.

The second list is missing in this tool. Create `kit/fields.py`:

```python file=kit/fields.py
"""Which column names does a program use that no table has? python fields.py DATA_FOLDER FILE..."""

import ast
import csv
import pathlib
import sys


# The columns of every table in a folder: the first line of each CSV file.
def columns(folder):
    found = set()
    for path in folder.glob("*.csv"):
        with path.open(newline="", encoding="utf-8") as file:
            found |= set(next(csv.reader(file), []))
    return found


# Every name that the code looks up in a row, as (line, name).
def looked_up(code):
    return []


def main():
    known = columns(pathlib.Path(sys.argv[1]))
    unknown = [f"{name}:{line} looks up {key!r}, and no table has it"
               for name in sys.argv[2:]
               for line, key in sorted(looked_up(pathlib.Path(name).read_text(encoding="utf-8")))
               if key not in known]
    print("\n".join(unknown) or "every name is a column")
    sys.exit(1 if unknown else 0)


if __name__ == "__main__":
    main()
```

Run in `kit`: `.venv/Scripts/python fields.py ../ledger/data ../ledger/storage/open_items.py`. It says "every name is a column", and by now you know what that's worth.

```check
run "cd kit; .venv/Scripts/python -c \"import fields, pathlib; print('status' in fields.columns(pathlib.Path('../ledger/data')), fields.looked_up('row[0]'))\"" stdout="True []" -- fields.py should read the columns, and find nothing in the code yet.
```

## What a lookup looks like {#what-a-lookup-looks-like}

`archcheck` took a file apart with `ast`, to find the imports. Lookups are found the same way. The module can print the tree of a line you send it:

```
echo "row['cents']" | .venv/Scripts/python -m ast
echo "row.get('state')" | .venv/Scripts/python -m ast
```

```
         value=Subscript(
            value=Name(id='row', ctx=Load()),
            slice=Constant(value='cents'),
            ctx=Load()))])
```

```
         value=Call(
            func=Attribute(
               value=Name(id='row', ctx=Load()),
               attr='get',
               ctx=Load()),
            args=[
               Constant(value='state')]))])
```

These are the parts that matter; three lines above them belong to every program. Read it from the outside inwards. `row["cents"]` is a `Subscript`, and what's in the brackets is its `slice`. `row.get("state")` is a `Call`, and what it calls is an `Attribute` with the name `get`.

Say what's right first. Create `kit/tests/test_fields.py`:

```python file=kit/tests/test_fields.py
import pytest

import fields


@pytest.mark.parametrize(("code", "names"), [
    ("row['cents']", [(1, "cents")]),
    ("row.get('state', 'closed')", [(1, "state")]),
    ("rows[0]", []),
    ("row[field]", []),
    ("a = row['id']\nb = row.get('note')", [(1, "id"), (2, "note")]),
    ("folder.glob('state')", []),
])
def test_names_in_brackets_and_in_get_are_found(code, names):
    assert sorted(fields.looked_up(code)) == names
```

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_fields.py" exit=1 stdout="3 failed, 3 passed" -- The three cases with a name in them should fail for now.
```

## Your turn: find the lookups {#find-the-lookups}

Write `looked_up(code)` in `fields.py`. It gets the text of a program, and gives back a list of `(line, name)`. Go through the cases by hand first, one node at a time:

| Code | Kind of node | The key | Is it a text? | Found |
|---|---|---|---|---|
| `row["cents"]` | `Subscript` | its `slice`, a `Constant` | yes | `cents` |
| `row.get("state")` | `Call` of an attribute `get` | its first argument, a `Constant` | yes | `state` |
| `rows[0]` | `Subscript` | a `Constant` | no, a number | nothing |
| `row[field]` | `Subscript` | a `Name` | can't be seen here | nothing |

The first two columns ask where the key is. The rest is the same question for both. So get the key first, by one way or the other, and look at it afterwards.

```hints
nudge: What do you have to know about a node before you may ask for its slice? And before you may ask for its first argument?
concept: Walk over all nodes with ast.walk(ast.parse(code)). For a Subscript the key is node.slice. For a Call whose func is an Attribute called "get", it's node.args[0]. For anything else there's no key, so go on with the next node. Then keep the key only if it's a Constant whose value is a str.
shape: for node in ast.walk(...): if isinstance(node, ast.Subscript): key = node.slice, elif isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute) and node.func.attr == "get" and node.args: key = node.args[0], else: continue. Then one more if about the key, and found.append((node.lineno, key.value)).
answer: In fields.py, the body of looked_up:
~~~python
    found = []
    for node in ast.walk(ast.parse(code)):
        if isinstance(node, ast.Subscript):
            key = node.slice
        elif isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute) and node.func.attr == "get" and node.args:
            key = node.args[0]
        else:
            continue
        if isinstance(key, ast.Constant) and isinstance(key.value, str):
            found.append((node.lineno, key.value))
    return found
~~~
The slips to look for: without the question about str, rows[0] is reported as a column called 0. And without the question about "get", every method that's given a text is a lookup.
```

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_fields.py" stdout="6 passed" without="failed" -- All six cases should be right.
run "cd kit; .venv/Scripts/python -c \"import fields, pathlib, subprocess; code = subprocess.run(['git', '-C', '../ledger', 'show', 'open:storage/open_items.py'], capture_output=True, text=True).stdout; known = fields.columns(pathlib.Path('../ledger/data')); print([key for line, key in fields.looked_up(code) if key not in known])\"" stdout="['state']" -- In Sam's file it should find the one name that no table has.
```

## A lead isn't a verdict {#a-lead-is-not-a-verdict}

Run it on Sam's file, and then on two of Ledger's own. In `kit`:

```
.venv/Scripts/python fields.py ../ledger/data ../ledger/storage/open_items.py
.venv/Scripts/python fields.py ../ledger/data ../ledger/storage/store.py ../ledger/storage/bank.py
```

```
../ledger/storage/open_items.py:6 looks up 'state', and no table has it
```

```
../ledger/storage/store.py:37 looks up 'category', and no table has it
../ledger/storage/store.py:37 looks up 'who', and no table has it
../ledger/storage/bank.py:72 looks up 'amount', and no table has it
```

```predict
question: Are the last three faults as well?
choice: Yes, each of them is a name that somebody made up
choice: No: two are added by Ledger itself, and one is a column of the bank's file
answer: No: two are added by Ledger itself, and one is a column of the bank's file
explain: transactions() puts "who" and "category" into each row, and "amount" is in the statement and not in data. So this tool isn't fit for done.toml, where a no has to mean no. It gives you a short list of places to look at, and that's worth a lot when you review a change.
```

Go back to `main` in `ledger` with `git switch main`. This change isn't accepted either.

```check
run "cd ledger; git branch --show-current" stdout="main" -- Go back to main in Ledger.
run "cd kit; .venv/Scripts/python fields.py ../ledger/data ../ledger/storage/store.py" exit=1 stdout="looks up 'who', and no table has it" -- fields.py should point at the names that store.py adds itself.
```

## Names from outside {#names-from-outside}

Columns aren't the only names that get made up. A function that a library doesn't have is found by mypy, or at the first run. A **package** that doesn't exist is worse. `pip install` says that there's no such package, and all is well. Or there *is* one.

A model invents the same names again and again, because the same names are always the likely ones. In a study from 2024, more than 5% of the packages that commercial models recommended didn't exist, and over 20% with the open models. Somebody can collect such names, and publish packages under them. That's called **slopsquatting**. And installing a package can already run its code, before you've imported anything.

```predict
question: archcheck refuses every import that isn't in architecture.toml. Does that protect you here?
choice: Yes, the package never gets into Ledger
choice: Only half: by the time archcheck complains, the package has been installed
answer: Only half: by the time archcheck complains, the package has been installed
explain: The guard looks at the code, and the damage is done by the installation. So this question comes before the command. Look at the package's page on pypi.org: who publishes it, since when, how many versions, and does the project's own website link to it? A name that you have from an agent and haven't found anywhere else isn't a source.
```

The other kind of outdated knowledge is about *when*. What's been written most often about a library is about its older versions. Try it in `ledger`:

```
.venv/Scripts/python -c "import datetime; print(datetime.datetime.utcnow().year)"
```

It prints a year, and a `DeprecationWarning`: this function "is scheduled for removal in a future version". Within a program such a warning mostly isn't shown, and `done.py` shows nothing at all if the tests pass. So let the warning count as an error. In `ledger/done.toml`, change the first command:

```toml
tests = "python -W error::DeprecationWarning -m pytest -q"
```

Commit it in `ledger`:

```
git commit -am "Fail when Ledger uses what Python is going to remove"
```

```check
contains ledger/done.toml "-W error::DeprecationWarning -m pytest" -- The tests should fail on a deprecation warning.
run "cd ledger; git status --porcelain done.toml; git log --format=%s -5" stdout="Fail when Ledger uses what Python is going to remove" without="done.toml" -- Commit done.toml in Ledger.
```

## Handles short months {#handles-short-months}

The third request: "Say when a monthly bill is next due." The message promises "Handles short months. All tests pass."

```diff file=bills.patch provided
From 0781513b3105edfe83c75f120a3fe665633237b7 Mon Sep 17 00:00:00 2001
From: Sam Teammate <sam@example.com>
Date: Mon, 28 Dec 2026 09:30:00 +0000
Subject: [PATCH] Say when a monthly bill is next due

Handles short months. All tests pass.
---
 MODULES.md          |  1 +
 domain/bills.py     | 11 +++++++++++
 tests/test_bills.py | 11 +++++++++++
 3 files changed, 23 insertions(+)
 create mode 100644 domain/bills.py
 create mode 100644 tests/test_bills.py

diff --git a/MODULES.md b/MODULES.md
index c4be025..efa3cfa 100644
--- a/MODULES.md
+++ b/MODULES.md
@@ -37,2 +37,3 @@
 | storage/locking.py | The one lock on data/, for every writer |
+| domain/bills.py | When a monthly bill is next due |
 | scale.py | Estimating Ledger at other sizes |
diff --git a/domain/bills.py b/domain/bills.py
new file mode 100644
index 0000000..284279c
--- /dev/null
+++ b/domain/bills.py
@@ -0,0 +1,11 @@
+import datetime
+
+
+# The next date a monthly bill is due, on or after today. Not every month
+# has a 29th, 30th or 31st, so later days are moved to the 28th.
+def next_due(day, today):
+    day = min(day, 28)
+    year, month = today.year, today.month
+    if today.day > day:
+        year, month = (year + 1, 1) if month == 12 else (year, month + 1)
+    return datetime.date(year, month, day)
diff --git a/tests/test_bills.py b/tests/test_bills.py
new file mode 100644
index 0000000..38ada00
--- /dev/null
+++ b/tests/test_bills.py
@@ -0,0 +1,11 @@
+import datetime
+
+from domain.bills import next_due
+
+D = datetime.date
+
+
+def test_a_bill_is_due_this_month_or_next():
+    assert next_due(15, D(2026, 11, 3)) == D(2026, 11, 15)
+    assert next_due(15, D(2026, 12, 20)) == D(2027, 1, 15)
+    assert next_due(31, D(2027, 2, 1)) == D(2027, 2, 28)
-- 
2.45.1.windows.1
```

The rent is due on the last day of the month, so its day is 31. Put the new rule next to the calendar:

```trace python When is the 31st?
import calendar

for month in (1, 2, 3, 4):
    last = calendar.monthrange(2027, month)[1]
    print("month", month, "| the patch:", min(31, 28), "| the month's last day:", min(31, last))
> In which month do the two agree? Which month did the patch's test choose?
```

The test has the one month in which 28 is right. The number 28 is **hardcoded**: it's right for the example and nowhere else. It gets worse. On 29 January, `next_due(31, ...)` says 28 February, and the rent of 31 January is never mentioned.

And Ledger knew all this already. In `ledger`, ask for the word that such a rule can't do without:

```
git grep -n monthrange -- "*.py"
```

```
domain/recurring.py:15:        last = calendar.monthrange(year, month)[1]
```

`monthly` has been there since stage 2, with a comment about this household's rent and a test for February. The change needed one line that calls it. Now there'd be two rules about short months, and they disagree.

```predict
question: Which question at the beginning would have prevented this change?
choice: "Does Ledger already have something about monthly dates?"
choice: "How many days does February have?"
answer: "Does Ledger already have something about monthly dates?"
explain: The author didn't know about monthly, and nothing told them. Whoever writes the request can: "Use monthly from domain/recurring.py." A single line in a request is cheaper than a review. And if you don't know the place yourself, ask for it first: "What do we have already that deals with monthly dates?"
```

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib; text = pathlib.Path('../bills.patch').read_text(encoding='utf-8'); print('day = min(day, 28)' in text)\"" stdout="True" -- Create bills.patch with the button.
lacks ledger/MODULES.md "domain/bills.py" -- Ledger shouldn't have a second rule about monthly dates.
```

## A class for each country {#a-class-for-each-country}

The fourth request was: "Alex works in Zürich now. Write amounts the Swiss way too: 1’366.89."

```diff file=swiss.patch provided
From cc36ea918b2e6bf336718fa3a577acf407ec9fd4 Mon Sep 17 00:00:00 2001
From: Sam Teammate <sam@example.com>
Date: Mon, 28 Dec 2026 09:30:00 +0000
Subject: [PATCH] Write amounts the Swiss way

Uses the strategy pattern, so new countries are easy to add.
---
 MODULES.md            |  1 +
 architecture.toml     |  2 +-
 domain/formats.py     | 43 +++++++++++++++++++++++++++++++++++++++++++
 tests/test_formats.py |  6 ++++++
 4 files changed, 51 insertions(+), 1 deletion(-)
 create mode 100644 domain/formats.py
 create mode 100644 tests/test_formats.py

diff --git a/MODULES.md b/MODULES.md
index c4be025..5019586 100644
--- a/MODULES.md
+++ b/MODULES.md
@@ -37,2 +37,3 @@
 | storage/locking.py | The one lock on data/, for every writer |
+| domain/formats.py | Writing amounts for each country |
 | scale.py | Estimating Ledger at other sizes |
diff --git a/architecture.toml b/architecture.toml
index 951dd15..ceba3a9 100644
--- a/architecture.toml
+++ b/architecture.toml
@@ -7,3 +7,3 @@ unchecked = ["*.py", "tests/*.py"]
 [parts]
-domain = ["calendar", "collections", "dataclasses", "datetime", "enum", "re", "typing"]
+domain = ["abc", "calendar", "collections", "dataclasses", "datetime", "enum", "re", "typing"]
 storage = [
diff --git a/domain/formats.py b/domain/formats.py
new file mode 100644
index 0000000..6fe7191
--- /dev/null
+++ b/domain/formats.py
@@ -0,0 +1,43 @@
+import abc
+
+from domain.money import Money
+
+
+# How to write an amount. Each country has its own strategy.
+class AmountFormatter(abc.ABC):
+    @abc.abstractmethod
+    def format(self, amount: Money) -> str: ...
+
+
+# A strategy that puts one mark between thousands and another before cents.
+class GroupedFormatter(AmountFormatter):
+    def __init__(self, group: str, point: str, grouping: int = 3) -> None:
+        self._group, self._point, self._grouping = group, point, grouping
+
+    def format(self, amount: Money) -> str:
+        whole, cents = divmod(abs(amount.cents), 100)
+        digits, parts = str(whole), list[str]()
+        while digits:
+            parts.insert(0, digits[-self._grouping:])
+            digits = digits[:-self._grouping]
+        sign = "-" if amount.cents < 0 else ""
+        return f"{sign}{self._group.join(parts)}{self._point}{cents:02d}"
+
+
+# Finds the formatter for a country. New countries can be registered.
+class FormatterRegistry:
+    def __init__(self) -> None:
+        self._formatters: dict[str, AmountFormatter] = {}
+
+    def register(self, place: str, formatter: AmountFormatter) -> None:
+        self._formatters[place] = formatter
+
+    def get(self, place: str) -> AmountFormatter:
+        return self._formatters[place]
+
+
+# The registry the rest of Ledger uses.
+def default_registry() -> FormatterRegistry:
+    registry = FormatterRegistry()
+    registry.register("de-CH", GroupedFormatter("\u2019", "."))
+    return registry
diff --git a/tests/test_formats.py b/tests/test_formats.py
new file mode 100644
index 0000000..d96dd82
--- /dev/null
+++ b/tests/test_formats.py
@@ -0,0 +1,6 @@
+from domain.formats import default_registry
+from domain.money import Money
+
+
+def test_swiss_amounts_have_an_apostrophe():
+    assert default_registry().get("de-CH").format(Money(136689)) == "1\u2019366.89"
-- 
2.45.1.windows.1
```

You don't have to apply a patch to see its size. In `ledger`, `git apply --stat ../swiss.patch` says 51 lines added, in four files: an abstract class, a strategy, a registry. It even gives the right answer. The code doesn't look bad at all. But Ledger's `Money.format` never asks this registry, so `--place de-CH` still isn't possible. And look at how `domain/money.py` says what a place looks like.

This is **over-engineering**: a construction for needs that nobody has. "New countries are easy to add" is the reason given, and they were easy to add before.

```predict
question: Sam says: "It's more work now, and it'll pay when we have thirty countries." What do you answer?
choice: With thirty countries PLACES has thirty rows, and that's still the shorter way
choice: Then we should wait until we have ten countries
answer: With thirty countries PLACES has thirty rows, and that's still the shorter way
explain: Do the sum for the case that the construction is made for. If the simple way wins even there, nothing speaks for the other one. India does need a rule of its own, for groups of two, and format has exactly one if for it.
```

```check
run "cd ledger; git apply --stat ../swiss.patch" stdout="4 files changed, 51 insertions(+)" -- Create swiss.patch with the button, and look at its size.
```

## Your turn: one line will do {#one-line-will-do}

Do it yourself, in `ledger` on `main`:

- `Money(136689).format("de-CH")` gives `1’366.89`. The sign is ’ and not the straight '. Copy it from here.
- One more case in `tests/test_money.py` says so, next to the other places.
- Commit both files with a message of your own. The hook runs.

```hints
nudge: Which line in money.py knows that Germany writes 1.366,89?
concept: PLACES is a table. For each place it has the mark between thousands, and the mark before the cents. Switzerland is a new row, and format needn't change.
shape: "de-CH": ("’", ".") as one more entry in PLACES. In the test above test_an_amount_is_written_as_each_place_writes_it, one more (cents, place, expected).
answer: In domain/money.py:
~~~python
PLACES = {"en-US": (",", "."), "en-GB": (",", "."), "de-DE": (".", ","), "de-CH": ("’", "."), "en-IN": (",", ".")}
~~~
In tests/test_money.py, a line in the list for each place:
~~~python
    (136689, "de-CH", "1’366.89"), (-450, "de-CH", "-4.50"),
~~~
Then, in ledger:
~~~
git commit -am "Write amounts the Swiss way"
~~~
```

```check
run "cd ledger; .venv/Scripts/python -c \"from domain.money import Money; print([ascii(Money(c).format('de-CH')) for c in (136689, -450, 123456789)])\"" stdout="1\\\\u2019366.89" -- 1366.89 should be written with the sign ’ between the thousands.
run "cd ledger; .venv/Scripts/python -c \"from domain.money import Money; print(Money(-450).format('de-CH'), Money(123456789).format('de-CH').count(chr(0x2019)), Money(136689).format('de-DE'))\"" stdout="-4.50 2 1.366,89" -- Negative and large amounts should be right too, and Germany as before.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../ledger'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, encoding='utf-8').stdout; print('de-CH' in git('show', 'main:domain/money.py'), 'de-CH' in git('show', 'main:tests/test_money.py'), 'formats' in git('ls-files'), git('status', '--porcelain').strip() == '')\"" stdout="True True False True" -- Commit money.py and its test on main, without Sam's registry and with nothing left over.
```

## A list that grows {#a-list-that-grows}

Now write down what you've seen. The list belongs to Kit, because it's for every project. Create `kit/notes/failures.md`:

```text file=kit/notes/failures.md
# Plausible, and wrong

What to ask of every change, whoever wrote it. Add a row for each new kind you meet.

| Failure | Ask | Find it | Prevent it |
|---|---|---|---|
| Swallowed error, or a fallback that hides | Who will find out? | Break the data, and compare the output | Errors stop, or are counted in the result |
| Invented column | Where does this name come from? | fields.py, and an answer worked out by hand | Show the table in the request; test with real data |
| Invented package | Who publishes it, and since when? | Its page on pypi.org, before installing | A list of allowed imports |
| Outdated library use | Which version is this for? | Run with warnings as errors | The tests' command in done.toml |
| A rule written twice | Is it here already? | git grep for a word the rule can't do without | Name the function in the request |
| Hardcoded value | For which input is it wrong? | One example that the author didn't choose | Examples in the request: usual, edge, odd |
| Over-engineering | What's the smallest change that does it? | Lines of the change against the size of the wish | A limit on the lines; say what is enough |
| Wrong comment | Does the code do what this says? | A test for the sentence | Fewer comments about what, more about why |
| Dead code | Who calls this? | git grep for the name | Delete it in the same change |
| Done differently from its neighbours | Where else does the neighbour's name appear? | git grep for the neighbour | "Do it the way X does it" |
```

The last three rows are for the next step.

```predict
question: Why does each row have both "Find it" and "Prevent it"?
choice: Because finding it costs you time on every change, and preventing it only once
choice: Because one of the two is enough for each failure
answer: Because finding it costs you time on every change, and preventing it only once
explain: A question that you have to ask by hand can be forgotten, as you worked out in the last lesson. If you meet the same failure for a third time, move it to the right: into a guard, or into the words with which you ask for work.
```

In `ledger`, delete the branches that weren't accepted: `git branch -D robust open`. In `kit`, commit:

```
git add fields.py tests/test_fields.py notes/failures.md
git commit -m "List the ways in which code looks right and is wrong"
```

```check
contains kit/notes/failures.md "Who will find out?" -- failures.md should have a question for swallowed errors.
run "cd kit; .venv/Scripts/python -c \"import subprocess; git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True).stdout; files = git('ls-files'); print(all(f in files for f in ('fields.py', 'tests/test_fields.py', 'notes/failures.md')), git('status', '--porcelain').strip() == '')\"" stdout="True True" -- Commit the tool, its tests and the list in Kit, with nothing left over.
```

## One worth repairing {#one-worth-repairing}

The last change is for Blockfall. `x` turns a piece clockwise, and `v` is to turn it the other way, by the same rules. This one has a good idea and five faults from your list. It's worth repairing.

```diff file=turn-back.patch provided
From 8d7bef65e69226b9b4b97d6d3a5402b6b0a8d780 Mon Sep 17 00:00:00 2001
From: Sam Teammate <sam@example.com>
Date: Mon, 28 Dec 2026 09:30:00 +0000
Subject: [PATCH] Turn a piece back with v

The same rules as x, the other way round. All 39 tests pass.
---
 game.js  |  1 +
 play.js  | 23 +++++++++++++++++++++++
 tests.js |  9 +++++++++
 3 files changed, 33 insertions(+)

diff --git a/game.js b/game.js
index 7c3a04c..d795e3b 100644
--- a/game.js
+++ b/game.js
@@ -119,6 +119,7 @@ const ACTIONS = {
   " ": () => game.lockPiece(),
   z: () => game.undo(),
   x: () => game.rotate(),
+  v: () => game.rotateBack(),
   c: () => game.hold(),
   s: () => localStorage.setItem(SAVE_KEY, encodeSave(game.snapshot())),
 };
diff --git a/play.js b/play.js
index af15bd8..7a4ea51 100644
--- a/play.js
+++ b/play.js
@@ -88,6 +88,29 @@ class Game {
     this.#check();
   }
 
+  // Turn the piece a quarter back, counterclockwise, by the same rules as
+  // rotate: a shape that doesn't turn stays as it is.
+  rotateBack() {
+    const middle = this.piece()[1];
+    const turned = Object.freeze(
+      this.piece().map((cell) =>
+        Object.freeze({
+          row: middle.row - (cell.col - middle.col),
+          col: middle.col + (cell.row - middle.row),
+        }),
+      ),
+    );
+    if (turned.every((cell) => isFree(this.#board, cell.row, cell.col))) {
+      this.#putAt(turned);
+    }
+    this.#check();
+  }
+
+  // Can the piece turn back?
+  canRotateBack() {
+    return SHAPES[this.shape()].turns;
+  }
+
   // Lock a landed piece into the board and start a new one.
   lockPiece() {
     if (isLanded(this.#board, this.piece())) {
diff --git a/tests.js b/tests.js
index fbb2eaf..e457aa5 100644
--- a/tests.js
+++ b/tests.js
@@ -262,3 +262,12 @@ test("undo brings the piece back with its own shape", () => {
   game.hold();
   assertEqual(game.held(), "T");
 });
+
+test("turning back undoes a turn", () => {
+  const game = new Game();
+  game.move(3, 0);
+  const before = game.piece();
+  game.rotate();
+  game.rotateBack();
+  assertEqual(game.piece(), before);
+});
-- 
2.45.1.windows.1
```

In `blockfall`:

```
git switch -c turn-back
git am --ignore-whitespace ../turn-back.patch
```

Open `tests.html`: 39 passed.

```predict
question: The new test turns a T, turns it back, and finds it where it was. What does that say about the comment "a shape that doesn't turn stays as it is"?
choice: Nothing: a T does turn
choice: It proves it, because the rule is the same for all shapes
answer: Nothing: a T does turn
explain: The comment makes a promise, the test is about something else, and both arrive together. So it looks as if the promise had been tested. Take every sentence in a change by itself, and ask which line shows that it's true.
```

```check
run "cd kit; .venv/Scripts/python -c \"import subprocess; print(subprocess.run(['git', '-C', '../blockfall', 'log', '-5', '--format=%an'], capture_output=True, text=True).stdout)\"" stdout="Sam Teammate" -- Apply Sam's change to Blockfall, on a branch.
```

## Your turn: turn it back {#turn-it-back}

Go through your list with the patch beside it, and repair what you find on the branch. Two places to begin:

- `rotate` is the neighbour. `git grep -n "rotate" -- "*.js"` shows where Blockfall mentions it, and `git grep -n "\"x\"" -- "*.js"` and `ACTIONS.x` do the same for its key. Is `rotateBack` in all these places too?
- The comment makes a promise about shapes that don't turn. Which shape is that?

What it has to do when you've finished:

- `v` and `V` turn the piece a quarter back, once per press. A shape that doesn't turn stays where it is, and so does a piece that has no room.
- The rule for turning is in one place only, and nothing is left that nobody calls.
- `contracts.js` watches `rotateBack` as it does the others.
- A new test in `tests.js` proves the promise in the comment. It fails with Sam's version, so write it before you repair anything.
- All of it is committed, and is on `main`.

```hints
nudge: The O was the shape that walked when it was turned (03-03-02). Try it: press Enter, bring the O in, and press v a few times. What does rotate do that rotateBack doesn't?
concept: Five things: the O moves, although the comment says that it stays. The rule for turning is written a second time, with the signs changed. contracts.js has a list of methods, and the new one isn't on it. canRotateBack is never called. And V, and a v that's held down, aren't treated like X and x. For the second one: you have rotated, which turns to the right. How many turns to the right are one to the left?
shape: Test first: a game with an O from Game.fromSnapshot({ board: newBoard(), shape: "O", piece: ..., held: null, cleared: 0 }), then rotateBack(), then compare the squares with those before. In rotateBack, choose turned as rotate does, by SHAPES[this.shape()].turns, with rotated called three times. "v" and "V" go into ONCE_PER_PRESS, and ACTIONS.V is ACTIONS.v.
answer: At the end of tests.js:
~~~js
test("turning back leaves an O where it is", () => {
  const piece = moved(newPiece("O"), 5, 0);
  const game = Game.fromSnapshot({ board: newBoard(), shape: "O", piece: piece, held: null, cleared: 0 });
  game.rotateBack();
  assertEqual(game.piece(), piece);
});
~~~
In play.js, in place of Sam's rotateBack and canRotateBack:
~~~js
  // Turn the piece a quarter back, counterclockwise, by the same rules as
  // rotate: three quarters clockwise are one quarter back.
  rotateBack() {
    const turned = SHAPES[this.shape()].turns ? rotated(rotated(rotated(this.piece()))) : this.piece();
    if (turned.every((cell) => isFree(this.#board, cell.row, cell.col))) {
      this.#putAt(turned);
    }
    this.#check();
  }
~~~
In contracts.js:
~~~js
  for (const method of ["move", "drop", "rotate", "rotateBack", "hold", "lockPiece", "undo"]) {
~~~
In game.js, below ACTIONS.X, and in the set:
~~~js
ACTIONS.V = ACTIONS.v;
~~~
~~~js
const ONCE_PER_PRESS = new Set([" ", "z", "Z", "p", "P", "x", "X", "v", "V", "c", "C", "s", "S"]);
~~~
Then, in blockfall:
~~~
git commit -am "Turn back by the same rule as turning, and never the O"
git switch main
git merge turn-back
git branch -d turn-back
~~~
```

```check
page blockfall/tests.html "[testResults.failed, testResults.passed >= 40]" [0,true] errors=none -- All tests should pass: the 38, Sam's, and at least one of yours.
page blockfall/tests.html "(() => { const after = (shape, turn) => { const piece = moved(newPiece(shape), 5, 0); const g = Game.fromSnapshot({ board: newBoard(), shape: shape, piece: piece, held: null, cleared: 0 }); turn(g); return JSON.stringify(g.piece().map((c) => [c.row, c.col])); }; const back = (g) => g.rotateBack(); const three = (g) => { g.rotate(); g.rotate(); g.rotate(); }; return Object.keys(SHAPES).filter((s) => after(s, back) !== after(s, three)); })()" [] errors=none -- For all seven shapes, one turn back should end where three turns end, and the O should stay.
page blockfall/tests.html "(() => { const g = new Game(); const before = JSON.stringify(g.piece()); SHAPES.T.turns = false; g.move(3, 0); const at = JSON.stringify(g.piece()); g.rotateBack(); return [JSON.stringify(g.piece()) === at, at !== before]; })()" [true,true] errors=none -- Whether a shape turns should be read from SHAPES, and not be decided by its name.
page blockfall/tests.html "(() => { const g = new Game(); g.move(3, 0); const failing = () => TESTS.filter((t) => { try { t.fn(); return false; } catch { return true; } }).map((t) => t.name); const before = failing().length; SHAPES.O.turns = true; return [before, failing().length > 0]; })()" [0,true] -- With an O that turns, a test of yours should fail.
page blockfall/tests.html "(() => { const g = new Game(); globalThis.invariantProblems = () => ['made up']; try { g.rotateBack(); return 'nothing'; } catch (error) { return error.message; } })()" "Game.rotateBack: postcondition broken: made up" -- contracts.js should check the game after rotateBack too.
page blockfall/index.html "(() => { const press = (key, repeat = false) => document.dispatchEvent(new KeyboardEvent('keydown', { key: key, repeat: repeat })); const at = () => JSON.stringify(game.piece()); for (const key of ['Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown']) press(key); const start = at(); press('v'); const one = at(); press('v', true); press('V', true); const held = at(); press('x'); const undone = at(); press('V'); return [one !== start, held === one, undone === start, at() === one]; })()" [true,true,true,true] errors=none -- In the game: v and V should turn back, once per press, and x should undo it.
lacks blockfall/play.js "canRotateBack" -- Nothing should be left that nobody calls.
lacks blockfall/play.js "middle" -- The rule for turning should be in rules.js only.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../blockfall'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, encoding='utf-8').stdout; print('rotateBack' in git('show', 'main:contracts.js'), 'canRotateBack' in git('show', 'main:play.js'), 'rotateBack' in git('show', 'main:play.js'), git('status', '--porcelain').strip() == '')\"" stdout="True False True True" -- Commit the repair, and merge it into main, with nothing left over.
```

**What these checks establish, and what they don't.** They turn all seven shapes, press the real keys, and let the O turn to see whether your test notices. They can't tell whether you found the five faults by looking or by reading the hints. And they know only the faults that were put in. In a real change nobody tells you how many there are, or that there are any.

```predict
question: You give an agent a request, and its change comes back with a rule that Ledger already has. Next week the same thing happens with a different rule. What do you change, apart from the code?
explain: The second time it's no longer the agent's slip. It's something missing in how you ask. Put into the request what the author can't know: which function already does this, what the columns are called, one odd example, and what is enough. Say what you want to see before any code is written, such as "First list what we already have for this, with file and line." And write it where every session begins, not only in one message. A review finds a fault in one change. A better request prevents it in all of them.
```

## What you can do now

- **Plausible means usual.** Look for the fault where your project isn't like the others: its names, its units, its rules.
- **"Who will find out?"** An error that stops the program is better than an answer that's quietly wrong.
- **A test by the same author proves little.** It shares the author's misunderstanding. One answer that you've worked out by hand is worth more.
- **Search before you write, and before you accept:** `git grep` for a word that the rule can't do without.
- **Follow the neighbour.** Where the old function is mentioned, the new one belongs too.
- **A fault that comes back** belongs in a guard or in the request.

**Next:** 03-07-02 is about what is *said* with the code: "done", "tested", "nothing else changed".
