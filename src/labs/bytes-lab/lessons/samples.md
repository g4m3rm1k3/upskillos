---
title: How can numbers be a sound?
makes: A tone you can hear, made of nothing but numbers
minutes: 25
need: Lists and loops. Sine is explained here from the start.
---

Hit a drum and its skin moves in and out. It pushes the air, the push travels, and your ear moves in the same way. **A sound is something moving back and forth.** Nothing else arrives at your ear.

To store it, write down where the skin is, again and again, very quickly. Each of these numbers is called a **sample**. To play the sound, a loudspeaker is moved to those places, one after another.

So a sound is a list of heights. The middle, at rest, is 0. All the way out is 1, and all the way in is −1.

```ask
id: silence
question: What does the list of samples look like for a second of silence?
right: The same number again and again
wrong: An empty list => An empty list is no time at all. A second of silence still takes a second, so it needs its samples.
wrong: Numbers that get smaller and smaller => That is a sound that fades away.
hint: What does the loudspeaker do during silence?
why: The loudspeaker rests, so every sample is 0. It takes exactly as much room as a second of music.
```

## A pure tone is a point going round

Which numbers make a tone? The plainest back-and-forth there is comes from a circle. Let a point go round at a steady speed, and look only at **how high it is**.

```figure
name: Circle
caption: Move the point round. Its height is drawn on the right. Then listen: more turns in a second is a higher tone.
```

That curve is called a **sine wave**. In Python the height after a number of turns is

```python
math.sin(2 * math.pi * turns)
```

Why `2 * math.pi`? `math.sin` doesn't want turns. It wants to know **how far the point has walked** along a circle with radius 1. Once round is 2 × π, about 6.28. So a quarter of a turn is a walk of `2 * math.pi * 0.25`, and there the point is at the top, at height 1.

```ask
id: three-quarters
question: The point starts at height 0 and goes up first. What is its height after three quarters of a turn?
answer: -1
hint: A quarter of a turn is the top. Half a turn is back in the middle.
why: Three quarters round is the lowest place, −1. After a whole turn it is at 0 again and everything repeats.
```

## How fast, and how often

Two numbers describe the recording, and they are easy to mix up.

- **Frequency**: how many turns the wave makes in a second. You hear it as high or low. Musicians tune to 440. The unit "turns per second" is called **hertz**, Hz.
- **Rate**: how many samples you take in a second. You don't hear it as a tone. A CD has 44,100.

Now follow sample number `i`. It is taken after `i / rate` seconds. With 440 turns in each second, the point has by then made `440 * i / rate` turns.

```ask
id: turns-by-now
question: A tone has 100 turns a second, and there are 8,000 samples a second. How many turns has it made at sample number 40?
answer: 0.5
hint: How many seconds have gone by at sample 40? Then how many turns is that?
why: 40 ÷ 8,000 is 0.005 seconds. In that time 100 turns a second make 100 × 0.005 = 0.5 turns.
```

## How much room does it take?

Count the samples, then the bytes for each. A CD has 44,100 samples a second, 2 bytes for each, and 2 channels, one for each ear. A minute of it is 44,100 × 2 × 2 × 60 = 10,584,000 bytes, about ten megabytes.

```drill
soundsize
```

## Now in code

Two sounds at once are added, moment by moment: your ear drum can only be in one place. Taking half of each keeps the sum between −1 and 1.

```task
tone
```

**What to keep:** a sound is a list of heights, taken at a steady rate. The frequency says how fast the wave turns, and the rate says how often you look. Sample `i` of a tone is `math.sin(2 * math.pi * frequency * i / rate)`.
