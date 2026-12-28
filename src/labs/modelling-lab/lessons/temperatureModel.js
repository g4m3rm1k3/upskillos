// The "Model it" half of lesson 1: the same shape as the steps in temperature.js.
export const modelSteps = [
  {
    id: 'graph', part: 'model', title: 'See the measurements', words: ['graph', 'axis'], problems: ['axes'], figure: 'place', figureFirst: true,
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

Each measurement becomes **one dot**. For the first one, go 10 to the right and then up to 93.6, and put a dot there. The dot says two things at once: "at 10 °C" and "it was 93.6 kPa".

**Write the units on both axes.** A dot at "10 and 93.6" means nothing until you know that it's °C and kPa.

Our side axis starts at 80, not at 0. All the readings are between 93 and 114, so starting at 0 would squeeze them into a thin strip at the top. That's allowed, but you must notice it when you read a graph. It makes changes look bigger than they are.

Now put the five dots on the graph yourself.`,
    worked: { ask: 'Somebody waters four plants with 0, 50, 100 and 150 ml a day, and measures their height after a month. What goes on which axis?', steps: [
      'What was chosen? The amount of water. So it goes along the bottom, in ml a day.',
      'What was read off? The height. So it goes up the side, in cm.',
      'Each plant is one dot. Four plants, four dots.',
    ] },
    again: `A graph is like a map of a town with streets and avenues. To find a house you need two numbers: how far across, and how far up. Every measurement also comes with two numbers, so every measurement has its own spot on the map. The bottom street is always for the number you picked. The way up is for the number that nature gave back.`,
  },
  {
    id: 'rule', part: 'model', title: 'Find the rule', words: ['slope', 'starting value'], problems: ['slope', 'start'], figure: 'fit', figureFirst: true,
    read: `
Look at your dots. They lie almost on a **straight line**. Not exactly, since every measurement is a bit off. But there's no bend in them, and that tells you what kind of rule to look for: one that goes up by the **same amount for every degree**.

A straight line is fixed by only two numbers:

- **The starting value:** the pressure at 0 °C, where counting starts.
- **The slope:** how much the pressure changes for each degree.

Once you know those two, you know the line everywhere: begin at the starting value, and add one slope for each degree.

**pressure = starting value + slope × temperature**

That sentence is a model. People who write it often get tired of writing words, so they use letters as short names: P for the pressure and T for the temperature in °C. It's the same sentence, only shorter.

First find the line **by eye**. Move the two sliders until the line goes through the middle of the dots. The red bars show how far each dot is from the line. No line can make all of them disappear. The best you can do is keep them all small.

Then find it **with numbers**, from two of the dots. We take the first and the last, because they're far apart. Each reading is wrong by a little, and over a long distance that little matters less.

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
    id: 'check', part: 'model', title: 'Test it on something new', words: ['predict', 'residual'], problems: ['predict', 'miss'], figure: 'check',
    read: `
You have a model: **pressure = 90.3 + 0.327 × temperature**. Is it any good?

It fits the five dots. But that proves very little, because you *made* it from those dots. It's like marking your own homework with the answers beside you.

The real test is a measurement the model has never seen. I kept one back: the bottle was also warmed to **85 °C**, and the pressure was read. Before you look at the reading, let the model say what it should be. To **predict** is to say the number *before* you know it. That's what makes it a fair test, because you can't bend the answer afterwards.

Then compare. The reading was **118.4 kPa**. What is left over, *measured minus predicted*, is the miss. Its proper name is the **residual**.

**Is the miss small enough?** Small compared with what? Look at the misses you already had with the five dots. The biggest one was about 0.5 kPa. That's how much these measurements wobble anyway. If the new miss is about that size or smaller, the model did as well as anyone could expect. If it were 5 kPa, something would be wrong.

**Look at the pattern too, not only the size.** In the lower graph you see just the misses. Some are above zero, some below, in no order. That's what wobble looks like. If they went up steadily, or made a curve, they'd be telling you that the rule has the wrong shape.`,
    worked: { ask: 'The candle model says: height = 200 − 0.5 × minutes. After 90 minutes you measure 153 mm. What did the model predict, and what is the residual?', steps: [
      'In 90 minutes, 90 × 0.5 = 45 mm burns away.',
      'Prediction: 200 − 45 = **155 mm**.',
      'Residual: measured minus predicted, 153 − 155 = **−2 mm**.',
      'Below zero means that the candle was shorter than the model said.',
    ] },
    again: `A friend says they've worked out the rule of a card trick. They explain every trick you've already seen, but that's easy: they've seen them too. So you say, "Then tell me the next card *before* you turn it over." If they're right, or as near as the trick allows, you start to believe them. A model earns trust the same way.`,
  },
  {
    id: 'limits', part: 'model', title: 'Use it, and find where it breaks', words: ['extrapolat'], problems: ['backwards', 'limits'], figure: 'limits',
    read: `
A model that has passed its test can do work for you.

**Forwards.** Give it a temperature, get a pressure, without warming anything.

**Backwards.** This is the good one. Suppose the bottle reads 100 kPa. How warm is it? Undo the rule, last thing first: take off the starting value, and then divide by the slope. So the bottle *is a thermometer* now. Real gas thermometers work in just this way, and with great care they are among the best there are.

**And where does it break?** Every model has a place where it stops being true. Ask two questions:

1. **Where did I measure?** Between 10 and 85 °C. In between, the model stands on firm ground.
2. **What could change outside of that?** Everything. Going past your measurements is called **extrapolation**, and the further you go, the more you're trusting instead of knowing.

Try it: when does our model say that the pressure is gone? 90.3 ÷ 0.327 = 276 degrees below 0 °C. The true value is 273.15. So five wobbly readings from an ordinary bottle come within 3 degrees of absolute zero, more than 270 degrees from anything we measured. That's impressive. It's also **3 degrees wrong**, because a tiny error in the slope grows with distance.

And a real bottle would let you down long before that: far below −100 °C the air in it begins to turn liquid, and then the straight line is simply not true any more. Hot is no better. Glass softens, seals leak.

So a finished model is never only a rule. It comes with a label:

> pressure = 90.3 + 0.327 × temperature, for this bottle, from 10 to 85 °C, right to within about 0.5 kPa.

**What you just did is the whole of modelling:** ask, measure, look, find a rule, test it on something new, and say where it holds. Every model in this course goes round the same loop, however hard the maths gets.`,
    worked: { ask: 'The tank model is: litres = 24 + 0.8 × minutes, and it was measured during the first hour. When are there 60 litres in it? And what does it say about minute 500?', steps: [
      'Undo the last thing first: 60 − 24 = 36 litres came in since the start.',
      '36 ÷ 0.8 = **45 minutes**. That\'s inside the first hour, so we can trust it.',
      'Minute 500: 24 + 0.8 × 500 = 424 litres. The sum is right, but the tank may hold only 100.',
      'The model knows nothing about the rim of the tank. **We** have to know it.',
    ] },
    again: `A child grows 6 cm a year, year after year, from 4 to 10. That's a good model, and it will tell you nicely how tall they were at 7. It also says that they'll be over 4 metres tall at 60. Nothing went wrong in the arithmetic. The model was simply asked about a time it knew nothing about. Always ask where the measurements stopped.`,
  },
]

