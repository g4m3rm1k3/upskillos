// The program that the learner writes in "Model it": one file, a few lines at a time.
// A task shows its new Python on a candle (`teach`) and asks for it on the bottle: `ask` is the goal, and
// `steps` say one thing each and name the line they're about, so ../places.js can mark it in the
// learner's program. The last step says what a run should show. `lines` is the answer,
// `program` the whole file with that answer in it. `checks` run in the learner's own variables
// after their code (helpers in ../python.js). The first one that fails says its `say`, in which
// {…} is worked out by Python. programs.test.js runs all of it in real Python.
const DATA = `temperature = [10, 25, 40, 55, 70]
pressure = [93.6, 98.0, 103.5, 107.9, 113.2]`
const IMPORT = 'import matplotlib.pyplot as plt'
const DOTS = 'plt.scatter(temperature, pressure)'
const LABELS = `plt.xlabel("temperature in °C")
plt.ylabel("pressure in kPa")`
const WHOLE = `plt.xlim(0, 100)
plt.ylim(0, 140)`
const CLOSE = `plt.xlim(0, 100)
plt.ylim(80, 125)`
const SHOW = 'plt.show()'
const GUESS = `start = 86
slope = 0.2`
const BETTER = `start = 90
slope = 0.33`
const RULE = `def rule(t):
    return start + slope * t`
const LINE = 'plt.plot([0, 100], [rule(0), rule(100)])'
const SLOPE = `rise = pressure[-1] - pressure[0]
degrees = temperature[-1] - temperature[0]
slope = rise / degrees
print(slope)`
const START = `added = slope * temperature[0]
start = pressure[0] - added
print(start)`
const MISSES = `misses = []
for t, p in zip(temperature, pressure):
    miss = p - rule(t)
    misses.append(miss)
    print(t, miss)`
const WORST = `sizes = []
for miss in misses:
    sizes.append(abs(miss))
print(max(sizes))`
const PREDICT = `prediction = rule(85)
print(prediction)`
const MEASURE = `measured = 118.4
new_miss = measured - prediction
print(new_miss)`
const RED = 'plt.scatter([85], [measured], color="red")'
const SECOND = `plt.figure()
plt.scatter(temperature, misses)
plt.axhline(0)`
const BACK = `def thermometer(p):
    added = p - start
    return added / slope
print(thermometer(100))`
const COLD = `cold = thermometer(0)
print(cold)`
const FAR = 'plt.plot([cold, 100], [0, rule(100)])'
const FARVIEW = `plt.xlim(-300, 100)
plt.ylim(0, 130)`
const CAREFUL = `def careful(t):
    if t < 10 or t > 85:
        print("Nobody measured at", t, "°C. This is a guess.")
    return rule(t)
print(careful(50))
print(careful(-200))`
const file = (...blocks) => blocks.join('\n\n')

// Checks that more than one task needs.
const has = (name, say) => ({ test: `'${name}' in globals()`, say: say ?? `Your program has nothing called \`${name}\` yet. One of the numbered steps makes it. Is the name spelled exactly like that?` })
const shown = { test: 'len(_shown) > 0', say: 'No graph was shown. End your program with `plt.show()`, after everything that draws.' }
const dots = { test: 'all(any(_near(d, pair) for d in _dots()) for pair in zip(temperature, pressure))', say: 'The five dots aren\'t right. Keep `plt.scatter(temperature, pressure)`, before `plt.show()`.' }

