---
title: What is this file?
makes: A program that recognises files and reads the size of a picture from them
minutes: 25
need: A file is a row of bytes, often written in hex. A big number takes several bytes, with the big or the small part first.
---

You find a file called `backup` on an old disk. No ending, no note. What is it?

The name of a file is only a label that somebody stuck on it. `.png` doesn't make a file a picture. If you rename `song.wav` to `song.png`, not one byte inside it changes. **What a file is stands in the file**, usually in its first bytes.

Those first bytes are called the **signature**. The makers of each format chose a few that are unlikely to occur by accident.

```figure
name: Mystery
caption: Six files without names. The first 24 bytes are shown in hex, and on the right as characters where there is one. Decide what each one is.
```

A view like this is called a **hex dump**. It is how people look into files they don't know. The right-hand column is worth reading first: `PNG`, `RIFF` and `PK` jump out at you.

```ask
id: exe-as-photo
question: Somebody sends you "holiday.jpg". Its first two bytes are the letters MZ, the signature of a Windows program. What is it?
right: A program with a misleading name
wrong: A photo, because the name says so => The name can be typed by anyone. The bytes are what the computer works with.
wrong: A damaged photo => A damaged JPEG usually still begins with FF D8. The letters MZ aren't an accident.
hint: Which of the two is easier to change, the name or the contents?
why: This is an old trick to get people to start something harmful. A careful program looks at the bytes, not at the name.
```

## Text has no signature

A plain text file has only its letters. A program that opens it has to guess: are nearly all the bytes printable characters or line ends? Do the bytes above 127 follow the rules of UTF-8? Usually the guess is good. Sometimes it is wrong, and é becomes Ã©.

```ask
id: guess-text
question: The first bytes of a file are 48 49 50 10 in decimal. Which is the best answer?
right: Probably text: the characters 0, 1, 2 and a line end. But it can't be proved
wrong: Certainly text, because all of them are ASCII => They could also be the first four samples of a sound. Any bytes can be numbers.
wrong: Certainly numbers, because digits are numbers => The character "0" is byte 48. As numbers they would be 48, 49, 50 and 10, not 0, 1 and 2.
hint: Bytes have no meaning of their own. Which rule fits well here?
why: A signature is a promise by the writer. Without one there is only what looks likely.
```

## Going on to read it

Once you know the kind, you know where to look. The format's description, which is public for all of these, says what stands at which byte. In a PNG the width begins at byte 16. In a GIF it stands at byte 6, in two bytes, and with the small part first.

```drill
headerfield
```

## Now in code

```task
mystery
```

With a real file you'd write `open("backup", "rb").read(32)`. The `b` stands for bytes: give me what is there, and don't try to read it as text.

**What to keep:** the first bytes say what a file is, and its name only says what somebody called it. The signature leads to the format, and the format says what stands where.