export const MODEL_DERIVE = {
  rule: { term: 'slope', intro: 'Now with numbers. We use the first reading (10 °C, 93.6 kPa) and the last one (70 °C, 113.2 kPa).', lines: [
    { goal: 'How much did the pressure change between them?', op: '−', parts: [
      ['the last pressure, in kPa', 113.2, 'The later reading comes first, so that a rise comes out above zero.'],
      ['the first pressure, in kPa', 93.6, 'We take away where it was before.'],
    ], result: 19.6, unit: 'kPa', because: 'The pressure rose by 19.6 kPa.' },
    { goal: 'Over how many degrees?', op: '−', parts: [
      ['the last temperature, in °C', 70, 'Keep the same order as before: last one first.'],
      ['the first temperature, in °C', 10, 'And take away the first.'],
    ], result: 60, unit: 'degrees', because: 'The bottle was warmed by 60 degrees.' },
    { goal: 'How much is that for one degree?', op: '÷', parts: [
      ['the change in pressure, in kPa', 19.6, 'This much altogether.'],
      ['the change in temperature, in degrees', 60, 'Shared equally over 60 degrees.'],
    ], result: 0.327, unit: 'kPa', because: 'That\'s the slope: 0.327 kPa more for every degree.' },
    { goal: 'How much of the first reading came from warming up to 10 °C?', op: '×', parts: [
      ['the first temperature, in °C', 10, 'The bottle had already been warmed by this much.'],
      ['the slope, in kPa', 0.327, 'And every degree added this much.'],
    ], result: 3.27, unit: 'kPa', because: '3.27 kPa were added on the way up from 0 °C.' },
    { goal: 'So what was it at 0 °C?', op: '−', parts: [
      ['the first pressure, in kPa', 93.6, 'This is what was read at 10 °C.'],
      ['what those 10 degrees added, in kPa', 3.27, 'Take it off, and you\'re back at 0 °C.'],
    ], result: 90.3, unit: 'kPa', because: 'That\'s the starting value. Your model: pressure = 90.3 + 0.327 × temperature.' },
  ] },
  check: { term: 'residual', intro: 'The bottle is at 85 °C. Let your model speak first, and then compare.', lines: [
    { goal: 'How much does the model add for 85 degrees?', op: '×', parts: [
      ['the temperature, in °C', 85, 'A temperature the model has never seen.'],
      ['the slope, in kPa', 0.327, 'What each degree adds.'],
    ], result: 27.8, unit: 'kPa', because: '85 degrees add 27.8 kPa.' },
    { goal: 'What pressure does it predict?', op: '+', parts: [
      ['the starting value, in kPa', 90.3, 'Where the line begins, at 0 °C.'],
      ['what the 85 degrees add, in kPa', 27.8, 'And up we go.'],
    ], result: 118.1, unit: 'kPa', because: 'The model has made its promise: 118.1 kPa.' },
    { goal: 'How far off is it?', op: '−', parts: [
      ['the pressure that was measured, in kPa', 118.4, 'What the bottle really did. It comes first, because it\'s the truth we compare with.'],
      ['the pressure the model predicted, in kPa', 118.1, 'What the model said.'],
    ], result: 0.3, unit: 'kPa', because: 'Only 0.3 kPa, and the readings wobble by up to 0.5 anyway. Your model passed.' },
  ] },
  limits: { term: 'extrapolation', intro: 'Your bottle reads 100 kPa. Use the model backwards, as a thermometer. Then push it far too far.', lines: [
    { goal: 'How much of the 100 kPa came from warming?', op: '−', parts: [
      ['the reading, in kPa', 100, 'All of the pressure.'],
      ['the starting value, in kPa', 90.3, 'This was there at 0 °C already. We added it last, so we take it off first.'],
    ], result: 9.7, unit: 'kPa', because: '9.7 kPa came from warming.' },
    { goal: 'How many degrees does that take?', op: '÷', parts: [
      ['the part that came from warming, in kPa', 9.7, 'This has to be explained by degrees.'],
      ['the slope, in kPa', 0.327, 'Each degree explains this much.'],
    ], result: 29.7, unit: '°C', because: 'The bottle is at 29.7 °C. You\'ve built a thermometer.' },
    { goal: 'Now too far: after how many degrees of cooling is the pressure gone?', op: '÷', parts: [
      ['the starting value, in kPa', 90.3, 'All the pressure there is at 0 °C.'],
      ['the slope, in kPa', 0.327, 'What each degree takes away.'],
    ], result: 276.1, unit: 'degrees', because: 'The model says −276 °C. The truth is −273.15 °C. Close, but 3 degrees off, because we went so far past our measurements.' },
  ] },
}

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
  { id: 'slope', step: 'rule', term: 'Slope', means: 'How much one thing changes for each step of the other. On a graph, it is how steep the line is. If the thing gets smaller, the slope is below zero.', example: 'A candle that loses 30 mm in 60 minutes: −30 ÷ 60 = −0.5 mm for each minute.', cards: [
    { id: 'word', ask: 'A tank gains 0.8 litres every minute. What do we call that 0.8 in the rule?', accept: ['slope'], answer: 'the slope' },
    { id: 'how', ask: 'The pressure changed by 20 kPa over 50 degrees. What is the slope, in kPa for each degree?', answer: 0.4, unit: 'kPa', tolerance: 0.001 },
  ] },
  { id: 'startingvalue', step: 'rule', term: 'Starting value', means: 'What the rule gives when the number you know is 0. On a graph, it is where the line crosses the side at 0.', example: 'In litres = 24 + 0.8 × minutes, there were 24 litres at the start.', cards: [
    { id: 'read', ask: 'height = 200 − 0.5 × minutes. How tall was the candle when it was lit, in mm?', answer: 200, unit: 'mm', tolerance: 0 },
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
