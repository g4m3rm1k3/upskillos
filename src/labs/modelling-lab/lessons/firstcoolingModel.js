// The "Model it" half of lesson 5. The learner's program is in cupProgram.js.
import { ASK_CODE, FINER_CODE, MINUTE_CODE, TEST_CODE } from './cupProgram.js'

export const modelSteps = [
  {
    id: 'minutes', part: 'model', title: 'Ninety minutes, one by one', words: [], problems: ['rounds', 'inside'], code: MINUTE_CODE,
    read: `
Let's build it, for the mug with a lid from lesson 4. You know two numbers about it, and both were measured *without* ever letting it cool:

- It loses **0.37 W** for each degree of gap. (That came from a heater: 22.4 W at a gap of 60 degrees.)
- One degree of it is worth **1110 J**. (That's 200 g of water, and the china.)

Now somebody fills it with tea at 80 °C, puts on the lid, and leaves it alone in a room at 20 °C. This is what they read:

| Minutes | Tea |
|---|---|
| 10 | 68.9 °C |
| 20 | 60.0 °C |
| 30 | 52.9 °C |
| 45 | 44.1 °C |
| 60 | 37.8 °C |
| 90 | 29.9 °C |

(The numbers are invented, with the wobble that real ones have.)

**What's new this time.** In lesson 1 you looked at the dots, and then found a rule that fits them. Here you won't touch the dots. You'll build the rule from what you know about heat, let it run for 90 minutes, and only *then* look whether it hits them.

That's a much bolder thing to do. A rule made from the dots has to fit them, at least roughly. This one could miss by miles.

**The plan.** Write a function that looks one minute ahead. Then use it 90 times, and keep every result in a list. You'll do the hard thinking once, and Python does the walking.`,
    worked: { ask: 'A list begins with one value, `a = [100]`. A loop runs three times, and each time appends 90% of the latest value. What is in the list in the end? And how many values does it have?', steps: [
      'The latest value is 100, so 90 goes in.',
      'Now the latest is 90, so 81 goes in.',
      'Now the latest is 81, so 72.9 goes in.',
      '`[100, 90, 81, 72.9]`: **4 values**. The start, and one for each round.',
    ] },
    again: `You make a film of a cup, one picture a minute. You draw the first picture yourself. For every other one there's a single instruction: "look at the last picture, and draw it a minute later". You need only one instruction for 90 pictures. And if somebody asks what happened after half an hour, you take out picture number 30.`,
  },
  {
    id: 'testcup', part: 'model', title: 'Try to prove it wrong', words: [], problems: ['fairtest', 'jump'], code: TEST_CODE,
    read: `
The curve goes near the dots. How near? And is the *idea* right, or were we lucky with this one cup?

There are four ways to put a model like this to the test, and you'll use all of them.

**1. Look at the misses.** Measured minus predicted, as in lesson 1. Are they small? Do they go both ways? If they all lean to one side, or get bigger and bigger, something is missing.

**2. Work it out in another way.** Your program does 60 rounds to get to minute 60. But you know a short cut: multiply the first gap by what's kept, 60 times over. If both give the same, then at least the *program* does what you think. That says nothing about the tea. But a surprising number of wrong answers come from a slip in the program, and not from a wrong idea.

**3. Go further out.** The last reading was at 90 minutes. What does the model say for two hours?

**4. Change the situation.** This is the hardest test. Take the same mug, and fill it with something from the fridge. The model was built from a heater and hot water. Nobody ever told it about cold drinks. If it's right about those too, then it hasn't learned a curve by heart. It has got hold of what's going on.

To do 3 and 4, your model needs *inputs*. So far, 80 °C and 20 °C are written into it. A model that can only do one cup in one room isn't much use.`,
    worked: { ask: 'A model of a cooling pot says 61, 48 and 40 °C. Measured were 61.2, 47.9 and 40.1 °C. What do you conclude? And what would you try next?', steps: [
      'The misses are 0.2, −0.1 and 0.1.',
      'They are small, and they go both ways. That looks like wobble.',
      'So for *this* pot the model is good.',
      'Next, change something: another starting temperature, a colder room, or a much longer time. Try the place where it\'s most likely to fail.',
    ] },
    again: `Somebody says that they can read music. You put a song in front of them, and they play it well. But perhaps they knew that song by heart? So you give them one that was written yesterday. If they can play that too, they can really read. A model that only knows its own dots has learned one song by heart.`,
  },
  {
    id: 'questions', part: 'model', title: 'Ask it something', words: [], problems: ['ask', 'milk'], code: ASK_CODE,
    read: `
A model that has passed its tests is something you can *ask*. And you can ask in two directions.

**Forwards:** how warm is it after so many minutes? You have that.

**Backwards:** *when* is it cool enough to drink? Then you don't know how many rounds you need. You go on *until* something happens. For that you have \`while\`, from lesson 2.

And you can ask **"what if?"** That's where a model is really worth its trouble. Here's a question that people argue about at breakfast:

> Your coffee is hot and your milk is cold. You want to drink in ten minutes, and you want it as hot as possible. Do you add the milk **now**, or **just before you drink**?

You could try it in the kitchen. But the second cup is never quite the same as the first. It's a bit fuller, or the room has warmed up, and the difference you're looking for is small. In the model, everything else is *exactly* the same. What differs in the end can only come from the milk.

**What does milk change?** Two things, and it's easy to forget the second.

1. The coffee gets cooler at once. You can work that out as in lesson 3: the extra heat is shared.
2. There's more in the mug now. So one degree of it is worth more, and it cools *more slowly*.

Before you build it, make a guess, and write down your reason. It doesn't matter if it's wrong. But if you never guess, you'll never be surprised, and surprise is how you notice that you've learned something.`,
    worked: { ask: 'A thing loses 20% of its gap each minute. It starts at 70 °C, in a room at 20 °C. In which minute does it fall below 45 °C?', steps: [
      'The gap begins at 50 degrees, and 45 °C is a gap of 25.',
      'After 1 minute: 50 × 0.8 = 40. After 2: 32. After 3: 25.6. After 4: 20.48.',
      '25.6 is still above 25, and 20.48 is below.',
      'So it happens **in the 4th minute**. A loop that counts whole minutes says 4.',
    ] },
    again: `You have a toy town with toy cars. If you want to know what happens when a bridge is closed, you take away the bridge and let the cars run. In the real town, you'd need permission, a lot of money, and patient people, and in the meantime it would be raining. The toy town isn't the real one. But if its cars behave like real ones, then it can answer questions that you couldn't ask anywhere else.`,
  },
  {
    id: 'finer', part: 'model', title: 'Why one minute?', words: ['step size'], problems: ['toocoarse', 'finer'], code: FINER_CODE,
    read: `
We've decided one thing without giving a reason: one round is one minute. Why not half a minute? Or ten? How long one round lasts is called the **step size**. *You* chose it. The tea knows nothing about it.

So ask what you should ask about everything that you chose yourself: **does it change the answer?**

You already know that it can. In lesson 4, one piece gave 16.5 minutes, and four pieces gave 19.1. And think about the extreme, as you always should. Take *one* step of a whole hour. The tea loses 2% of its gap in each minute, so in 60 minutes it loses 120% of it. More than all! The tea would end up *colder than the room*.

That's nonsense, and it isn't the fault of physics. The rule "it loses a share of the gap" is right. But we used the gap from the very start for a whole hour, while the real one was melting away.

**So make the steps smaller, and watch.** If the answer keeps jumping about, you can't trust any of it. If it settles down, then your step is small enough as soon as making it smaller hardly changes anything.

That's a rule for every model that goes step by step, from this cup to the forecast for tomorrow's weather:

> Halve the step. If the answer stays the same, it was small enough.

And when you see the answers settle, you may wonder *what* they settle on. There seems to be a number at the end, and no step size ever quite gets there. Keep that question. The next lesson belongs to it.`,
    worked: { ask: 'A cup loses 3% of its gap each minute. It\'s at 80 °C, in a room at 20 °C. How warm is it after 20 minutes, in one step of 20 minutes, and in two steps of 10?', steps: [
      'One step: 20 × 3% = 60% of the gap goes. 60 × 0.6 = 36 degrees, so 80 − 36 = 44 °C.',
      'Two steps: in each, 10 × 3% = 30% goes, so 70% is kept.',
      '60 × 0.7 = 42, and 42 × 0.7 = 29.4 degrees of gap are left. That\'s **49.4 °C**.',
      'They differ by more than 5 degrees. So neither step is small enough. With steps of a minute, it would be 52.6 °C.',
    ] },
    again: `You drive with your eyes shut, and open them only once every ten seconds. (Don't!) On a straight road that might go well. In a bend, you'd steer by what you saw ten seconds ago, and end up in a field. Open them every second, and you do much better. Open them all the time, and you follow the bend. The road didn't change. Only how often you looked.`,
  },
]

