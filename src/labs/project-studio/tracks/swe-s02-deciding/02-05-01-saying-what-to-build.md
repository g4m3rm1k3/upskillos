---
title: "Saying What to Build: Requirements, Constraints and Non-Goals"
runtime: python
---

Ask an AI agent to "add budgets to Ledger" and it will add budgets. It will also decide, without telling you, what a budget is (a monthly limit? a yearly plan? a goal?), where it's stored, what happens when one is passed, whether there's a login screen to protect it, and what to call things in the code. Every gap in a request is filled, by a person or an agent, with the most plausible guess, and the guesses are reasonable, consistent with each other, and not what you meant. That's why "it doesn't listen" so often turns out to mean "I didn't say": not the words of the request, but the dozens of decisions underneath it. A **specification** says those decisions out loud, before anything is built, in a form someone can check the result against. This lesson writes the first half of Ledger's: what it must do, how well, within which limits, on which assumptions, and what it will *not* do; and it builds a small tool that keeps the spec's vocabulary and the code's in agreement.

**By the end you can:**

- Tell a requirement from an implementation, and write requirements that say what, not how.
- Write functional and non-functional requirements (performance, security, reliability, usability, maintainability, cost) with a way to check each.
- Record constraints, assumptions and non-goals, and say why each matters to the builder.
- Define a domain vocabulary, and check that code and documents use it.
- Write a spec for both of its readers: people and AI agents.

**You need:** 02-01-02 (`DECISION.md`, the seven questions), 02-02-03 and 02-04-02 (Ledger's data and importer). Commands run inside `ledger`.

## What, not how

A **requirement** says what the software must do or be, in terms its users would recognise. An **implementation** is one way of doing it.

```predict
question: Which of these is a requirement rather than an implementation? (a) "Store transactions in SQLite." (b) "A month's report appears within one second with ten years of data." (c) "Use a dictionary keyed by category."
choice: (a)
choice: (b)
choice: (c)
answer: (b)
explain: (b) says what the user gets, and can be checked without looking at the code. (a) and (c) are ways of building it: they might be good choices, but if they're written as requirements they forbid better ones, and they leave the real need unsaid. A spec full of implementation tells the builder what to type and not what you want, so when something it didn't foresee comes up, the builder has nothing to reason from.
```

Requirements come in two kinds. **Functional** requirements say what the software does: "import a statement", "show a month's spending by category". **Non-functional** requirements say how well: how fast (**performance**), how safe (**security** and privacy), how dependable (**reliability**), how easy (**usability**), how easy to change (**maintainability**), and how much it costs to run (**cost**). Non-functional requirements are the ones people forget to say, and the ones that decide the architecture: "within a second with ten years of data" and "within a second with ten million users" are different systems (02-10-01).

The test of a requirement is whether you could check it. "Ledger must be fast" can't be checked, so it can't be met or failed; a builder will decide what fast means, and you'll find out afterwards. "A month's report within 1 second with 7,200 transactions" can be timed. Every requirement in Ledger's spec gets a way to check it, now or in 02-05-02.

## How many programs fit? {#how-many-programs-fit}

"Add budgets" leaves open what a budget is. And how long it runs, and what happens when it's passed. Each open question has a few sensible answers, and every combination of answers is a different program, all of them "budgets":

```trace python Every program that fits the request
from itertools import product

choices = {
    "a budget is": ["a limit", "a plan", "a savings goal"],
    "it runs for": ["a month", "a year"],
    "it is set for": ["each category", "each person", "everything"],
    "when passed": ["mark it", "warn", "refuse"],
}
programs = list(product(*choices.values()))
print(len(programs), "programs fit 'add budgets'")

said = ["a limit", "a month", "each category", "mark it"]
for number, answer in enumerate(said, start=1):
    programs = [p for p in programs if answer in p]
    print("after", number, "sentences:", len(programs))
> Which one sentence would remove the most programs, if you could say only one?
> A fifth question with 4 answers is left open. How many programs fit then?
```

The numbers multiply: 3 × 2 × 3 × 3 = 54. The builder picks one of the 54, and has to, because code can't be undecided. If all of them seem equally natural, the chance that it's yours is 1 in 54, however well it's built.

That's also why a few sentences do so much. Each one *divides* what's left. You needn't say everything. You need to say the things on which the sensible answers differ.

```predict
question: A request leaves 10 yes-or-no decisions open. How many different programs fit it?
answer: 1024
explain: 2 multiplied by itself 10 times. Ten small gaps is an ordinary request. "It didn't build what I meant" is what you should expect from it, and not bad luck.
```

## Words that mean one thing

Before requirements, words. Ledger's files already say "transaction", "row", "entry" and "spending" for overlapping things. A reader meeting "expense" in one file and "transaction" in another can't know whether they're the same thing, and an agent asked to "add notes to expenses" may well create a second kind of record. A **domain vocabulary** (also called a glossary, or a *ubiquitous language* when the code uses it too, 02-08-01) fixes one word for each thing, says what it means, and lists the words not to use. Start `SPEC.md` with it:

```markdown file=ledger/SPEC.md
# Ledger: specification

### Purpose

Ledger keeps a household's record of money spent, so that the people in it can see where their money goes each month, for years. DECISION.md records why it's a desktop app.

### Vocabulary

| Term | Meaning | Not |
|---|---|---|
| transaction | One amount of money spent or received, on one date, from one account | expense, payment, entry, purchase |
| account | Where money is spent from, such as a card or a bank account, held by one person | wallet, fund |
| category | What a transaction was for, chosen from Ledger's list: rent, groceries | label, bucket |
| statement | A bank's file of the transactions on one account over a period | bank file, download |
| inbox | Imported transactions not yet given an account and a category | staging |
| cents | Amounts, always as whole numbers of cents | pennies |
```

The `Not` column is the useful part: each avoided word is one a person or an agent would naturally reach for. Some care goes into it. "Card" isn't on the list, although Sam's account is a card: a card is a *kind* of account, and "Sam's card" is an account's name. A word is avoided only if it means the same thing as the term. Save it.

```check
run "cd ledger; .venv/Scripts/python -c \"import pathlib; t = pathlib.Path('SPEC.md').read_text(encoding='utf-8'); print('### Vocabulary' in t, '| transaction |' in t)\"" stdout="True True" -- SPEC.md should start with a Purpose and a Vocabulary table that defines transaction.
```

## Reading the table {#reading-the-table}

A vocabulary that nobody checks drifts. So write a program that does. It should read the words from `SPEC.md` itself, so that the spec stays the one place where they're defined (02-02-03's source of truth). Create `vocab.py`:

```python file=ledger/vocab.py
import pathlib
import re
import sys

# Find the words SPEC.md's vocabulary says not to use, in the spec and in
# Ledger's code. One word for one thing: a reader, or an agent, who meets two
# words for the same thing in two files can't know they're the same, and will
# often build both.
SPEC = pathlib.Path("SPEC.md")


# The vocabulary table's "Not" column, as {avoided word: term to use}.
def avoided_words(spec_text):
    section = spec_text.split("### Vocabulary")[1].split("\n### ")[0]
    words = {}
    for line in section.splitlines():
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if len(cells) == 3 and cells[0] not in ("Term", "") and not cells[0].startswith("-"):
            for word in cells[2].split(","):
                if word.strip():
                    words[word.strip().lower()] = cells[0]
    return words
```

A line of the table, split at `|`, gives three cells. The heading and the line of dashes are left out. Every word in the third cell points to its term:

```
.venv/bin/python -c "import vocab; print(vocab.avoided_words(vocab.SPEC.read_text(encoding='utf-8'))['purchase'])"
```

(On Windows, `.venv/Scripts/python`.) It prints `transaction`.

## Finding the words {#finding-the-words}

Now look for those words in the files. Add to the end:

```python edit=ledger/vocab.py mode=append


# Each use of an avoided word, or its plural: (file, line number, word, term).
# Lines of SPEC.md's vocabulary table are skipped: they name the words on
# purpose.
def uses(words, files):
    forms = {}
    for word, term in words.items():
        plurals = [word, word + "s", word + "es"]
        if word.endswith("y"):
            plurals.append(word[:-1] + "ies")
        forms.update({form: term for form in plurals})
    alternatives = "|".join(re.escape(form) for form in sorted(forms, key=len, reverse=True))
    pattern = re.compile(r"\b(" + alternatives + r")\b", re.IGNORECASE)
    found = []
    for path in files:
        in_table = False
        for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
            if line.startswith("### "):
                in_table = path == SPEC and line == "### Vocabulary"
            if in_table:
                continue
            for match in pattern.finditer(line):
                found.append((path, number, match.group(0), forms[match.group(0).lower()]))
    return found
```

