---
title: What is in an image file besides the picture?
makes: A PNG file, built byte by byte, that every program can open
minutes: 30
need: A colour picture is rows of dots with three bytes each. A big number is stored in several bytes, and the byte on its left counts groups of 256.
---

You have a grid of dots, three bytes each. Write those bytes into a file, send it to a friend, and they can't open it. The file doesn't say what it is, how wide the picture is, or whether all of it arrived.

An image format is an agreement about **where those answers stand**. PNG is one of the most used, and simple enough to write yourself. Here is a complete PNG file. Every byte in it answers a question.

```figure
name: PngFile
caption: Click any field and ask what it is for. Change the size and see which bytes change with it.
```

## The signature: what is this file?

Every PNG starts with the same eight bytes: 137, 80, 78, 71, 13, 10, 26, 10. A program looks at them before anything else. The file's name doesn't matter. You can rename a PNG to `holiday.txt`, and an image program will still recognise it.

## Chunks: where does each part end?

After that the file is made of pieces called **chunks**. All of them have the same four parts:

| Part | Bytes | The question it answers |
|---|---|---|
| Length | 4 | How many bytes of data follow the name? |
| Name | 4 | What kind of chunk is this? |
| Data | as many as the length says | |
| Check | 4 | Did the name and the data arrive undamaged? |

```ask
id: why-length
question: Why does the length stand in front of the data?
right: So that the reader knows where the chunk ends, even if it doesn't know this kind of chunk
wrong: So that the file is easier for people to read => Hardly anyone reads these bytes. A program has to find its way.
wrong: Because the data has to be made longer to fit => Nothing is filled up. The length says how much there is.
hint: Bytes come without gaps. How would a reader find the start of the next chunk?
why: A reader that meets a name it doesn't know skips that many bytes and carries on. This is how new kinds of chunks could be added years later without breaking old programs.
```

The smallest PNG has three chunks:

- **IHDR**, the header: width in four bytes, height in four bytes, then five bytes for the kind of picture. In our case those are 8 (bits for each light), 2 (red, green and blue), and three zeros.
- **IDAT**, the dots.
- **IEND**, the end. It has no data. A reader that never meets it knows that the file was cut short.

```ask
id: header-length
question: What is the length stored in front of IHDR?
answer: 13
hint: Width, height, and five more bytes. Only the data is counted.
why: 4 + 4 + 5 = 13. The name, the check and the length itself aren't counted.
```

Numbers take four bytes, **the big part first**. A width of 640 is 2 × 256 + 128, so its four bytes are 0, 0, 2, 128.

```drill
fourbytes
```

## The dots

The rows go into IDAT one after the other, from the top. In front of every row stands one extra byte. It says how that row was prepared to make it pack better, and 0 means "not at all, these are the dots". We'll use 0. What the other values do comes later in the lab, in the part on making data smaller.

```ask
id: raw-size
question: A picture is 3 dots wide and 2 high. How many bytes are its rows, together with the extra byte in front of each?
answer: 20
hint: One row is 1 byte and then 3 dots of 3 bytes.
why: A row is 1 + 9 = 10 bytes, and there are two of them.
```

Then all of it is packed with a method called **zlib**, the same one that ZIP files use. For now Python does it for you, with `zlib.compress`.

## The check value

The last four bytes of a chunk are worked out from its name and its data. It is a kind of fingerprint, called a **CRC**. The reader works it out again and compares.

```ask
id: flipped-bit
question: One bit in the dots is damaged on the way. What does a careful reader do?
right: It sees that the check value doesn't match, and reports a damaged file
wrong: It repairs the dot => The check says that something is wrong. It doesn't say where.
wrong: It shows the picture with one wrong dot and says nothing => Without the check it would. That is what the check is there to prevent.
hint: What happens when the fingerprint is worked out again?
why: Any change in the data changes the fingerprint. How it is worked out, and how a message can even repair itself, is in the part on sending bytes.
```

## Now in code

Python has a type for a row of bytes, `bytes`:

- `bytes([137, 80])` makes one from a list of numbers.
- `b"IHDR"` is the four bytes of those letters. `b""` is no bytes at all.
- `+` joins two of them, and `len` counts.
- `(640).to_bytes(4, "big")` gives the four bytes of a number, the big part first.

```task
png
```

You've written a file that every browser, phone and image program in the world can open. Download it and look.

**What to keep:** a file format answers questions in a fixed order: what is this, how big is it, where does each part end, is it undamaged. The dots are only one of the parts.
