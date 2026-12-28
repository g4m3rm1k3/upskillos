---
title: What is in a sound file?
makes: A WAV file, written byte by byte, to download and play
minutes: 30
need: A sound is a list of heights from −1 to 1, taken at a steady rate. A big number is stored in several bytes that count 1s, 256s, 65,536s and so on.
---

Somebody gives you a million bytes and says that it is music. You can't play it yet. How many samples a second? One byte for each, or two? One loudspeaker, or two?

None of that can be heard from the numbers, so it has to be written down in front of them. That is the **header**. In a WAV file it takes 44 bytes.

```figure
name: WavFile
caption: Click a field and ask what goes wrong without it. Then change the rate in the header and play the same samples again.
```

Only the rate in the header changed. The samples are the same, and yet the tone is an octave higher or lower. **The samples don't know how fast they should be played.**

## Three questions, three parts

The header answers in this order:

1. **What is it?** The letters `RIFF`, how many bytes follow, and `WAVE`.
2. **How do I read it?** A chunk called `fmt ` with the method, the channels, the rate, and the bits.
3. **Where is the sound?** A chunk called `data` with its length, and then the samples to the end.

```ask
id: seconds-from-header
question: The rate is 8,000, with one channel and 2 bytes for each sample. The data chunk is 48,000 bytes long. How many seconds is the sound?
answer: 3
hint: How many bytes does one second take?
why: One second is 8,000 × 2 = 16,000 bytes, and 48,000 ÷ 16,000 = 3. This is how a player can show the length before it has read the sound.
```

## The small part first

Here is a trap. A WAV file stores a number with its **small part first**. The rate 8,000 is 31 × 256 + 64, and it stands in the file as `64 31 0 0`.

Many formats, such as PNG, write the big part first: `0 0 31 64`. Neither is better. WAV comes from computers whose processors kept numbers this way round. What matters is that writer and reader agree.

```ask
id: wrong-way-round
question: A reader expects the big part first and meets the two bytes 1 0, written with the small part first. The writer meant 1. Which number does the reader get?
answer: 256
hint: With the big part first, the first byte counts groups of 256.
why: 1 × 256 + 0 = 256. The bytes arrived undamaged, and the number is still wrong.
```

```drill
littlesize
```

## A sample in two bytes

With 16 bits a sample is a whole number from −32,768 to 32,767. A height from −1 to 1 is multiplied by 32,767 and rounded. A height below zero is stored as a negative number, in the usual way (two's complement), which Python does for you when you say `signed=True`:

```python
(-5).to_bytes(2, "little", signed=True)      # the bytes 251 255
```

```ask
id: header-share
question: A WAV file holds one second of sound: 8,000 samples of 2 bytes, one channel. How many bytes is the whole file?
answer: 16044
hint: The samples, and the header of 44 bytes.
why: 8,000 × 2 = 16,000 bytes of sound and 44 of header. The header stays 44 bytes even if the sound lasts an hour.
```

## Now in code

`b"RIFF"` is four bytes, `+` joins bytes, and `number.to_bytes(4, "little")` writes a number with the small part first.

```task
wav
```

You can send that file to anyone, and it plays. Nothing in this WAV file is made smaller. That is why music isn't sent like this, and why the parts on compression come later.

**What to keep:** the samples are only numbers. The header says how many a second, how many bytes for each and how many channels, and in which order the bytes of a number stand. With a wrong header the right samples sound wrong.
