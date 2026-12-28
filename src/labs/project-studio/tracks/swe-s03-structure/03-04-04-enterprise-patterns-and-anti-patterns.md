---
title: "Enterprise Patterns and Anti-Patterns"
runtime: python
---

Close Ledger's sorting window, and every category you chose is gone. Saving sounds like the easy part: write a file. But a saved row has to leave the inbox *and* arrive in the transactions. Those are two files, and a computer can stop between them.

`SPEC.md` has asked for better since stage 2. N2 says that stopping in the middle leaves the data "as it was before the change or after it, never half done", and right after that: "Not yet met". Today you meet it.

The patterns in this lesson come from programs that keep business data, which is why they're called **enterprise** patterns. You'll find that Ledger already has most of them without their names. Then you look at the other side: thirteen named ways in which code goes wrong, and a small program that has a pattern for everything and a problem for nothing.

**By the end you can:**

- Change several files so that a stop at any moment leaves all of the change or none of it (A).
- Name the repository, the unit of work, the service and the data transfer object in a program, and say what each is for (U).
- Recognize thirteen anti-patterns by what they cost, and turn down a pattern nobody needs (R).

**You need:** 03-04-03 (`Sorting`, `ui/sort.py`), 02-08-02 (corrections and their log) and 02-02-03 (the lock). Commands run inside `ledger`. Where a command says `.venv/Scripts/python`, write `.venv/bin/python` on macOS and Linux.

## Two files, one change {#two-files-one-change}

Here's the danger, small. The program is stopped after a number of writes, as if someone had pulled the plug:

```trace python Stopped in between
def run(order, stop_after):
    files = {"inbox": ["coffee"], "transactions": []}
    steps = {
        "add": lambda: files["transactions"].append("coffee"),
        "remove": lambda: files["inbox"].remove("coffee"),
    }
    for done, step in enumerate(order):
        if done == stop_after:
            break
        steps[step]()
    return files

for order in (["add", "remove"], ["remove", "add"]):
    for stop_after in (0, 1, 2):
        print(order[0], "first, stopped after", stop_after, run(order, stop_after))
> Look only at the lines stopped after 1. Which of the two would you rather explain to Sam and Alex?
```

Add first, and the coffee is there twice. Remove first, and it's gone. No order is right, because each write is a moment of its own, and between two moments there's always room for a stop.

```predict
question: How many moments must a change have, so that a stop can't fall in the middle of it?
choice: One
choice: Two, very close together
answer: One
explain: Close together makes it rarer, and that's worse in a way: it will happen once in three years, and nobody will know why the totals are wrong. So the question becomes how to make many writes count from one single moment.
```

## One moment that counts {#one-moment-that-counts}

A filing system can do few things in one indivisible step. Making an empty file is one: afterwards it's there, or it isn't. That's enough. The plan:

1. Write each new table *beside* the old one, as `inbox.csv.new`. Nobody reads those, so a stop here does no harm.
2. Make an empty file, `.commit`. **From this moment, the change counts.**
3. Put each new table in the place of the old one, and take `.commit` away.

If the program stops during step 3, `.commit` is still there. It tells the next one who comes: these new files are meant, finish the job. Without it: they're leftovers, throw them away.

Create `storage/unit.py`. All of it is there except the finishing, `recover`:

```python file=ledger/storage/unit.py
import csv
import glob
import os

from storage.locking import release_lock, take_lock


# One change to Ledger's data, however many tables it touches: all of it is
# saved, or none (SPEC.md's N2). Inside "with Unit(folder) as unit:" nobody
# else can write. Tables given to unit.write are saved when the block ends;
# if it ends with an exception, nothing is.
class Unit:
    def __init__(self, folder):
        self._folder = folder
        self._tables = {}

    def __enter__(self):
        self._lock = take_lock(self._folder)
        return self

    def write(self, table, fields, rows):
        self._tables[table] = (fields, rows)

    def __exit__(self, kind, error, trace):
        try:
            if kind is None:
                save(self._folder, self._tables)
        finally:
            release_lock(self._folder, self._lock)
```

This is a **Unit of Work**: it collects what belongs together, and saves it together. Python calls `__enter__` at the start of a `with` block and `__exit__` at its end, however the block ends. `kind` is `None` if nothing went wrong.

```predict
question: unit.write doesn't write anything. Why not at once?
choice: It would be slower
choice: The code after it in the block may still fail, and then nothing may have changed
answer: The code after it in the block may still fail, and then nothing may have changed
explain: It keeps the new tables in memory. Only when the whole block has ended without an exception does it touch the disk. A refusal halfway, such as a category that doesn't exist, costs nothing.
```

```check
run "cd ledger; .venv/Scripts/python -c \"import os, tempfile, contextlib; from storage.unit import Unit; d = tempfile.mkdtemp(); u = Unit(d); u.__enter__(); print(os.listdir(d), end=' '); u.write('a', ['x'], []); u.__exit__(ValueError, ValueError(), None); print(os.listdir(d))\"" stdout="['.lock'] []" -- A Unit should hold the lock while it's open, and write nothing when the block fails.
```