export const GRAPH_CODE = [
  { id: 'data', title: 'Give Python the measurements', teach: `
Everything you build from here on goes into **one program**. It starts empty and grows by a line or two at a time.

A **list** holds several values in order, between square brackets, with commas between them. You give it a name with \`=\`. Here is a candle, measured four times:

~~~python
minutes = [0, 20, 40, 60]
height = [200, 190.5, 179.6, 170]
~~~

The two lists belong together *by position*. The first height was read at the first time, the second at the second.`,
    ask: 'The bottle\'s five measurements, as two lists:\n\n| °C | 10 | 25 | 40 | 55 | 70 |\n|---|---|---|---|---|---|\n| **kPa** | 93.6 | 98.0 | 103.5 | 107.9 | 113.2 |',
    steps: [
      { add: 'temperature', do: 'Make a list called `temperature` with the five numbers of the °C row.' },
      { add: 'pressure', do: 'Make a list called `pressure` with the five numbers of the kPa row.' },
      'Press Run. It draws nothing yet. The graph is the next task.',
    ],
    hint: 'Two lines, just like the candle\'s. Only the names and the numbers change. A decimal point is a point, and the comma separates the values.',
    lines: DATA, program: DATA,
    checks: [has('temperature'), has('pressure'),
      { test: 'len(temperature) == 5 and len(pressure) == 5', say: 'There should be 5 values in each list. You have {len(temperature)} temperatures and {len(pressure)} pressures. Is a comma missing, or used where a decimal point belongs?' },
      { test: 'temperature == [10, 25, 40, 55, 70]', say: 'Compare your temperatures with the table: {temperature}.' },
      { test: 'pressure == [93.6, 98, 103.5, 107.9, 113.2]', say: 'Compare your pressures with the table: {pressure}.' }],
    because: 'Nothing appeared, and that\'s right: you only gave the numbers names. From now on you say `pressure`, and never type those five numbers again.' },

  { id: 'scatter', title: 'Draw them', teach: `
Python can't draw by itself. Drawing is in a **library**, a collection of code that other people wrote. This one is matplotlib, and scientists use it every day.

~~~python
import matplotlib.pyplot as plt

plt.scatter(minutes, height)
plt.show()
~~~

- \`import … as plt\` fetches the library and gives it a short name. It goes at the very top of the program.
- \`plt.scatter(a, b)\` takes the two lists in pairs and puts a dot for each pair. **What you give first goes along the bottom.** What you give second goes up the side.
- \`plt.show()\` says: the picture is finished, show it. It stays the **last** line. Whatever is drawn after it is too late.`,
    ask: 'Draw the bottle\'s five measurements as dots.',
    steps: [
      { add: 'import', do: 'Write `import matplotlib.pyplot as plt`. It has to be the first line.' },
      { add: 'plt.scatter', do: 'Draw the dots with `plt.scatter(…)`. Between the brackets go your two lists. Which one belongs along the bottom? That one goes first.' },
      { add: 'plt.show', do: 'Write `plt.show()`. It has to be the last line.' },
      'Press Run. You should see five dots that climb.',
    ],
    hint: 'The temperature was chosen, so it goes along the bottom, and that means first in the brackets.',
    lines: file(IMPORT, `${DOTS}\n${SHOW}`), program: file(IMPORT, DATA, `${DOTS}\n${SHOW}`),
    checks: [shown,
      { test: 'len(_dots()) > 0', say: 'A graph was shown, but there are no dots on it. `plt.scatter(…)` has to come before `plt.show()`.' },
      { test: 'not _close(_dots(), list(zip(pressure, temperature)))', say: 'The dots are there, but the pressure is along the bottom. What was *chosen* goes along the bottom, so give `temperature` first.' }, dots],
    because: 'Five dots, and they climb. You never said how big the graph should be, so matplotlib picked: just enough to fit the dots. That was *its* choice, and soon you\'ll make your own.' },

  { id: 'labels', title: 'Say what the numbers are', teach: `
Look at your graph as if you'd never seen the table. 95 *what*? Nobody can tell. A graph without names and units is a picture of nothing.

~~~python
plt.xlabel("time in minutes")
plt.ylabel("height in mm")
~~~

\`x\` is the name for the direction along the bottom, and \`y\` for the direction up the side. The text goes between quotation marks, so that Python takes it as text and not as code.`,
    ask: 'Give both axes a name with its unit.',
    steps: [
      { add: 'plt.xlabel', do: 'Name the bottom: `plt.xlabel("…")`, with the temperature and its unit, °C. (Just `C` is fine if your keyboard has no ° sign.)' },
      { add: 'plt.ylabel', do: 'Name the side: `plt.ylabel("…")`, with the pressure and its unit, kPa.' },
      'Press Run. Both names should be on the graph.',
    ],
    hint: 'Two lines, somewhere after `plt.scatter` and before `plt.show()`. The bottom is the temperature in °C, the side is the pressure in kPa.',
    lines: LABELS, program: file(IMPORT, DATA, `${DOTS}\n${LABELS}\n${SHOW}`),
    checks: [shown,
      { test: '_names()[0].strip() and _names()[1].strip()', say: 'One of the axes still has no name. Both lines have to come before `plt.show()`.' },
      { test: "'temp' in _names()[0].lower() and 'press' in _names()[1].lower()", say: 'Along the bottom it says “{_names()[0]}”, and up the side “{_names()[1]}”. The bottom should say temperature, and the side pressure.' },
      { test: "'c' in _names()[0].lower().replace('temperature', '') and 'kpa' in _names()[1].lower()", say: 'The names are right. Now add the units: °C along the bottom and kPa up the side.' }],
    because: 'Now the graph can speak for itself. Do this every time, before you look at anything else.' },

  { id: 'whole', title: 'Look at it from zero', teach: `
How steep do the dots climb? Careful: that depends on how much of the side you show. You decide it with two lines:

~~~python
plt.xlim(0, 60)
plt.ylim(0, 220)
~~~

\`lim\` is short for *limits*: the first number is where the axis begins, and the second is where it ends. This shows the candle from 0 to 60 minutes and from 0 to 220 mm.`,
    ask: 'Show the graph with both axes starting at 0.',
    steps: [
      { add: 'plt.xlim', do: 'Let the bottom run from 0 to 100, with `plt.xlim(…)`.' },
      { add: 'plt.ylim', do: 'Let the side run from 0 to 140, with `plt.ylim(…)`.' },
      'Press Run. How steep does it look now?',
    ],
    hint: '`xlim` is for the bottom, `ylim` for the side. Put both before `plt.show()`.',
    lines: WHOLE, program: file(IMPORT, DATA, `${DOTS}\n${LABELS}\n${WHOLE}\n${SHOW}`),
    checks: [shown,
      { test: '_close(_bottom(), [0, 100])', say: 'The bottom runs from {_bottom()[0]:.0f} to {_bottom()[1]:.0f}. It should run from 0 to 100.' },
      { test: '_close(_side(), [0, 140])', say: 'The side runs from {_side()[0]:.0f} to {_side()[1]:.0f}. It should run from 0 to 140.' }, dots],
    because: 'The same five numbers, and now they look almost flat. Neither picture lies. Starting at 0 answers "is this a big change, compared with all of the pressure?" No: about a fifth more.' },

  { id: 'choose', title: 'Choose your own view', teach: `
Now a different question: **do the dots lie on a straight line, or do they bend?** Squeezed into a strip at the top, a small bend can't be seen. So get closer.

There is no single right answer here. A good view for this question does three things:

- it shows **every** dot, with a little room around them;
- the dots use **a good part of the height**, not a thin strip;
- it begins and ends at **round numbers**, so that people can read it.

And when the side doesn't start at 0, whoever reads the graph has to notice. Changes look bigger than they are.`,
    ask: 'Choose limits for the side that show whether the dots bend.',
    steps: [
      { change: 'plt.ylim', do: 'Put two numbers of your own in `plt.ylim(…)`. Leave `plt.xlim` as it is, because we\'ll need that room.' },
      'Press Run, look, and try a few others.',
    ],
    hint: 'The lowest pressure is 93.6 and the highest is 113.2. Which round number is a bit below, and which is a bit above?',
    lines: CLOSE, program: file(IMPORT, DATA, `${DOTS}\n${LABELS}\n${CLOSE}\n${SHOW}`),
    checks: [shown, dots,
      { test: '_side()[0] < _side()[1]', say: 'The smaller number comes first, or the graph hangs upside down.' },
      { test: '_side()[0] < 93.6 and _side()[1] > 113.2 and _bottom()[0] <= 5 and _bottom()[1] >= 75', say: 'A dot is cut off or sits right on the edge. The pressures go from 93.6 to 113.2, and your side goes from {_side()[0]:g} to {_side()[1]:g}. (The bottom should run from 0 to 100.)' },
      { test: '_side()[1] - _side()[0] <= 60', say: 'Every dot is there, but they only use {19.6 / (_side()[1] - _side()[0]):.0%} of the height. Get closer.' }],
    because: 'That was a real decision, the kind you make with every graph: the question decides the view. Now look at your dots. Is there a bend?' },
]

