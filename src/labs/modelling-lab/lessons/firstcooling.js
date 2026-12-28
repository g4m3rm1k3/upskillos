// Lesson 5: A first model of cooling. The same shape as lesson 1 (see temperature.js).
import { DERIVE } from './firstcoolingDerive.js'
import { GLOSSARY, HELP } from './firstcoolingGlossary.js'
import { modelSteps } from './firstcoolingModel.js'
import { KINDS } from './firstcoolingProblems.js'

export const firstcooling = {
  id: 'firstcooling', file: 'cup.py', kinds: KINDS, glossary: GLOSSARY, help: HELP, derive: DERIVE,
  title: 'A first model of cooling',
  question: 'How warm will my tea be in half an hour?',
  before: 'You need lesson 3 (heat capacity) and lesson 4 (heat flow and the gap). Everything else is explained here. The test on lesson 4 is at the end of this lesson, under Practise.',
  steps: [
    {
      id: 'onestep', title: 'One minute ahead', words: [], problems: ['onestep', 'needed'], figure: 'round',
      read: `
At the end of lesson 4, four short pieces came closer to the truth than one long one. So let's take very short pieces: **one minute each**. In one minute the tea hardly changes, so we may act as if its loss stayed the same.

You can already do every part of this. A cup of tea is at 80 °C, in a room at 20 °C. It loses 0.5 W for each degree of gap, and one degree of it is worth 1000 J. How warm is it in a minute?

1. **The gap.** 80 − 20 = 60 degrees.
2. **How fast heat leaves.** 60 × 0.5 = 30 W.
3. **How much leaves in this minute.** 30 J each second, for 60 seconds: 1800 J.
4. **How many degrees that is.** 1800 ÷ 1000 = 1.8 degrees.
5. **The new temperature.** 80 − 1.8 = **78.2 °C**.

Five small sums, and you have looked one minute into the future.

**What did you have to know?** Look back over the list. Two numbers belong to the *cup*: 0.5 W and 1000 J. One belongs to the *room*: 20 °C. And only one says how things are *now*: 80 °C.

That's all. You didn't need to know how the tea was made, or how long it has been standing there, or whether it was at 95 °C ten minutes ago. **Now is enough to work out next.** A great deal of science rests on that idea. Weather forecasts work like this, and so do the paths of planets.

**When is this true?** When nothing else about the cup remembers the past. If the china were still cold inside while the tea is hot, then "80 °C" wouldn't say everything. We'd have to know the temperature of the china as well.`,
      worked: { ask: 'A pan of soup is at 70 °C, in a kitchen at 20 °C. It loses 2 W for each degree of gap, and one degree of it is worth 6000 J. How warm is it in one minute?', steps: [
        'The gap: 70 − 20 = 50 degrees.',
        'The loss: 50 × 2 = 100 W.',
        'In a minute: 100 × 60 = 6000 J.',
        'In degrees: 6000 ÷ 6000 = 1.',
        'So it will be at 70 − 1 = **69 °C**.',
      ] },
      again: `You have 80 coins, and each day you spend some. To know what you'll have tomorrow, you need today's number, and what you spend in a day. It makes no difference whether you were rich last year. Tomorrow comes out of today. The cup spends degrees, and how many it spends depends on how far it still is above the room.`,
    },
    {
      id: 'again', title: 'And again, and again', words: ['iteration'], problems: ['twosteps', 'table'],
      read: `
You know how warm the tea is after one minute: 78.2 °C. What about after two?

Now 78.2 °C is "now". So do the same five sums once more, beginning from there.

1. The gap: 78.2 − 20 = 58.2 degrees. It's smaller than before.
2. The loss: 58.2 × 0.5 = 29.1 W.
3. In this minute: 29.1 × 60 = 1746 J.
4. In degrees: 1746 ÷ 1000 = 1.746.
5. The new temperature: 78.2 − 1.746 = **76.45 °C**.

And that's the start of the third minute. What comes *out* of one round goes *into* the next.

| Minute | Now | Gap | Drops by | Then |
|---|---|---|---|---|
| 1st | 80 | 60 | 1.8 | 78.2 |
| 2nd | 78.2 | 58.2 | 1.746 | 76.45 |
| 3rd | 76.45 | 56.45 | 1.694 | 74.76 |

Doing the same thing again and again, each time with the last result, is called **iteration**. One round is easy, and there's nothing new in the thousandth. By hand it's boring. For a computer it's the thing it does best.

**Look at the column "Drops by".** 1.8, then 1.746, then 1.694. Nobody told the tea to cool more slowly. It happens by itself, because each round begins with a smaller gap. That's what we got wrong when we did it all in one piece.

**Two mistakes that everybody makes once:**

- They take the *old* gap in the second round. Then every minute drops by 1.8, and you're back at the straight line.
- They take the drop off the gap, and forget to add the room at the end. The gap is 58.2, but the tea is at 78.2 °C.`,
      worked: { ask: 'A pan is at 60 °C in a room at 20 °C. Each minute it loses 0.1 degrees for each degree of gap. How warm is it after two minutes?', steps: [
        'First minute. The gap is 40 degrees, so it drops by 40 × 0.1 = 4 degrees, to 56 °C.',
        'Second minute. The gap is now 56 − 20 = 36 degrees, so it drops by 3.6 degrees.',
        '56 − 3.6 = **52.4 °C**. With the old gap it would have been 52, and that\'s wrong.',
      ] },
      again: `You walk in thick fog, and you can see only one step ahead. You look at the ground, take a step, and stop. From there you can see the next. After a hundred steps you've crossed the field, although you never saw more than one of them. You can't jump ahead, because the ground you'll need to see is still hidden. But you don't have to.`,
    },
    {
      id: 'share', title: 'The same share every minute', words: ['cooling rate'], problems: ['sharecalc', 'shareof'],
      read: `
Five sums for each minute are a lot. Look at them again, and see how much is always the same.

The gap changes from minute to minute. But "times 0.5", "times 60" and "divided by 1000" come every time. So do those three *once*, for one degree of gap:

1. In a minute, one degree of gap drives out 0.5 × 60 = 30 J.
2. In degrees of tea: 30 ÷ 1000 = **0.03**.

So for *each degree of gap*, the tea drops by 0.03 degrees in a minute. With a gap of 60 degrees that's 60 × 0.03 = 1.8. It's the same answer as before, and now it's one sum in place of three.

There's a nicer way to say it. 0.03 is 3 out of every hundred. **Each minute, the tea loses 3% of its gap.** Not 3% of its temperature. 3% of what it still has *above the room*.

This number is the cup's **cooling rate**. It holds everything that matters about the cup:

> cooling rate = watts for each degree × 60 ÷ what one degree is worth

- More loss (no lid, more surface, a draught) makes it bigger.
- More to lose (more tea, a heavy mug) makes it smaller.

Two quite different cups with the same cooling rate cool in exactly the same way. A small cup with a good lid can match a big one without.

**What it isn't.** It isn't the number of degrees the tea drops. That changes all the time. The *share* stays the same.`,
      worked: { ask: 'A flask loses 0.05 W for each degree of gap. With its tea, one degree is worth 3000 J. What percent of its gap does it lose in a minute? What does it drop by in the first minute, at 90 °C in a room at 20 °C?', steps: [
        'One degree of gap drives out 0.05 × 60 = 3 J in a minute.',
        'That\'s 3 ÷ 3000 = 0.001 degrees, or **0.1%** of the gap.',
        'The gap is 90 − 20 = 70 degrees.',
        'It drops by 70 × 0.001 = **0.07 degrees**. You\'d hardly see that on a thermometer.',
      ] },
      again: `A shop sells 3% of what's on its shelves each day. With 1000 things there, that's 30. With 500 there, it's 15. The number of things sold gets smaller, but the *share* is the same every day. The shop isn't getting any worse at selling. It has less to sell. The gap is what's on the shelves.`,
    },
    {
      id: 'keep', title: 'What is left', words: ['exponent'], problems: ['remain', 'notemp'],
      read: `
If the gap loses 3% each minute, it *keeps* 97%. So don't ask what goes. Ask what stays.

- After one minute: 60 × 0.97 = 58.2 degrees of gap.
- After two: 58.2 × 0.97 = 56.45.

Add the room, 20 + 56.45 = 76.45 °C. That's exactly the number in the table, with one multiplication for each minute.

**So what happens in ten minutes?** You multiply by 0.97 ten times:

> 60 × 0.97 × 0.97 × 0.97 × … (ten times)

Nobody wants to write that. So there's a short way, 0.97¹⁰. Read it as "0.97, ten times, multiplied together". The small number is called the **exponent**, and it says how many there are.

- 2³ = 2 × 2 × 2 = 8. (It isn't 2 × 3!)
- 10² = 10 × 10 = 100.
- 0.5² = 0.5 × 0.5 = 0.25. When you multiply by something below 1, it gets *smaller*.
- And 0.97⁰ = 1. After zero minutes nothing has been multiplied, so all of the gap is still there.

0.97¹⁰ is about 0.74. After ten minutes 74% of the gap is left: 60 × 0.74 = 44.4 degrees. So the tea is at 20 + 44.4 = **64.4 °C**.

> **temperature = room + first gap × (what's kept)ᵐⁱⁿᵘᵗᵉˢ**

**Why isn't it 70%?** Ten times 3% is 30%, so you might expect 70% to be left. But only the first minute takes 3% of the *whole* gap. The next takes 3% of a bit less. So together they take less than 30%.

**Always count the gap from the room.** Half of the gap is not half of the temperature. When the gap falls from 60 to 30 degrees, the tea goes from 80 to 50 °C, and not to 40.`,
      worked: { ask: 'A cup keeps 90% of its gap each minute. It begins at 70 °C in a room at 20 °C. How warm is it after 3 minutes?', steps: [
        'The first gap is 70 − 20 = 50 degrees.',
        '0.9³ = 0.9 × 0.9 × 0.9 = 0.729.',
        'The gap that\'s left: 50 × 0.729 = 36.45 degrees.',
        'Add the room: 20 + 36.45 = **56.45 °C**.',
      ] },
      again: `Hold a sheet of dark glass in front of a lamp. It lets half of the light through. A second sheet doesn't stop the other half. It lets half of *what reaches it* through, so a quarter is left. A third leaves an eighth. Each sheet multiplies by a half. Every minute is a sheet of glass that lets 97% of the gap through.`,
    },
    {
      id: 'halve', title: 'How long until half is gone?', words: ['half-life'], problems: ['halves', 'never'], figure: 'halving',
      read: `
"3% a minute" is exact, but it's hard to picture. Here's a number that you can feel.

Our gap begins at 60 degrees. If you do the rounds, it reaches 30 after about 23 minutes. Half is gone. And how long until half of the *rest* is gone, from 30 to 15?

23 minutes again. And from 15 to 7.5? 23 again.

**Why is it always the same?** Because each minute multiplies by the same 0.97. In 23 minutes you multiply 23 times, and that makes 0.97²³, which is about a half. It makes no difference what you begin with. Half of 60 is 30, and half of 30 is 15.

The time in which half is gone is called the **half-life**. (The word comes from radioactive things, which follow the very same rule.)

| Minutes | Gap | Tea |
|---|---|---|
| 0 | 60 | 80 °C |
| 23 | 30 | 50 °C |
| 46 | 15 | 35 °C |
| 69 | 7.5 | 27.5 °C |

With the half-life, you can guess a cooling cup in your head. No program needed.

**When is it cold?** Strictly, never. Half of something is always something. After ten half-lives, one thousandth of the gap is still left: 0.06 degrees. But no thermometer in the kitchen can see that, and the room itself wobbles by more. So decide first what you mean by "cold", for example "within one degree of the room". *Then* the question has an answer: about 6 half-lives, because 60 → 30 → 15 → 7.5 → 3.75 → 1.9 → 0.9.

You can go backwards too. If you find tea at 35 °C, and know its half-life, then 23 minutes ago it was at 50 °C. Detectives use this.`,
      worked: { ask: 'The gap of a pot halves every 40 minutes. It\'s at 90 °C now, in a room at 10 °C. How warm is it in 2 hours?', steps: [
        '2 hours are 120 minutes, and 120 ÷ 40 = 3 half-lives.',
        'The gap is 90 − 10 = 80 degrees.',
        'Halve it three times: 80 → 40 → 20 → 10.',
        'Add the room: 10 + 10 = **20 °C**.',
      ] },
      again: `Fold a strip of paper in half, then in half again. Each fold takes away half of the length that's *left*. The first takes a lot, and the tenth hardly anything. You never fold it down to nothing. But at some point it's too short to fold, and you call it done.`,
    },
    {
      id: 'cold', title: 'Cold drinks, and what we took for granted', words: ['assumption'], problems: ['warmup', 'assume'],
      read: `
A drink from the fridge is at 4 °C, in a room at 20 °C. It gets warmer. Do we need a new rule?

No. The gap is now on the other side: the room is 16 degrees *above* the drink, so heat flows in. If its rate is 5% a minute, it moves 5% of the gap *towards the room*:

1. The gap: 20 − 4 = 16 degrees.
2. In the first minute: 16 × 0.05 = 0.8 degrees.
3. This time it goes up: 4 + 0.8 = **4.8 °C**.

If you do it exactly as with the tea, a minus sign does the thinking for you. The gap is 4 − 20 = −16. The drop is −0.8. And taking away −0.8 is the same as adding 0.8. So you can use *one* rule for hot and for cold. It always pulls towards the room.

**Now be honest about the model.** While you were building it, you took several things for granted. A thing you take to be true without having checked it is called an **assumption**. Every model has some. A good modeller writes them down:

1. *The whole cup has one temperature.* Fine if it's stirred, and wrong for a thick stew.
2. *The room stays at 20 °C.* Fine for one cup, and wrong for a hot bath in a small bathroom.
3. *The loss is the same for each degree of gap.* Fine with a lid. An open cup steams, and steam grows much faster than the gap.
4. *Nothing is added.* No milk, no sips.

An assumption isn't a mistake. Without any you couldn't begin. It becomes a mistake when you forget it, and use the model where it isn't true. So with every answer, ask: *which of these might be wrong here, and would it matter?*`,
      worked: { ask: 'A bottle is at 6 °C, in a garden at 26 °C. It moves 10% of the gap each minute. How warm is it after two minutes? And which assumption would you check?', steps: [
        'The first gap is 26 − 6 = 20 degrees, and 10% of that is 2. So it climbs to 8 °C.',
        'The second gap is 26 − 8 = 18 degrees, and 10% of that is 1.8. So it climbs to **9.8 °C**.',
        'In a garden, look at the sun. If it shines on the bottle, heat comes in that has nothing to do with the gap.',
      ] },
      again: `Tie a rubber band between a boat and a post. Pull the boat out to the left, and the band pulls it to the right. Pull it out to the right, and the band pulls it to the left. You don't need one rule for each side. "It pulls towards the post, harder when you're further away" covers both. The room is the post.`,
    },
    ...modelSteps,
  ],
  done: `You built a model that can say how warm a cup is at any minute, from two numbers about the cup and one about the room. It's only one small rule, used again and again: *each minute, a share of the gap goes*.

You tested it where it hadn't been: later than anybody had measured, and on a cold drink that it was never told about. And then you asked it things that would take an evening to try out in the kitchen, like when to add the milk.

It also taught you something about models. How finely you cut the time changes the answer. Cut too coarsely, and the tea gets colder than the room, which is nonsense. Cut finely, and the answers settle down.

**The test on this lesson comes in lesson 6.** Until then, **Review** brings single questions back when they're due.

**Next, lesson 6:** where do those answers settle, exactly? What happens when the steps shrink until there's nothing left of them? That question is more than 300 years old, and its answer is calculus.`,
}