## Beside, then the marker {#beside-then-the-marker}

Now steps 1 and 2 of the plan. Add this at the end of `storage/unit.py`:

```python edit=ledger/storage/unit.py mode=append


# Write every new table beside the old one, then the marker, .commit. From
# the moment the marker is there, the change counts.
def save(folder, tables):
    for table, (fields, rows) in tables.items():
        with open(f"{folder}/{table}.csv.new", "w", newline="", encoding="utf-8") as file:
            writer = csv.DictWriter(file, fieldnames=fields)
            writer.writeheader()
            writer.writerows(rows)
    open(f"{folder}/.commit", "x").close()
    recover(folder)


# Finish a change that counts, or clear away one that doesn't.
def recover(folder):
    pass
```

`save` ends with `recover`. After the marker, "finish what I began" and "finish what somebody else began" are the same job, so it's written once. That also means it runs every day, and not only on the day of the accident, when you'd find out that it doesn't work.

Who calls it after an accident? Whoever writes next. In `Unit.__enter__`, add one line after the lock is taken:

```python
        recover(self._folder)
```

```predict
question: Why must __enter__ take the lock before it recovers?
choice: The marker might belong to a change that another program is making right now
choice: It makes no difference
answer: The marker might belong to a change that another program is making right now
explain: The lock says that nobody is at work. Then new files lying about can only be from someone who was stopped. Without it, two programs would finish the same change at once.
```

```check
contains ledger/storage/unit.py "        recover(self._folder)" -- Unit.__enter__ should recover first, after taking the lock.
run "cd ledger; .venv/Scripts/python -c \"import tempfile, os; from storage.unit import save; d = tempfile.mkdtemp(); save(d, {'a': (['x'], [{'x': 1}])}); print('done', os.path.exists(d + '/.lock'))\"" stdout="done False" -- save should run without an error.
```

## Stopped at every moment {#stopped-at-every-moment}

You don't need to pull a plug to test this. Lay out the folder as each stop would have left it, call `recover`, and look at everything that's there. Create `tests/test_unit.py`:

```python file=ledger/tests/test_unit.py
import pytest

from storage.unit import recover

BEFORE, AFTER = {"a.csv": "old", "b.csv": "old"}, {"a.csv": "new", "b.csv": "new"}
STOPPED = [
    ({"a.csv": "old", "b.csv": "old", "a.csv.new": "new"}, BEFORE),
    ({"a.csv": "old", "b.csv": "old", "a.csv.new": "new", "b.csv.new": "new", ".commit": ""}, AFTER),
    ({"a.csv": "new", "b.csv": "old", "b.csv.new": "new", ".commit": ""}, AFTER),
    ({"a.csv": "new", "b.csv": "new", ".commit": ""}, AFTER),
    (BEFORE, BEFORE),
]


@pytest.mark.parametrize(("files", "expected"), STOPPED)
def test_wherever_it_stopped_all_of_the_change_is_there_or_none(tmp_path, files, expected):
    for name, text in files.items():
        (tmp_path / name).write_text(text)
    recover(tmp_path)
    assert {file.name: file.read_text() for file in tmp_path.iterdir()} == expected
```

The last line compares the whole folder, so leftovers fail the test too.

```
.venv/Scripts/python -m pytest -q tests/test_unit.py
```

`4 failed, 1 passed`. The one that passes is the folder in which nothing had begun.

```check
run "cd ledger; .venv/Scripts/python -m pytest -q tests/test_unit.py" exit=1 stdout="4 failed, 1 passed" -- Four of the five stops should fail for now, because recover does nothing.
```

## Your turn: finish it, or clear it away {#finish-or-clear-away}

Here's the same list as a table. Say for each row what has to be done:

| Stopped | Marker? | New files left | What to do |
|---|---|---|---|
| while writing the new tables | no | some | delete them |
| just after the marker | yes | all | put each in place, delete the marker |
| after one table was put in place | yes | the rest | put the rest in place, delete the marker |
| just before the marker was deleted | yes | none | delete the marker |
| not at all | no | none | nothing |

The marker decides what happens to a new file, and nothing else does. One thing the table doesn't show: `recover` itself can be stopped. In which order must it do its work, so that the next `recover` can still finish?

You need these: `os.path.exists(path)`; `glob.glob(f"{folder}/*.csv.new")`, a list of all files whose names end like that; `os.replace(new, old)`, which puts one file in the place of another in one step; `os.remove(path)`; and `"a.csv.new".removesuffix(".new")`, which is `"a.csv"`.

```hints
nudge: Every row asks the same first question. Ask it once, before you touch anything.
concept: Go through the new files, however many are left. Each is put in place or deleted, depending on the marker. A file that's already in place has no .new any more, so you never need to know how far the last one got.
shape: marker is folder/.commit. counts is whether it exists. For each new file from glob: if counts, os.replace it to its name without .new, else os.remove it. After the loop, if counts, remove the marker.
answer: At the end of storage/unit.py:
~~~python
# Finish a change that counts, or clear away one that doesn't. The marker
# goes last: until then, a stop in here is finished by the next recover.
def recover(folder):
    marker = f"{folder}/.commit"
    counts = os.path.exists(marker)
    for new in glob.glob(f"{folder}/*.csv.new"):
        if counts:
            os.replace(new, new.removesuffix(".new"))
        else:
            os.remove(new)
    if counts:
        os.remove(marker)
~~~
The slip to look for passes all five tests: removing the marker first. If the program then stops after one table, the next recover finds no marker, deletes the other new table, and half a change is left. The order is what makes it safe.
```

