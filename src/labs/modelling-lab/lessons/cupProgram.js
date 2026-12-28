// The program of lesson 5, cup.py. The same shape as bottleProgram.js: each task shows its Python
// on something else (people who leave a hall, mostly), and asks for it on the mug.
// `look` is what the page shows after a run: a graph, counted from 0, or 'printed'.
const IMPORT = 'import matplotlib.pyplot as plt'
const DATA = `minutes = [10, 20, 30, 45, 60, 90]
tea = [68.9, 60.0, 52.9, 44.1, 37.8, 29.9]`
const DOTS = `plt.scatter(minutes, tea)
plt.xlabel("time in minutes")
plt.ylabel("tea in °C")`
const SHOW = 'plt.show()'
const AFTER = `def after_minute(temp):
    power = 0.37 * (temp - 20)
    drop = power * 60 / 1110
    return temp - drop
print(after_minute(80))`
const TEMPS = `temps = [80]
for m in range(90):
    temps.append(after_minute(temps[-1]))
print(temps[60])`
const CLOCK = 'clock = list(range(91))'
const CURVE = 'plt.plot(clock, temps)'
const MISSES = `misses = [v - temps[m] for m, v in zip(minutes, tea)]
print(misses)`
const SHARE = `share = 0.37 * 60 / 1110
print(share)`
const JUMP = `def jump(n):
    return 20 + 60 * (1 - share) ** n
print(jump(60))`
const COOL = `def cool(start, room, many):
    line = [start]
    for m in range(many):
        line.append(line[-1] - share * (line[-1] - room))
    return line
print(cool(80, 20, 120)[-1])`
const COLD = `cold = cool(5, 20, 60)
print(cold[-1])`
const DOTS1 = `plt.figure()
plt.plot(list(range(61)), cold)
plt.scatter([15, 30, 45, 60], [9.1, 11.8, 14.1, 15.4])
plt.xlabel("time in minutes")
plt.ylabel("drink in °C")`
const WHEN = `def when(start, room, goal):
    temp = start
    waited = 0
    while temp > goal:
        temp = temp - share * (temp - room)
        waited = waited + 1
    return waited
print(when(80, 20, 55))`
const HALVES = `halves = [when(80, 20, 50), when(50, 20, 35), when(35, 20, 27.5)]
print(halves)`
const MILK = `def add_milk(temp):
    extra = 1110 * (temp - 5)
    return 5 + extra / (1110 + 200)
later = add_milk(cool(80, 20, 10)[-1])
print(later)`
const FIRST = `slower = 0.37 * 60 / (1110 + 200)
first = [add_milk(80)]
for m in range(10):
    first.append(first[-1] - slower * (first[-1] - 20))
print(first[-1])
print(first[-1] - later)`
const HOUR = `def at_hour(size):
    temp = 80
    for n in range(round(60 / size)):
        temp = temp - share * size * (temp - 20)
    return temp
print(at_hour(60))
print(at_hour(1))`
const SIZES = `sizes = [30, 20, 10, 5, 2, 1, 0.5, 0.1]
ends = [at_hour(s) for s in sizes]
print(ends)`
const DOTS2 = `plt.figure()
plt.scatter(sizes, ends)
plt.xlabel("step size in minutes")
plt.ylabel("tea after an hour, in °C")`
const file = (...blocks) => blocks.join('\n\n')

const has = (name) => ({ test: `'${name}' in globals()`, say: `Your program has nothing called \`${name}\` yet. One of the numbered steps makes it. Is the name spelled exactly like that?` })
const back = (call, name) => ({ test: `${call} is not None`, say: `\`${name}\` gives nothing back. Did you forget the word \`return\`?` })
const shown = { test: 'len(_shown) > 0', say: 'No graph was shown. End your program with `plt.show()`, after everything that draws.' }
const graphs = (n) => ({ test: `len(_shown) == ${n}`, say: `There should be ${n} graphs now, and there are {len(_shown)}. Each \`plt.figure()\` starts a new one, and it goes *before* what belongs to the new graph.` })
const named = (i, bottom, side) => ({ test: `_names(${i})[0].strip() and _names(${i})[1].strip()`, say: `One of the axes of this graph has no name. Along the bottom it's ${bottom}, and up the side ${side}.` })
const firstDots = { test: '_close(_dots(0), list(zip(minutes, tea)))', say: 'The first graph should still show `plt.scatter(minutes, tea)`.' }