One regular expression (01-06-03) is built from every avoided word and its plurals: `entry` needs `entries` as well as `entrys`. Two details in it look like decoration, the `\b` and the sorting. See what each is for:

```trace python Whole words, longest first
import re

line = "Refund: the bank file shows two funds"

print("plain:        ", re.findall("fund|bank|bank file|funds", line))
print("whole words:  ", re.findall(r"\b(?:fund|bank|bank file|funds)\b", line))
print("longest first:", re.findall(r"\b(?:bank file|funds|fund|bank)\b", line))
> In the first line, where does "fund" come from? There are two places.
> "funds" is found whole in the second line although "fund" is tried first. Why, and why isn't "bank file"?
```

`\b` is the border between a letter and something that isn't one, so `Refund` no longer counts. At each place, the alternatives are tried from left to right and *the first that fits wins*. `fund` doesn't fit before an `s`, because there's no border there, so `funds` gets its turn. But `bank` does fit before a space, and `bank file` is never tried. Longest first settles it.

```predict
question: The avoided words are pay and pay slip, in that order, with \b on both sides. What is found in "a pay slip"?
choice: pay
choice: pay slip
choice: both
answer: pay
explain: pay fits, there's a border after it, and the search goes on behind it, where " slip" has nothing for us. With pay slip first, the whole expression is found. A list of alternatives is a list of priorities.
```

## Checking the words

What's left is to say which files, and to report. Add the end:

```python edit=ledger/vocab.py mode=append


if __name__ == "__main__":
    words = avoided_words(SPEC.read_text(encoding="utf-8"))
    files = [SPEC, *sorted(pathlib.Path(".").glob("*.py")), *sorted(pathlib.Path("tests").glob("*.py"))]
    found = uses(words, files)
    for path, number, word, term in found:
        print(f"{path}:{number}: {word!r}: SPEC.md's word is {term!r}")
    print(f"{len(found)} avoided words in {len(files)} files")
    sys.exit(1 if found else 0)
```

It scans `SPEC.md` and every Python file, and skips the vocabulary table, which names the words on purpose. It exits 1 if anything is found, so it can run before commits like a test. Save it, and run it:

```
.venv/bin/python vocab.py
```

```
estimate.py:10: 'entries': SPEC.md's word is 'transaction'
1 avoided words in 16 files
```

One real case, in code written in 02-01-02: `estimate.py`'s comment says `about two entries a day`. Read the evidence: it's small, and it's exactly the kind of drift that accumulates, one natural word at a time, until a codebase has four names for one thing. Fix it: in `estimate.py`, change `entries` to `transactions`, and run `vocab.py` again: `0 avoided words in 16 files`.

**Break it**, by making the rule too strict. In the `Not` column of `account`, add a word that seems a fair choice: `wallet, fund, source`. Run `vocab.py`.

```predict
question: What do the lines it now prints show?
choice: importer.py uses the wrong word for an account
choice: The new rule is wrong: source means something else there
answer: The new rule is wrong: source means something else there
explain: In importer.py, source is the name of the file being read. It has nothing to do with accounts, so there's nothing to mend in it. A checker's false alarms tell you about the rule, and not only about the code. This one is real: the first version of this table had the word in it.
```

Take `source` out again.

```check
run "cd ledger; .venv/Scripts/python vocab.py" stdout="0 avoided words in 16 files" -- With estimate.py's comment fixed, vocab.py should find no avoided words.
run "cd ledger; .venv/Scripts/python -c \"import os, shutil, subprocess, sys, tempfile; d = tempfile.mkdtemp(); [shutil.copy(n, d) for n in ['vocab.py', 'SPEC.md']]; open(os.path.join(d, 'x.py'), 'w').write('# one payment a day' + chr(10)); r = subprocess.run([sys.executable, 'vocab.py'], cwd=d, capture_output=True, text=True); print(r.returncode, 'x.py:1' in r.stdout)\"" stdout="1 True" -- vocab.py should find an avoided word in a Python file, with its line, and exit 1.
```

## What, and how well {#what-and-how-well}

Now the requirements, both kinds. Replace `SPEC.md` with:

```markdown file=ledger/SPEC.md
# Ledger: specification

### Purpose

Ledger keeps a household's record of money spent, so that the people in it can see where their money goes each month, for years. DECISION.md records why it's a desktop app.

### Vocabulary

| Term | Meaning | Not |
|---|---|---|
| transaction | One amount of money spent or received, on one date, from one account | expense, payment, entry, purchase |
| account | Where money is spent from, such as a card or a bank account, held by one person | wallet, fund |
| category | What a transaction was for, chosen from Ledger's list: rent, groceries | label, bucket |
| statement | A bank's file of the transactions on one account over a period | bank file, download |
| inbox | Imported transactions not yet given an account and a category | staging |
| cents | Amounts, always as whole numbers of cents | pennies |

### Functional requirements

- F1. Record a transaction: its date, account, category, amount in cents, and an optional note.
- F2. Import a statement into the inbox, rejecting each row that can't be read, with its line and the reason.
- F3. Importing a statement twice, or two statements that overlap, adds each transaction once.
- F4. Move a transaction from the inbox into Ledger's transactions by giving it an account and a category.
- F5. Show a month's spending by category, largest first, and the month's total.
- F6. Correct a transaction, keeping the value it had before.
- F7. Back up the data, and prove each backup by restoring it.

### Non-functional requirements

- N1. Performance: a month's report appears within 1 second with ten years of transactions (7,200; timing.py measures about 0.05 s).
- N2. Reliability: stopping the program in the middle of a change leaves the data as it was before the change or after it, never half done. Not yet met: importer.py appends in place.
- N3. Privacy: the data never leaves the computer, except in backups the people make themselves. Ledger uses no network.
- N4. Usability: someone who has never used Ledger can record a transaction in under a minute, without help. Measured by asking someone to try.
- N5. Maintainability: every rule in this spec has a test, and every test passes before each commit.
- N6. Cost: nothing to pay for: no services, no subscriptions.
```

Each **functional requirement** has a number, so a test, a commit message or a question can point at it ("F3 fails when…"). It says what, not how: F2 says that rows are rejected with a reason, not how `bank.py` parses. Each **non-functional requirement** has a measure: N1 a time and a size, N4 a time and a way to measure it. N2 is honest that it isn't met yet. A spec says what's required, and the gap between it and the code is the work to do.

```predict
question: Somebody wants to add: "F8. Keep a dictionary of the totals, so that the report is quick." What should become of it?
choice: Accept it as F8
choice: Move it to the non-functional requirements
choice: Leave it out: N1 says what's wanted already
answer: Leave it out: N1 says what's wanted already
explain: The dictionary is a way to be quick, and quick is N1, with a number. Written as a requirement, it would have to be built even if the report takes 0.05 seconds without it, which it does.
```

## Where a number comes from {#where-a-number-comes-from}

"Within 1 second with 7,200 transactions" has two numbers. Neither was taken from the air. 7,200 is ten years at 60 a month (02-01-02). One second is about as long as a person waits without wondering whether something is wrong. The third number, 0.05, was measured, and it tells you how much room there is:

```trace python How far does it reach?
measured_rows, measured = 7200, 0.05          # timing.py, 02-02-03
limit = 1.0

per_row = measured / measured_rows
for rows in (7_200, 36_000, 144_000, 720_000):
    seconds = rows * per_row
    print(rows, "transactions:", round(seconds, 2), "s", "ok" if seconds <= limit else "too slow")

reach = round(limit / per_row)
print("the limit is reached at", reach, "transactions, after", round(reach / (60 * 12)), "years")
> A family of ten makes 300 transactions a month. After how many years do they reach the limit?
> What did we take for granted by multiplying? When would twice the rows take more than twice the time?
```

The simple design reaches twenty times further than anyone will go. So the requirement also says something to a builder who loves speed: *there's nothing to do here.* A number does that in both directions. It tells you when you haven't done enough, and when to stop.

```predict
question: A requirement says: "Reports appear instantly." Why is it worse than having none?
choice: It can't be met on old computers
choice: Two people can each believe it's met or not met, and both are right
choice: It's an implementation
answer: Two people can each believe it's met or not met, and both are right
explain: It looks like an agreement, and nothing has been agreed. With no requirement at all, at least everybody knows that the question is open.
```

## Requirements