```check
run "cd ledger; .venv/Scripts/python -m pytest -q tests/test_unit.py" stdout="5 passed" without="failed" -- Wherever the change was stopped, all of it or none of it should be there.
run "cd ledger; .venv/Scripts/python -c \"import atexit, os, pathlib, sys, tempfile; from storage.unit import recover; d = pathlib.Path(tempfile.mkdtemp()); [(d / n).write_text(t) for n, t in (('a.csv', 'old'), ('b.csv', 'old'), ('a.csv.new', 'new'), ('b.csv.new', 'new'), ('.commit', ''))]; real, calls = os.replace, []; atexit.register(lambda: (setattr(os, 'replace', real), recover(d), print(sorted((f.name, f.read_text()) for f in d.iterdir())))); os.replace = lambda a, b: sys.exit() if calls else (calls.append(1), real(a, b)); recover(d)\"" stdout="[('a.csv', 'new'), ('b.csv', 'new')]" -- When recover itself is stopped after one table, the next recover should still finish: the marker goes last.
```

## In the books already? {#in-the-books-already}

Now, what to save? Look at the data before you write. Your inbox has rent of −950.00 on 1 November. And `data/transactions.csv`:

```
1,2026-11-01,1,1,95000,November,reconciled
```

Sam wrote that down on the day, and then the bank's statement came. Move the inbox row over and November has two rents. Six of the eleven rows are like that.

A row and a transaction are the same payment when the date and the amount agree. The sign differs: the bank writes money going out as negative, and Ledger writes spending as positive. And each transaction can account for only one row, because two coffees on one day are two coffees. It's a rule about Ledger's world, so it belongs in the domain. Create `domain/matching.py`:

```python file=ledger/domain/matching.py
import collections


# The numbers of the rows that are in the books already: recorded by hand,
# before the bank's statement came. A row and a transaction match when the
# date and the amount agree, and each transaction matches one row at most.
def recorded(rows, transactions):
    known = collections.Counter((t.date, -t.amount.cents) for t in transactions)
    found = set()
    for number, row in enumerate(rows):
        if known[row.date, row.cents] > 0:
            known[row.date, row.cents] -= 1
            found.add(number)
    return found
```

```predict
question: The inbox has two coffees of -4.50 on 7 November. Sam wrote down one of them. What does recorded give?
choice: Both numbers: they're equal
choice: One number
answer: One number
explain: The Counter knows of one, and the first row uses it up. The second coffee is new. A set of (date, amount) pairs would have said "both are known", and a coffee would be missing from the books.
```

It can be wrong, too: a book for 30.00 on the day of a bus pass for 30.00 looks the same. That's why the window will say how many rows it recognized, and not keep quiet about it.

```check
run "cd ledger; .venv/Scripts/python -c \"import datetime; from domain.books import Transaction; from domain.matching import recorded; from domain.money import Money; from storage.bank import BankRow; d = datetime.date(2026, 11, 7); r = lambda n: BankRow(d, 'x', n); t = lambda n: Transaction('1', d, 'Sam', 'rent', Money(n), ''); print(sorted(recorded([r(-450), r(-450), r(-900), r(300)], [t(450), t(900), t(300)])))\"" stdout="[0, 2]" -- One recorded coffee should account for one row, and money coming in shouldn't match money going out.
```

## A row in Ledger's own form {#a-row-in-ledgers-form}

A `BankRow` has a date, a description and cents. A line of `transactions.csv` has seven fields, some of them ids. Create `storage/filing.py` with the translation, and with what a save will report:

```python file=ledger/storage/filing.py
import dataclasses

from storage import store


# The inbox isn't what the window showed any more.
class Changed(Exception):
    pass


# What one save did: rows added to the transactions, rows that were in them
# already, and rows still waiting in the inbox.
@dataclasses.dataclass(frozen=True)
class Filed:
    added: int
    already: int
    waiting: int


# An inbox row as a line of transactions.csv. The bank's minus becomes
# Ledger's plus, and it's cleared, because it was on a statement.
def as_transaction(row, new_id, account_id, category_id):
    return {"id": str(new_id), "date": row.date.isoformat(), "account_id": account_id,
            "category_id": category_id, "cents": str(-row.cents), "note": row.description, "status": "cleared"}


# The id that belongs to each name in a table: {"rent": "1", ...}.
def ids(table, folder):
    return {row["name"]: row["id"] for row in store.read(table, folder)}
```

Code that sits between the program's objects and the stored form is a **Data Mapper**. `CsvBooks` is one in the other direction. The alternative is for the object to know how to save itself, which is called **Active Record**:

```trace python Who knows about the file?
class ActiveCoffee:
    table = []
    def __init__(self, cents):
        self.cents = cents
    def save(self):
        ActiveCoffee.table.append({"cents": str(self.cents)})

class Coffee:
    def __init__(self, cents):
        self.cents = cents

class CoffeeMapper:
    def __init__(self):
        self.table = []
    def save(self, coffee):
        self.table.append({"cents": str(coffee.cents)})

ActiveCoffee(450).save()
mapper = CoffeeMapper()
mapper.save(Coffee(450))
print(ActiveCoffee.table, mapper.table)
> A test wants a Coffee and no table. Which of the two can give it one that couldn't save itself by accident?
```

Active Record is shorter, and good when objects and tables look alike and there are few rules. Many web frameworks use it. Its cost is that every object drags the storage along. Ledger's `Transaction` knows of no file, so its rules can be tested without one.

```predict
question: BankRow, Imported (03-02-02) and now Filed carry a few values from one part of Ledger to another, and have no behaviour. What are they good for, if they do nothing?
choice: They name what is handed over, so both sides agree on it
choice: They make the program faster
answer: They name what is handed over, so both sides agree on it
explain: That's a Data Transfer Object, a DTO. Compare a tuple of three numbers, where the reader has to remember which is which. The danger is having one for every layer, all with the same fields, and code that only copies from one to the next.
```

```check
run "cd ledger; .venv/Scripts/python -c \"import datetime; from storage.bank import BankRow; from storage.filing import as_transaction, ids; print(','.join(as_transaction(BankRow(datetime.date(2026, 10, 28), 'MARKET', -4815), 13, '1', '2').values()), ids('categories', 'data')['bills'])\"" stdout="13,2026-10-28,1,2,4815,MARKET,cleared 5" -- A row should be translated into Ledger's seven fields, with the sign turned round.
```

## One service for one wish {#one-service-for-one-wish}

"Save what I've sorted" is one wish of one person. It needs the lock, both tables, the matching and the translation. A function that carries out one such wish from beginning to end is a **service**, and all of them together are the **Service Layer**. You have one already: `import_statement`, which the window and the command line both call.

Add the service at the end of `storage/filing.py`, and two imports at the top. The whole file is then:

```python file=ledger/storage/filing.py
import dataclasses

from domain.matching import recorded
from storage import store
from storage.unit import Unit


# The inbox isn't what the window showed any more.
class Changed(Exception):
    pass


# What one save did: rows added to the transactions, rows that were in them
# already, and rows still waiting in the inbox.
@dataclasses.dataclass(frozen=True)
class Filed:
    added: int
    already: int
    waiting: int


# An inbox row as a line of transactions.csv. The bank's minus becomes
# Ledger's plus, and it's cleared, because it was on a statement.
def as_transaction(row, new_id, account_id, category_id):
    return {"id": str(new_id), "date": row.date.isoformat(), "account_id": account_id,
            "category_id": category_id, "cents": str(-row.cents), "note": row.description, "status": "cleared"}


# The id that belongs to each name in a table: {"rent": "1", ...}.
def ids(table, folder):
    return {row["name"]: row["id"] for row in store.read(table, folder)}


# Move every inbox row that has a category into the transactions, all for
# one account. Rows recorded already only leave the inbox.
def file_rows(sorting, account, folder=store.FOLDER):
    with Unit(folder) as unit:
        inbox, table = store.read("inbox", folder), store.read("transactions", folder)
        now = [(row["date"], row["description"], row["cents"]) for row in inbox]
        if now != [(str(row.date), row.description, str(row.cents)) for row in sorting.rows]:
            raise Changed("the inbox has changed since this window was opened; nothing is saved")
        chosen = [number for number in range(len(inbox)) if sorting.category(number)]
        already = recorded(sorting.rows, store.CsvBooks(folder).transactions())
        categories, account_id = ids("categories", folder), ids("accounts", folder)[account]
        new_id = max((int(row["id"]) for row in table), default=0)
        for number in chosen:
            if number not in already:
                new_id += 1
                table.append(as_transaction(sorting.rows[number], new_id, account_id, categories[sorting.category(number)]))
        unit.write("transactions", list(table[0]), table)
        unit.write("inbox", ["date", "description", "cents"], [row for number, row in enumerate(inbox) if number not in chosen])
    return Filed(len(set(chosen) - already), len(set(chosen) & already), len(inbox) - len(chosen))
```

Read `file_rows` as a story: open a unit, read, check that nothing has changed, decide, hand over both tables. The tables are read *inside* the unit, while nobody else can write. And the rows are known by their number, so if somebody imported a statement in the meantime, it refuses.

```predict
question: One of the chosen categories has been deleted from categories.csv meanwhile. categories[…] raises a KeyError in the middle of the loop. What's on the disk?
choice: The transactions from before the bad row
choice: Exactly what was there before
answer: Exactly what was there before
explain: Both unit.write calls come after the loop, and even they only collect. The with block ends with an exception, so __exit__ gives the lock back and saves nothing.
```