export const MINUTE_CODE = [
  { id: 'readings', title: 'Draw the measurements', teach: `
Our example this time is a hall after a concert. Every minute somebody counted how many people were still in it:

~~~python
import matplotlib.pyplot as plt

passed = [2, 5, 10]
people = [163, 118, 70]

plt.scatter(passed, people)
plt.xlabel("time in minutes")
plt.ylabel("people in the hall")
plt.show()
~~~`,
    ask: 'Draw the six readings of the tea.\n\n| Minutes | 10 | 20 | 30 | 45 | 60 | 90 |\n|---|---|---|---|---|---|---|\n| **Tea, °C** | 68.9 | 60.0 | 52.9 | 44.1 | 37.8 | 29.9 |',
    steps: [
      { add: 'import', do: 'Fetch the drawing library.' },
      { add: 'minutes', do: 'Save the two rows as lists called `minutes` and `tea`.' },
      { add: 'plt.scatter', do: 'Draw them with `plt.scatter(…)`. Time goes along the bottom.' },
      { add: 'plt.xlabel', do: 'Name both axes.' },
      { add: 'plt.show', do: 'Finish with `plt.show()`.' },
      'Press Run. You should see six dots that fall, more and more slowly.',
    ],
    hint: 'Copy the shape of the hall program, with your own names and numbers. The first line is `import matplotlib.pyplot as plt`.',
    lines: file(IMPORT, DATA, `${DOTS}\n${SHOW}`), program: file(IMPORT, DATA, `${DOTS}\n${SHOW}`),
    checks: [has('minutes'), has('tea'),
      { test: 'minutes == [10, 20, 30, 45, 60, 90]', say: 'Compare your minutes with the table: {minutes}.' },
      { test: 'tea == [68.9, 60.0, 52.9, 44.1, 37.8, 29.9]', say: 'Compare your temperatures with the table: {tea}.' }, shown,
      { test: 'not _close(_dots(), list(zip(tea, minutes)))', say: 'The dots are there, but the temperatures are along the bottom. Give `minutes` first.' },
      { test: '_close(_dots(), list(zip(minutes, tea)))', say: 'The six dots aren\'t right. Use `plt.scatter(minutes, tea)`, before `plt.show()`.' }, named(0, 'the time in minutes', 'the tea in °C')],
    because: 'These dots are only here to judge you. From now on, don\'t use them until the model is finished.' },

  { id: 'after_minute', look: 'printed', title: 'One minute, as a function', teach: `
In the hall, a tenth of the people who are there leave in each minute. One minute ahead, with the thinking spread over a few lines:

~~~python
def next_count(there):
    leaving = there / 10
    return there - leaving
print(next_count(200))
~~~

It prints 180. The function takes how things are *now*, and gives back how they are a minute later. Both are the same kind of thing, a number of people. That's important, because you'll want to put the answer back in.`,
    ask: 'Write a function that takes the temperature of the tea now, and gives back its temperature one minute later. The room is at 20 °C, the mug loses 0.37 W for each degree of gap, and one degree of it is worth 1110 J.',
    steps: [
      { add: 'after_minute', do: 'Write a function `after_minute(temp)`.' },
      { add: 'after_minute', do: 'Inside, save the `power`: 0.37 for each degree of the gap between `temp` and the room.' },
      { add: 'after_minute', do: 'Then save the `drop`: the joules of one minute, divided by what one degree is worth.' },
      { add: 'after_minute', do: 'Give back the new temperature.' },
      { add: 'after_minute', do: 'Below the function, and not moved in, print `after_minute(80)`.' },
      'Press Run. By hand it\'s 60 × 0.37 = 22.2 W, so 1332 J in a minute, so 1.2 degrees.',
    ],
    hint: 'The gap needs brackets: `0.37 * (temp - 20)`. In a minute, `power` watts are `power * 60` joules.',
    lines: AFTER, program: file(IMPORT, DATA, AFTER, `${DOTS}\n${SHOW}`),
    checks: [has('after_minute'), back('after_minute(80)', 'after_minute(80)'),
      { test: 'abs(after_minute(80) - 1.2) > 0.001', say: 'That\'s how far it *drops*. The function should give back the new temperature: `temp - drop`.' },
      { test: 'abs(after_minute(80) - 81.2) > 0.001', say: 'Your tea gets warmer. Take the drop *away*.' },
      { test: 'abs(after_minute(20) - 20) < 0.001', say: 'Tea at 20 °C, in a room at 20 °C, should stay as it is. Yours goes to {after_minute(20):g}. Is the gap in brackets, `(temp - 20)`?' },
      { test: 'abs(after_minute(80) - 79.98) > 0.0001', say: 'That\'s one *second*. A minute has 60, so it\'s `power * 60`.' },
      { test: 'abs(after_minute(80) - 78.8) < 0.001', say: 'From 80 °C it should go to 78.8. Yours says {after_minute(80):g}.' },
      { test: '_printed(after_minute(80))', say: 'The function is right. Now print `after_minute(80)`.' }],
    because: 'It says 78.8 °C. All the physics of this lesson is in those three lines, and you won\'t need any more of it. What comes now is only patience, and that\'s Python\'s job.' },

  { id: 'temps', look: 'printed', title: 'Ninety rounds', teach: `
\`for\` can walk through a list. It can also just do something a number of times. \`range(5)\` counts 0, 1, 2, 3, 4, and that's five rounds:

~~~python
crowd = [200]
for k in range(5):
    crowd.append(next_count(crowd[-1]))
print(crowd)
~~~

The list begins with one value, the start. In each round, \`crowd[-1]\` is the *latest* number. The function turns it into the next, and \`append\` puts that at the end. So in the next round, \`crowd[-1]\` is the new one.

It prints 200, 180, 162, and so on: six numbers. The start, and one for each round. We don't use \`k\` at all. It only counts.`,
    ask: 'Let the tea cool for 90 minutes, one after the other, and keep every temperature.',
    steps: [
      { add: 'temps', do: 'Make a list called `temps` that holds only the start, 80.' },
      { add: 'temps', do: 'Below it, write a loop that makes 90 rounds.' },
      { add: 'temps', do: 'Inside, append what `after_minute` makes of the latest temperature.' },
      { add: 'temps', do: 'After the loop, print `temps[60]`, the temperature after an hour.' },
      'Press Run. The thermometer said 37.8 °C after an hour.',
    ],
    hint: 'The latest temperature is `temps[-1]`. Take the shape of the hall program, with `range(90)`.',
    lines: TEMPS, program: file(IMPORT, DATA, AFTER, TEMPS, `${DOTS}\n${SHOW}`),
    checks: [has('temps'), { test: 'isinstance(temps, list) and len(temps) != 90', say: '`temps` has 90 values, and it should have 91: the start, and one for each of 90 rounds. Does it begin with 80, and does the loop use `range(90)`?' },
      { test: 'len(temps) == 91', say: '`temps` has {len(temps)} values and should have 91. Is `append` moved in below `for`, and does the loop use `range(90)`?' },
      { test: 'temps[0] == 80', say: 'The list should begin with 80. Yours begins with {temps[0]:g}.' },
      { test: 'abs(temps[2] - temps[1]) > 0.0001', say: 'All your values after the first are the same. Each round has to go on from the *latest* one, `temps[-1]`, and not from `temps[0]` or 80.' },
      { test: 'all(abs(b - after_minute(a)) < 0.0001 for a, b in zip(temps, temps[1:]))', say: 'Each temperature should be `after_minute` of the one before. Yours begins with {[round(t, 2) for t in temps[:3]]}.' },
      { test: '_printed(temps[60])', say: 'The list is right. Now print `temps[60]`.' }],
    because: '37.85 °C after an hour, and 37.8 was measured. You only told it about *one* minute. The rest it worked out by itself, in less time than it takes to blink.' },

  { id: 'curve', title: 'Lay it over the dots', teach: `
To draw it, you need a list of times that's as long as the list of numbers:

~~~python
ticks = list(range(6))
plt.plot(ticks, crowd)
~~~

\`crowd\` has six numbers, for the minutes 0 to 5, and \`list(range(6))\` is \`[0, 1, 2, 3, 4, 5]\`.`,
    ask: 'Draw your model over the six readings.',
    steps: [
      { add: 'clock', do: 'Save the minutes from 0 to 90 as a list called `clock`.' },
      { add: 'plt.plot', do: 'Draw `clock` against `temps` with `plt.plot(…)`.' },
      'Press Run. Remember that this curve has never seen the dots.',
    ],
    hint: '`range` stops before its number. `temps` has 91 values, so `clock` needs 91 too.',
    lines: `${CLOCK}\n\n${CURVE}`, program: file(IMPORT, DATA, AFTER, TEMPS, CLOCK, `${DOTS}\n${CURVE}\n${SHOW}`),
    checks: [has('clock'), { test: 'list(clock) == list(range(91))', say: '`clock` should go from 0 to 90, which is 91 values. Yours has {len(clock)}, and ends at {clock[-1]}.' }, shown, firstDots,
      { test: 'any(_close(line, [[m, t] for m, t in enumerate(temps)]) for line in _lines(0))', say: 'The curve isn\'t on the graph yet: `plt.plot(clock, temps)`, before `plt.show()`.' }],
    because: 'It goes through all six. You didn\'t fit anything. No number was turned until it looked right. You put in a heater\'s watts and the weight of some water and china, and out came how tea cools. **That\'s the difference between describing something and explaining it.**' },
]

