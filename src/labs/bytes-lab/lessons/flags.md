---
title: How can one byte hold eight yes-or-no answers?
makes: A set of settings packed into one number
minutes: 20
need: A byte has eight bits, each on or off. From the right they are worth 1, 2, 4, 8 and so on.
---

A phone has to remember whether Wi-Fi is on, Bluetooth, sound, dark mode. Each is one yes or no, so each needs one bit. Eight of them fit in one byte.

Here the bits are not a number split into worths. **Each bit is an answer to its own question.** A bit used like that is called a **flag**. What the questions are is an agreement, and programs write it down by giving every flag a name:

```python
WIFI      = 0b1000
BLUETOOTH = 0b0100
SOUND     = 0b0010
DARK      = 0b0001
```

(`0b` tells Python that the number is written in bits.) Settings of `1010` say: Wi-Fi yes, Bluetooth no, sound yes, dark mode no. Python will show you that as 10, but there is no "ten" of anything here. It is only a short way to write the row.

```ask
id: read-thirteen
question: The settings are 13, which is 1101. Which one is off?
right: Sound
wrong: Bluetooth => Bluetooth is the bit worth 4. 13 is 8 + 4 + 1, so it is on.
wrong: Dark mode => That is the rightmost bit, worth 1, and it is on.
hint: 13 = 8 + 4 + 1. Which worth is missing?
why: The bit worth 2 is off, and in this agreement it answers "is the sound on?"
```

## Changing one and leaving the rest

You can't write to a single bit. A program has to change the whole byte in such a way that only one place becomes different. For that it uses a second number, a **mask**, and an operator that works one place at a time:

| Operator | A place in the result is 1 when |
|---|---|
| `a \| b` (or) | at least one of the two is 1 |
| `a & b` (and) | both are 1 |
| `a ^ b` (exclusive or, **XOR**) | the two are different |

Now look at each one from the mask's side. What does a 0 in the mask do, and what does a 1 do?

- `|` with 0 leaves the bit alone. With 1 the result is always 1. So `|` **switches on**.
- `&` with 1 leaves the bit alone. With 0 the result is always 0. So `&` **switches off**.
- `^` with 0 leaves the bit alone. With 1 the result is the opposite. So `^` **flips**.

Every one of them has a value that changes nothing. You put that value everywhere except at the flag you mean.

```figure
name: Flags
caption: Choose a flag and what to do with it. Tick the boxes to change the settings.
```

```ask
id: which-off
question: Which mask switches off SOUND, 0010, and leaves the other three alone?
answer: 13
hint: You need & with a 0 at SOUND and a 1 everywhere else. What number is that row?
why: `1101` is 13. It is every bit on except SOUND: 15 − 2. In a whole byte it would be 255 − 2.
```

```ask
id: flip-twice
question: A program does settings ^ 6, and then ^ 6 again on the result. What has changed?
right: Nothing
wrong: The bits worth 4 and 2 are now on => They are after one ^ only if they were off. The second ^ turns them over again.
wrong: The bits worth 4 and 2 are now off => It depends on what they were at the start, and they end the same way.
hint: What happens when you turn a coin over twice?
why: Each ^ turns the same two bits over, so the second undoes the first. The simplest way to scramble a message is built on this.
```

```drill
flagops
```

## Asking

To ask whether Wi-Fi is on, keep only that place: `settings & WIFI`. The answer isn't 1 or `True`. It is the flag's own worth, 8, or 0. So compare it with 0: `(settings & WIFI) != 0`.

```ask
id: equals-wifi
question: Somebody writes settings == WIFI to find out whether Wi-Fi is on. When does that go wrong?
right: When Wi-Fi is on and something else is on too
wrong: When Wi-Fi is off => Then the settings can't be 1000, so the answer False is correct.
wrong: Never, it asks the same thing => Try 1010: Wi-Fi is on, but 1010 is not 1000.
hint: What number are the settings when Wi-Fi and sound are both on?
why: == compares all the bits. The mask is there to look at one and ignore the rest.
```

You'll meet flags all over the place. File permissions on Linux are three of them: read 4, write 2, run 1. So the 6 in "chmod 644" means 4 + 2: read and write.

## Now in code

You may see `~flag` for "every bit except this one". In Python it prints a negative number: a Python number has no fixed width, so all the endless places to its left are flipped as well. `255 - flag` stays inside the byte and is easier to follow.

```task
settings
```

**What to keep:** in a byte of flags each bit answers its own question, and the byte's number means nothing by itself. `|` switches on, `&` with everything else switches off, `^` flips, and `&` with the flag asks.