```check
run "cd ledger; .venv/Scripts/python -c \"import csv, os, shutil, tempfile; from domain.sorting import Sorting; from storage import store; from storage.bank import BankRow; from storage.filing import file_rows; import datetime; d = tempfile.mkdtemp() + '/data'; shutil.copytree('data', d); w = lambda t, rows: csv.writer(open(d + '/' + t + '.csv', 'w', newline='')).writerows(rows); w('transactions', [['id', 'date', 'account_id', 'category_id', 'cents', 'note', 'status'], ['7', '2026-11-01', '1', '1', '95000', '', 'cleared']]); w('inbox', [['date', 'description', 'cents'], ['2026-11-01', 'RENT', '-95000'], ['2026-11-02', 'MARKET', '-100'], ['2026-11-03', 'PIZZA', '-200']]); s = Sorting([BankRow(datetime.date(2026, 11, n + 1), t, c) for n, (t, c) in enumerate((('RENT', -95000), ('MARKET', -100), ('PIZZA', -200)))]); s.put(0, 'rent'); s.put(1, 'groceries'); print(file_rows(s, 'Alex\\'s card', d), [','.join(r.values()) for r in store.read('transactions', d)][1:], len(store.read('inbox', d)), sorted(f for f in os.listdir(d) if not f.endswith('.csv')))\"" stdout="Filed(added=1, already=1, waiting=1) ['8,2026-11-02,2,2,100,MARKET,cleared'] 1 []" -- One new row should be added with the next id, a recorded one only leave the inbox, and an unsorted one stay in it.
```

## Refusals are tested too {#refusals-are-tested-too}

The way it should go is checked. What about the ways it shouldn't? Create `tests/test_filing.py`:

```python file=ledger/tests/test_filing.py
import datetime
import shutil
from pathlib import Path

import pytest

from domain.sorting import Sorting
from storage import store
from storage.bank import BankRow
from storage.filing import Changed, file_rows

DATA = Path(__file__).resolve().parent.parent / "data"
DAY = datetime.date(2026, 11, 21)
ROW = BankRow(DAY, "BOOKSHOP", -1200)


# A copy of Ledger's data, with one row in the inbox.
@pytest.fixture
def data(tmp_path):
    shutil.copytree(DATA, tmp_path, dirs_exist_ok=True)
    (tmp_path / "inbox.csv").write_text(f"date,description,cents\n{DAY},BOOKSHOP,-1200\n")
    return tmp_path


@pytest.mark.parametrize(("rows", "category", "error"), [([ROW, ROW], "bills", Changed), ([ROW], "books", KeyError)])
def test_a_refused_save_changes_nothing_and_leaves_no_lock(data, rows, category, error):
    before = {file.name: file.read_bytes() for file in data.iterdir()}
    sorting = Sorting(rows)
    sorting.put(0, category)
    with pytest.raises(error):
        file_rows(sorting, "Sam's card", data)
    assert {file.name: file.read_bytes() for file in data.iterdir()} == before
```

Two refusals: the inbox isn't what the window saw, and a category doesn't exist. After each, every byte in the folder is as it was.

```
.venv/Scripts/python -m pytest -q tests/test_filing.py
```

`2 passed`.

**Break it.** What does `if kind is None` in `Unit.__exit__` protect you from? Make two edits:

1. Change it to `if True:`.
2. In `file_rows`, below the line that raises `Changed`, add this one. It hands over an empty inbox early:

```python
        unit.write("inbox", ["date", "description", "cents"], [])
```

```predict
question: Which refusal now does harm?
choice: The changed inbox
choice: The category that doesn't exist
answer: The category that doesn't exist
explain: The KeyError comes after that early unit.write, and a unit that saves whatever it has empties the inbox, although the transactions were never handed over. Changed is raised before anything was collected. This is what "kind is None" is for.
```

Run the tests to see it. Then undo both edits, and run the tests again: `2 passed`.

```check
contains ledger/storage/unit.py "if kind is None:" -- Put the condition in Unit.__exit__ back.
run "cd ledger; .venv/Scripts/python -m pytest -q tests/test_filing.py tests/test_unit.py" stdout="7 passed" without="failed" -- The refusals and the stops should all pass.
```

## A button that means it {#a-button-that-means-it}

Now the window. In `ui/sort.py`, add these imports below `import tkinter as tk`:

```python
from tkinter import messagebox

from storage.filing import Changed, file_rows
from storage.locking import Locked
```

Change the title to `"Sort the inbox"`: it's no longer true that nothing is saved. Then replace everything from `if __name__` on with this:

```python
def names(table):
    return [row["name"] for row in store.read(table)]


# The sorting window with an account to choose and a Save button. After a
# save it closes, because its row numbers no longer fit the inbox.
def open_sorting(root):
    sorting = Sorting(read_inbox())
    SortWindow(root, sorting, names("categories"))
    account = tk.StringVar(value=names("accounts")[0])

    def save():
        try:
            filed = file_rows(sorting, account.get())
        except (Changed, Locked) as error:
            messagebox.showerror("Not saved", str(error))
            return
        messagebox.showinfo("Saved", f"{filed.added} saved, {filed.already} recorded already, {filed.waiting} still waiting")
        root.destroy()

    tk.OptionMenu(root, account, *names("accounts")).pack()
    tk.Button(root, text="Save", command=save).pack(pady=(8, 16))


if __name__ == "__main__":
    root = tk.Tk()
    open_sorting(root)
    root.mainloop()
```

