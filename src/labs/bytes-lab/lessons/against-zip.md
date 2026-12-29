---
title: Does it beat ZIP?
makes: A compressor of your own design, tested on hard cases and measured against ZIP
minutes: 60
need: The last lesson's plan: guess, fold the errors, pack them in groups. Or any other idea you have.
---

This is the last lesson about compression, and there's no recipe. You have the tools. Now you decide.

You've got four sets of data, 1,000 numbers each, from 0 to 65,535. Look at them first. Before you write anything, write down for each what you'd guess and why.

```figure
name: Workbench
props: {"data": "music"}
caption: Try each set with each guess. Note the best size you find for each. That is what you can reach with this plan.
```

```ask
id: best-for-clock
question: A clock ticks on by about 60 each time. Which guess fits best?
right: On in a line: the same step again
wrong: The same again => Then each error is about 60, which takes 7 bits. The step itself is what repeats.
wrong: Always 0 => Then the error is the value itself, and nothing is gained.
hint: What stays the same from one value to the next?
why: If the last step was 60, the next one probably is too. Only the jitter is left, a few numbers around 0. Two bits or three are enough for that.
```

## Work like this

1. **Get something working first**, however simple. Two bytes for each number is a compressor with a ratio of 1. Everything comes back.
2. **Change one thing.** Run the hard cases. Then look at the score board.
3. **Keep what helps**, and note what didn't. That is worth as much.

```ask
id: hard-cases
question: Your compressor works on all four sets. Which case do people forget most often?
right: The empty list, and a list with one value
wrong: A list of 1,000 values => You test with those all the time.
wrong: Values that are all different => The noise covers those.
hint: What does "the value before" mean for the first one?
why: Things like `values[i - 1]` and `max(group)` go wrong exactly there. The checks here include both, and also jumps from 0 to 65,535.
```

```drill
countbits
```

## Now in code

```task
contest
```

## What next?

If you got below the numbers that you found in the figure, you've found something better than the plan. If you'd like to go on:

- **Huffman on the widths**, or on the errors themselves. Small errors come much more often than big ones, and groups don't use that fully.
- **A better guess.** Learn from the last errors: if the guess was too low three times, it's likely too low again.
- **Read about arithmetic coding**, which comes as close to the limit as you like, and about Zstandard and FLAC, which put these ideas together.
- **Your own data.** Sensor readings, game positions, notes, drawings. What do you know about it that ZIP doesn't?

```ask
id: why-lossless-limit
question: Somebody asks you: can this compressor of yours be better than ZIP on everything? What do you say?
right: No. It is better where its guess is right, and it must be worse somewhere else
wrong: Yes, with a little more work => There are fewer short files than long ones, for you as well as for ZIP.
wrong: No, because ZIP is the best there is => It isn't. You've just beaten it on three sets of data.
hint: What did counting the files show?
why: Every compressor is a statement about which data is likely. Yours says "slow and smooth". ZIP says "with repeated pieces". Neither can be right about everything.
```

**What to keep:** a new compression method is a better guess about some kind of data, together with a clean way to store the errors. Prove that everything comes back, measure it fairly, and say where it loses.
