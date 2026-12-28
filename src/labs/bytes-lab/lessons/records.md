---
title: How do you put a list into a file?
makes: A small file format of your own, written and read back
minutes: 30
need: A file is a row of bytes. Text is stored as UTF-8, where a letter such as é takes two bytes.
---

In a program you have a list of players, each with a name and a score. In memory they are separate things, and Python knows where each one is.

A file is **one row of bytes**. It has no lists, no names and no gaps. To save the list you have to lay it flat, in such a way that a reader can build it up again. That is called **serialising**.

The scores are easy, two bytes for each. The trouble is the names, because they have different lengths. **How does the reader know where a name ends?**

```figure
name: Layout
caption: Three answers to the same question. Try a name with a comma in it, a long name, and a name with é.
```

```ask
id: separator
question: What is the weak point of putting a comma between the names?
right: The comma may be part of a name, and then the reader cuts in the wrong place
wrong: It takes too many bytes => It takes one byte for each name, just like a length does.
wrong: A comma can't be stored as a byte => It can. It is byte 44.
hint: Try "Lee, Jr".
why: A mark that separates must never appear in the data. Text files with commas (CSV) get around it by putting quotes around such a name, and then need a rule for quotes inside the name, and so on.
```

A **length in front** has no such trouble. The reader takes that many bytes without looking at them. PNG and WAV files are built from such pieces, and so is most of what travels through the internet.

```ask
id: zoe
question: The name Zoë is stored in UTF-8 with its length in front. What is that length?
answer: 4
hint: The length counts bytes, not letters. ë isn't in ASCII.
why: Z and o take one byte each and ë takes two. A reader that is told 3 would cut the ë in half and take its second byte for the start of the next field.
```

A **fixed size** has another strength. If each record takes 32 bytes, record 1,000 begins at byte 32,000. You can jump there without reading the 1,000 before it. Databases do that.

```drill
fieldstart
```

## A format people can read

Often you don't have to invent anything. **JSON** writes lists, names and numbers as text:

```python
json.dumps([("Ana", 42), ("Ben", 65535)])     # '[["Ana", 42], ["Ben", 65535]]'
```

You can read it, any language can load it, and it has rules for every special character. In exchange it is bigger, and slower to read. The score 65,535 takes five bytes as text, and two as a number.

```ask
id: json-when
question: A web page asks a server for ten names and scores. What would you use?
right: JSON. The size hardly matters, and every language can read it
wrong: A format of your own, because it is smaller => It saves about a hundred bytes, and everybody who uses it has to write a reader first.
wrong: A fixed size, to jump to the right record => For ten records there is no need to jump.
hint: What costs more here, a few bytes or somebody's time?
why: Your own format pays when there is a lot of data, such as millions of samples or dots, or when it has to be read very fast.
```

## Now in code

Go through the bytes with a place, `at`, that says where the next field begins. After each field, move it on.

```task
records
```

**What to keep:** laying data flat means that the reader has to find every border again. A mark between, a length in front, or a fixed size: each has its price. When in doubt, use the length in front.
