// The "Model it" half of lesson 1: the same shape as the steps in temperature.js, plus `code`:
// the tasks in which the learner builds the model as a Python program.
import { CHECK_CODE, GRAPH_CODE, LIMITS_CODE, RULE_CODE } from './bottleProgram.js'

export const modelSteps = [
  {
    id: 'graph', part: 'model', title: 'See the measurements', words: ['graph', 'axis'], problems: ['axes'], code: GRAPH_CODE,
    read: `
Everything so far has led to this. You're going to build a **model**: a rule that takes a number you know and gives you one you don't. It has to come from measurements, so we start there.

Here is a sealed bottle of air. Somebody warmed it, waited until it settled, and read the pressure, five times. (The numbers are invented, but they wobble the way real ones do.)

| Temperature | Pressure |
|---|---|
| 10 °C | 93.6 kPa |
| 25 °C | 98.0 kPa |
| 40 °C | 103.5 kPa |
| 55 °C | 107.9 kPa |
| 70 °C | 113.2 kPa |

You can see that the pressure goes up. But does it go up evenly, or faster and faster? A table hides that. A picture shows it at once, and that picture is a **graph**.

A graph has two number lines, each called an **axis**:

- **Along the bottom** goes the thing that was *chosen*. Here that's the temperature: somebody decided to warm the bottle to 10, 25, 40 degrees.
- **Up the side** goes the thing that was *read off*. Here that's the pressure: nobody chose it, the bottle answered.

Each measurement becomes **one dot**. The first one goes 10 to the right and 93.6 up. That dot says two things at once: "at 10 °C" and "it was 93.6 kPa".

You could draw this on paper. But we'll do it in **Python**, the language that most scientists use for this. The computer does the drawing, and you make the decisions: what goes where, how much to show, and what it all means. You'll write one program, a line or two at a time, and by the end of this part it *is* your model.

**New to Python?** That's fine. Every kind of line is explained before you need it.`,
    worked: { ask: 'Somebody waters four plants with 0, 50, 100 and 150 ml a day, and measures their height after a month. What goes on which axis?', steps: [
      'What was chosen? The amount of water. So it goes along the bottom, in ml a day.',
      'What was read off? The height. So it goes up the side, in cm.',
      'Each plant is one dot. Four plants, four dots.',
    ] },
    again: `A graph is like a map of a town with streets and avenues. To find a house you need two numbers: how far across, and how far up. Every measurement also comes with two numbers, so every measurement has its own spot on the map. The bottom street is always for the number you picked. The way up is for the number that nature gave back.`,
  },
  {
    id: 'rule', part: 'model', title: 'Find the rule', words: ['slope', 'starting value'], problems: ['slope', 'start'], code: RULE_CODE,
    read: `
Look at your dots. They lie almost on a **straight line**. Not exactly, since every measurement is a bit off. But there's no bend in them, and that tells you what kind of rule to look for: one that goes up by the **same amount for every degree**.

A straight line is fixed by only two numbers:

- **The starting value:** the pressure at 0 °C, where counting starts.
- **The slope:** how much the pressure changes for each degree.

Once you know those two, you know the line everywhere: begin at the starting value, and add one slope for each degree.

**pressure = starting value + slope × temperature**

That sentence is a model. People who write it often get tired of writing words, so they use letters as short names: P for the pressure and T for the temperature in °C. It's the same sentence, only shorter.

In your program you'll find that line twice. First **by eye**: you guess the two numbers, look, and improve them. Then **with numbers**, worked out from two of your dots.

**What if it goes down?** A candle is 200 mm tall, and 60 minutes later it's 170 mm. The change is 170 − 200 = −30 mm. For each minute that's −30 ÷ 60 = **−0.5 mm**. The rule works just the same, with a slope below zero: every minute takes something away.`,
    worked: { ask: 'A tank holds 32 litres after 10 minutes and 56 litres after 40 minutes. It fills evenly. What are the slope and the starting value?', steps: [
      'Change in litres: 56 − 32 = 24.',
      'Change in minutes: 40 − 10 = 30.',
      'Slope: 24 ÷ 30 = **0.8** litres for each minute.',
      'Now go back to the start. In the first 10 minutes, 10 × 0.8 = 8 litres came in.',
      'So the starting value was 32 − 8 = **24** litres.',
      'The model: litres = 24 + 0.8 × minutes. Check it with the other reading: 24 + 0.8 × 40 = 56.',
    ] },
    again: `A taxi charges a fixed amount when you get in, and then the same amount for every kilometre. If you know what 10 km cost and what 40 km cost, the difference paid for exactly 30 km, so you can find the price of one. Then take 10 of those off the first bill, and what's left is the fixed amount. The fixed amount is the starting value, and the price per kilometre is the slope.`,
  },
  {
    id: 'check', part: 'model', title: 'Test it on something new', words: ['predict', 'residual'], problems: ['predict', 'miss'], code: CHECK_CODE,
    read: `
You have a model: **pressure = 90.3 + 0.327 × temperature**. Is it any good?

It fits the five dots. But that proves very little, because you *made* it from those dots. It's like marking your own homework with the answers beside you.

The real test is a measurement the model has never seen, and I kept one back. To **predict** is to say the number *before* you know it. That's what makes it a fair test, because you can't bend the answer afterwards.

Then compare. What is left over, *measured minus predicted*, is the miss. Its proper name is the **residual**.

**When is a miss small enough?** Small compared with what? Look at the misses that you already have. They show how much these measurements wobble anyway. If the new miss is about that size or smaller, the model did as well as anyone could expect.

**Look at the pattern too, not only the size.** Wobble has no order: some misses above zero, some below, mixed up. If they go up steadily, or make a curve, they're telling you that the rule has the wrong shape.

So your program is about to get three new parts: the misses, a prediction, and a graph of the misses alone.`,
    worked: { ask: 'The candle model says: height = 200 − 0.5 × minutes. After 90 minutes you measure 153 mm. What did the model predict, and what is the residual?', steps: [
      'In 90 minutes, 90 × 0.5 = 45 mm burns away.',
      'Prediction: 200 − 45 = **155 mm**.',
      'Residual: measured minus predicted, 153 − 155 = **−2 mm**.',
      'Below zero means that the candle was shorter than the model said.',
    ] },
    again: `A friend says they've worked out the rule of a card trick. They explain every trick you've already seen, but that's easy: they've seen them too. So you say, "Then tell me the next card *before* you turn it over." If they're right, or as near as the trick allows, you start to believe them. A model earns trust the same way.`,
  },
  {
    id: 'limits', part: 'model', title: 'Use it, and find where it breaks', words: ['extrapolat'], problems: ['backwards', 'limits'], code: LIMITS_CODE,
    read: `
A model that has passed its test can do work for you.

**Forwards.** Give it a temperature, get a pressure, without warming anything.

**Backwards.** This is the good one. You know the pressure and want the temperature. Then the bottle *is a thermometer*. Real gas thermometers work in just this way, and with great care they are among the best there are.

**And where does it break?** Every model has a place where it stops being true. Ask two questions:

1. **Where did I measure?** Between 10 and 85 °C. In between, the model stands on firm ground.
2. **What could change outside of that?** Everything. Going past your measurements is called **extrapolation**, and the further you go, the more you're trusting instead of knowing.

You'll push your model down to where the pressure is gone, and see how close it comes to absolute zero. A real bottle would let you down long before that: far below −100 °C the air in it begins to turn liquid, and then the straight line is simply not true any more. Hot is no better. Glass softens, seals leak.

So a finished model is never only a rule. It comes with a label:

> pressure = 90.3 + 0.327 × temperature, for this bottle, from 10 to 85 °C, right to within about 0.5 kPa.

Your last piece of code will put that label into the model itself.

**What you're finishing here is the whole of modelling:** ask, measure, look, find a rule, test it on something new, and say where it holds. Every model in this course goes round the same loop, however hard the maths gets.`,
    worked: { ask: 'The tank model is: litres = 24 + 0.8 × minutes, and it was measured during the first hour. When are there 60 litres in it? And what does it say about minute 500?', steps: [
      'Undo the last thing first: 60 − 24 = 36 litres came in since the start.',
      '36 ÷ 0.8 = **45 minutes**. That\'s inside the first hour, so we can trust it.',
      'Minute 500: 24 + 0.8 × 500 = 424 litres. The sum is right, but the tank may hold only 100.',
      'The model knows nothing about the rim of the tank. **We** have to know it.',
    ] },
    again: `A child grows 6 cm a year, year after year, from 4 to 10. That's a good model, and it will tell you nicely how tall they were at 7. It also says that they'll be over 4 metres tall at 60. Nothing went wrong in the arithmetic. The model was simply asked about a time it knew nothing about. Always ask where the measurements stopped.`,
  },
]

