// Lesson 6: Smaller and smaller steps. The same shape as lesson 1 (see temperature.js).
import { DERIVE } from './smallstepsDerive.js'
import { GLOSSARY, HELP } from './smallstepsGlossary.js'
import { modelSteps } from './smallstepsModel.js'
import { KINDS } from './smallstepsProblems.js'

export const smallsteps = {
  id: 'smallsteps', file: 'steps.py', kinds: KINDS, glossary: GLOSSARY, help: HELP, derive: DERIVE,
  title: 'Smaller and smaller steps',
  question: 'What happens when the steps shrink to nothing?',
  before: 'You need lesson 5 (the cooling rate, exponents and the step size). Everything else is explained here. The test on lesson 5 is at the end of this lesson, under Practise.',
  steps: [
    {
      id: 'shrink', title: 'Cut it finer', words: [], problems: ['shrink', 'closer'], figure: 'closing',
      read: `
Your model gave a different answer for every step size, and the answers seemed to settle. Let's find out what they settle on. For that, take numbers that are easy to work with.

A cup loses 2% of its gap each minute. We look **50 minutes** ahead. In 50 minutes, 50 × 2% = 100%. So with *one* step of 50 minutes, all of the gap is gone. That's too much, and you know why: the loss gets smaller on the way.

**Two steps** of 25 minutes. Each takes 25 × 2% = 50% of what's there.

1. After the first, 0.5 of the gap is left.
2. After the second, 0.5 × 0.5 = 0.25.

**Four steps.** Each takes a quarter, so each keeps 0.75. Four times: 0.75⁴ = 0.316.

**Ten steps.** Each takes a tenth and keeps 0.9. Ten times: 0.9¹⁰ = 0.349.

Do you see the pattern? With *n* steps, each one takes 1 ÷ n, and there are n of them. (The letter n only stands for "however many you choose".) What's left is:

> (1 − 1 ÷ n)ⁿ

| Steps | What's left of the gap |
|---|---|
| 1 | 0 |
| 2 | 0.25 |
| 4 | 0.316 |
| 10 | 0.349 |
| 100 | 0.366 |
| 1000 | 0.3677 |
| 1,000,000 | 0.3679 |

It climbs, and climbs more and more slowly. From a thousand steps to a million, hardly anything happens. The numbers crowd together just below **0.3679**.

**Two things are pulling against each other here.** With more steps, each one keeps *more* (0.9, then 0.99, then 0.999). But there are also *more* of them to multiply. Neither wins. They balance, and out comes a number that isn't 0 and isn't 1.

A number that the answers come as close to as you like, when you go on and on, is called their **limit**. No row of the table ever *is* the limit. But you can say exactly what it is, and that's the trick of this whole lesson.`,
      worked: { ask: 'A cup loses 2% of its gap each minute. What part of the gap is left after 50 minutes, with 5 steps? How long is one step?', steps: [
        '50 ÷ 5 = 10 minutes for each step.',
        'Each step takes 10 × 2% = 20%, so it keeps 0.8. (Or: 1 − 1 ÷ 5 = 0.8.)',
        'Five times: 0.8⁵ = 0.8 × 0.8 × 0.8 × 0.8 × 0.8 = **0.328**.',
        'That lies between the 0.316 of four steps and the 0.349 of ten, as it should.',
      ] },
      again: `Walk towards a wall, and each time go half of the way that's left. You get closer with every step. You never touch it. But everybody can see *which* wall you're walking to, and you can put your finger on it. The wall is the limit. You don't need to arrive in order to know where you're going.`,
    },
    {
      id: 'halves', title: 'How far off are you?', words: [], problems: ['halferror', 'enough'],
      read: `
If the steps are never small enough to be exact, you'd better know how wrong you are. The answers settle on 0.3679. So let's look at the *misses*:

| Steps | What's left | Off by |
|---|---|---|
| 10 | 0.3487 | 0.0192 |
| 20 | 0.3585 | 0.0094 |
| 40 | 0.3632 | 0.0047 |

Look down the last column. **Twice as many steps, half the miss.** Again and again.

**Why?** In every step, we use the gap from the *start* of the step, and it's a bit too big by the end. If the step is half as long, the gap has changed only half as much. So each step is off by about a quarter: half as wrong, for half as long. And there are twice as many of them. A quarter, twice, is a half.

That's a good thing to know, and also a sad one. If you want ten times the precision, you need ten times the steps. For one more digit after the point, the computer has ten times the work.

**But if you know how you're wrong, you can do something about it.** Suppose you only have the answers for 10 and for 20 steps, and no idea of the true one.

1. From 10 to 20 steps, the answer moved by 0.3585 − 0.3487 = 0.0098.
2. The miss was cut in half on the way. So what it moved is one half of the miss, and the other half is still to come.
3. So go the same distance once more: 0.3585 + 0.0098 = **0.3683**.

The truth is 0.3679. With 30 steps of work, you've got closer than with 400 steps of the plain way! You didn't calculate harder. You *looked at how the answers change*.

**When is this true?** When the steps are already small, so that the miss is really cut in half each time. Try it with 1 and 2 steps, and you get 0.5. That's worse than before.`,
      worked: { ask: 'A simulation says 52.0 with 100 steps, and 53.0 with 200. What would you guess for the true answer? How would you check it?', steps: [
        'It moved by 53.0 − 52.0 = 1.0.',
        'If the miss is cut in half with every doubling, then as much is still to come: 53.0 + 1.0 = **54.0**.',
        'Check: with 400 steps, the miss should be halved again, from 1.0 to 0.5. So it should say 53.5.',
        'If it does, trust the 54.0. If it says something quite different, the steps are still too big.',
      ] },
      again: `You're walking to that wall again, half of what's left each time. Somebody only sees your last step, and it was one metre long. How far is it to the wall? If each step is half of the way that's left, then what's left now is as long as the step you just took. One metre. They've never seen the wall, but from your steps they know where it is.`,
    },
    {
      id: 'enumber', title: 'A number with a name', words: ['euler'], problems: ['morefifties', 'whate'],
      read: `
0.3679 came out of a cup of tea. But look again: the 2% and the 50 minutes have disappeared. We only used that *together* they make 100%. So it's the same for 1% and 100 minutes, or for 5% and 20 minutes. Whenever a thing would lose *all* of itself at its first speed, 0.3679 of it is really left.

So this number belongs to no cup. It belongs to mathematics.

**The other direction.** Let something *grow* instead. You have 1 coin, and the bank pays 100% a year. If it pays once, at the end, you have 2. If it pays 50% twice, you have 1.5 × 1.5 = 2.25, because the second payment is also for the first one. Ten times 10%: 1.1¹⁰ = 2.59. With more and more payments, it settles on

> **2.718…**

It has a name: **e**, after Leonhard Euler, who worked out its digits almost 300 years ago. Like π, it goes on for ever and never repeats.

**The two belong together.** 1 ÷ 2.718 = 0.368. What grows to 2.718 in one direction, shrinks to 1 ÷ 2.718 in the other.

**A minus sign in the exponent.** There's a neat way to write "1 ÷ e". Look at this:

- 2³ = 8
- 2² = 4
- 2¹ = 2
- 2⁰ = 1

Each time the exponent goes down by one, you *divide* by 2. So go on in the same way:

- 2⁻¹ = 1 ÷ 2 = 0.5
- 2⁻² = 1 ÷ 4 = 0.25

A minus in the exponent doesn't make the number negative. It says **divide in place of multiply**. So 1 ÷ e is e⁻¹, and that's 0.368.

**What's left after 100 minutes?** Twice 50. The first 50 leave 0.368 of the gap, and the next 50 leave 0.368 of *that*: 0.368 × 0.368 = 0.135. In the new way of writing, that's e⁻². The exponents simply add up: −1 and −1 make −2.`,
      worked: { ask: 'A cup has lost "100% at its first speed" three times over. What part of its gap is left? Write it with e.', steps: [
        'Once leaves 0.368.',
        'Twice leaves 0.368 × 0.368 = 0.135.',
        'Three times: 0.135 × 0.368 = **0.05**, so 5% of the gap.',
        'With e it\'s **e⁻³**. That\'s 1 ÷ (2.718 × 2.718 × 2.718) = 1 ÷ 20.1 = 0.05.',
      ] },
      again: `Why is π 3.14159…? Nobody chose it. Whoever draws a circle, on any planet, and divides the way around by the way across, gets that number. e is like that. Whoever lets something grow or shrink by a share of itself, at every moment, gets 2.718. It turns up in tea, in money, in medicine and in the noise of a radio. It was there before anybody gave it a name.`,
    },
    {
      id: 'formula', title: 'The whole cooling, in one line', words: ['exponential'], problems: ['formula', 'total'],
      read: `
Now you can jump to any moment, without a single step. And it's *exactly* what endlessly many steps would give.

After 50 minutes at 2%, the exponent was −1, because 50 × 0.02 = 1. After 100 minutes it was −2, because 100 × 0.02 = 2. So for any time, the exponent is

> − cooling rate × time

And from that comes the whole formula:

> **temperature = room + first gap × e^(− rate × time)**

(The little hat ^ means "to the exponent". It's for when the exponent is too long to write up high.)

**Use it.** Tea at 80 °C, a room at 20 °C, a rate of 0.02. How warm is it after 25 minutes?

1. Rate × time: 0.02 × 25 = 0.5.
2. e^(−0.5) = 0.607. (Ask Python or a calculator. Nobody does this one by hand.)
3. The gap that's left: 60 × 0.607 = 36.4 degrees.
4. Add the room: 20 + 36.4 = **56.4 °C**.

**Check the ends**, as always. At time 0, the exponent is 0, and e⁰ = 1, so all of the gap is there: 80 °C. After a very long time, e^(−something huge) is nearly 0, so only the room is left: 20 °C. Both are right.

A rule in which the time stands in the *exponent* is called **exponential**. In the newspaper, "exponential" just means "terribly fast". But our tea does it too, and gets slower and slower. What it really means is: *in equal times, it is multiplied by the same number.*

**What about the 0.98 from lesson 5?** There you took 2% off once a minute, and 0.98 was kept. Here the loss goes on *during* the minute as well: e^(−0.02) = 0.9802. The difference is tiny. But it's the difference between a film with one picture a minute, and the real thing.`,
      worked: { ask: 'A drink at 5 °C stands in a room at 25 °C. Its rate is 0.04 a minute. How warm is it after 30 minutes? (e^(−1.2) = 0.301)', steps: [
        'Rate × time: 0.04 × 30 = 1.2.',
        'The first gap is 5 − 25 = −20 degrees. The drink is *below* the room.',
        'What\'s left of it: −20 × 0.301 = −6.02 degrees.',
        '25 − 6.02 = **18.98 °C**. The same formula does it, hot or cold.',
      ] },
      again: `To find out how long a road is, you can walk it with a measuring stick, one length after another. A shorter stick follows the bends better, and takes more time. Or you look at the map, where somebody has already written the length down. The loop is the stick, and the formula is the map. The map is quicker and more exact. But it exists only for roads that somebody has mapped.`,
    },
    {
      id: 'now', title: 'How fast, right now?', words: ['derivative'], problems: ['speednow', 'average'], figure: 'chords',
      read: `
At the start, how fast does the tea cool? We said that it loses 0.02 of its gap in a minute, so 60 × 0.02 = 1.2 degrees a minute. But after one minute it hasn't dropped by quite 1.2, because it slowed down on the way. So what does "1.2 degrees a minute" mean? For *which* minute is it true?

For none. It's the speed **at one moment**. And that's a strange idea, if you think about it. A speed is a change, divided by the time it took. In a moment, no time goes by, and nothing changes. 0 ÷ 0 says nothing.

A car has the same riddle. You drive for an hour, and cover 60 km. But at 3 o'clock sharp, the needle pointed to 80. What did it measure, when a moment has no length?

**So creep up on it.** Take the drop over a short time, then over a shorter one:

| Time | The tea drops by | Speed |
|---|---|---|
| 10 minutes | 10.88 degrees | 1.088 a minute |
| 1 minute | 1.188 degrees | 1.188 a minute |
| 0.1 minutes | 0.11988 degrees | 1.1988 a minute |

Both numbers get smaller and smaller. The drop shrinks to nothing, and the time shrinks to nothing. But what you get when you *divide* them doesn't shrink. It settles, on **1.2**.

That limit is what we mean by "right now". It has a name, the **derivative**. On a graph it's how steep the curve is at one point, and not between two.

You've just met the central idea of calculus. It's the same trick as with the steps: you can't put in "nothing" straight away. But you can look at where the answers are *heading*.

**And it's worth more than it seems.** We now know, without any rounding: at a gap of 60 degrees, the tea cools at 60 × 0.02 = 1.2 degrees a minute. At a gap of 30, at 0.6. At every moment, the speed is the rate times the gap.`,
      worked: { ask: 'A ball falls 5 m in the first second, and 20 m in the first two. How fast is it at the end of the first second? From there it falls 1.05 m in the next 0.1 seconds, and 0.1005 m in the next 0.01.', steps: [
        'In the whole second that follows: 20 − 5 = 15 m, so 15 m a second. But it gets faster in that time, so this is too much.',
        'In 0.1 seconds: 1.05 ÷ 0.1 = 10.5 m a second.',
        'In 0.01 seconds: 0.1005 ÷ 0.01 = 10.05 m a second.',
        'They head for **10 m a second**. That\'s its speed at that moment.',
      ] },
      again: `Zoom in on a map of a winding road. At first you see bends. Zoom in further, and the piece on your screen has only a slight bend. Further still, and it's a straight line. Then it's easy to say in which direction it runs. The road is still winding. But close up, every smooth curve looks straight, and *its* direction is the direction at that point.`,
    },
    {
      id: 'law', title: 'A rule about change', words: ['differential equation', 'time constant'], problems: ['constant', 'readrule'],
      read: `
Look at two ways to describe the same tea.

> **A.** The temperature is 20 + 60 × e^(−0.02 × time).
>
> **B.** At every moment, the tea cools at 0.02 × its gap.

A tells you the *answer*. B only tells you what happens *next*, from where you are. It never says how warm the tea is.

And yet B is the deeper one. B is where the physics is: heat flows because of a gap. Nobody ever saw A in a teacup. We *found* it, by following B in smaller and smaller steps.

A rule like B says how fast something changes, depending on how it is now. It's called a **differential equation**. The name is much worse than the thing. You've been using one since lesson 5.

**Why do they matter so much?** Because nature seems to be written like that. It doesn't know where a planet will be next year. It only "knows" how the sun pulls on it *now*. The same is true of a swinging bridge, a cutting tool that shakes, a battery that runs down. Each of them is a rule for the next moment, and the whole future comes out of that.

You can get from B to an answer in two ways:

- **Take small steps.** It always works, even when the rule is messy. It's never quite exact.
- **Find a formula.** It's exact, and you can see through it. But for most rules in the real world, there isn't one.

**A last handy number.** At the start, our tea cools at 1.2 degrees a minute, with 60 degrees to lose. If it *kept* that speed, it would be done in 60 ÷ 1.2 = 50 minutes. That's 1 ÷ 0.02, whatever the gap. This is called the **time constant**. It doesn't keep its speed, of course. After one time constant, e⁻¹ = 0.368 of the gap is left, so a bit more than a third.

A rate of 0.02 a minute, a time constant of 50 minutes: two ways to say the same thing. Engineers like the second, because you can feel it.`,
      worked: { ask: 'A thermometer goes from a room into hot water. Its time constant is 8 seconds. What does it show after 8 seconds, if the room is at 20 °C and the water at 80 °C? How long should you wait before you read it?', steps: [
        'The gap at the start is 60 degrees.',
        'After one time constant, 0.368 of it is left: 60 × 0.368 = 22 degrees.',
        'So it shows 80 − 22 = **58 °C**, and the water is at 80. Reading it now would be a bad mistake.',
        'After five time constants, e⁻⁵ = 0.0067 is left, or 0.4 degrees. So wait **about 40 seconds**.',
      ] },
      again: `Give somebody directions. You can say "the station is at the corner of Mill Street". Or you can say "at every crossing, take the road that goes downhill". The first is an answer. The second is a rule for each moment, and you only find out where it leads by following it. But it works from any place in town, and the first is no use if you don't know where Mill Street is.`,
    },
    ...modelSteps,
  ],
  done: `You asked what happens when the steps shrink to nothing, and you found it: they settle on a formula with e in it, and that formula says exactly how a cup cools.

On the way you met the two ideas that calculus is made of. A *limit* is what the answers are heading for. A *derivative* is how fast something changes at one moment, found by looking at shorter and shorter times. And you saw how the two are joined: a rule about the next moment, followed in endlessly small steps, gives the whole future.

You also learned to distrust your own steps. You know how the miss shrinks when the step does, how to win a lot of precision with one clever half step, and that steps which are too big don't just make an answer worse. They can make it explode.

And your sharper model showed you a mistake that the rough one had been hiding: a number that somebody had rounded.

**The test on this lesson comes in lesson 7.** Until then, **Review** brings single questions back when they're due.

**Next, lesson 7:** so far, all your numbers were invented. Take a real cup, a real thermometer and a clock. How do you measure so that you can trust what you wrote down?`,
}
