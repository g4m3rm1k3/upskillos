---
title: When is one compressor better than another?
makes: A test bench that finds compressors which lose data, and gives the others a score
minutes: 25
need: Lossless compression has to give back every byte. The logarithm of a number says how often you multiply to get there.
---

"My method makes files ten times smaller!" Before you believe it, ask three questions.

1. **Does everything come back?** Not nearly everything. A compressor that forgets one byte in a million is broken.
2. **On which files?** A thousand zeros become ten times smaller with anything.
3. **How long does it take?** A method that needs an hour for a photo is no use on a phone.

## What you measure

- **Ratio**: old size ÷ new size. 1,000 bytes that become 250 give a ratio of 4. Bigger is better.
- **Time** to pack, and separately the time to unpack.
- Memory, sometimes.

And you measure **on the same files as everybody else**. People who work on this use fixed collections: a novel, a program, a picture, a table. A method that is only good on one of them shows it at once.

```ask
id: which-matters
question: A film is packed once and watched by a million people. What matters most?
right: The ratio, and the time to unpack. Packing may take days
wrong: The time to pack => It happens once. Every byte saved is saved a million times.
wrong: Only the ratio => If unpacking is too slow, the film stutters.
hint: Which part happens a million times?
why: A phone call is the other way round: there packing has to be finished in a few thousandths of a second. "Better" depends on the use.
```

## One number for both

For the television series *Silicon Valley* two scientists were asked for a formula that ranks compressors. The **Weissman score** compares a method with a well-known one on the same data:

score = (your ratio ÷ its ratio) × (logarithm of its time ÷ logarithm of your time)

The standard itself gets 1. Twice the ratio in the same time gives 2. The logarithm makes time count gently: ten times slower doesn't make you ten times worse.

```figure
name: ScoreBoard
caption: Change your ratio and time and see where you land. Then work out the scores with microseconds. The compressors haven't changed, but the scores have.
```

```ask
id: same-ratio
question: You have the standard's ratio. It takes 100 ms and you take 10,000 ms. The logarithms are 2 and 4. What is your score?
answer: 0.5
hint: 1 × 2 ÷ 4.
why: You are a hundred times slower, and the score is half. That is what the logarithm does.
```

```drill
score
```

## What the score hides

The figure shows a flaw: **the score depends on whether you count in milliseconds or microseconds**. And a time of exactly 1 has the logarithm 0, and dividing by 0 isn't possible. A good number for a race shouldn't do that.

So take a score as an order among methods measured in the same way, with times well above 1. And always show the ratio and the time beside it.

```ask
id: fair
question: You compare your method with ZIP on five files, chosen because yours did well on them. What is the comparison worth?
right: Nothing much. The files have to be chosen before you know the results
wrong: It is fine, the numbers are true => They are true, and still they mislead. You left out where you lost.
wrong: It is fine if there are at least five => More files chosen in the same way only repeat the mistake.
hint: What would somebody else find on their own files?
why: This holds for every experiment, not only here. Decide first what you'll measure, and then show all of it.
```

## Now in code

The most useful part is `failures`. You'll run it on everything you write from now on.

```task
bench
```

**What to keep:** first check that everything comes back. Then compare ratio and time on files chosen beforehand. One score is handy, but it hides what it was made from.