Now what the builder may *not* decide: limits, beliefs, and what won't be built. Replace `SPEC.md` with:

```markdown file=ledger/SPEC.md
# Ledger: specification

### Purpose

Ledger keeps a household's record of money spent, so that the people in it can see where their money goes each month, for years. DECISION.md records why it's a desktop app.

### Vocabulary

| Term | Meaning | Not |
|---|---|---|
| transaction | One amount of money spent or received, on one date, from one account | expense, payment, entry, purchase |
| account | Where money is spent from, such as a card or a bank account, held by one person | wallet, fund |
| category | What a transaction was for, chosen from Ledger's list: rent, groceries | label, bucket |
| statement | A bank's file of the transactions on one account over a period | bank file, download |
| inbox | Imported transactions not yet given an account and a category | staging |
| cents | Amounts, always as whole numbers of cents | pennies |

### Functional requirements

- F1. Record a transaction: its date, account, category, amount in cents, and an optional note.
- F2. Import a statement into the inbox, rejecting each row that can't be read, with its line and the reason.
- F3. Importing a statement twice, or two statements that overlap, adds each transaction once.
- F4. Move a transaction from the inbox into Ledger's transactions by giving it an account and a category.
- F5. Show a month's spending by category, largest first, and the month's total.
- F6. Correct a transaction, keeping the value it had before.
- F7. Back up the data, and prove each backup by restoring it.

### Non-functional requirements

- N1. Performance: a month's report appears within 1 second with ten years of transactions (7,200; timing.py measures about 0.05 s).
- N2. Reliability: stopping the program in the middle of a change leaves the data as it was before the change or after it, never half done. Not yet met: importer.py appends in place.
- N3. Privacy: the data never leaves the computer, except in backups the people make themselves. Ledger uses no network.
- N4. Usability: someone who has never used Ledger can record a transaction in under a minute, without help. Measured by asking someone to try.
- N5. Maintainability: every rule in this spec has a test, and every test passes before each commit.
- N6. Cost: nothing to pay for: no services, no subscriptions.

### Constraints

- C1. Technical: Python 3.11 or later, its standard library only (pytest for the tests), and tkinter for windows.
- C2. Runs without a network, on Windows, macOS and Linux.
- C3. Time: built in small steps by people learning, each step small enough for one evening.
- C4. Skills: looked after by people who know Python, not web development.
- C5. Legacy: the data Ledger already holds (data/*.csv) and the statement format bank.py reads keep working.

### Assumptions

- A1. One person uses Ledger at a time, on one computer.
- A2. One currency.
- A3. Statements arrive as CSV files with the columns date, description and amount (bank.py).
- A4. Fewer than 100 transactions a month.
- A5. Every amount is a whole number of cents.

### Non-goals

- Ledger does not connect to banks.
- Ledger has no user names or passwords.
- Ledger does not run on phones or in a browser.
- Ledger does no taxes, investments or forecasts.
- Ledger does not convert between currencies.

### For whoever builds from this

This spec is for people and for AI agents. Where it doesn't say, ask; don't assume. A change that would cross a non-goal, a constraint or an assumption needs a new decision record first. Use the vocabulary's words in code, tests and messages; vocab.py finds the others.
```

**Constraints** are limits the builder can't choose to ignore: technical (C1, C2), time (C3), skills (C4), what exists already (C5). **Assumptions** are things believed true and not checked. Written down, each can be questioned, and each says where the design would have to change: if A1 stops being true, `DATA.md`'s lock isn't enough. **Non-goals** say what Ledger will not do, which is the most effective section for an agent. Without "Ledger does not connect to banks", a request like "make importing easier" invites a bank connection, with credentials, and every security problem that brings. The last section speaks to the builder directly, with the instruction agents need most: where the spec doesn't say, ask.