const VIEW = `${LABELS}\n${CLOSE}`
const program = (maths, more = '', view = VIEW) => file(IMPORT, DATA, maths, [DOTS, ...(more ? [more] : []), view, SHOW].join('\n'))

const lineOnRule = [shown,
  { test: 'len(_lines()) > 0', say: 'There\'s no line on the graph yet. `plt.plot(…)` has to come before `plt.show()`.' },
  { test: 'any(all(abs(rule(x) - y) < 0.01 for x, y in line) and line[0][0] <= 10 and line[-1][0] >= 70 for line in _lines())', say: 'There is a line, but it isn\'t the one your rule gives. The first list holds two temperatures, 0 and 100. The second holds the pressure at each of them: `rule(0)` and `rule(100)`.' }]

export const RULE_CODE = [
  { id: 'rule', title: 'Teach Python the rule', teach: `
A **function** is a piece of code with a name. You give it something, it works, and it gives something back. Here is a rule for the candle, with two numbers that are only guesses:

~~~python
start = 205
slope = -0.4

def candle(m):
    return start + slope * m

print(candle(10))
~~~

- \`def candle(m):\` begins the function. \`m\` stands for the minutes, whichever you ask about.
- The next line is moved in by 4 spaces. That's how Python knows that it belongs to the function.
- \`return\` is what comes back. \`*\` means ×, and Python does × before +, just as you do.
- \`print(…)\` writes a value below the graph. \`candle(10)\` puts 10 in the place of \`m\`: 205 + (−0.4) × 10 = 201.`,
    ask: 'Write the bottle\'s rule as a function. Its two numbers are bad guesses, on purpose.',
    steps: [
      { add: 'start', do: 'Write down the two guesses: `start = 86` and `slope = 0.2`.' },
      { add: 'rule', do: 'Write a function called `rule` that takes a temperature `t`. It gives back the starting value plus the slope times `t`.' },
      { add: 'rule', do: 'Below the function, and not moved in, print what `rule` gives for 10 °C.' },
      'Press Run. It should print 88.',
    ],
    hint: 'Change the names and the numbers of the candle example. The function has the same shape: starting value plus slope times what you know.',
    lines: `${GUESS}\n\n${RULE}\n\nprint(rule(10))`, program: program(file(GUESS, `${RULE}\n\nprint(rule(10))`)),
    checks: [has('start'), has('slope'), has('rule'),
      { test: 'rule(10) is not None', say: '`rule(10)` gives nothing back. Did you forget the word `return`?' },
      { test: 'abs(rule(0) - start) < 0.001', say: 'At 0 °C nothing has been added yet, so `rule(0)` should be the starting value, {start}. Yours gives {rule(0)}. The slope is multiplied by `t`, and the starting value isn\'t.' },
      { test: 'abs(rule(10) - (start + slope * 10)) < 0.001 and abs(rule(70) - (start + slope * 70)) < 0.001', say: 'For 10 °C it should be {start} + {slope} × 10 = {start + slope * 10}, and yours gives {rule(10)}.' }],
    because: 'It says 88 kPa for 10 °C. The bottle said 93.6, so the guess is bad, but Python now has a rule that you can improve.' },

  { id: 'line', title: 'See the rule', teach: `
\`scatter\` draws dots. \`plot\` **joins** them with a line:

~~~python
plt.plot([0, 60], [candle(0), candle(60)])
~~~

The first list says how far to the right, and the second how far up. Two points are enough, because the line between them is straight. And the heights come *from the rule*, so the line will move when the rule changes.`,
    ask: 'Draw your rule as a line, on the same graph as the dots.',
    steps: [
      { add: 'plt.plot', do: 'Write `plt.plot([…], […])`. The first list holds the two temperatures, 0 and 100. The second holds what `rule` gives for each of them.' },
      'Press Run. If the line leaves the picture, make room with the numbers in `plt.ylim`.',
    ],
    hint: 'The two temperatures are 0 and 100. Don\'t work out the two pressures yourself. Let `rule` do it.',
    lines: LINE, program: program(file(GUESS, RULE), LINE),
    checks: lineOnRule,
    because: 'There\'s your guess. It runs well below the dots, and it isn\'t steep enough either.' },

  { id: 'tune', title: 'Make it fit, by eye', teach: `
Two numbers control that line, and each does one thing:

- \`start\` moves the **whole line** up or down.
- \`slope\` **tilts** it. The left end stays where it is, and the right end moves.

You want the line to pass through the middle of the dots. No line will hit all of them, because every reading is a little off. So don't aim for perfect. Aim for *no dot far away*.`,
    ask: 'Improve the two guesses until no dot is more than 1 kPa away from the line.',
    steps: [
      { change: 'start', do: 'Try another number for `start`. It moves the whole line up or down.' },
      { change: 'slope', do: 'Try another number for `slope`. It tilts the line.' },
      'Press Run, look, and change them again. Each time I\'ll tell you which dot is worst.',
    ],
    hint: 'First bring the left end to the right height. Follow the dots back to 0 °C with your eye: where do they arrive? That\'s `start`. Then tilt.',
    lines: BETTER, program: program(file(BETTER, RULE), LINE),
    checks: [has('rule'), has('start'), has('slope'),
      { test: '_worst()[0] < 1', say: 'At {_worst()[1]} °C the line is {_worst()[0]:.1f} kPa too {_worst()[2]}. That\'s the worst one.' }, ...lineOnRule],
    because: 'Every dot is now within {_worst()[0]:.1f} kPa of your line. You fitted a model by eye, and that\'s how it was done for centuries. But somebody else would have stopped at other numbers. Can we *calculate* them?' },

  { id: 'slope', title: 'Calculate the slope', teach: `
We'll use two of the dots: the first and the last. They're far apart. Each reading is wrong by a little, and over a long distance that little matters less.

You can take one value out of a list by its place. Python counts from **0**, and \`-1\` means the last one:

~~~python
drop = height[-1] - height[0]
time = minutes[-1] - minutes[0]
slope = drop / time
print(slope)
~~~

For the candle, \`height[-1]\` is 170 and \`height[0]\` is 200, so the drop is −30 mm. The time is 60 minutes. \`/\` means ÷, so the slope is −30 ÷ 60 = −0.5 mm for each minute.`,
    ask: 'Let Python calculate the bottle\'s slope from the first dot and the last one.',
    steps: [
      { add: 'rise', do: 'Save the change in pressure as `rise`: the last pressure minus the first.' },
      { add: 'degrees', do: 'Save the change in temperature as `degrees`: the last temperature minus the first.' },
      { add: 'slope', do: 'Below those two, write `slope = rise / degrees`, and print `slope` on the next line. Your guess further up can stay: from here on, the new value takes its place.' },
      'Press Run. The slope should be close to the one you found by eye.',
    ],
    hint: 'Last one minus first one, both times. It doesn\'t matter that these lines are below `def rule`: Python only looks up the slope when the rule is *used*.',
    lines: SLOPE, program: program(file('start = 90', SLOPE, RULE), LINE),
    checks: [has('rise'), { test: 'abs(rise - 19.6) < 0.001', say: '`rise` is {rise:g}. It should be the last pressure minus the first one: 113.2 − 93.6.' },
      has('degrees'), { test: 'abs(degrees - 60) < 0.001', say: '`degrees` is {degrees:g}. It should be the last temperature minus the first one: 70 − 10.' },
      { test: 'abs(slope - rise / degrees) < 1e-9', say: '`slope` is {slope:g}, but `rise / degrees` is {rise / degrees:.4f}. Is your guess still there further down? The last `slope = …` wins.' }],
    because: 'About 0.327 kPa more for every degree. Compare it with the slope you found by eye. (Python shows all the digits it has. That doesn\'t mean that we know them all.)' },

  { id: 'start', title: 'Calculate the starting value', teach: `
At 0 °C nobody measured. But we can walk back to it. Suppose you find a candle that has already burned for 20 minutes. It's 190 mm tall now, and it loses 0.5 mm a minute. How tall was it when it was lit?

~~~python
added = slope * 20      # −10 mm since it was lit
start = 190 - added     # 190 − (−10) = 200 mm
~~~

What comes after \`#\` is a note for people. Python skips it.`,
    ask: 'Calculate the starting value too. At the first reading, the bottle had already been warmed by 10 degrees.',
    steps: [
      { add: 'added', do: 'How much pressure had those first 10 degrees added? Save it as `added`: the slope times the first temperature, `temperature[0]`.' },
      { add: 'start', do: 'Take that away from the first pressure, and save it as `start`. Print it. It takes the place of the `start` you guessed.' },
      'Press Run. The line should go through the first dot and the last one.',
    ],
    hint: '`added` is the slope times the first temperature, `temperature[0]`. It needs the slope, so it goes below it.',
    lines: START, program: program(file(SLOPE, START, RULE), LINE),
    checks: [has('added'), { test: 'abs(added - slope * temperature[0]) < 1e-9', say: '`added` is {added:g}. It should be the slope times the first temperature, {slope * temperature[0]:.3f}.' },
      { test: 'abs(start - (pressure[0] - added)) < 1e-9', say: '`start` is {start:g}, but the first pressure minus `added` is {pressure[0] - added:.2f}. Is your guess still there further down?' }, ...lineOnRule],
    because: 'Look at the line: it goes exactly through the first dot and the last one. It has to, since those are the two you used. Your model is pressure = 90.3 + 0.327 × temperature.' },
]

