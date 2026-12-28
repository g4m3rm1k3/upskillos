# Bits and Bytes lab: plan

Status: **the pilot is built, 2026-12-28** (`src/labs/bytes-lab/`): Bits (five lessons) and Text (four). The owner tries it before the next part is written.

## What it is for (owner, 2026-12-28)

The Software Engineering course touches encoding and moves on, and the owner had to ask elsewhere, more than once, what each piece stood for. This lab is where that depth lives: how data is stored, sent and changed, and how it represents things, kept to bits and bytes. A learner can take one part or go from beginning to end. Software Engineering links to it and doesn't grow.

So every lesson keeps to these rules:

- Say what a bit, slot, label or table stands for, and which need it answers, before using it.
- Stand alone: the lesson states what you need to know in a line, and its code needs no earlier lesson's code.
- By hand first (figure, questions, fresh practice until three in a row are right), then Python.
- Overlap with From Codes Up and Software Engineering is fine.

**To add a lesson:** write `lessons/<id>.md` (the blocks are described in `parseLesson.js`), its code in `tasks.js` and its practice in `drills.js`, list it in `curriculum.js`, then run `npx vitest run src/labs/bytes-lab`.

## The idea

One topic, taught to mastery in Python: how everything becomes bytes, and how bytes become something again. Bits have no meaning on their own; the meaning comes from the rule used to read them.

It started from a long tutorial, "Bits, Bytes and Computational Thinking with Python", which crosses nine topics quickly. The lab goes deep into one of them.

| Part | What the learner builds |
|---|---|
| 1. Bits (built) | Converters to bits and hex, a number split into slots, a clock time packed into eleven bits |
| 2. Text (built) | A UTF-8 encoder and decoder; how garbled text happens, and a repair |
| 3. Numbers below zero, and decimals | Overflow, two's complement; a float taken apart bit by bit; why 0.1 + 0.2 is not 0.3 |
| 4. Pictures and sound | Image and WAV files written byte by byte, to download and open |
| 5. File formats | A parser for real files, then a format of their own |
| 6. Damage and packets | Checksums, CRC, codes that repair a flipped bit, framing messages in a stream |
| 7. Compression | Run-length, Huffman and LZ77, joined into one compressor |
| 8. Secrecy | XOR, why it breaks, and cracking a message |
| Project | An archive tool made from the learner's own code: pack, compress, detect damage, restore exactly, and score it against zip |

## Decisions so far

- **Frontend only.** Pyodide runs the Python. Browsers have no raw sockets, so the network is simulated: it loses, splits and reorders data on demand. Real sockets could be a desktop extra.
- **Each lesson:** work the idea by hand, predict, write the code (a plain Run beside a Check with hidden cases), then repair a broken version or decode a mystery file.
- **One look-up page**, "What does this bit stand for?", takes any character or bytes apart. Later parts add their own readings to it, and open the learner's files there.
- **Parts 1 and 2 are the pilot.** The owner tries them before the rest is built.

## What other labs already teach

- **Settled 2026-12-28.** Gates, the processor, searching, sorting and SVD can stay out: From Codes Up (1.3, 1.4, 2.8, 5.2, 5.3) and the Linear Algebra Lab teach them well. Read in full; see item 11 of [learning-improvements.md](learning-improvements.md).
- **Part 1 is already taught, twice.** From Codes Up 1.6, 1.7 and 2.7 (JavaScript) and Software Engineering 1.3.1 to 1.3.3 (Python) cover binary, hex, wrapping, negative numbers and flags. Software Engineering 1.1.1 also teaches how UTF-8 packs é into two bytes, most of part 3. That was first read as a reason to skip it. The owner's answer: those lessons are what left the questions open, so this lab teaches it again, slower and all the way down.
- **What a search of the labs and courses found little or nothing on:** writing image and sound files byte by byte, run-length and LZ77, CRC (one lesson, on the zip format), XOR secrecy and cracking it. Huffman is taught as an algorithm but not as a program that shrinks a real file. Decimals have several short lessons.
