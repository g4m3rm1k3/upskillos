---
title: Why 44,100 measurements a second?
makes: A high tone that comes out as a low one, and a function that predicts it
minutes: 25
need: A sound is measured many times a second, which is called the rate. A tone is a point going round a circle, and its frequency is the number of turns in a second.
---

In old films the wheels of a coach seem to turn slowly backwards. The camera took 24 pictures a second. Between two pictures the wheel made nearly a whole turn, and nearly a whole turn forwards looks exactly like a small step back.

Sound has the same problem. You only have the samples. **What the wave did between them, nobody wrote down.**

```figure
name: TooFast
caption: The dots are all that is stored. Slide the frequency up past 4 and see which wave the dots seem to show.
```

```ask
id: same-dots
question: At 8 samples a second, a wave of 9 turns a second gives the same samples as a wave of 1 turn a second. Why?
right: Between two samples it makes one whole turn more, and a whole turn ends where it began
wrong: The samples are too coarse, they need more bits => The heights are exact here. The trouble is when they are taken.
wrong: 9 is an odd number => 10 turns look like 2, and 7 look like 1. It has nothing to do with odd or even.
hint: How far does each of the two get in one eighth of a second?
why: In one eighth of a second the slow wave makes 1/8 of a turn and the fast one 9/8, which is one whole turn and 1/8. Both points are at the same place whenever you look.
```

A high tone in the disguise of a low one is called an **alias**.

## How fast is fast enough?

A wave goes up and down once in every turn. To see that, you need to catch it at least once on the way up and once on the way down: **more than two samples in each turn**.

So the rate has to be more than twice the highest frequency. Or the other way round: with a certain rate, you can trust every tone **below half the rate**.

```ask
id: highest-heard
question: Young people hear tones up to about 20,000 turns a second. The rate must be more than what number?
answer: 40000
hint: More than two samples in each turn.
why: 2 × 20,000 = 40,000. A CD's 44,100 is above that, with a little room to spare.
```

## Which tone do you get?

Say the rate is 8,000 and the tone is 7,000. Between two samples the point makes 7/8 of a turn. That looks like 1/8 of a turn **backwards**. The samples show a tone of 1,000, the distance between 7,000 and 8,000. (A wave that runs backwards is the same wave upside down, and it sounds the same.)

In steps:

1. Whole turns between samples don't show. Take away the rate as often as you can: what is **left over** when you divide by it.
2. If the rest is at most half the rate, that is what you hear.
3. If it is more, you hear the rate minus the rest.

```ask
id: thirteen-thousand
question: A tone of 13,000 is measured 8,000 times a second. What do you hear?
answer: 3000
hint: First take away one whole rate. Is what is left more than 4,000?
why: 13,000 − 8,000 = 5,000 is left. That is more than 4,000, so you hear 8,000 − 5,000 = 3,000.
```

```drill
foldtone
```

## You have to stop it before

Once the samples are taken it is too late: a 1,000 that was a 7,000 looks like any other 1,000. So a recorder first removes the high tones, with a filter, and only then takes its samples. Old phone lines took 8,000 a second and kept only tones up to about 3,400. That is why "s" and "f" are so hard to tell apart on the phone.

It isn't only sound. A striped shirt on television, photographed with too few dots, shimmers with stripes that aren't there. That is an alias too.

## Now in code

`%` gives what is left over after dividing: `13000 % 8000` is `5000`.

```task
alias
```

**What to keep:** samples say nothing about what happens between them. A rate can hold tones up to half of itself. Anything higher doesn't disappear, it comes back as a wrong, lower tone, so it has to be removed before measuring.