const MODEL = file(SLOPE, START, RULE)
const redDot = { test: 'any(_near(d, [85, 118.4]) for d in _dots())', say: 'The new reading isn\'t on the graph yet. It belongs at 85 to the right and 118.4 up.' }

export const CHECK_CODE = [
  { id: 'misses', title: 'Measure every miss', teach: `
You could subtract five times. A **loop** does the same thing for every value in a list, whether there are five or five million:

~~~python
misses = []
for m, h in zip(minutes, height):
    miss = h - candle(m)
    misses.append(miss)
    print(m, miss)
~~~

- \`misses = []\` is an empty list, waiting to be filled.
- \`zip\` walks through both lists side by side. The first time round, \`m\` is 0 and \`h\` is 200. The second time, \`m\` is 20 and \`h\` is 190.5.
- The lines that are moved in happen once for **each** pair.
- \`append\` puts a value at the end of the list.`,
    ask: 'Collect how far your rule is off for each of the five readings.',
    steps: [
      { add: 'misses', do: 'Make an empty list called `misses`.' },
      { add: 'misses', do: 'Below it, write a loop that walks through `temperature` and `pressure` together, with `zip`. Call the pair `t` and `p`.' },
      { add: 'misses', do: 'Inside the loop, moved in: work out `miss`, the measured pressure minus what `rule` says. Append it to `misses`, and print `t` and `miss`.' },
      'Press Run. It should print five lines.',
    ],
    hint: 'Your lists are `temperature` and `pressure`, so call the pair `t` and `p`. The rule needs the temperature.',
    lines: MISSES, program: program(file(MODEL, MISSES), LINE),
    checks: [has('misses'),
      { test: 'len(misses) == 5', say: 'The list has {len(misses)} misses and should have 5. Is `append` moved in, so that it happens every time round? And is `misses = []` *above* the loop?' },
      { test: 'not _close(misses, [rule(t) - p for t, p in zip(temperature, pressure)]) or max(abs(m) for m in misses) < 0.001', say: 'The sizes are right, but they\'re the wrong way round. It\'s measured minus what the rule says.' },
      { test: '_close(misses, [p - rule(t) for t, p in zip(temperature, pressure)])', say: 'The misses aren\'t right yet. For each pair it should be the pressure minus `rule` of the temperature.' }],
    because: 'The first and the last are 0, because you drew the line through them. (Or almost 0, such as −1.4e-14. That\'s −0.000000000000014: computers round off too.) The others are small.' },

  { id: 'worst', look: 'printed', title: 'How big is the biggest?', teach: `
\`max(list)\` gives the biggest number in a list. But for a miss of −0.5, "biggest" goes wrong: 0.1 is more than −0.5, and yet −0.5 is further off. We want the *size*, without the sign. That's what \`abs\` does: \`abs(-0.5)\` is 0.5, and \`abs(0.5)\` is 0.5 too.

Here are three misses of a candle. This prints 0.5:

~~~python
off = [0.1, -0.5, 0.3]
far = []
for o in off:
    far.append(abs(o))
print(max(far))
~~~`,
    ask: 'Find the size of your biggest miss.',
    steps: [
      { add: 'sizes', do: 'Make an empty list called `sizes`.' },
      { add: 'sizes', do: 'Below it, write a loop that walks through your list `misses`, and appends each miss without its sign.' },
      { add: 'sizes', do: 'After the loop, and not moved in, print the biggest of the `sizes`.' },
      'Press Run. It should print about 0.5.',
    ],
    hint: 'It\'s the same loop as before, with only one list to walk through. `print` comes after the loop, so it isn\'t moved in.',
    lines: WORST, program: program(file(MODEL, MISSES, WORST), LINE),
    checks: [has('sizes'),
      { test: '_close(sizes, [abs(m) for m in misses])', say: '`sizes` should hold the five misses without their signs. It holds {[round(s, 2) for s in sizes]}.' },
      { test: '_printed(max(sizes))', say: 'The list is right. Now print the biggest one: `print(max(sizes))`.' }],
    because: 'Half a kPa. (Python may write 0.5000000000000 and some stray digits.) That\'s how much these readings wobble. Remember it, because you\'ll judge your model by it.' },

  { id: 'predict', look: 'printed', title: 'Let the model speak first', teach: `
So far the rule has only repeated what it was made from. Now ask it something new. The bottle was warmed once more, to **85 °C**, and the pressure was read. That reading exists, but you don't get to see it yet.

First the model has to commit itself.`,
    ask: 'Let your model say the pressure at 85 °C, before you know it.',
    steps: [
      { add: 'prediction', do: 'Save what `rule` gives for 85 as `prediction`, and print it.' },
      'Press Run, and read what your model says.',
    ],
    hint: 'You\'ve already asked your rule about 10 °C. This is the same with another number, and you give the answer a name.',
    lines: PREDICT, program: program(file(MODEL, MISSES, WORST, PREDICT), LINE),
    checks: [has('prediction'), { test: 'abs(prediction - rule(85)) < 1e-9', say: '`prediction` is {prediction:g}. It should be what the rule gives for 85: `rule(85)`.' },
      { test: '_printed(prediction)', say: 'It\'s saved. Print it too, so that you can see it.' }],
    because: 'Your model says 118.1 kPa, and there\'s no taking it back. Here is what the bottle really did: **118.4 kPa**.' },

  { id: 'measure', title: 'Compare it with the bottle', teach: `
Now the reading: **118.4 kPa** at 85 °C. How far off was the model? And where does the new dot land? A new dot should stand out, so it gets its own colour:

~~~python
plt.scatter([90], [156], color="red")
~~~

There's only one dot, but \`scatter\` wants lists, so each number gets its own brackets.`,
    ask: 'The bottle was read at 85 °C, and it said 118.4 kPa. Compare that with your prediction.',
    steps: [
      { add: 'measured', do: 'Save the reading: `measured = 118.4`.' },
      { add: 'new_miss', do: 'Save measured minus prediction as `new_miss`, and print it.' },
      { add: 'plt.scatter#2', do: 'Draw the new reading as a red dot: 85 to the right, and `measured` up.' },
      'Press Run. If you can\'t see the red dot, your side ends too low. Raise the second number in `plt.ylim`.',
    ],
    hint: 'The two new values go below `prediction`. The red dot goes with the other lines that draw. If you can\'t see it, your side may end too low.',
    lines: `${MEASURE}\n\n${RED}`, program: program(file(MODEL, MISSES, WORST, PREDICT, MEASURE), `${LINE}\n${RED}`),
    checks: [has('measured'), { test: 'abs(measured - 118.4) < 0.001', say: 'The reading was 118.4 kPa, and `measured` is {measured}.' }, has('new_miss'),
      { test: 'abs(new_miss - (measured - prediction)) < 1e-9', say: '`new_miss` is {new_miss:.2f}. It should be measured minus prediction, in that order.' }, shown, redDot,
      { test: '_side()[1] > 118.4 and _bottom()[1] > 85', say: 'The dot is drawn, but outside of the picture. Your side ends at {_side()[1]:g}. Make room.' }],
    because: 'It missed by only 0.3 kPa, and the readings wobble by up to 0.5 anyway. The model had never seen this dot, and the line goes right to it. It passed.' },

  { id: 'pattern', look: 1, title: 'Look at the misses by themselves', teach: `
On your graph, the misses are too small to see well. So give them a graph of their own:

~~~python
plt.figure()
plt.scatter(minutes, misses)
plt.axhline(0)
~~~

- \`plt.figure()\` starts a **new** picture. Everything after it is drawn there, so it goes below everything that belongs to the first one.
- \`plt.axhline(0)\` draws a level line at 0, "no miss at all". Dots above it: the real thing was more than the rule says. Below: less.`,
    ask: 'Draw the misses of your bottle in a second graph.',
    steps: [
      { add: 'plt.figure', do: 'Start a new graph with `plt.figure()`.' },
      { add: 'plt.scatter#3', do: 'Draw the misses with `plt.scatter(…)`. Along the bottom goes the temperature, as before.' },
      { add: 'plt.axhline', do: 'Draw a level line at 0 with `plt.axhline(0)`.' },
      'Check that `plt.show()` is still the very last line, and press Run. You should see two graphs.',
    ],
    hint: 'Three new lines, right before `plt.show()`. What goes along the bottom is the same as before.',
    lines: SECOND, program: program(file(MODEL, MISSES, WORST, PREDICT, MEASURE), `${LINE}\n${RED}`, `${VIEW}\n\n${SECOND}`),
    checks: [shown, { test: 'len(_shown) == 2', say: 'There should be two graphs, and there are {len(_shown)}. `plt.figure()` starts the second one.' },
      { test: '_close(_dots(1), list(zip(temperature, misses)))', say: 'The second graph should show the misses: `plt.scatter(temperature, misses)`, after `plt.figure()`.' },
      { test: 'any(all(abs(y) < 1e-9 for x, y in line) for line in _lines(1))', say: 'The dots are right. Now add the line at 0 with `plt.axhline(0)`.' }, dots],
    because: 'No steady climb, no clear curve, and nothing further off than half a kPa. Five dots can\'t prove much, but nothing here says that a straight line is the wrong shape. Try it: put `slope = 0.3` on a line just above `def rule`, and run. Now the misses climb in order, and that\'s how a wrong rule gives itself away. Then take that line out again.' },
]