const MADE = file(AFTER, TEMPS, CLOCK), main = `${DOTS}\n${CURVE}`

export const TEST_CODE = [
  { id: 'misses', look: 'printed', title: 'How far off?', teach: `
The readings of the hall were at minutes 2, 5 and 10. The model has a number for every minute. Which one belongs to which? The list begins at minute 0, and Python counts from 0 as well. So \`crowd[2]\` is minute 2, and the *place* in the list is the time.

~~~python
off = [c - crowd[p] for p, c in zip([2, 5], [163, 118])]
print(off)
~~~

Measured minus predicted, as always.`,
    ask: 'Work out the misses for all six readings, in one line.',
    steps: [
      { add: 'misses', do: 'Make a list called `misses`: for each `m` and `v` in `minutes` and `tea`, the measured value minus what the model has for that minute.' },
      { add: 'misses', do: 'Below it, print `misses`.' },
      'Press Run. Are they small? Do they go both ways?',
    ],
    hint: 'The model\'s value for minute `m` is `temps[m]`.',
    lines: MISSES, program: file(IMPORT, DATA, MADE, MISSES, `${main}\n${SHOW}`),
    checks: [has('misses'), { test: 'len(misses) == 6', say: '`misses` has {len(misses)} values and should have 6.' },
      { test: 'not _close(misses, [temps[m] - v for m, v in zip(minutes, tea)])', say: 'The sizes are right, but they\'re the wrong way round. It\'s measured minus predicted.' },
      { test: '_close(misses, [v - temps[m] for m, v in zip(minutes, tea)])', say: 'The first should be 68.9 minus `temps[10]`, which is {68.9 - temps[10]:.2f}. Yours is {misses[0]:g}.' }, { test: '_output.strip()', say: 'The list is right. Print it too.' }],
    because: 'None is bigger than 0.2 degrees. Four are below 0 and two above, and they don\'t grow with time. That\'s how wobble looks. A model that leaves something out has misses that lean to one side.' },

  { id: 'jump', look: 'printed', title: 'The short cut', teach: `
The hall keeps 90% of its people each minute. So after \`k\` minutes it's 200 × 0.9ᵏ. In Python, an exponent is written with two stars:

~~~python
leaves = 1 / 10
def straight_to(k):
    return 200 * (1 - leaves) ** k
print(straight_to(5))
print(crowd[5])
~~~

Both print 118.1. One took five rounds, and the other a single line.

\`**\` is done before \`*\`, and \`*\` before \`+\`. So \`200 * 0.9 ** 5\` is what you want, without more brackets.`,
    ask: 'Go straight to minute 60, without the other 59. First find the cooling rate of the mug.',
    steps: [
      { add: 'share', do: 'Save the share of the gap that goes in one minute as `share`, and print it. It\'s 0.37 × 60 ÷ 1110.' },
      { add: 'jump', do: 'Write a function `jump(n)` that gives the temperature after `n` minutes: the room, plus the first gap of 60 degrees times what is kept, to the exponent `n`.' },
      { add: 'jump', do: 'Below it, print `jump(60)`.' },
      'Press Run. Compare it with your `temps[60]`, a few lines higher up.',
    ],
    hint: 'What\'s kept each minute is `(1 - share)`. Don\'t forget the room: `20 + 60 * …`.',
    lines: `${SHARE}\n${JUMP}`, program: file(IMPORT, DATA, MADE, MISSES, `${SHARE}\n${JUMP}`, `${main}\n${SHOW}`),
    checks: [has('share'), { test: 'abs(share - 0.02) < 0.00001', say: '0.37 × 60 ÷ 1110 is 0.02. Yours is {share:g}.' }, has('jump'), back('jump(60)', 'jump(60)'),
      { test: 'abs(jump(0) - 80) < 0.001', say: 'After 0 minutes the tea is still at 80 °C. Yours says {jump(0):g}. It should be 20 for the room, plus 60 times what is kept.' },
      { test: 'abs(jump(1) - 21.2) > 0.001', say: 'You used the share that *goes*. The share that\'s *kept* is `(1 - share)`.' },
      { test: 'abs(jump(2) - (20 + 60 * (1 - share) * 2)) > 0.001', say: 'One star multiplies by `n`. For an exponent you need two: `** n`.' },
      { test: 'all(abs(jump(n) - temps[n]) < 0.001 for n in range(91))', say: 'It should agree with your list. For 1 minute yours says {jump(1):g}, and `temps[1]` is {temps[1]:g}.' },
      { test: '_printed(jump(60))', say: 'The function is right. Now print `jump(60)`.' }],
    because: '37.85 both times. So the loop does what you think it does. And look what you\'ve found: a whole cooling curve in one line, with one number, 2%, for the mug.\n\nWhy keep the loop, then? Because the short cut only works while the share stays the same. Open a window half way, and only the loop can follow.' },

  { id: 'cool', look: 'printed', title: 'Any cup, any room', teach: `
The hall program only knows a hall with 200 people. Make the start and the number of rounds into *inputs*, and it can do any hall. The whole loop moves into a function, and in the end the function gives back the list:

~~~python
def empty(begin, rounds):
    row = [begin]
    for k in range(rounds):
        row.append(row[-1] * 0.9)
    return row
print(empty(1000, 20)[-1])
~~~

\`return\` stands under \`for\`, so it happens once, after the loop. And \`empty(1000, 20)\` *is* a list. So you can put \`[-1]\` straight behind it, and get its last value.`,
    ask: 'Write a function that can cool the mug from any start, in any room, for as many minutes as you like. Then ask it about two hours.',
    steps: [
      { add: 'cool', do: 'Write a function `cool(start, room, many)`. Inside, make a list called `line` that holds only `start`.' },
      { add: 'cool', do: 'Then write a loop with `many` rounds. Each time, append the latest temperature, minus `share` of its gap to `room`.' },
      { add: 'cool', do: 'After the loop, give back `line`.' },
      { add: 'cool', do: 'Below the function, print the last value of `cool(80, 20, 120)`.' },
      'Press Run. After two hours, 25.2 °C was measured.',
    ],
    hint: 'The latest temperature is `line[-1]`, and its gap is `(line[-1] - room)`.',
    lines: COOL, program: file(IMPORT, DATA, MADE, MISSES, `${SHARE}\n${JUMP}`, COOL, `${main}\n${SHOW}`),
    checks: [has('cool'), back('cool(80, 20, 3)', 'cool(80, 20, 3)'),
      { test: 'isinstance(cool(80, 20, 3), list)', say: 'The function should give back the whole list: `return line`.' },
      { test: 'len(cool(80, 20, 3)) != 2', say: 'It stops after one round. Is `return` moved in too far? It should be level with `for`.' },
      { test: 'len(cool(80, 20, 3)) == 4', say: 'After 3 minutes there should be 4 values: the start and three more. Yours has {len(cool(80, 20, 3))}. Does the loop use `range(many)`?' },
      { test: 'abs(cool(50, 50, 3)[-1] - 50) < 0.001', say: 'A cup at 50 °C, in a room at 50 °C, should stay there. Yours goes to {cool(50, 50, 3)[-1]:g}. Use `room` in place of 20.' },
      { test: '_close(cool(80, 20, 90), temps)', say: 'For 80 °C and a room at 20 °C it should do the same as `temps`. After one minute it\'s {cool(80, 20, 90)[1]:g}, and `temps[1]` is {temps[1]:g}.' },
      { test: '_printed(cool(80, 20, 120)[-1])', say: 'The function is right. Now print `cool(80, 20, 120)[-1]`.' }],
    because: '25.3, and 25.2 was measured, half an hour further out than any reading before. With inputs, this isn\'t a model of *one* cup of tea any more. It\'s a model of that mug, for whatever you fill it with.' },

  { id: 'cold', look: 1, title: 'Something it was never told', teach: `
The hardest test is a new situation. For the hall that would be another one, with 1000 people. It gets a graph of its own:

~~~python
big = empty(1000, 20)

plt.figure()
plt.plot(list(range(21)), big)
plt.scatter([5, 10, 20], [585, 352, 119])
plt.xlabel("time in minutes")
plt.ylabel("people in the big hall")
~~~`,
    ask: 'The same mug, with its lid, filled with a drink from the fridge at 5 °C. The room is at 20 °C. This was measured:\n\n| Minutes | 15 | 30 | 45 | 60 |\n|---|---|---|---|---|\n| **Drink, °C** | 9.1 | 11.8 | 14.1 | 15.4 |\n\nWhat does your model say? Don\'t change anything in it.',
    steps: [
      { add: 'cold', do: 'Save what `cool` says for a start at 5 °C, a room at 20 °C and 60 minutes, as `cold`. Print its last value.' },
      { add: 'plt.figure', do: 'Start a new graph with `plt.figure()`.' },
      { add: 'plt.plot#2', do: 'Draw the model: the minutes 0 to 60, against `cold`.' },
      { add: 'plt.scatter#2', do: 'Draw the four measurements as dots.' },
      { add: 'plt.xlabel#2', do: 'Name both axes.' },
      'Press Run. Which way does the curve bend this time?',
    ],
    hint: '`cold` has 61 values, so the minutes are `list(range(61))`.',
    lines: `${COLD}\n\n${DOTS1}`, program: file(IMPORT, DATA, MADE, MISSES, `${SHARE}\n${JUMP}`, COOL, COLD, main, `${DOTS1}\n${SHOW}`),
    checks: [has('cold'), { test: 'isinstance(cold, list)', say: 'Save the whole list as `cold`, and only print its last value.' }, { test: '_close(cold, cool(5, 20, 60))', say: '`cold` should be `cool(5, 20, 60)`: the start, the room and the minutes.' }, { test: '_printed(cold[-1])', say: 'Print the last value too: `print(cold[-1])`.' }, shown, graphs(2), firstDots,
      { test: 'any(_close(line, [[m, t] for m, t in enumerate(cold)]) for line in _lines(1))', say: 'The second graph has no curve for the drink yet: `plt.plot(list(range(61)), cold)`, after `plt.figure()`.' },
      { test: '_close(_dots(1), [[15, 9.1], [30, 11.8], [45, 14.1], [60, 15.4]])', say: 'The second graph should show the four measurements, with the minutes along the bottom.' }, named(1, 'the time in minutes', 'the drink in °C')],
    because: 'It climbs, bends over and creeps up to the room, right through the dots. Nobody ever told your program that cold things get *warmer*. It has no "if" for it. It only says "a share of the gap goes", and for a cold drink that means up. When a model gets something right that you didn\'t put in, you\'re on to something.' },
]

