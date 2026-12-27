# Bytes lab: plan for later

Status: **deferred by the owner, 2026-12-27.** Nothing is built. The labs that already exist come first: see [learning-improvements.md](learning-improvements.md).

## The idea

One topic, taught to mastery in Python: how everything becomes bytes, and how bytes become something again. Bits have no meaning on their own; the meaning comes from the rule used to read them.

It started from a long tutorial, "Bits, Bytes and Computational Thinking with Python", which crosses nine topics quickly. The lab goes deep into one of them.

| Part | What the learner builds |
|---|---|
| 1. Bits and numbers | A binary and hex converter, negative numbers, overflow, flags |
| 2. Decimals | A float taken apart bit by bit; why 0.1 + 0.2 is not 0.3 |
| 3. Text | A UTF-8 encoder and decoder; how garbled text happens |
| 4. Pictures and sound | Image and WAV files written byte by byte, to download and open |
| 5. File formats | A parser for real files, then a format of their own |
| 6. Damage and packets | Checksums, CRC, codes that repair a flipped bit, framing messages in a stream |
| 7. Compression | Run-length, Huffman and LZ77, joined into one compressor |
| 8. Secrecy | XOR, why it breaks, and cracking a message |
| Project | An archive tool made from the learner's own code: pack, compress, detect damage, restore exactly, and score it against zip |

## Decisions so far

- **Frontend only.** Pyodide runs the Python. Browsers have no raw sockets, so the network is simulated: it loses, splits and reorders data on demand. Real sockets could be a desktop extra.
- **Each lesson:** work the idea by hand, predict, write the code (a plain Run beside a Check with hidden cases), then repair a broken version or decode a mystery file.
- **One hex viewer** runs through the whole lab and opens the learner's own files.
- **Part 1 is a pilot.** The owner tries it before the rest is built.

## Settle before building

- The original plan left out gates, the processor, searching, sorting and SVD because other labs have lessons with those names. That was judged from titles, not from reading the lessons. Check that those lessons teach before pointing a learner to them.
- From Codes Up has drills for hex, masks, UTF-8, byte order and reading a file's bytes (2026-12-27). Decide what the lab adds to them.
