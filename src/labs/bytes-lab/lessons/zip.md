---
title: What does a ZIP file do?
makes: A ZIP file, written byte by byte, that your computer opens
minutes: 35
need: LZ77 replaces a repeated piece by "go back this far, copy this many". Huffman gives common values short codes. A header says how to read what follows.
---

A ZIP file does two jobs. It puts several files into one, and it makes them smaller. For the second it uses a method called **DEFLATE**, and that has two steps you may know:

1. **LZ77** goes through the data and replaces repeated pieces by pointers.
2. **Huffman** gives short codes to the letters, lengths and distances that are common now.

Each step finds what the other can't. LZ77 finds repeated words. Huffman finds common letters. And after step 1 there are lengths and distances, which are unevenly spread as well, so step 2 has more to work with.

```figure
name: Squeeze
caption: The same methods on different data. The middle line is the size as it is. Watch the last two rows, and the noise.
```

```ask
id: photo-zip
question: Why does zipping a folder of JPEG photos save almost nothing?
right: JPEG has already taken the patterns out, so what is left looks like noise
wrong: Photos are too big for ZIP => Size is no problem. A text of the same size would pack well.
wrong: ZIP only works on text => It works on any bytes that have a pattern. A drawing stored dot by dot packs very well.
hint: What does packing twice do?
why: The same goes for MP3, for films and for another ZIP. People still zip them, to get one file out of many.
```

```drill
ratio
```

## What is in the file

A ZIP is read **from the end**. That sounds odd, but it has a reason. The list of contents stands last, so files can be added without moving the ones that are there.

| Part | What it answers |
|---|---|
| Header | Here begins a file. Its name, its size, how it was packed, its check value |
| Data | The packed bytes |
| … | the same two again for each further file |
| List of contents | One entry for each file, with the place where its header starts |
| End | How many entries, and where the list begins |

```ask
id: show-list
question: A ZIP of 5 gigabytes with 10,000 files opens at once and shows all the names. How?
right: The program reads the end, jumps to the list, and doesn't touch the data
wrong: It unpacks everything very quickly => It doesn't unpack anything until you ask for a file.
wrong: The names are stored in the name of the ZIP => There is no room for 10,000 names there.
hint: What does the last part of the file say?
why: The end says where the list begins, and the list has the names and places. To open one file, only that one has to be unpacked.
```

Every file has a check value, a CRC, worked out from the **original** data. After unpacking, the program works it out again. If the two agree, everything came back.

```ask
id: bigger-zip
question: You zip a file of 10 random bytes. The packed data takes 12 bytes, and the header, list and end take 100 more for its name. How big is the ZIP?
answer: 112
hint: Add them.
why: 12 + 100 = 112, eleven times as big as the file. Like every format, a ZIP has a price that only pays off for enough data. In real life the program would store such a file as it is.
```

## Now in code

`deflate` does the packing. You build the file around it. The small part of a number goes first here.

```task
zip
```

Word, Excel and PowerPoint documents, phone apps and e-books are ZIP files too. Rename one to `.zip` and look inside.

**What to keep:** DEFLATE is LZ77 and then Huffman. ZIP adds names, places and checks. Data without a pattern doesn't get smaller, and data that has been packed has no pattern left.