export const MODEL_GLOSSARY = [
  { id: 'graph', step: 'graph', term: 'Graph', means: 'A picture of measurements. Each one is a dot: as far to the right as the number that was chosen, and as far up as the number that was read off.', example: 'A dot at 10 °C and 93.6 kPa says: at 10 °C, the pressure was 93.6 kPa.', cards: [
    { id: 'dots', ask: 'You made 7 measurements. How many dots does your graph have?', answer: 7, unit: 'dots', tolerance: 0 },
  ] },
  { id: 'axis', step: 'graph', term: 'Axis', means: 'One of the two number lines of a graph. What was chosen goes along the bottom, and what was read off goes up the side. Both need their unit.', example: 'Temperature in °C along the bottom, pressure in kPa up the side.', cards: [
    { id: 'chosen', ask: 'Where on a graph does the number go that you *chose*: along the bottom, or up the side?', accept: ['bottom', 'along the bottom', 'along bottom', 'on the bottom', 'at the bottom'], answer: 'along the bottom' },
  ] },
  { id: 'model', step: 'graph', term: 'Model', means: 'A rule that takes a number you know and gives you one you don\'t. It comes from measurements, and it holds only where it has been tested.', example: 'litres = 24 + 0.8 × minutes.', cards: [
    { id: 'word', ask: 'What do we call a rule, made from measurements, that turns a number you know into one you don\'t?', accept: ['model'], answer: 'a model' },
  ] },
  { id: 'list', step: 'graph', term: 'List (Python)', means: 'Several values in order, between square brackets. Each has a place, counted from 0. The last one can also be called -1.', example: 'height = [200, 190.5, 179.6, 170]. Then height[0] is 200, and height[-1] is 170.', cards: [
    { id: 'first', ask: 'In Python, a = [7, 9, 4]. What is a[0]?', answer: 7, unit: '', tolerance: 0, slips: [{ value: 9, say: 'Python counts places from 0, so a[1] is the second one.' }] },
  ] },
  { id: 'limitsofaxis', step: 'graph', term: 'xlim and ylim (Python)', means: 'Where an axis of your graph begins and ends. xlim is for the bottom, ylim for the side. The question you ask of the graph decides which view is good.', example: 'plt.ylim(0, 140) shows how big a change is, compared with everything. plt.ylim(80, 125) shows whether the dots bend.', cards: [
    { id: 'side', ask: 'Which command sets where the *side* of a graph begins and ends: plt.xlim or plt.ylim?', accept: ['ylim', 'plt.ylim', 'plt.ylim()'], answer: 'plt.ylim' },
  ] },
  { id: 'function', step: 'rule', term: 'Function (Python)', means: 'A piece of code with a name. You give it something, and it gives something back. A model you can use is a function.', example: 'def candle(m): return 200 - 0.5 * m. Then candle(10) is 195.', cards: [
    { id: 'word', ask: 'In a Python function, which word hands the answer back?', accept: ['return'], answer: 'return' },
    { id: 'use', ask: 'def f(t): return 10 + 2 * t. What does f(3) give?', answer: 16, unit: '', tolerance: 0, slips: [{ value: 36, say: 'The × comes before the +: 2 × 3 first.' }] },
  ] },
  { id: 'slope', step: 'rule', term: 'Slope', means: 'How much one thing changes for each step of the other. On a graph, it is how steep the line is. If the thing gets smaller, the slope is below zero.', example: 'A candle that loses 30 mm in 60 minutes: −30 ÷ 60 = −0.5 mm for each minute.', cards: [
    { id: 'word', ask: 'A tank gains 0.8 litres every minute. What do we call that 0.8 in the rule?', accept: ['slope'], answer: 'the slope' },
    { id: 'how', ask: 'The pressure changed by 20 kPa over 50 degrees. What is the slope, in kPa for each degree?', answer: 0.4, unit: 'kPa', tolerance: 0.001 },
  ] },
  { id: 'startingvalue', step: 'rule', term: 'Starting value', means: 'What the rule gives when the number you know is 0. On a graph, it is where the line crosses the side at 0.', example: 'In litres = 24 + 0.8 × minutes, there were 24 litres at the start.', cards: [
    { id: 'read', ask: 'height = 200 − 0.5 × minutes. How tall was the candle when it was lit, in mm?', answer: 200, unit: 'mm', tolerance: 0 },
  ] },
  { id: 'loop', step: 'check', term: 'Loop (Python)', means: 'Code that is done once for every value in a list. The lines that belong to it are moved in by 4 spaces.', example: 'for t in temperature: print(t) writes each temperature on its own line.', cards: [
    { id: 'word', ask: 'Which Python word begins a line that goes through every value in a list?', accept: ['for'], answer: 'for' },
  ] },
  { id: 'prediction', step: 'check', term: 'Prediction', means: 'What a model says a number will be, said before anybody looks.', example: 'The model said 118.1 kPa for 85 °C. Then the reading came: 118.4.', cards: [
    { id: 'why', ask: 'To test a model fairly, do you compare it with measurements it was *made from*, or with *new* ones?', accept: ['new', 'new ones', 'new measurements', 'with new ones', 'with new'], answer: 'new ones' },
  ] },
  { id: 'residual', step: 'check', term: 'Residual (the miss)', means: 'Measured minus predicted. Above zero: the real thing was more than the model said. Below zero: it was less.', example: 'Measured 153 mm, predicted 155 mm: the residual is −2 mm.', cards: [
    { id: 'order', ask: 'The model said 50, and you measured 47. What is the residual?', answer: -3, unit: '', tolerance: 0, slips: [{ value: 3, say: 'The size is right. It\'s measured minus predicted.' }] },
    { id: 'word', ask: 'What is the proper word for "measured minus predicted"?', accept: ['residual', 'residuals'], answer: 'the residual' },
  ] },
  { id: 'extrapolation', step: 'limits', term: 'Extrapolation', means: 'Using a model beyond the place where it was measured. The further you go, the less you know.', example: 'A child who grows 6 cm a year will not be 4 metres tall at 60.', cards: [
    { id: 'word', ask: 'What do we call using a model beyond the place where we measured?', accept: ['extrapolation', 'extrapolating', 'extrapolate', 'to extrapolate'], answer: 'extrapolation' },
  ] },
]
