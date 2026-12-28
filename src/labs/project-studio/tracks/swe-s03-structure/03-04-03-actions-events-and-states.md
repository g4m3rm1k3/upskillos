---
title: "Actions, Events and States"
runtime: python
---

Ledger's window says "11 in the inbox, waiting for an account and a category". It has said so since you wrote it, and there's still no way to give them one. `SPEC.md` promises it as F4.

Sorting eleven rows by hand has a catch that adding numbers doesn't: people click the wrong thing. They'll want to take a step back, and then notice that it was right after all. And each click changes several things on the screen at once. This lesson is about both: **actions** you can undo, and parts of a program that must hear about a **change** without anyone forgetting to tell them.

You'll build the choosing, with undo and redo. Saving what was chosen has its own difficulty, and that's the next lesson. Until then, the window says in its title that nothing is saved.

**By the end you can:**

- Make an action into an object, and build undo and redo from two lists (A).
- Let any number of listeners follow a piece of data that knows none of them (A).
- Choose between undoing an action and going back to a copy (R).
- Say when a state deserves a class, and when a row in a table (R).

**You need:** 03-02-02 (Ledger's layers and its window), 03-04-01 (composite) and 02-07-02 (state tables). Commands run inside `ledger`. Where a command says `.venv/Scripts/python`, write `.venv/bin/python` on macOS and Linux.

## What must be remembered {#what-must-be-remembered}

Start with the smallest version of the problem. A row has a category, and somebody changes it:

```trace python Taking back a change
chosen = {}

def choose(number, category):
    chosen[number] = category

choose(4, "bills")
choose(4, "groceries")        # that's better... or was it?
print(chosen)

def choose_with_memory(number, category):
    before = chosen.get(number)
    chosen[number] = category
    return before

before = choose_with_memory(4, "rent")
print(chosen, "| before:", before)
chosen[4] = before
print(chosen)
> After the first two calls, can any program find out that row 4 was ever "bills"?
```

Once a value is overwritten, it's gone. To undo a change you need to know three things: **which** row, what it was **before**, and that this was the **latest** change.

First the data itself. Which layer? Deciding what a transaction was for has nothing to do with files or windows, so it's the domain. Create `domain/sorting.py`:

```python file=ledger/domain/sorting.py
# Sorting the inbox: which category each of its rows is to have. Only a
# plan, kept in memory: nothing here is saved. A row is known by its number,
# its place in rows, because two rows may be equal (two coffees in one day).
class Sorting:
    def __init__(self, rows):
        self.rows = tuple(rows)
        self._chosen = {}

    # The category chosen for a row, or None.
    def category(self, number):
        return self._chosen.get(number)

    # How many rows have no category yet.
    def left(self):
        return len(self.rows) - len(self._chosen)

    # Give a row a category. None takes its category away.
    def put(self, number, category):
        if category is None:
            self._chosen.pop(number, None)
        else:
            self._chosen[number] = category
```

```predict
question: The inbox has two rows "2026-11-07, COFFEE CORNER, -450". What would go wrong if Sorting used the row itself as the key, and not its number?
choice: Nothing: they're the same anyway
choice: Giving one of them a category would give it to both, and left would count wrong
answer: Giving one of them a category would give it to both, and left would count wrong
explain: Two equal rows are one key in a dictionary. They're two coffees all the same: the inbox is a multiset, as you found in 02-03-01. Their place in the list tells them apart.
```

Why may `put` take `None`? Because the way back from a first choice is "no category", and undo will need to say that.

```check
run "cd ledger; .venv/Scripts/python -c \"from domain.sorting import Sorting; s = Sorting('abc'); s.put(0, 'rent'); s.put(1, 'bills'); s.put(0, None); print(s.category(0), s.category(1), s.left())\"" stdout="None bills 2" -- Sorting should remember a category for each row, and forget it when given None.
```

## An action as an object {#an-action-as-an-object}

A function call happens and is over. You can't put it in a list, and you can't ask it to take itself back. An object can wait, be kept, and remember things. So make the action an object with two methods, `do` and `undo`:

```trace python One action, both ways
class Paint:
    def __init__(self, wall, colour):
        self.wall = wall
        self.colour = colour
    def do(self):
        self.before = self.wall["colour"]
        self.wall["colour"] = self.colour
    def undo(self):
        self.wall["colour"] = self.before

wall = {"colour": "white"}
first = Paint(wall, "red")
second = Paint(wall, "blue")
first.do()
second.do()
print(wall["colour"])
second.undo()
print(wall["colour"])
first.undo()
print(wall["colour"])
> Undo first before second. Which colour do you end up with, and why is that wrong?
```

This is the **Command** pattern: an action with everything it needs inside it, so that it can be done now, later, again, or backwards. Notice when `before` is read: in `do`, not when the object is made. Between the two, someone else may have painted.

Create `domain/commands.py`:

```python file=ledger/domain/commands.py
# Actions that can be taken back. A command is any object with do(), and
# undo(), which puts everything back to how it was just before do().


# Give one row of the inbox a category.
class Choose:
    def __init__(self, sorting, number, category):
        self._sorting = sorting
        self._number = number
        self._category = category

    def do(self):
        self._before = self._sorting.category(self._number)
        self._sorting.put(self._number, self._category)

    def undo(self):
        self._sorting.put(self._number, self._before)
```

`Choose` reads and writes only through `category` and `put`, so it needn't know how `Sorting` keeps its choices.

```predict
question: Someone moves the line that sets self._before into __init__. You make two commands for row 0, bills and eating out, do both, and undo the second. What category does the row have?
choice: bills
choice: none
answer: none
explain: Both commands were made while the row had no category, so both would remember "none". The second one must remember what the first left, and that exists only once the first is done.
```

```check
run "cd ledger; .venv/Scripts/python -c \"from domain.sorting import Sorting; from domain.commands import Choose; s = Sorting('abc'); c = Choose(s, 1, 'rent'); c.do(); print(s.category(1), end=' '); c.undo(); print(s.category(1))\"" stdout="rent None" -- A Choose should give the row its category, and take it back.
```

## A place for what was done {#a-place-for-what-was-done}

One command can take itself back. To know which was the *latest*, somebody has to keep them in order. Below `Choose`, `domain/commands.py` gets a class `Steps`. It has two lists, and most of its work is still missing:

```python file=ledger/domain/commands.py
# Actions that can be taken back. A command is any object with do(), and
# undo(), which puts everything back to how it was just before do().


# Give one row of the inbox a category.
class Choose:
    def __init__(self, sorting, number, category):
        self._sorting = sorting
        self._number = number
        self._category = category

    def do(self):
        self._before = self._sorting.category(self._number)
        self._sorting.put(self._number, self._category)

    def undo(self):
        self._sorting.put(self._number, self._before)


# The commands done so far, for taking back and doing again. The last item
# of each list is the next one to undo, or to redo.
class Steps:
    def __init__(self):
        self._done = []
        self._undone = []

    def do(self, command):
        command.do()
        self._done.append(command)

    def undo(self):
        pass

    def redo(self):
        pass

    def can_undo(self):
        return bool(self._done)

    def can_redo(self):
        return bool(self._undone)
```

```predict
question: What does Steps know about categories and inbox rows?
choice: Everything: it calls Choose
choice: Nothing: it only calls do and undo on whatever it's given
answer: Nothing: it only calls do and undo on whatever it's given
explain: So it will work unchanged for every action Ledger ever gets. A command hides what it does from whoever runs it. The price is one more class for each kind of action.
```

```check
run "cd ledger; .venv/Scripts/python -c \"from domain.sorting import Sorting; from domain.commands import Choose, Steps; s, steps = Sorting('abc'), Steps(); print(steps.can_undo(), end=' '); steps.do(Choose(s, 1, 'rent')); print(s.category(1), steps.can_undo(), steps.can_redo())\"" stdout="False rent True False" -- Steps should do a command, and know that there's now one to undo.
```

## What undo promises {#what-undo-promises}

Say it as tests before you write it. Create `tests/test_commands.py`:

```python file=ledger/tests/test_commands.py
from domain.commands import Choose, Steps
from domain.sorting import Sorting


# Row 0 was given bills, and then eating out.
def two_choices():
    sorting, steps = Sorting(["coffee", "market", "rent"]), Steps()
    for category in ("bills", "eating out"):
        steps.do(Choose(sorting, 0, category))
    return sorting, steps


def test_undo_goes_back_one_at_a_time_and_redo_forward_again():
    sorting, steps = two_choices()
    steps.undo()
    assert sorting.category(0) == "bills"
    steps.undo()
    assert sorting.category(0) is None
    steps.redo()
    assert sorting.category(0) == "bills"
    steps.redo()
    assert sorting.category(0) == "eating out"


def test_a_new_action_leaves_nothing_to_redo():
    sorting, steps = two_choices()
    steps.undo()
    steps.do(Choose(sorting, 0, "rent"))
    steps.redo()
    assert sorting.category(0) == "rent"
    assert not steps.can_redo()
```

```
.venv/Scripts/python -m pytest -q tests/test_commands.py
```

`1 failed, 1 passed`. The second passes because `undo` and `redo` do nothing at all, which happens to look right there.

```predict
question: The second test: you take back "eating out" and choose "rent". Why should redo not bring "eating out" back?
choice: It would overwrite the choice you just made, with one you had thrown away
choice: Because the lists would get too long
answer: It would overwrite the choice you just made, with one you had thrown away
explain: Redo means "do again what I just took back". Once you've gone another way, that no longer fits: its command remembers a situation that isn't there any more. Every editor you know forgets the undone steps at that moment.
```

```check
run "cd ledger; .venv/Scripts/python -m pytest -q tests/test_commands.py" exit=1 stdout="1 failed, 1 passed" -- One test should fail for now, because undo and redo do nothing.
```

## Your turn: undo and redo {#undo-and-redo}

Follow the two lists by hand. `B` is the command that chooses "bills", `E` the one that chooses "eating out", both for row 0:

| You do | Command called | `_done` | `_undone` | Row 0 |
|---|---|---|---|---|
| choose bills | `B.do()` | `[B]` | `[]` | bills |
| choose eating out | `E.do()` | `[B, E]` | `[]` | eating out |
| undo | `E.undo()` | `[B]` | `[E]` | bills |
| undo | `B.undo()` | `[]` | `[E, B]` | none |
| redo | `B.do()` | `[B]` | `[E]` | bills |
| choose rent, `R` | `R.do()` | `[B, R]` | **`[]`** | rent |

See which end of each list a command leaves and joins. Then look at the last row: something happens there that `Steps.do` doesn't do yet.

Write `undo` and `redo`, and complete `do`. A list's `pop()` takes away its last item and gives it to you; `clear()` empties it.

```hints
nudge: In every row but the last, one command moves. Say for undo where it comes from, what's called on it, and where it goes.
concept: Undo and redo are the same movement in opposite directions. The most recent command is always at the end of its list, so both take from the end and add at the end: each list is a stack, as in 01-05-02. And if a list is empty there's nothing to move.
shape: undo: if there's something in _done, pop it, call its undo, append it to _undone. redo: the same from _undone, with do, to _done. In do: after appending, clear _undone.
answer: The three methods in domain/commands.py:
~~~python
    # A new action starts a new future, so nothing is left to redo.
    def do(self, command):
        command.do()
        self._done.append(command)
        self._undone.clear()

    def undo(self):
        if self._done:
            command = self._done.pop()
            command.undo()
            self._undone.append(command)

    def redo(self):
        if self._undone:
            command = self._undone.pop()
            command.do()
            self._done.append(command)
~~~
Three slips to look for. pop(0) takes the oldest command, and undoing that one first gives the wrong colour, as with the wall. Calling self.do(command) in redo empties _undone, so only one step can ever be redone. And without the check for an empty list, pop raises IndexError on the first click on Undo.
```

```check
run "cd ledger; .venv/Scripts/python -m pytest -q tests/test_commands.py" stdout="2 passed" without="failed" -- Both tests of the commands should pass.
run "cd ledger; .venv/Scripts/python -c \"from domain.sorting import Sorting; from domain.commands import Steps; s, steps = Sorting('abc'), Steps(); steps.undo(); steps.redo(); print(s.left())\"" stdout="3" -- With nothing to undo or redo, nothing should happen.
```

## Who has to be told? {#who-has-to-be-told}

Now the screen. It will show the rows with their categories, and below them how many are left. Both must change on every choice, every undo and every redo. The obvious way is that whoever changes something also updates the screen:

```trace python Find the one who forgot
chosen = []
screen = {"rows": "", "left": ""}

def show_rows():
    screen["rows"] = ", ".join(chosen)

def show_left():
    screen["left"] = str(3 - len(chosen)) + " left"

def choose(category):
    chosen.append(category)
    show_rows()
    show_left()

def undo():
    chosen.pop()
    show_rows()

choose("rent")
choose("bills")
undo()
print(screen)
> Repair undo. Then suppose a third thing is added to the screen: how many functions have to know about it?
```

One row, and "1 left" of three. With 3 actions and 2 things on the screen there are 3 × 2 = 6 calls to remember, because every action needs one for every thing. A fourth action adds two more, and forgetting one gives no error.

Turn it round. The data is the only one who *always* knows that something changed. So let it do the telling, without knowing whom:

```trace python The data tells whoever asked to know
class Chosen:
    def __init__(self):
        self.items = []
        self.listeners = []
    def subscribe(self, listener):
        self.listeners.append(listener)
    def tell(self):
        for listener in self.listeners:
            listener()
    def add(self, item):
        self.items.append(item)
        self.tell()
    def pop(self):
        self.items.pop()
        self.tell()

chosen = Chosen()
chosen.subscribe(lambda: print("rows:", ", ".join(chosen.items)))
chosen.subscribe(lambda: print("left:", 3 - len(chosen.items)))
chosen.add("rent")
chosen.add("bills")
chosen.pop()
> Add a third listener that prints "saved: no". Which lines of the class did you have to change?
```

This is **Observer**: the one that changes keeps a list of functions to call, and anyone may put one in. Now there are 3 + 2 pieces and not 3 × 2 calls.

```predict
question: Sorting is in the domain, and the domain may not import the window. Sorting will call the window's functions. Does that break Ledger's layer rule?
choice: Yes: the domain now depends on ui
choice: No: it calls functions that were handed to it, and names nothing from ui
answer: No: it calls functions that were handed to it, and names nothing from ui
explain: The window knows Sorting, and subscribes. Sorting knows only "a list of functions". The call goes from the domain to the window, and the dependency goes the other way. It's the same trick as the port in 03-02-03.
```

## Sorting tells its listeners {#sorting-tells-its-listeners}

Give `Sorting` a list of listeners. Three things are new: the list, `subscribe`, and the loop at the end of `put`:

```python file=ledger/domain/sorting.py
# Sorting the inbox: which category each of its rows is to have. Only a
# plan, kept in memory: nothing here is saved. A row is known by its number,
# its place in rows, because two rows may be equal (two coffees in one day).
class Sorting:
    def __init__(self, rows):
        self.rows = tuple(rows)
        self._chosen = {}
        self._listeners = []

    # Have a function called, with no arguments, after every change. It may
    # look at this object, and mustn't change it.
    def subscribe(self, listener):
        self._listeners.append(listener)

    # The category chosen for a row, or None.
    def category(self, number):
        return self._chosen.get(number)

    # How many rows have no category yet.
    def left(self):
        return len(self.rows) - len(self._chosen)

    # Give a row a category. None takes its category away.
    def put(self, number, category):
        if category is None:
            self._chosen.pop(number, None)
        else:
            self._chosen[number] = category
        for listener in self._listeners:
            listener()
```

`Choose` and `Steps` don't change. Undo goes through `put` like everything else, so nobody can forget to tell about it.

**Break it.** The comment says that a listener mustn't change the object it listens to. Try it, all on one line:

```
.venv/Scripts/python -c "from domain.sorting import Sorting; s = Sorting('ab'); s.subscribe(lambda: s.put(1, 'rent')); s.put(0, 'bills')"
```

```predict
question: What happens?
choice: Both rows get a category
choice: It never comes to an end by itself, and Python stops it
answer: It never comes to an end by itself, and Python stops it
explain: put calls the listener, which calls put, which calls the listener. "RecursionError: maximum recursion depth exceeded". That's the cost of Observer: a call you can't see by reading put. When things happen and you don't know why, the list of listeners is where to look.
```

```check
run "cd ledger; .venv/Scripts/python -c \"from domain.sorting import Sorting; from domain.commands import Choose, Steps; s, steps, seen = Sorting('abc'), Steps(), []; s.subscribe(lambda: seen.append(s.left())); steps.do(Choose(s, 0, 'rent')); steps.do(Choose(s, 1, 'bills')); steps.undo(); steps.redo(); print(seen)\"" stdout="[2, 1, 2, 1]" -- A listener should hear of every change, an undo and a redo too, after it has happened.
run "cd ledger; .venv/Scripts/python -m pytest -q tests/test_commands.py" stdout="2 passed" without="failed" -- The commands should work as before.
```

## One row, as text {#one-row-as-text}

What the window says about a row is a plain function, like `summary` in 03-02-02, so it can be tried without a window. Create `ui/sort.py`:

```python file=ledger/ui/sort.py
"""Give each transaction in the inbox a category. Nothing is saved yet.
From the ledger folder: python -m ui.sort
"""

from domain.money import Money


# One row of the inbox as text, with the category chosen for it.
def line(sorting, number):
    row = sorting.rows[number]
    return f"{row.date}  {row.description:16}{Money(row.cents)!s:>9}  {sorting.category(number) or '-'}"
```

The numbers after the colons are widths. `:16` fills the description up to 16 characters, and `:>9` puts the amount at the right end of 9, so the columns line up. `!s` turns the amount into text first, since a width needs text.

Try it with the first row of your inbox:

```
.venv/Scripts/python -c "from domain.sorting import Sorting; from storage.importer import read_inbox; from ui.sort import line; print(line(Sorting(read_inbox()), 0))"
```

```
2026-10-16  COFFEE CORNER       -4.50  -
```

```check
run "cd ledger; .venv/Scripts/python -c \"import datetime; from domain.sorting import Sorting; from storage.bank import BankRow; from ui.sort import line; s = Sorting([BankRow(datetime.date(2026, 11, 7), 'MARKET', -6420)]); s.put(0, 'groceries'); print(line(s, 0).split())\"" stdout="['2026-11-07', 'MARKET', '-64.20', 'groceries']" -- line should give the date, the description, the amount and the category.
```

## A window that listens {#a-window-that-listens}

Now the window. It has a list, and one function that writes the rows into it. That function subscribes:

```python file=ledger/ui/sort.py
"""Give each transaction in the inbox a category. Nothing is saved yet.
From the ledger folder: python -m ui.sort
"""

import tkinter as tk

from domain.money import Money
from domain.sorting import Sorting
from storage import store
from storage.importer import read_inbox


# One row of the inbox as text, with the category chosen for it.
def line(sorting, number):
    row = sorting.rows[number]
    return f"{row.date}  {row.description:16}{Money(row.cents)!s:>9}  {sorting.category(number) or '-'}"


class SortWindow:
    def __init__(self, root, sorting, categories):
        self.sorting = sorting
        root.title("Sort the inbox (nothing is saved yet)")
        self.rows = tk.Listbox(root, font=("Courier", 11), width=54, height=12)
        self.rows.pack(padx=16, pady=16)
        sorting.subscribe(self.show_rows)
        self.show_rows()

    # Write every row again, and keep the picked one picked.
    def show_rows(self):
        picked = self.rows.curselection()
        self.rows.delete(0, "end")
        self.rows.insert("end", *[line(self.sorting, number) for number in range(len(self.sorting.rows))])
        for number in picked:
            self.rows.selection_set(number)


if __name__ == "__main__":
    root = tk.Tk()
    SortWindow(root, Sorting(read_inbox()), [row["name"] for row in store.read("categories")])
    root.mainloop()
```

A `Listbox` shows lines, one of which can be picked. `curselection()` gives the numbers of the picked ones. Run it:

```
.venv/Scripts/python -m ui.sort
```

Eleven rows, each with a `-` at the end, and nothing to press yet. Close the window.

```predict
question: show_rows is called once right after it subscribes. What would you see without that call?
choice: An empty list, until the first change
choice: The same
answer: An empty list, until the first change
explain: A listener hears about changes from now on, and nobody has changed anything yet. "Subscribe, then look once" belongs together wherever observers are used.
```

```check
run "cd ledger; .venv/Scripts/python -c \"import datetime, tkinter as tk; from domain.sorting import Sorting; from storage.bank import BankRow; from ui.sort import SortWindow; r = lambda d, n: BankRow(datetime.date(2026, 11, 7), d, n); s = Sorting([r('MARKET', -6420), r('RENT', -95000)]); root = tk.Tk(); w = SortWindow(root, s, ['rent']); s.put(1, 'rent'); root.update(); print(w.rows.get(0).split(), w.rows.get(1).split()[-1]); root.destroy()\"" stdout="['2026-11-07', 'MARKET', '-64.20', '-'] rent" -- When a row gets a category, the list should follow by itself.
```

## A second listener {#a-second-listener}

Below the list comes the number still to do. See how little it takes. At the end of `__init__`, after `self.show_rows()`, add:

```python
        self.left = tk.Label(root)
        self.left.pack()
        sorting.subscribe(self.show_left)
        self.show_left()
```

And below `show_rows`, the function itself:

```python
    def show_left(self):
        self.left.config(text=f"{self.sorting.left()} left to sort")
```

Run it again: `11 left to sort`.

```predict
question: Which of these did you have to change, so that the number is right after every choice, undo and redo?
choice: Sorting.put
choice: Choose and Steps
choice: None of them
answer: None of them
explain: That's 3 + 2 at work. The new part of the screen asked to be told, and nobody who changes the data had to hear of it.
```

```check
run "cd ledger; .venv/Scripts/python -c \"import datetime, tkinter as tk; from domain.sorting import Sorting; from storage.bank import BankRow; from ui.sort import SortWindow; r = lambda d, n: BankRow(datetime.date(2026, 11, 7), d, n); s = Sorting([r('MARKET', -6420), r('RENT', -95000)]); root = tk.Tk(); w = SortWindow(root, s, ['rent']); s.put(1, 'rent'); root.update(); print(w.rows.get(0).split(), w.rows.get(1).split()[-1], w.left.cget('text')); root.destroy()\"" stdout="['2026-11-07', 'MARKET', '-64.20', '-'] rent 1 left to sort" -- When a row gets a category, both the list and the number left should follow by themselves.
```

## The buttons, and one that conducts {#the-buttons}

Now something to press: a button for each category, and Undo and Redo. In `ui/sort.py`, add the import, below the one of `Money`'s line:

```python
from domain.commands import Choose, Steps
```

Put these lines at the end of `__init__`:

```python
        self.steps = Steps()
        buttons = tk.Frame(root)
        buttons.pack(padx=16, pady=16)
        for name in categories:
            tk.Button(buttons, text=name, command=lambda name=name: self.choose(name)).pack(side="left")
        self.undo = tk.Button(buttons, text="Undo", command=lambda: self.act(self.steps.undo))
        self.redo = tk.Button(buttons, text="Redo", command=lambda: self.act(self.steps.redo))
        self.undo.pack(side="left", padx=(16, 0))
        self.redo.pack(side="left")
        self.show_buttons()
```

And these methods below `show_left`:

```python
    # Do something to the steps, and then see what can be undone or redone.
    def act(self, action, *given):
        action(*given)
        self.show_buttons()

    # Give the picked row a category.
    def choose(self, category):
        for number in self.rows.curselection():
            self.act(self.steps.do, Choose(self.sorting, number, category))

    # Grey means that there's nothing to undo, or to redo.
    def show_buttons(self):
        self.undo.config(state="normal" if self.steps.can_undo() else "disabled")
        self.redo.config(state="normal" if self.steps.can_redo() else "disabled")
```

Run it. Pick a row, press a category, another category, Undo, Undo, Redo. Watch the number, and the two buttons as they turn grey and back.

```predict
question: Why does act call show_buttons, when Sorting could tell it like the others?
choice: Sorting tells its listeners in the middle of Steps.do, before the command is in the list
choice: Buttons can't be listeners
answer: Sorting tells its listeners in the middle of Steps.do, before the command is in the list
explain: Look at Steps.do: command.do() comes first, and it tells everyone. At that moment _done is still empty, so Undo would stay grey after your first click. The buttons follow Steps, not Sorting, and so they need their own moment.
```

The buttons know nothing of the list, and the list knows nothing of the buttons. All of them know only the window, and the window decides what follows from what. That's a **Mediator**, one in the middle. If each of `n` parts talked to all the others directly, there would be `n × (n − 1)` ways to go wrong. With one in the middle there are `n`. Its cost is that the one in the middle grows, and one day has to be split.

New modules belong in `MODULES.md`. Add these rows to its table, and commit:

```text
| domain/sorting.py | Which category each inbox row is to have, before it's saved |
| domain/commands.py | Actions that can be undone and redone |
| ui/sort.py | The window for sorting the inbox |
```

```
git add domain ui tests MODULES.md
git commit -m "Choose a category for each inbox row, with undo and redo"
```

```check
run "cd ledger; .venv/Scripts/python -c \"import datetime, tkinter as tk; from domain.sorting import Sorting; from storage.bank import BankRow; from ui.sort import SortWindow; s = Sorting([BankRow(datetime.date(2026, 11, n), d, -100) for n, d in ((1, 'RENT'), (2, 'MARKET'))]); root = tk.Tk(); w = SortWindow(root, s, ['rent', 'bills']); see = lambda: print(s.category(1), w.undo.cget('state'), w.redo.cget('state'), end=' | '); see(); w.rows.selection_set(1); w.choose('bills'); see(); w.choose('rent'); w.undo.invoke(); see(); w.undo.invoke(); see(); w.redo.invoke(); see(); root.destroy()\"" stdout="None disabled disabled | bills normal disabled | bills normal normal | None disabled normal | bills normal normal |" -- Choosing, Undo and Redo should change the picked row, and each button should be grey when it has nothing to do.
run "cd ledger; .venv/Scripts/python layers.py" stdout="0 problems" -- The layers should be clean, with the three new modules in MODULES.md.
run "cd ledger; .venv/Scripts/python -m pytest -q" stdout="passed" without="failed" -- Every test should pass.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../ledger'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print(all(f in files for f in ('domain/sorting.py', 'domain/commands.py', 'ui/sort.py', 'tests/test_commands.py')), git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit the three modules, the tests and MODULES.md, with nothing left over.
```

## Going back to a copy {#going-back-to-a-copy}

Blockfall has had undo since stage 1, and it has no commands. Before each lock it puts a copy of the board, the falling piece and the score in `#history`. Undo takes the last copy. Why not commands there?

```trace python Which row was it?
def clear_full(board):
    kept = [row for row in board if "." in row]
    return ["..."] * (len(board) - len(kept)) + kept

one = ["...", "###", "#.#"]
two = ["...", "#.#", "###"]
print(clear_full(one))
print(clear_full(two))
> The two boards are different, and what's left of them is the same. From the result alone, could you undo it?
```

Clearing rows throws information away. A command could undo it only if it kept the lost rows and their places, and by then it's easier to keep everything. A saved state that you can return to is a **Memento**. Its owner makes it and reads it, and whoever keeps it doesn't look inside.

| | Command | Memento |
|---|---|---|
| Keeps | what was done | what everything looked like |
| Undo is | your code, for every kind of action | the same for all: put it back |
| Size of one step | small | everything, unless parts can be shared |
| Can also | redo, log, repeat, name the step: "Undo bills" | go back to any point at once |

```predict
question: Sorting could keep a copy of _chosen before each choice. With eleven rows, would that be worse than commands?
choice: Yes, much slower
choice: Hardly: eleven entries are nothing, and there'd be no undo to write
answer: Hardly: eleven entries are nothing, and there'd be no undo to write
explain: It's a fair design, and shorter. Commands win when the data is large, when a step should have a name, or when actions must be repeated elsewhere. The final task needs one thing more from them: several actions as one step. A copy taken before the first of them would manage that too.
```

## A class for every state {#a-class-for-every-state}

One more pattern about what happens when. In 02-07-01 you wrote Blockfall's states as a table. The **State** pattern makes a class of each state, with a method for each event:

```trace python The same machine, twice
class Menu:
    def start(self): return Playing()
    def pause(self): return self

class Playing:
    def start(self): return self
    def pause(self): return Paused()

class Paused:
    def start(self): return self
    def pause(self): return Playing()

TABLE = {("Menu", "start"): "Playing", ("Playing", "pause"): "Paused", ("Paused", "pause"): "Playing"}

state, name = Menu(), "Menu"
for event in ["pause", "start", "pause", "start", "pause"]:
    state = getattr(state, event)()
    name = TABLE.get((name, event), name)
    print(event, "->", type(state).__name__, "|", name)
> Add an event "quit" that goes from Paused to Menu. How many places change in the classes, and how many in the table?
```

Both always agree. What differs is the amount of writing. Blockfall has 5 states and 6 events (start, move, pause, quit, lock, cleared). A class must have an answer to every event, or inherit one that says "ignored": 5 × 6 = 30 answers. The table has 10 rows, because it only lists what does happen.

```predict
question: When would you want the classes all the same?
choice: When there are more than ten states
choice: When each state does something quite different, and not only leads somewhere else
answer: When each state does something quite different, and not only leads somewhere else
explain: Think of a connection. While connecting it waits and retries, when open it sends, when closed it refuses. That's code, and code doesn't fit in a table cell. Blockfall's states only decide what's allowed and what comes next. For that a table is shorter, and you can print it, count it and check it.
```

## Your turn: all alike, in one step {#all-alike-in-one-step}

Three of the eleven rows say `MARKET`, and three `COFFEE CORNER`. Nobody wants to do the same thing three times. From now on, choosing a category gives it to **every row with the same description** as the picked one. And one Undo takes all of it back.

`Steps` undoes one command at a time, and it needn't change. In 03-04-01 you met a whole with the same interface as its parts. Write a command made of commands, in `domain/commands.py`:

`Together(commands)`

- `do()` does all of them, in order.
- `undo()` undoes all of them, so that everything is as it was before `do()`, *also when two of them change the same row*.
- `SortWindow.choose` uses it, so that one choice is one step.
- It has a test, and it's committed.

Do one case by hand first. Two commands for the same row, which has no category yet: `B` chooses bills, then `E` chooses eating out.

| | `B` remembers as before | `E` remembers as before | Row |
|---|---|---|---|
| after `do()` of both | none | bills | eating out |
| undo `B` first, then `E` | | | none, then **bills** |
| undo `E` first, then `B` | | | bills, then none |

```predict
question: In which order must Together undo its commands?
choice: The order in which they were done
choice: The opposite order
choice: It makes no difference
answer: The opposite order
explain: E's memory is of the moment after B. It only makes sense while B's change is still there. Like clothes: what went on last comes off first. For rows that are all different the order wouldn't show, which is why a test needs the same row twice.
```

```hints
nudge: Together looks like any other command from outside. Inside there are two loops, and they aren't quite the same.
concept: Keep the commands in a list. do calls do on each. undo goes through the list backwards, with reversed(). In the window, find the picked row's description, collect the numbers of all rows that have it, make one Choose for each, and give Steps a single Together.
shape: In choose: for each picked number (there's at most one), alike is the numbers n for which rows[n].description equals the picked row's description. Then self.act(self.steps.do, Together([Choose(self.sorting, n, category) for n in alike])). Import Together as well.
answer: At the end of domain/commands.py:
~~~python


# Several commands as one: done in order, and undone the other way round,
# because each remembers what the ones before it had left.
class Together:
    def __init__(self, commands):
        self._commands = list(commands)

    def do(self):
        for command in self._commands:
            command.do()

    def undo(self):
        for command in reversed(self._commands):
            command.undo()
~~~
In ui/sort.py, the import and choose:
~~~python
from domain.commands import Choose, Steps, Together
~~~
~~~python
    # Give a category to every row with the picked row's description, as one
    # step to undo.
    def choose(self, category):
        rows = self.sorting.rows
        for picked in self.rows.curselection():
            alike = [n for n in range(len(rows)) if rows[n].description == rows[picked].description]
            self.act(self.steps.do, Together([Choose(self.sorting, n, category) for n in alike]))
~~~
At the end of tests/test_commands.py, with Together added to the import at the top:
~~~python


def test_together_is_one_step_even_when_two_change_the_same_row():
    sorting, steps = Sorting(["coffee", "market", "rent"]), Steps()
    steps.do(Together([Choose(sorting, 0, "bills"), Choose(sorting, 0, "eating out"), Choose(sorting, 1, "groceries")]))
    assert sorting.left() == 1
    steps.undo()
    assert sorting.left() == 3
~~~
Then git add domain ui tests and git commit -m "Choose one category for all rows alike, as one step". Two slips to look for. Undoing in the order of doing passes every test with different rows. And calling self.steps.do once for each row works too, but then the user has to press Undo three times.
```

```check
run "cd ledger; .venv/Scripts/python -c \"from domain.sorting import Sorting; from domain.commands import Choose, Steps, Together; s, steps = Sorting('abc'), Steps(); s.put(1, 'rent'); see = lambda: print([s.category(n) for n in range(3)], end=' '); steps.do(Together([Choose(s, 0, 'bills'), Choose(s, 0, 'food'), Choose(s, 1, 'food')])); see(); steps.undo(); see(); steps.redo(); see(); print(steps.can_redo())\"" stdout="['food', 'food', None] [None, 'rent', None] ['food', 'food', None] False" -- A Together should do all its commands, undo them all in one step, and redo them, even when two change the same row.
run "cd ledger; .venv/Scripts/python -c \"import datetime, tkinter as tk; from domain.sorting import Sorting; from storage.bank import BankRow; from ui.sort import SortWindow; s = Sorting([BankRow(datetime.date(2026, 11, n + 1), d, -100 - n) for n, d in enumerate(['MARKET', 'RENT', 'MARKET', 'PIZZA', 'MARKET'])]); root = tk.Tk(); w = SortWindow(root, s, ['rent']); w.rows.selection_set(2); w.choose('groceries'); print([n for n in range(5) if s.category(n)], s.left(), end=' '); w.undo.invoke(); print(s.left(), w.undo.cget('state')); root.destroy()\"" stdout="[0, 2, 4] 2 5 disabled" -- Choosing for one MARKET row should sort all three, and one Undo should take all three back.
run "cd ledger; .venv/Scripts/python -c \"import pathlib; print('Together(' in pathlib.Path('tests/test_commands.py').read_text(encoding='utf-8') or any('Together(' in f.read_text(encoding='utf-8') for f in pathlib.Path('tests').glob('*.py')))\"" stdout="True" -- Write a test that makes a Together.
run "cd ledger; .venv/Scripts/python -m pytest -q" stdout="passed" without="failed" -- Every test should pass.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../ledger'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); print('class Together' in git('show', 'HEAD:domain/commands.py').stdout, 'Together(' in git('show', 'HEAD:ui/sort.py').stdout, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True True" -- Commit Together, its test and the window, with nothing left over.
```

**What these checks establish, and what they don't.** They press the window's buttons and read what it shows, so a forgotten update would be caught here, unlike in 03-02-02. They try two commands on the same row. They can't say whether "all alike" is what Sam and Alex want: one of those market bills may have been a birthday present. There's no way yet to choose for a single row, and that's a question for them, not for a test. And everything is lost when the window closes.

## The five, by their problem {#the-five-by-their-problem}

| Your problem | Pattern | You've seen it in | Leave it when |
|---|---|---|---|
| An action must be undone, repeated, or done later | Command | `Choose`, `Together` | it's done once, now, for good: call a function |
| Go back to how it was, whatever happened | Memento | Blockfall's undo | the state is large, and each step changes little |
| Several must follow a change, and come and go | Observer | `subscribe` | there's one follower, who can simply be called |
| Parts of a screen depend on each other | Mediator | `SortWindow` | two parts, one direction |
| A thing behaves differently in each state | State | a connection | states only lead to other states: use a table |

**What else, and why not.** Many tools have observers built in. The browser's `addEventListener` is one, and so is the `command=` of a tkinter button. A button is even both: an observer's list of one, and a command. You could also draw the whole window again after every action, whatever it was. With eleven rows nobody would notice, and it can't forget anything. React and Blockfall's `draw` work on that idea, and when you get to choose, it's often the simplest one that's right.

```predict
question: An agent added "Clear all categories" to the window. It empties sorting._chosen directly, and then calls show_rows and show_left. It looks right. What would you ask for?
explain: Two things are bypassed. Undo doesn't know about it, so pressing Undo afterwards takes back an older step on data that has changed under it. And the next listener someone adds won't hear about it. Ask for "a command, done through Steps, which changes Sorting only with put". It can be checked, too: after Clear all, one Undo must bring back every category. The underscore in _chosen was the warning. A Together of one Choose(…, None) for each row does the job without a new class.
```

## What you can do now

- **An action as an object can be kept, undone and repeated.** It carries what it needs, and remembers what it replaced at the moment it's done.
- **Undo and redo are two stacks.** A command moves from the end of one to the end of the other, and a new action empties the second.
- **Several commands as one are undone in reverse**, since each remembers what the earlier ones left.
- **Let the data tell its listeners.** Actions times followers become actions plus followers, and nobody can forget. The price is calls you can't see where they start.
- **Keep a copy when an action throws information away.** Keep a command when steps are small, or need a name.
- **A state gets a class when it does something of its own.** When it only decides what comes next, it's a row in a table.

**Next:** 03-04-04 saves what you've chosen. It has to change two files, either both or neither, and that has a name as well.