Run `.venv/Scripts/python -m ui.sort`. Give every row a category: with "all alike" that's seven clicks. Leave the account on Sam's card, and press Save:

```
5 saved, 6 recorded already, 0 still waiting
```

Open Ledger's main window, `.venv/Scripts/python -m ui.window`, and October is in its list of months.

```predict
question: Undo works until you press Save, and not after. Is that a fault?
choice: Yes: undo should always work
choice: No: from then on the change is in the books, where it's corrected and not undone
answer: No: from then on the change is in the books, where it's corrected and not undone
explain: Before a save, only this window knows of it. After it, Alex may have seen the new total. SPEC.md's F6 says how the books are put right: by a correction that keeps what was there before. Undo is for plans, corrections are for records.
```

Add the new modules to the table in `MODULES.md`, and commit everything, your sorted data too:

```text
| domain/matching.py | Which inbox rows are in the books already |
| storage/unit.py | Saving a change to several tables, all of it or none |
| storage/filing.py | Moving sorted inbox rows into the transactions |
```

```
git add domain storage ui tests data MODULES.md
git commit -m "Save sorted inbox rows, all of them or none"
```

```check
run "cd ledger; .venv/Scripts/python -c \"import os, shutil, sys, tempfile, tkinter as tk; from tkinter import messagebox; sys.path.insert(0, os.getcwd()); d = tempfile.mkdtemp(); shutil.copytree('data', d + '/data'); os.chdir(d); open('data/inbox.csv', 'w').write('date,description,cents' + chr(10) + '2025-01-02,BOOKSHOP,-1200' + chr(10)); from ui.sort import open_sorting; said = []; messagebox.showinfo = lambda title, text, **k: said.append(text); root = tk.Tk(); open_sorting(root); find = lambda w, text: next((b for c in w.winfo_children() for b in [c if c.winfo_class() == 'Button' and c.cget('text') == text else find(c, text)] if b), None); box = next(c for c in root.winfo_children() if c.winfo_class() == 'Listbox'); box.selection_set(0); find(root, 'bills').invoke(); find(root, 'Save').invoke(); print(said, open('data/transactions.csv').read().count('1200,BOOKSHOP,cleared'), len(open('data/inbox.csv').readlines()))\"" stdout="['1 saved, 0 recorded already, 0 still waiting'] 1 1" -- Save should move a sorted row from the inbox into the transactions, and say so. (This runs on a copy of your data.)
run "cd ledger; .venv/Scripts/python layers.py" stdout="0 problems" -- The layers should be clean, with the new modules in MODULES.md.
run "cd ledger; .venv/Scripts/python -m storage.check_data" stdout="0 problems" -- The stored data should keep its rules.
run "cd ledger; .venv/Scripts/python -m pytest -q" stdout="passed" without="failed" -- Every test should pass.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../ledger'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print(all(f in files for f in ('storage/unit.py', 'storage/filing.py', 'domain/matching.py', 'tests/test_unit.py')), git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit the new modules, their tests, the data and MODULES.md, with nothing left over.
```

## The names for what you have {#the-names-for-what-you-have}

One name is still missing, and you've had the thing since 03-01-01. `Books` says what may be asked of wherever the transactions are kept. `CsvBooks` and `MemoryBooks` answer. To the rest of Ledger, the transactions are simply a collection. That's a **Repository**.

| Pattern | In Ledger | What it hides | Leave it when |
|---|---|---|---|
| Repository | `Books` | where and how things are kept | one script reads one file |
| Unit of Work | `Unit` | how many files a change touches | a change is one write |
| Service Layer | `import_statement`, `file_rows` | the steps behind one wish | the window has nothing to do but show data |
| Data Mapper | `CsvBooks`, `as_transaction` | the stored form | objects and tables are the same: Active Record |
| DTO | `BankRow`, `Imported`, `Filed` | nothing: it names what's handed over | the object itself can be handed over |

```predict
question: What has shown that the Repository was worth it in Ledger?
choice: There are two kinds of books, and tests of reports use the one without files
choice: It's what professional programs have
answer: There are two kinds of books, and tests of reports use the one without files
explain: The second implementation is real and used every day. An interface with one implementation, "in case we change the database", is a guess about the future that every reader pays for now.
```

## Names for what goes wrong {#names-for-what-goes-wrong}

An **anti-pattern** is an answer that keeps being given and keeps causing trouble. Knowing the names helps you say in a review *what* is wrong, and not only that you don't like it. Start with a fault that two of them made possible:

```trace python Find the fault
def owed(amount, days, kind):
    if kind == 2:
        return amount + amount * 0.015 * days / 30
    return amount + amount * 0.01 * days / 30

print(owed(30, 20000, 2))
print(owed(20000, 30, 2))
> Two calls, two answers, and no error. Which one did the author mean, and what would have to be different for Python to notice?
```