Run `vocab.py` once more (the new sections use the vocabulary's words), and commit:

```
.venv/bin/python vocab.py
git add SPEC.md vocab.py estimate.py
git commit -m "Start Ledger's specification, with a vocabulary that's checked"
```

```check
run "cd ledger; .venv/Scripts/python -c \"import pathlib; t = pathlib.Path('SPEC.md').read_text(encoding='utf-8'); print(all(h in t for h in ['### Functional requirements', '### Non-functional requirements', '### Constraints', '### Assumptions', '### Non-goals']))\"" stdout="True" -- SPEC.md should have sections for functional and non-functional requirements, constraints, assumptions and non-goals.
run "cd ledger; .venv/Scripts/python vocab.py" stdout="0 avoided words in 16 files" -- The whole spec should use the vocabulary's words.
run "cd ledger; .venv/Scripts/python -c \"import subprocess; git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); print('### Non-goals' in git('show', 'HEAD:SPEC.md').stdout, git('cat-file', '-e', 'HEAD:vocab.py').returncode == 0, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True True" -- Commit SPEC.md, vocab.py and estimate.py.
```

## Two readers

A spec has always had two audiences inside it: the people who want the software, who must recognise their needs in it, and the people who build it, who must be able to act on it. Now the builder is often an AI agent, and an agent reads differently from a person in ways that matter (01-11-02):

- **It doesn't ask unless told to.** A person meeting "show the month's spending" might ask "which month: calendar or statement period?"; an agent picks one. Hence the last section, and hence numbered requirements it can cite when it does ask.
- **It weighs what's near and specific over what's far and general.** A non-goal in a document it wasn't given doesn't exist for it. Give it the spec, or the relevant part, with the task (01-12-01).
- **It fills gaps with the most common answer.** For "a budgeting app", the most common answer has accounts and logins and a server. Non-goals and assumptions are what replace the common answer with yours.
- **It takes words at face value.** If the spec says "transaction" and the code says "entry", it may treat them as different things. The vocabulary, checked by `vocab.py`, closes that gap.

None of this is specific to agents: a new teammate, or you in a year, reads the same way. A spec written for an agent is a spec written clearly.

```predict
question: Which part of Ledger's spec most reduces the chance that "make the import easier" leads an agent to add a connection to the bank's servers?
choice: The vocabulary
choice: The non-goals
choice: N1, the performance requirement
answer: The non-goals
explain: "Ledger does not connect to banks" directly forbids the most common way to make importing easier, and the last section tells the builder that crossing a non-goal needs a decision first. Without it, a bank connection is a perfectly reasonable reading of the request. Non-goals are short to write and remove whole branches of plausible work.
```

**What else, and why not.** You could skip the spec and steer the builder step by step: it works for small changes you can review at once, and fails as soon as the work outgrows one sitting, because the decisions live only in a conversation that ends. You could write user stories ("as a householder, I want…") without the rest: they capture who and why well, but say nothing about constraints, non-goals or how well, which is where most surprises come from. You could write a long formal requirements document: thorough, and rarely read or kept current. A short spec in the repository, numbered and checked where it can be, is cheap enough to keep true.

## Your turn: vague requests, made checkable

Here are five requests the household might make. Write `REQUESTS.md` in `ledger`, with one section for each, using these headings exactly:

- `### Make it fast`
- `### Make it secure`
- `### Let us use it from our phones`
- `### Make it easy to use`
- `### Add budgets`

In each, a `Becomes:` line: the request rewritten as one or more requirements a builder could check, pointing at the spec's numbers where they already say it (N1…), or, where the request crosses the spec, the non-goal or decision it needs. Then a `Check:` line: how you'd tell the result meets it. Where the request is ambiguous, say what you'd ask. Commit `REQUESTS.md`.

```hints
nudge: For each request, ask "what would I look at to say yes, that's done?" If you can't answer, the request isn't a requirement yet. If the answer is in SPEC.md already, point at it; if the request contradicts SPEC.md, it's not a requirement but a decision.
concept: "Fast" needs a number, a size of data and a moment (the report? the window opening?). "Secure" needs a threat: what are we protecting from whom? (No network, no stored bank passwords.) "From our phones" crosses a non-goal, so it needs a decision record first. "Easy" needs a measure involving real people. "Budgets" is ambiguous, so it starts with a question, then a requirement with an example.
shape: # Requests, made checkable, then five ### sections, each with a Becomes: line (requirements with numbers, or "a non-goal … needs a decision record") and a Check: line (what you'd time, try or look for).
answer: REQUESTS.md:
~~~markdown
# Requests, made checkable

### Make it fast

Becomes: N1 already says it: a month's report within 1 second with ten years of transactions. Add: Ledger's window opens within 2 seconds on the computer it runs on.
Check: time the report with 7,200 transactions (timing.py), and time the window opening from a click, three times each.

### Make it secure

Becomes: N3 (no network; data leaves the computer only in backups the people make), plus: backups are written only where the person chooses, and Ledger never stores bank passwords, because it never connects to a bank.
Check: run Ledger with the network turned off and confirm everything works; search the code for any network module (socket, urllib, http).

### Let us use it from our phones

Becomes: a non-goal ("Ledger does not run on phones"), so this request needs a new decision record before any code, because it crosses DECISION.md's revisit trigger "someone needs to add entries away from the computer".
Check: the decision record exists and says what was chosen and why, before any change is made.

### Make it easy to use

Becomes: N4: someone who has never used Ledger can record a transaction in under a minute, without help; and every error message says what was wrong and what to do.
Check: ask two people who haven't seen it to record a transaction, and time them; read every error message aloud to someone and ask what they'd do.

### Add budgets

Becomes: a question first: is a budget a monthly limit per category, warned about when passed? If so: F8. For each category, a monthly limit in cents can be set, and the month's report marks each category whose spending is over its limit.
Check: with groceries limited to 20000 cents and 22930 spent, the report marks groceries as over; with no limit set, nothing is marked.
~~~
Then git add REQUESTS.md and git commit -m "Turn five vague requests into checkable requirements". The tempting slips: "Make it fast" becoming "use a faster database" (an implementation, not a requirement), and "from our phones" becoming a requirement, when SPEC.md says it's a non-goal and DECISION.md lists it as a reason to revisit the whole decision.
```

```check
file ledger/REQUESTS.md -- Write REQUESTS.md in ledger.
run "cd ledger; .venv/Scripts/python -c \"import pathlib; t = pathlib.Path('REQUESTS.md').read_text(encoding='utf-8'); names = ['Make it fast', 'Make it secure', 'Let us use it from our phones', 'Make it easy to use', 'Add budgets']; parts = {p.splitlines()[0].strip(): p for p in t.split('### ')[1:]}; print([n for n in names if n not in parts or 'Becomes:' not in parts[n] or 'Check:' not in parts[n]] or 'all five')\"" stdout="all five" -- Each of the five requests should have its section, with a Becomes: line and a Check: line.
run "cd ledger; .venv/Scripts/python -c \"import pathlib, re; t = pathlib.Path('REQUESTS.md').read_text(encoding='utf-8'); fast = t.split('### Make it fast')[1].split('###')[0]; phones = t.split('### Let us use it from our phones')[1].split('###')[0].lower(); print(bool(re.search(r'[0-9]', fast)), 'non-goal' in phones or 'decision' in phones)\"" stdout="True True" -- Make it fast should get a number, and the phones request should be recognised as crossing a non-goal (or needing a decision).
run "cd ledger; .venv/Scripts/python -c \"import subprocess; git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); print(git('cat-file', '-e', 'HEAD:REQUESTS.md').returncode == 0, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit REQUESTS.md.
```

**What these checks establish, and what they don't.** They check that the spec has its sections, that the vocabulary is defined once and used everywhere `vocab.py` looks, that `vocab.py` really finds an avoided word, and that each vague request was given a checkable form with a number where one was needed and the non-goal recognised. They can't check that the requirements are the right ones: that the household really wants F6, or that N4's minute is the right minute. That's checked by showing the spec to the people it's for and asking "is this what you meant?", which is cheaper by far than showing them the finished software.

## What you can do now

- A **requirement** says what, in the users' terms, and can be **checked**; an **implementation** is one way to meet it, and doesn't belong in the requirement.
- **Functional** requirements say what it does; **non-functional** ones say how well (performance, security, reliability, usability, maintainability, cost), each with a measure.
- **Constraints** are limits the builder can't ignore; **assumptions** are beliefs, written down so they can be questioned; **non-goals** say what won't be built, and remove whole branches of plausible wrong work.
- A **vocabulary** fixes one word per thing and lists the words to avoid; check it, because it drifts.
- A spec has two readers, **people and agents**. Agents don't ask, fill gaps with the common answer, and take words literally, so number the requirements, state the non-goals, and tell them to ask.

**Next:** 02-05-02 writes the second half: examples as specification. Given/when/then acceptance criteria for Ledger's requirements, edge cases, a definition of done, and a pre-mortem; and Blockfall's scoring rules, written as examples before any scoring code exists.