const CHECKED = file(MODEL, MISSES, WORST, PREDICT, MEASURE)

export const LIMITS_CODE = [
  { id: 'backwards', look: 'printed', title: 'Turn the bottle into a thermometer', teach: `
The rule goes from minutes to height. But what if you know the height and want the time? Undo the rule, last thing first:

~~~python
def clock(h):
    burned = h - start
    return burned / slope
~~~

The rule multiplied by the slope and *then* added the starting value. So going back, first take off the starting value, and then divide by the slope. A function can have as many lines as it needs, all moved in by the same 4 spaces.

A candle of 155 mm: 155 − 200 = −45, and −45 ÷ (−0.5) = 90 minutes. The candle has become a clock. (For centuries, people really used them that way.)`,
    ask: 'Turn your rule round: give it a pressure, and get the temperature.',
    steps: [
      { add: 'thermometer', do: 'Write a function called `thermometer` that takes a pressure `p`. First take the starting value off, then divide by the slope, and give that back.' },
      { add: 'thermometer', do: 'Below it, and not moved in, print what it says for 100 kPa.' },
      'Press Run. It should print about 29.6.',
    ],
    hint: 'It has the same shape as `clock`. What came from warming is the pressure minus the starting value.',
    lines: BACK, program: program(file(CHECKED, BACK), `${LINE}\n${RED}`, `${VIEW}\n\n${SECOND}`),
    checks: [has('thermometer'), { test: 'thermometer(100) is not None', say: '`thermometer(100)` gives nothing back. Is there a `return`?' },
      { test: 'abs(thermometer(100) - (100 - start) / slope) < 0.001', say: 'For 100 kPa it gives {thermometer(100):.1f}. Work it out by hand: 100 − 90.33 = 9.67, and 9.67 ÷ 0.327 = 29.6.' },
      { test: 'abs(thermometer(rule(50)) - 50) < 0.001', say: 'Going there and back should bring you home: `thermometer(rule(50))` should be 50, and it is {thermometer(rule(50)):.1f}.' }],
    because: 'The bottle is at 29.6 °C. You read a pressure and got a temperature, so you\'ve built a thermometer, out of a bottle and a few lines of code.' },

  { id: 'cold', title: 'Push it far too far', teach: `
Your thermometer answers every question, even a silly one. What does it say when the pressure is **0**, when there's no pushing left at all?

To see it, you need a much wider picture, and that's again your \`xlim\` and \`ylim\`. They can take numbers below zero: \`plt.xlim(-300, 100)\`.`,
    ask: 'Find the temperature at which the pressure would be 0, and make your first graph wide enough to show it.',
    steps: [
      { add: 'cold', do: 'Save what `thermometer` gives for a pressure of 0 as `cold`, and print it.' },
      { change: 'plt.plot', do: 'Let the line begin there: from `cold` to 100 °C, and from a pressure of 0 up to `rule(100)`.' },
      { change: 'plt.xlim', do: 'Let the bottom begin at −300. In Python that\'s `-300`.' },
      { change: 'plt.ylim', do: 'Let the side run from 0 to 130.' },
      'Press Run. The line should come down to 0 at the far left.',
    ],
    hint: 'At the left end the temperature is `cold` and the pressure is 0. At the right end it\'s 100 and `rule(100)`. Change the limits you already have, instead of adding more.',
    lines: `${COLD}\n\n${FAR}\n${FARVIEW}`, program: program(file(CHECKED, BACK, COLD), `${FAR}\n${RED}`, `${LABELS}\n${FARVIEW}\n\n${SECOND}`),
    checks: [has('cold'), { test: 'abs(cold - thermometer(0)) < 0.001', say: '`cold` is {cold:g}. It should be `thermometer(0)`.' }, shown,
      { test: 'any(abs(line[0][0] - cold) < 0.01 and abs(line[0][1]) < 0.01 and abs(line[-1][1] - rule(line[-1][0])) < 0.01 for line in _lines())', say: 'The long line isn\'t there yet. It needs `[cold, 100]` for the temperatures and `[0, rule(100)]` for the pressures.' },
      { test: '_bottom()[0] < cold and _bottom()[1] >= 85 and abs(_side()[0]) < 5 and _side()[1] >= 119', say: 'Part of the line is outside of the picture. The bottom shows {_bottom()[0]:g} to {_bottom()[1]:g}, and the side {_side()[0]:g} to {_side()[1]:g}. If those aren\'t the numbers you typed, another `xlim` or `ylim` comes later and wins.' }],
    because: 'About −276.5 °C, and absolute zero is −273.15. Five wobbly readings from a bottle came within a few degrees of it. Look at the picture, though: all your dots sit in the far right corner. Everything to the left of them is a guess.' },

  { id: 'careful', title: 'Make the model say when it\'s guessing', teach: `
The rule answers for −200 °C in the same calm voice as for 50 °C, and that's dangerous. **You** know where you measured. So put it into the code:

~~~python
def careful_candle(m):
    if m < 0 or m > 60:
        print("Nobody measured at", m, "minutes. This is a guess.")
    return candle(m)
~~~

\`if\` does the lines moved in below it only when the condition is true. \`<\` means "is less than", and \`>\` "is more than". With \`or\`, one of the two is enough. The \`return\` isn't inside the \`if\`, so an answer always comes back, with or without a warning.`,
    ask: 'Write a rule that warns you when it\'s asked about a temperature that nobody measured. The measurements go from 10 to 85 °C.',
    steps: [
      { add: 'careful', do: 'Write a function called `careful` that takes a temperature `t`. If `t` is below 10 or above 85, it prints a warning.' },
      { add: 'careful', do: 'In the same function, but level with the `if`: give back what your old `rule` says.' },
      { add: 'careful', do: 'Below it, and not moved in, print `careful(50)`, and then `careful(-200)`.' },
      'Press Run. Only the second one should warn.',
    ],
    hint: 'Two limits, 10 and 85. In the `return`, let your old `rule` do the work.',
    lines: CAREFUL, program: program(file(CHECKED, BACK, COLD, CAREFUL), `${FAR}\n${RED}`, `${LABELS}\n${FARVIEW}\n\n${SECOND}`),
    checks: [has('careful'), { test: '_try(careful, 50)[0] is not None and _try(careful, -200)[0] is not None', say: 'Sometimes no answer comes back. `return` should be level with `if`, not moved in below it.' },
      { test: 'abs(_try(careful, 50)[0] - rule(50)) < 0.001 and abs(_try(careful, -200)[0] - rule(-200)) < 0.001', say: 'It should give the same numbers as `rule`. For 50 it gives {_try(careful, 50)[0]:.1f}, and `rule(50)` is {rule(50):.1f}.' },
      { test: "_try(careful, -200)[1] and _try(careful, 9)[1] and _try(careful, 86)[1]", say: 'There should be a warning below 10 and above 85. Check both sides: try 9 and 86.' },
      { test: "not _try(careful, 10)[1] and not _try(careful, 50)[1] and not _try(careful, 85)[1]", say: 'It warns about temperatures that *were* measured. From 10 up to 85, it should stay quiet.' }],
    because: 'Now the model carries its own label. Whoever uses your code is told when it leaves firm ground. Most models that fail in the real world fail just there.' },
]