export const MODEL_GLOSSARY = [
  { id: 'rangeonly', step: 'minutes', term: 'Do it n times (Python)', means: 'for m in range(n): does the lines moved in below it n times. With one number, range counts from 0 to one less than n.', example: 'range(90) counts 0, 1, 2, … 89. That is 90 rounds.', cards: [
    { id: 'rounds', ask: 'How many rounds does `for m in range(25):` make?', answer: 25, unit: 'rounds', tolerance: 0 },
    { id: 'last', ask: 'What is the last value of m in `for m in range(25):`?', answer: 24, unit: '', tolerance: 0 },
  ] },
  { id: 'lastvalue', step: 'minutes', term: 'The latest value (Python)', means: 'a[-1] is the last value of a list. If a loop appends something made from a[-1], every round goes on from the one before.', example: 'a = [80], then a.append(a[-1] - 2) three times: [80, 78, 76, 74].', cards: [
    { id: 'latest', ask: 'a = [5, 8, 2]. What is `a[-1]`?', answer: 2, unit: '', tolerance: 0 },
  ] },
  { id: 'doublestar', step: 'testcup', term: '** (Python)', means: 'Raises a number to an exponent. It comes before × and ÷, and those come before + and −.', example: '2 ** 3 is 8, and 5 * 2 ** 3 is 40.', cards: [
    { id: 'four', ask: 'What is `10 ** 2` in Python?', answer: 100, unit: '', tolerance: 0, slips: [{ value: 20, say: 'That is `10 * 2`. Two stars mean 10 × 10.' }] },
  ] },
  { id: 'newsituation', step: 'testcup', term: 'A new situation', means: 'The hardest test of a model: use it on something it was not made for, such as a cold drink with a model for hot tea. If it is right there too, the idea behind it is probably right.', example: 'Milk from the fridge, 5 °C: the model said 15.5 °C after an hour, and 15.4 was measured.', cards: [
    { id: 'which', ask: 'Which tells you more about a model: one more reading of the *same* kind, or a *new* situation?', accept: ['new', 'new situation', 'new one'], answer: 'a new situation' },
  ] },
  { id: 'askmodel', step: 'questions', term: 'What if?', means: 'A tested model can be asked things that are hard to try out. Change one thing, keep all the others the same, and compare.', example: 'Milk now or in ten minutes? The model says that coffee with milk in it from the start ends up 1.7 degrees warmer.', cards: [
    { id: 'until', ask: 'You want a loop that goes on *until* the tea is cool enough. Which Python word begins it: `for` or `while`?', accept: ['while'], answer: 'while' },
  ] },
  { id: 'stepsize', step: 'finer', term: 'Step size', means: 'How much time one round of a model stands for. If it is too big, the answer is wrong. Halve it: if the answer stays the same, it was small enough.', example: 'The tea after an hour: 8 °C with one step of 60 minutes (nonsense), 37.9 with steps of a minute.', cards: [
    { id: 'word', ask: 'What do we call how much time one round of a model stands for?', accept: ['step size', 'step', 'time step', 'size of the step', 'stepsize'], answer: 'the step size' },
    { id: 'count', ask: 'A model has a step size of 0.5 minutes. How many rounds does it need for 10 minutes?', answer: 20, unit: 'rounds', tolerance: 0 },
  ] },
]
