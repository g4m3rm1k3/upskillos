---
title: List, dictionary, set or stack?
makes: A letter counter and a bracket checker
minutes: 25
need: Lists and loops. The other three are explained here.
---

You have a drawer full of receipts. If they lie in the order you got them, "what did I buy last?" takes a second, and "what did I pay to the dentist?" takes an evening. Sorted by shop, it is the other way round.

It's the same with data. **How you keep it decides which questions are quick to answer.** So don't ask "what is my data?" first, but "what will I ask it?"

| Kept in | It is good at | In Python |
|---|---|---|
| **List** | the order: what is at place 3? | `["Ana", "Ben"]` |
| **Dictionary** | finding something by its name | `{"Ana": 31, "Ben": 25}` |
| **Set** | "have I seen this before?" | `{"Ana", "Ben"}` |
| **Stack** | "what did I begin last?" | a list, used only at its end |

```figure
name: Holder
caption: Two jobs. First count letters with a dictionary, then check brackets with a stack. Change the text and go through it.
```

## The dictionary counts

To find `"Ana"` in a list, Python has to look at one name after the other. In a dictionary it works out from the name itself where to look, and goes straight there. That takes the same time for ten names and for ten million.

That makes it perfect for counting. Each thing you count is a name, and its value is the count so far.

```python
counts[c] = counts.get(c, 0) + 1
```

`counts.get(c, 0)` means: the count for `c`, or 0 if it isn't there yet.

```ask
id: kinds-in-word
question: You count the letters of "banana" in a dictionary. How many entries does it have at the end?
answer: 3
hint: One entry for each different letter.
why: b, a and n. Their counts are 1, 3 and 2, and together they make the 6 letters.
```

Counting letters like this is the first step of making a file smaller, and of breaking a secret message. You'll meet both in this lab.

## The stack remembers what is open

Is `f(a[1], (b))` written correctly? It isn't enough to count the brackets. `)(` has one of each and is wrong. What matters: **the one that was opened last has to be closed first**.

That is a pile of plates. You put a plate on top, and the one you take off is the last one you put there.

```ask
id: crossed
question: In `([)]` every bracket has a partner. What does the pile show?
right: When the ) comes, [ is on top. That is the wrong partner
wrong: Everything is fine, because at the end nothing is left => It doesn't get that far. At the third character the top doesn't fit.
wrong: The pile is empty when ) comes => Two brackets are open at that moment.
hint: Put ( and [ on the pile. What is on top now?
why: The bracket opened last is `[`, so it must be closed first. The program that reads your Python checks brackets in this way, and your browser checks the parts of a web page like this.
```

```drill
onpile
```

## Choosing

```ask
id: seen-before
question: A program reads a million addresses and should report each one that comes a second time. What do you keep?
right: A set of the addresses seen so far
wrong: A list of the addresses seen so far => It works, but for each new address Python has to go through the whole list. That is up to a million looks, a million times.
wrong: A stack => It only shows the last one. You need to ask about any of them.
hint: What is the one question you ask, a million times?
why: The only question is "have I seen this?", and a set answers it at once. It is a dictionary that keeps only the names.
```

## Now in code

```task
holders
```

**What to keep:** choose by the question. Place in an order: a list. Look up by name, or count: a dictionary. Seen before: a set. What is still open: a stack.