const TESTED = file(MADE, MISSES, `${SHARE}\n${JUMP}`, COOL, COLD), drawn = file(main, DOTS1)

export const ASK_CODE = [
  { id: 'when', look: 'printed', title: 'When can I drink it?', teach: `
"When are fewer than 50 people left?" You don't know how many rounds that takes, so \`for\` is no help. \`while\` goes on as long as something is true. Count the rounds yourself:

~~~python
def wait_until(begin, few):
    there = begin
    rounds = 0
    while there > few:
        there = there * 0.9
        rounds = rounds + 1
    return rounds
print(wait_until(200, 50))
~~~

It prints 14. This time there's no list. We only need the latest number, so \`there\` is simply replaced in every round.`,
    ask: 'Write a function that says after how many minutes the mug has cooled down to a certain temperature. Most people like to drink tea at about 55 °C.',
    steps: [
      { add: 'when', do: 'Write a function `when(start, room, goal)`. Inside, begin with `temp = start` and `waited = 0`.' },
      { add: 'when', do: 'Write a `while` loop that goes on as long as `temp` is above `goal`.' },
      { add: 'when', do: 'In each round, take `share` of the gap away from `temp`, and make `waited` one bigger.' },
      { add: 'when', do: 'After the loop, give back `waited`.' },
      { add: 'when', do: 'Below the function, print `when(80, 20, 55)`.' },
      'Press Run. How long do you have to wait?',
    ],
    hint: 'One round is `temp = temp - share * (temp - room)`. Both lines of the round are moved in below `while`.',
    lines: WHEN, program: file(IMPORT, DATA, TESTED, WHEN, `${drawn}\n${SHOW}`),
    checks: [has('when'), back('when(80, 20, 55)', 'when(80, 20, 55)'),
      { test: 'when(80, 20, 55) != 1', say: 'It stops after one round. Is `return` moved in too far? It should be level with `while`.' },
      { test: 'when(55, 20, 55) == 0', say: 'If it\'s at 55 °C already, there\'s nothing to wait for, so it should give 0. Yours gives {when(55, 20, 55):g}.' },
      { test: 'when(80, 20, 55) == 27', say: 'From 80 to 55 °C it should take 27 minutes: at minute 26 the tea is still at {temps[26]:.1f} °C. Yours says {when(80, 20, 55):g}.' },
      { test: 'when(60, 0, 30) == 35', say: 'It\'s right for a room at 20 °C, and not for others. Use `room` in place of 20.' },
      { test: '_printed(27)', say: 'The function is right. Now print `when(80, 20, 55)`.' }],
    because: '27 minutes. That\'s with a lid! Now you know what the lid is worth, and also when to take it off. The loop counts whole minutes, so really it happens somewhere between minute 26 and minute 27.' },

  { id: 'halves', look: 'printed', title: 'Half, and half again', teach: `
Is there a half-life in the hall too? Ask the function three times, and each time go on from half:

~~~python
thirds = [wait_until(200, 100), wait_until(100, 50), wait_until(50, 25)]
print(thirds)
~~~

It prints 7 three times.`,
    ask: 'Find the half-life of the mug. The gap goes from 60 to 30 degrees, then to 15, then to 7.5. In a room at 20 °C, that\'s tea at 80, 50, 35 and 27.5 °C.',
    steps: [
      { add: 'halves', do: 'Make a list called `halves` with three values from `when`: from 80 to 50 °C, from 50 to 35, and from 35 to 27.5.' },
      { add: 'halves', do: 'Below it, print `halves`.' },
      'Press Run. Before you look: do you expect them to grow, to shrink or to stay the same?',
    ],
    hint: 'The first is `when(80, 20, 50)`. The room stays at 20.',
    lines: HALVES, program: file(IMPORT, DATA, TESTED, WHEN, HALVES, `${drawn}\n${SHOW}`),
    checks: [has('halves'), { test: 'len(halves) == 3', say: '`halves` should have 3 values, and it has {len(halves)}.' },
      { test: 'halves == [when(80, 20, 50), when(50, 20, 35), when(35, 20, 27.5)]', say: 'They should be `when(80, 20, 50)`, `when(50, 20, 35)` and `when(35, 20, 27.5)`. Yours are {halves}.' }, { test: '_output.strip().splitlines()[-1].strip() == str(halves)', say: 'It\'s right. Print `halves` too.' }],
    because: '35, 35 and 35. The tea loses 30 degrees, then 15, then 7.5, and it needs the same time for each. Now you can do it in your head: from the oven to the table, every 35 minutes half of the gap is gone.' },

  { id: 'later', look: 'printed', title: 'Milk at the end', teach: `
Now the question from breakfast. Mixing is lesson 3: whoever is hotter has an *extra*, and both share it. Say that 100 g of hot soup at 90 °C goes into 300 g of cold at 10 °C:

~~~python
def poured(hot):
    more = 100 * (hot - 10)
    return 10 + more / (100 + 300)
print(poured(90))
~~~

It prints 30. Both begin at 10 °C, the soup has 80 degrees extra, and all 400 g share it.`,
    ask: 'First way: let the coffee stand for 10 minutes, and *then* add the milk. The mug starts at 80 °C, and one degree of it is worth 1110 J. The milk is at 5 °C, and one degree of it is worth 200 J.',
    steps: [
      { add: 'add_milk', do: 'Write a function `add_milk(temp)`. Inside, save the `extra`: what the mug has above the 5 °C of the milk, times 1110.' },
      { add: 'add_milk', do: 'Give back 5 plus the extra, shared by the mug and the milk together.' },
      { add: 'later', do: 'Below it, save as `later`: `add_milk` of the coffee after 10 minutes. You have `cool` for that. Print it.' },
      'Press Run. How warm is your coffee when you drink it?',
    ],
    hint: 'The coffee after 10 minutes is `cool(80, 20, 10)[-1]`. Both share, so divide by `(1110 + 200)`.',
    lines: MILK, program: file(IMPORT, DATA, TESTED, WHEN, HALVES, MILK, `${drawn}\n${SHOW}`),
    checks: [has('add_milk'), back('add_milk(80)', 'add_milk(80)'),
      { test: 'abs(add_milk(5) - 5) < 0.001', say: 'If the coffee is at 5 °C too, nothing changes, so `add_milk(5)` should be 5. Yours says {add_milk(5):g}. Both begin at 5.' },
      { test: 'abs(add_milk(80) - (5 + 1110 * 75 / 1310)) < 0.001', say: 'At 80 °C the extra is 1110 × 75 = 83,250 J. Shared by 1110 + 200 = 1310, that\'s 63.5 degrees above the 5, so 68.5 °C. Yours says {add_milk(80):g}.' }, has('later'),
      { test: 'abs(later - add_milk(temps[10])) < 0.001', say: 'After 10 minutes the coffee is at {temps[10]:.1f} °C, and with milk {add_milk(temps[10]):.1f}. Yours is {later:g}.' }, { test: '_printed(later)', say: 'It\'s right. Print `later` too.' }],
    because: '59.2 °C. Remember that number. Now the same coffee and the same milk, in the other order.' },

  { id: 'first', look: 'printed', title: 'Milk at once', teach: `
With milk in it there's more in the mug. The same watts go out for each degree of gap, but each degree is worth more. So the *share* gets smaller, and you need a new one.

For the soup: a pan loses 1 W for each degree of gap. One degree of it was worth 400 J, and after the pouring 1600 J:

~~~python
before = 1 * 60 / 400
after = 1 * 60 / 1600
pan = [poured(90)]
for k in range(3):
    pan.append(pan[-1] - after * (pan[-1] - 20))
print(pan[-1])
~~~

Here \`cool\` won't do, because it uses the share of the mug without milk.`,
    ask: 'Second way: add the milk *at once*, and then let it stand for 10 minutes.',
    steps: [
      { add: 'slower', do: 'Save the new share as `slower`: 0.37 × 60, divided by what one degree of the mug and the milk together is worth.' },
      { add: 'first', do: 'Make a list called `first` that holds only `add_milk(80)`.' },
      { add: 'first', do: 'Below it, write a loop with 10 rounds. Each time, append the latest temperature, minus `slower` times its gap to 20.' },
      { add: 'first', do: 'After the loop, print the last value of `first`.' },
      { add: 'first', do: 'On the next line, print how much warmer that is than `later`.' },
      'Press Run. Was your guess right?',
    ],
    hint: 'One degree is now worth `(1110 + 200)`. The loop has the shape of the one for the soup.',
    lines: FIRST, program: file(IMPORT, DATA, TESTED, WHEN, HALVES, MILK, FIRST, `${drawn}\n${SHOW}`),
    checks: [has('slower'), { test: 'abs(slower - 0.37 * 60 / 1310) < 0.00001', say: 'It should be 0.37 × 60 ÷ (1110 + 200) = 0.0169. Yours is {slower:g}. Are the 1110 and the 200 in brackets?' }, has('first'),
      { test: 'len(first) == 11', say: '`first` should have 11 values: the start, and one for each of 10 minutes. It has {len(first)}.' },
      { test: 'abs(first[0] - add_milk(80)) < 0.001', say: 'This time the milk goes in at the start, so the list begins with `add_milk(80)`. Yours begins with {first[0]:g}.' },
      { test: 'abs(first[1] - (first[0] - share * (first[0] - 20))) > 0.0001', say: 'You used the old `share`. With milk in the mug, use `slower`.' },
      { test: 'all(abs(b - (a - slower * (a - 20))) < 0.0001 for a, b in zip(first, first[1:]))', say: 'Each round should take `slower` times the gap away from the latest temperature. Yours begins with {[round(t, 2) for t in first[:3]]}.' },
      { test: '_printed(first[-1] - later)', say: 'Print the difference too, on a line of its own: `first[-1] - later`.' }],
    because: '60.9 °C against 59.2: with the milk in *at once*, it\'s 1.7 degrees warmer. There are two reasons, and both help. The coffee is cooler from the start, so it loses less. And there\'s more of it, so what it loses matters less.\n\nTry to measure 1.7 degrees in your kitchen, with two different cups! And if you\'re in a hurry, and want it *cool*, do it the other way round.' },
]

