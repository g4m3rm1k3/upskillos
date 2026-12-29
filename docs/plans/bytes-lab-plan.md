# Bits and Bytes lab: plan

Status: **being built part by part, 2026-12-28** (`src/labs/bytes-lab/`). The table says which parts are built. The owner asked for the whole plan (again on 2026-12-28, after Pictures), so carry on part by part.

## What it is for (owner, 2026-12-28)

The Software Engineering course touches encoding and moves on, and the owner had to ask elsewhere, more than once, what each piece stood for. This lab is where that depth lives: how data is stored, sent and changed, and how it represents things, kept to bits and bytes. A learner can take one part or go from beginning to end. Software Engineering links to it and doesn't grow.

So every lesson keeps to these rules:

- Say what a bit, slot, label or table stands for, and which need it answers, before using it.
- Stand alone: the lesson states what you need to know in a line, and its code needs no earlier lesson's code.
- By hand first (figure, questions, fresh practice until three in a row are right), then Python.
- Overlap with From Codes Up and Software Engineering is fine.

**To add a lesson:** write `lessons/<id>.md` (the blocks are described in `parseLesson.js`), its code in `tasks.js`, its practice in `drills.js` (or the part's own `…Tasks.js` and `…Drills.js`). Every numeric answer needs a line in `answers.test.js`. A task whose function returns a picture, a sound (`play(...)`) or a file is shown it on Run (`views.js`). Then list it in `curriculum.js`, then run `npx vitest run src/labs/bytes-lab`.

## The idea

One topic, taught to mastery in Python: how everything becomes bytes, and how bytes become something again. Bits have no meaning on their own; the meaning comes from the rule used to read them.

It started from a long tutorial, "Bits, Bytes and Computational Thinking with Python" (57 short chapters). **The owner, 2026-12-28: cover everything in it, for a learner with only basic programming.** The lab goes deeper, and adds what someone needs to invent a compression method: entropy, and frequencies.

Every part is built (2026-12-29). A new lesson is a file in `lessons/`, its id in `curriculum.js`, and an entry in the tasks, drills and `answers.test.js`.

Parts in building order. The numbers are the tutorial's chapters; every one has a place.

| Part | What the learner builds | Chapters |
|---|---|---|
| 1. Bits (built) | Converters to bits and hex, a number split into slots, a clock time packed into eleven bits | 1 to 5, most of 8 |
| 2. Text (built) | A UTF-8 encoder and decoder; how garbled text happens, and a repair | 9, 10 |
| 3. Numbers below zero, and decimals (built) | Overflow, two's complement, flags and XOR; a float taken apart; why 0.1 + 0.2 is not 0.3 | 6, 7, rest of 8, 11 |
| 4. Pictures (built) | A picture as a grid, edits as arithmetic, a PNG written byte by byte | 12, 32 to 34 |
| 5. Sound (built) | Samples, levels, clipping and aliasing; a WAV file to download and play | 13, 55 |
| 6. Files and streams (built) | Byte order, Base64, JSON, reading piece by piece; a parser and a format of their own | 14, 35 to 38 |
| 7. Solving problems step by step (built) | Breaking a job up, state, choosing a structure, debugging; searching, counting the work, sorting, recursion | 19 to 31 |
| 8. Smaller, losing nothing (built) | Run-length, LZ77, Huffman, entropy; why no method shrinks every file; zip | 42, 43, 52 to 54 |
| 9. Smaller by leaving things out (built) | Rank and SVD on a picture; frequencies, and the ideas behind JPEG and MP3 | 46 to 51 |
| 10. Your own compressor (built) | Designed by the learner, restored exactly, scored against zip and PNG | 56, 57 |
| 11. Sending bytes (built) | Packets, checksums, CRC, repairing a flipped bit, message boundaries, the network's words | 39 to 41 |
| 12. Secrecy (built) | XOR, why it breaks, cracking a message; compress and scramble together | 44, 45 |
| 13. Inside the machine (built) | Gates, an adder, memory, a tiny processor | 15 to 18 |

## What a learner is expected to know

Variables, `if`, loops, lists and writing a function. **Nothing else.** Any maths (logarithms, sine, matrices) and any other Python (`//`, `**`, slices, `struct`, NumPy) is taught where it is first needed, from what the learner has just done by hand, with a question to check it. Lessons stand alone, so a later one repeats it in a line. Example: the first lesson has the learner count doublings, and only then says that the count is called a logarithm.

## Decisions so far

- **Frontend only.** Pyodide runs the Python. Browsers have no raw sockets, so the network is simulated: it loses, splits and reorders data on demand. Real sockets could be a desktop extra.
- **Each lesson:** work the idea by hand, predict, write the code (a plain Run beside a Check with hidden cases), then repair a broken version or decode a mystery file.
- **One look-up page**, "What does this bit stand for?", takes any character or bytes apart. Later parts add their own readings to it, and open the learner's files there.
- **Parts 1 and 2 were the pilot.** The owner tried them and asked for the rest.

## What other labs already teach

- **Changed 2026-12-28.** The owner wants the whole tutorial covered, so gates, the processor, searching, sorting and SVD come in, as short lessons that link to the deeper ones. They had been left out: From Codes Up (1.3, 1.4, 2.8, 5.2, 5.3) and the Linear Algebra Lab teach them well. Read in full; see item 11 of [learning-improvements.md](learning-improvements.md).
- **Part 1 is already taught, twice.** From Codes Up 1.6, 1.7 and 2.7 (JavaScript) and Software Engineering 1.3.1 to 1.3.3 (Python) cover binary, hex, wrapping, negative numbers and flags. Software Engineering 1.1.1 also teaches how UTF-8 packs é into two bytes, most of part 3. That was first read as a reason to skip it. The owner's answer: those lessons are what left the questions open, so this lab teaches it again, slower and all the way down.
- **What a search of the labs and courses found little or nothing on:** writing image and sound files byte by byte, run-length and LZ77, CRC (one lesson, on the zip format), XOR secrecy and cracking it. Huffman is taught as an algorithm but not as a program that shrinks a real file. Decimals have several short lessons.
