---
title: How do bytes become text again, and why does it go wrong?
makes: A UTF-8 decoder, and a repair for garbled text
minutes: 25
need: In UTF-8 the front of each byte is a label, and the rest is a slot. The last slot is what is left over, and the slot before it counts groups of 64.
---

You are the program now. A file arrives, and all it holds is this:

`99  97  102  195  169`

Read it from the left.

1. **99** is below 128, so its label is `0`: a whole character. Line 99 of the list is `c`.
2. **97** is `a`, and **102** is `f`, in the same way.
3. **195** is `110` `00011`. The label says a character of two bytes starts here, so take the next byte as well. The slot holds 3.
4. **169** is `10` `101001`. The label says it continues, which is what you expected. The slot holds 41.
5. Join the slots: 3 × 64 + 41 = **233**. Line 233 of the list is `é`.

café. You did what every browser and editor does: look at the label, take it off, join the slots, look up the number.

```ask
id: remove-label
question: The byte 206 starts a character of two bytes. What is in its slot?
answer: 14
hint: The label 110 is worth 192 when you read the whole byte as a number.
why: 206 − 192 = 14. If the next slot holds 35, the character is number 14 × 64 + 35 = 931, which is Σ. A clock would call those two slots 14:35.
```

```drill
unpacktwo
```

## The wrong agreement

Older files often use another rule, **Latin-1**: every byte is one character, and its number is the byte. There are no labels. What happens when the writer uses one rule and the reader another?

```figure
name: Garble
props: {"text": "café", "written": "utf-8", "read": "latin-1"}
caption: The row of bytes is what's in the file. Changing how it is read changes nothing in it.
```

You've probably seen `cafÃ©` on a web page or in an email. Now you can say exactly what happened: the two bytes of é, 195 and 169, were read one at a time. Line 195 is `Ã` and line 169 is `©`.

```ask
id: other-way
question: Now the other way round. A Latin-1 file holds 99, 97, 102, 233 for café, and a program reads it as UTF-8. What happens at 233?
right: 233 is 11101001. Its label promises two more bytes, and there are none, so the reader reports an error or shows �
wrong: It shows é, because é is number 233 => The number is right, but a UTF-8 reader doesn't take a byte above 127 as a number. It reads the label first.
wrong: It shows Ã© => That happens when UTF-8 bytes are read as Latin-1. Here it's the other way round.
hint: Write 233 in bits and look at the front.
why: 1110 says "three bytes". The promise is broken, so the reader knows the file isn't UTF-8. Labels let a reader notice a mistake. Latin-1 has none, so it never notices.
```

## Damage

One more thing the labels are good for. Suppose the byte 195 gets lost on the way, and the reader receives `169  33`. In many systems one lost byte would shift everything after it, and the rest of the text would be rubbish.

```ask
id: lost-byte
question: The reader meets 169 with no start before it, and then 33. What can it do?
right: See from the label 10 that 169 can't be a start, skip it, and carry on correctly at 33
wrong: Nothing; the rest of the file is lost => The next byte has the label 0, so it is certainly the start of a character.
wrong: Join 169 and 33 into one character => 33 starts with 0, so it is a whole character and not a continuation.
hint: What does each of the two labels say?
why: Only one character is damaged. Any reader can find its place again at the next byte that doesn't start with 10.
```

## Now in code

Four pieces of Python you can use here:

- `chr(233)` looks up a number in the list of characters and gives `"é"`. `ord("é")` goes the other way and gives 233.
- `data[1:3]` is a piece of a list: it starts at place 1 and stops **before** place 3, so you get places 1 and 2. Places are counted from 0.
- `for later in data[1:3]:` goes through that piece, one byte at a time.
- `[ord(character) for character in text]` makes a list by doing one thing to each item. It is a short way to write a loop that appends to a list.

```task
decode
```

```task
repair
```

**What to keep:** the file holds only bytes. The agreement about how to read them has to come from somewhere else. Garbled text usually isn't damaged at all: the bytes are fine, and the reader used the wrong rule.