`2`, `0.015` and `30` are **magic numbers**: values without a name, so nobody can say if they're right. Amounts, days and kinds that are all bare numbers are **primitive obsession**, which is why Ledger has `Money` and `Status`. With those, the first call would have been an error.

| Anti-pattern | How you notice it | What helps |
|---|---|---|
| **Copy-paste** | you fix a fault and find it again elsewhere | one place for it (03-02-02) |
| **Magic numbers** | nobody dares to change the 30 | a name |
| **Primitive obsession** | arguments can be swapped without an error | a type of its own |
| **God object** | every change touches the same class | split by reason to change (03-02-01) |
| **Feature envy** | a method uses another object's data more than its own | move it there |
| **Anemic model** | rules about `x` live everywhere but in `X` | put the rules beside the data (02-08-01) |
| **Shotgun surgery** | one wish, small edits in nine files | bring together what changes together |
| **Singleton abuse** | tests fail only when run together | hand it over (03-04-01) |
| **Spaghetti** | to follow one case, you jump all over the file | small functions, one way through |
| **Big ball of mud** | everything imports everything | layers, and a check (03-02-02) |
| **Golden hammer** | the same solution, whatever the problem | ask for the problem first |
| **Premature abstraction** | a general form made from a single example | wait for the third case |
| **Speculative generality** | "in case we need it" | delete it |

```predict
question: Adding a currency to Ledger would mean edits in the parser, the reports, the window, the mapper and three tests. Which name fits?
choice: Shotgun surgery
choice: God object
choice: Feature envy
answer: Shotgun surgery
explain: One reason to change, many places. The god object is the opposite: many reasons to change, one place. Both are the same mistake about what belongs together, made in different directions.
```

## Pattern soup {#pattern-soup}

The last three rows are the ones to watch for when an agent writes the code. It has read a million programs with patterns in them, and it can produce the shape without the reason. This was the answer to "print a receipt with the total":

```trace python Five classes, one sum
class IFormatter:
    def format(self, total): raise NotImplementedError

class PlainFormatter(IFormatter):
    def format(self, total): return f"total {total}"

class FormatterFactory:
    def create(self): return PlainFormatter()

class TotalStrategy:
    def execute(self, prices): return sum(prices)

class ReceiptService:
    instance = None
    @classmethod
    def get(cls):
        cls.instance = cls.instance or cls()
        return cls.instance
    def __init__(self):
        self.formatter = FormatterFactory().create()
        self.strategy = TotalStrategy()
    def receipt(self, prices):
        return self.formatter.format(self.strategy.execute(prices))

print(ReceiptService.get().receipt([3, 4, 5]))

def receipt(prices):
    return f"total {sum(prices)}"

print(receipt([3, 4, 5]))
> Step through both. Count the lines that ran for the first receipt, and for the second.
```

Ask each part for its problem. The interface: which second format? The factory: who shouldn't know the class? The strategy: which other way is there to add up? The singleton: what must there be only one of? Four questions, and four times no answer. What's left is one line.

```predict
question: The two-line function is in use. Now somebody really does want receipts in German as well. What do you do?
choice: Bring back the interface, the factory and the strategy
choice: Give receipt a second parameter for the word, and see what the third wish is
answer: Give receipt a second parameter for the word, and see what the third wish is
explain: The real second case shows what varies: a word, and not the way of adding up. The five classes had prepared for changes that never came, and not particularly for this one. Simple code is quick to change once you know what you need.
```

## Your turn: a correction, all or none {#a-correction-all-or-none}

`Unit` isn't only for the inbox. Look at `edit` in `storage/history.py`. A correction writes two files as well: first the log, `changes.csv`, then `transactions.csv`. In 02-08-02 you chose that order as the lesser evil: after a stop in between, the log tells of a correction that never happened. Now you can do better.

- `edit` makes its change through a `Unit`: both tables, or neither.
- What it accepts and refuses stays the same, and so does what it writes. The tests in `tests/test_history.py` pass unchanged.
- `history.py` no longer opens a file or takes the lock itself. What nobody uses any more is gone.
- N2 in `SPEC.md` says that `storage/unit.py` meets it for corrections and sorted rows, and that `importer.py` still appends in place.
- It's committed.

```predict
question: The log may not exist yet: data/changes.csv is made by the first correction. What must you hand to unit.write then?
choice: Nothing, and let the file be made later
choice: A table with just the one new change
answer: A table with just the one new change
explain: A Unit writes whole tables. So read the old changes if there are any, otherwise start with an empty list, and add the new one. as_of, further down in the same file, already does that first half.
```

