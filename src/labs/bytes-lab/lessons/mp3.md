---
title: What can't you hear?
makes: A sound with its hidden tones removed, to compare with the whole one
minutes: 30
need: A sound is a list of samples. A tone has a frequency, the number of turns in a second, and a loudness.
---

At a concert somebody beside you whispers. You don't hear a word. In the quiet hall afterwards you hear every whisper. The whisper hasn't changed. **The loud sound covered it.**

That is called **masking**, and it doesn't only happen at concerts. In any music, at any moment, there are quiet tones that nobody can hear, because a louder one lies close by. They are in the recording, and they take up room. MP3 leaves them out.

```figure
name: Hidden
caption: The shaded part is the shadow of a loud tone. Move the quiet one in and out of it, and listen. Can you hear a difference between all tones and the kept ones?
```

The rule in this lesson is much simpler than your ear: a tone hides another that is **at least 10 times quieter** and **at most a fifth of its own frequency away**. Real programs use measurements from many listeners. Their shadows reach further up than down, and they last for a moment after the loud tone has ended.

```ask
id: masked-or-not
question: A tone of 2,000 has a loudness of 0.5. By our rule, does it hide one of 2,300 with a loudness of 0.1?
right: No. It is close enough, but not quiet enough
wrong: Yes, because 2,300 is near 2,000 => That is one of the two conditions. 0.1 is only 5 times quieter.
wrong: No, because it is too far away => A fifth of 2,000 is 400, and 300 is less.
hint: Check both conditions, the distance and the loudness.
why: Both must be true. 0.5 is 5 times 0.1, not 10 times.
```

```drill
shadow
```

## How do you find the tones?

The recording has only samples, one wave with everything in it. **How much of 440 is in there?** It's the same question as with a row of dots, and it has the same answer: multiply the samples by a wave of that frequency, item by item, and add up. If the frequency is in there, it adds up. If not, plus and minus cancel.

One thing is new. You don't know where the tone was in its turn when the recording began. If it is a quarter of a turn off, the sum can be 0 although the tone is there. So you try **two** waves, a quarter of a turn apart: sine and cosine. Together they always find it.

```ask
id: two-sums
question: The sum with the sine is 3 and the sum with the cosine is 4. Together they are √(3 × 3 + 4 × 4). How much is that?
answer: 5
hint: 9 + 16 = 25.
why: √25 = 5. It is the longest side of a triangle with a right angle. However the tone is shifted, this number stays the same.
```

Doing it for all frequencies at once is called the **Fourier transform**. The fast way to do that is the FFT, one of the most used algorithms there is.

## What MP3 does with it

1. Cut the sound into short pieces, about a fortieth of a second.
2. Take each apart into frequencies.
3. Work out what is hidden, and leave it out. **And round the rest, coarser where the rounding noise is hidden too.**
4. Pack it with Huffman codes.

The second half of step 3 saves the most. Rounding makes noise, but noise in the shadow of a loud tone isn't heard either.

```ask
id: mp3-size
question: CD sound takes 1,411,200 bits a second. An MP3 takes 128,000. About how many times smaller is it? Round to a whole number.
answer: 11
hint: 1,411,200 ÷ 128,000.
why: 11.025, so about 11 times. Lossless packing of music only gets to about half.
```

```ask
id: jpeg-and-mp3
question: JPEG and MP3 have the same plan. Which?
right: Write it as waves, then spend few bits on what people notice least
wrong: Find repeated pieces and point back at them => That is ZIP, and it loses nothing.
wrong: Take fewer samples and fewer dots => Then everything gets worse alike. They choose what to lose.
hint: What are the steps of each?
why: The mathematics is nearly the same. What differs is the knowledge about eyes and ears. A new method of this kind begins with the question: what doesn't the user notice?
```

## Now in code

```task
hidden
```

**What to keep:** a loud tone hides quiet ones near it. MP3 takes sound apart into frequencies, drops what is hidden and rounds the rest where it isn't heard. How it does that rests on what is known about ears.