const ASKED = file(TESTED, WHEN, HALVES, MILK, FIRST)

export const FINER_CODE = [
  { id: 'at_hour', look: 'printed', title: 'Choose the step yourself', teach: `
In the hall, a tenth of the people leave each minute. If one round is \`w\` minutes long, \`w\` times as many leave in it. And for 10 minutes you need \`10 / w\` rounds:

~~~python
def at_ten(w):
    there = 200
    for k in range(round(10 / w)):
        there = there - 0.1 * w * there
    return there
print(at_ten(1))
print(at_ten(5))
~~~

It prints 69.7 and 50.0. \`range\` wants a whole number, and \`10 / w\` gives 2.0, with a point. \`round(…)\` makes it a whole one.`,
    ask: 'Write a function that says how warm the tea is after an hour, for any step size. Then try the wildest one: a single step of 60 minutes.',
    steps: [
      { add: 'at_hour', do: 'Write a function `at_hour(size)`. Inside, begin with `temp = 80`.' },
      { add: 'at_hour', do: 'Write a loop with as many rounds as steps of `size` fit into 60 minutes.' },
      { add: 'at_hour', do: 'In each round, take away `share` times `size` times the gap to 20.' },
      { add: 'at_hour', do: 'After the loop, give back `temp`.' },
      { add: 'at_hour', do: 'Below the function, print `at_hour(60)`, and on the next line `at_hour(1)`.' },
      'Press Run. Which of the two would you drink?',
    ],
    hint: 'The number of rounds is `round(60 / size)`. One round is `temp = temp - share * size * (temp - 20)`.',
    lines: HOUR, program: file(IMPORT, DATA, ASKED, HOUR, `${drawn}\n${SHOW}`),
    checks: [has('at_hour'), back('at_hour(1)', 'at_hour(1)'),
      { test: 'abs(at_hour(1) - temps[60]) < 0.001', say: 'With a step of 1 minute it should be your old answer, {temps[60]:.2f}. Yours says {at_hour(1):g}. Is `return` level with `for`?' },
      { test: 'abs(at_hour(30) - 77.624) > 0.001', say: 'A step of 30 minutes should lose 30 times as much as one of a minute. Multiply by `size` in the loop.' },
      { test: 'abs(at_hour(30) - 29.6) < 0.001', say: 'With two steps of 30 minutes, it loses 60% of the gap twice, so 60 → 24 → 9.6, and it\'s at 29.6 °C. Yours says {at_hour(30):g}.' },
      { test: '_printed(at_hour(60)) and _printed(at_hour(1))', say: 'The function is right. Now print `at_hour(60)` and `at_hour(1)`, each on its own line.' }],
    because: 'With one big step the tea is at **8 °C**, in a room at 20 °C. A cup of tea has turned into a fridge! The physics in both is the same. Only the step differs. A computer will never tell you that such an answer is nonsense. That\'s your job.' },

  { id: 'sizes', look: 2, title: 'Watch it settle', teach: `
Ask the same question with smaller and smaller steps, and draw the answers:

~~~python
tries = [5, 2, 1, 0.1]
counts = [at_ten(w) for w in tries]
print(counts)

plt.figure()
plt.scatter(tries, counts)
plt.xlabel("step size in minutes")
plt.ylabel("people after 10 minutes")
~~~

It prints 50.0, 65.5, 69.7 and 73.2. The differences get smaller.`,
    ask: 'Try eight step sizes, from half an hour down to 6 seconds, and see where the answers go.',
    steps: [
      { add: 'sizes', do: 'Save the steps 30, 20, 10, 5, 2, 1, 0.5 and 0.1 as a list called `sizes`.' },
      { add: 'ends', do: 'In one line, make a list called `ends` with what `at_hour` says for each. Print it.' },
      { add: 'plt.figure#2', do: 'Start a new graph.' },
      { add: 'plt.scatter#3', do: 'Draw `sizes` against `ends`.' },
      { add: 'plt.xlabel#3', do: 'Name both axes.' },
      'Press Run. Follow the dots to the left. Where would they arrive at a step of 0?',
    ],
    hint: '`[at_hour(s) for s in sizes]` makes the list.',
    lines: `${SIZES}\n\n${DOTS2}`, program: file(IMPORT, DATA, ASKED, HOUR, SIZES, drawn, `${DOTS2}\n${SHOW}`),
    checks: [has('sizes'), { test: 'sizes == [30, 20, 10, 5, 2, 1, 0.5, 0.1]', say: 'The steps should be 30, 20, 10, 5, 2, 1, 0.5 and 0.1. Yours are {sizes}.' }, has('ends'),
      { test: '_close(ends, [at_hour(s) for s in sizes])', say: '`ends` should hold `at_hour(s)` for each of the sizes. It has {len(ends)} values.' }, { test: 'str(ends[0])[:4] in _output', say: 'The list is right. Print it too.' }, shown, graphs(3),
      { test: '_close(_dots(2), list(zip(sizes, ends)))', say: 'The third graph should show `plt.scatter(sizes, ends)`, after the second `plt.figure()`.' }, named(2, 'the step size in minutes', 'the tea after an hour, in °C')],
    because: 'From 29.6 it climbs to 37.9 with steps of a minute, and then hardly moves: 38.0, and 38.05. So a minute was a good choice. It\'s off by only 0.2 degrees, and the thermometer wobbles by as much.\n\nBut look at the left end of the graph. The dots are clearly heading for *one* point, at a step of nothing at all. You can\'t get there with a loop, because it would need endless rounds. And still, the number is there. **How do you find it?** That\'s lesson 6.' },
]