```hints
nudge: file_rows shows the order: open the unit, read, decide, and hand over the tables at the end.
concept: with Unit(folder) as unit replaces take_lock, try and finally. Everything that can refuse stays inside, before the first unit.write. The change becomes a dictionary with the keys in CHANGE_FIELDS, since a Unit takes rows like those that store.read gives.
shape: Inside the with: check_value, rows, row and next_status as before. Then log is store.read("changes", folder) if the file exists, else []. Append dict(zip(CHANGE_FIELDS, [...])) to it, with row[field] as the old value. Set row[field] = value. Two unit.write calls. Delete record, and the imports that aren't used any more.
answer: In storage/history.py, delete the function record with its comment, and replace edit:
~~~python
# Correct one field of a transaction, with a reason, on a day. Everything the
# decision depends on is read inside the unit, while nobody else can write.
# The lifecycle decides whether the transaction may be edited at all (a
# reconciled one may not). The change and its record are saved together.
def edit(transaction_id, field, value, reason, changed_on, folder=store.FOLDER):
    if not reason.strip():
        raise ValueError("a correction needs a reason")
    with Unit(folder) as unit:
        check_value(field, value, folder)
        rows = store.read("transactions", folder)
        row = next((row for row in rows if row["id"] == transaction_id), None)
        if row is None:
            raise ValueError(f"there's no transaction {transaction_id}")
        next_status(Status(row["status"]), "edit")
        log = store.read("changes", folder) if os.path.exists(f"{folder}/changes.csv") else []
        log.append(dict(zip(CHANGE_FIELDS, [changed_on.isoformat(), transaction_id, field, row[field], value, reason])))
        row[field] = value
        unit.write("changes", CHANGE_FIELDS, log)
        unit.write("transactions", list(rows[0]), rows)
~~~
The imports at the top become:
~~~python
import datetime
import os
import re

from storage import store
from domain.lifecycle import Status, next_status
from storage.unit import Unit
~~~
In SPEC.md, the end of N2:
~~~
Met by storage/unit.py for corrections and sorted rows. Not yet met by importer.py, which appends in place.
~~~
Then git add storage SPEC.md and git commit -m "Save a correction and its record together, or not at all". The slip to look for is setting row[field] = value before the change is put together: then the log says that the old value was the new one.
```

```check
run "cd ledger; .venv/Scripts/python -m pytest -q" stdout="passed" without="failed" -- Every test should pass, those of the corrections unchanged.
run "cd ledger; .venv/Scripts/python -c \"import atexit, datetime, os, shutil, sys, tempfile; from storage import history, store; from storage.unit import recover; d = tempfile.mkdtemp() + '/data'; shutil.copytree('data', d); os.path.exists(d + '/changes.csv') and os.remove(d + '/changes.csv'); real, calls = os.replace, []; see = lambda: [next(r for r in store.read('transactions', d) if r['id'] == '8')['note'], [(c['old'], c['new']) for c in store.read('changes', d)]]; old = next(r for r in store.read('transactions', d) if r['id'] == '8')['note']; atexit.register(lambda: (setattr(os, 'replace', real), recover(d), print(see() == ['probe', [(old, 'probe')]]))); os.replace = lambda a, b: sys.exit() if calls else (calls.append(1), real(a, b)); history.edit('8', 'note', 'probe', 'a test', datetime.date(2026, 12, 1), d)\"" stdout="True" -- Stopped between its two tables, a correction should be finished by the next recover, with its record.
lacks ledger/storage/history.py "open(" -- history.py should leave the writing to Unit.
lacks ledger/storage/history.py "take_lock" -- history.py should leave the lock to Unit.
contains ledger/SPEC.md "Met by storage/unit.py" -- N2 in SPEC.md should say what meets it, and what doesn't yet.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../ledger'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); print('Unit(folder)' in git('show', 'HEAD:storage/history.py').stdout, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit history.py and SPEC.md, with nothing left over.
```

**What these checks establish, and what they don't.** They stop a change between its two tables, and look at what the next one makes of it. They don't pull a real plug. When the power fails, the operating system may not yet have put on the disk what your program thinks it has written. A real crash also leaves `data/.lock` behind, which has to be deleted by hand before anyone can write and recover. And until that happens, a report can read one new table and one old one. A database has an answer to all three, and that's a good part of why databases exist. You'll use one in stage 7.

```predict
question: An agent proposes to replace Unit by this: copy the whole data folder before each change, and copy it back if anything goes wrong. What would you ask?
explain: Ask who copies it back if the program itself was stopped. The code for "if anything goes wrong" runs only while the program does. Something has to be left on the disk that tells the next one what to do, and the copying back can be stopped too. Then ask how it tells a finished copy from half of one. In the end the proposal needs a marker as well, at one moment that counts. "Show me what's on the disk after a stop at each step" is the request that brings all of that out.
```

## What you can do now

- **A change counts from one moment.** Write everything new beside the old, make one marker, then put it in place. With the marker, finish. Without it, clear away.
- **Finishing and recovering are the same code**, so it's tried every day, and not only after an accident.
- **A repository hides where things are kept, a unit of work how many files a change touches, a service the steps behind one wish.** Ledger had two of the three before you knew their names.
- **Look at the data before you save it.** Six of eleven rows were in the books already, and no pattern would have told you.
- **Anti-patterns are names for costs:** what must be edited in nine places, what can be swapped without an error, what nobody asked for.
- **Ask every pattern for its problem.** No answer, no pattern. The second real case will show what actually varies.

**Next:** 03-05-01 takes the question one level up. Before there's any code: which part owns which data, who may change it, and what shouldn't depend on what?
