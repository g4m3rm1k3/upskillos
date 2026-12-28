// The program of lesson 4, flow.py. The same shape as bottleProgram.js: each task shows its Python
// on something else (water that drips through sand, mostly), and asks for it on the can or the mug.
// `look` is what the page shows after a run: a graph, counted from 0, or 'printed'.
const IMPORT = 'import matplotlib.pyplot as plt'
const DATA = `gaps = [10, 20, 30, 40, 60]
watts = [5.1, 9.8, 15.3, 19.9, 30.3]`
const DOTS = `plt.scatter(gaps, watts)
plt.xlabel("gap to the room, in °C")
plt.ylabel("heat flow in W")`
const SHOW = 'plt.show()'
const EACH = `each = [w / d for d, w in zip(gaps, watts)]
print(each)`
const MEAN = `per_degree = sum(each) / len(each)
print(per_degree)`
const LOSS = `def loss(d):
    return per_degree * d
print(loss(50))`
const LOSS_LINE = 'plt.plot([0, 60], [loss(0), loss(60)])'
const FOAM = `mm = [5, 10, 20, 40]
held = [8.8, 5.8, 3.3, 1.8]`
const DOTS1 = `plt.figure()
plt.scatter(mm, held)
plt.xlabel("foam in mm")
plt.ylabel("heat flow in W")`
const THROUGH = `def through(t):
    return 0.04 * 0.05 * 40 / (t / 1000)
print(through(5))`
const THIN = 'thin = list(range(3, 41))'
const NAIVE = 'plt.plot(thin, [through(t) for t in thin], label="foam alone")'
const RESISTS = `resists = [40 / w for w in held]
print(resists)`
const DOTS2 = `plt.figure()
plt.scatter(mm, resists)
plt.xlabel("foam in mm")
plt.ylabel("resistance in degrees for each W")`
const SLOPE = `per_mm = (resists[-1] - resists[0]) / (40 - 5)
print(per_mm)`
const AIR = `air = resists[0] - per_mm * 5
print(air)`
const RESIST_LINE = 'plt.plot([0, 40], [air, air + per_mm * 40])'
const FLOW = `def flow(t):
    return 40 / (air + per_mm * t)
print(flow(80))`
const FLOW_LINE = 'plt.plot(thin, [flow(t) for t in thin], label="foam and air")'
const LEGEND = 'plt.legend()'
const CHECK = `bare = flow(0)
print(bare, loss(40))`
const MUG = `open_mug = 60.5
lidded = 22.4
wrapped = 9.1`
const SAVED = `steam = open_mug - lidded
sides = lidded - wrapped
print(steam, sides)`
const SCALES = `by_scale = 5.0 * 2300 / (5 * 60)
print(by_scale)`
const SHARE = `percent = steam / open_mug * 100
print(percent)`
const BARS = `plt.figure()
plt.bar(["steam", "sides", "still lost"], [steam, sides, wrapped])
plt.ylabel("heat flow in W")`
const PACE = `def pace(power, capacity):
    return power * 60 / capacity
print(pace(22.4, 1110))
print(pace(2.4, 13.5))`
const MINUTES = `minutes = 20 / pace(22.4, 1110)
print(minutes)`
const TIMES = `times = [0]
for d in [60, 55, 50, 45]:
    power = lidded / 60 * d
    times.append(times[-1] + 5 / pace(power, 1110))
print(times[-1])`
const DOTS4 = `plt.figure()
plt.plot([0, minutes], [80, 60], label="one piece")
plt.plot(times, [80, 75, 70, 65, 60], label="four pieces")
plt.scatter([5, 10, 15, 20], [74.3, 68.9, 64.4, 60.0])
plt.xlabel("time in minutes")
plt.ylabel("tea in °C")
plt.legend()`
const file = (...blocks) => blocks.filter(Boolean).join('\n\n')

const has = (name) => ({ test: `'${name}' in globals()`, say: `Your program has nothing called \`${name}\` yet. One of the numbered steps makes it. Is the name spelled exactly like that?` })
const back = (call, name) => ({ test: `${call} is not None`, say: `\`${name}\` gives nothing back. Did you forget the word \`return\`?` })
const shown = { test: 'len(_shown) > 0', say: 'No graph was shown. End your program with `plt.show()`, after everything that draws.' }
const graphs = (n) => ({ test: `len(_shown) == ${n}`, say: `There should be ${n} graphs now, and there are {len(_shown)}. Each \`plt.figure()\` starts a new one, and it goes *before* what belongs to the new graph.` })
const named = (i, bottom, side) => ({ test: `_names(${i})[0].strip() and _names(${i})[1].strip()`, say: `One of the axes of this graph has no name. Along the bottom it's ${bottom}, and up the side ${side}.` })
const firstDots = { test: '_close(_dots(0), list(zip(gaps, watts)))', say: 'The first graph should still show `plt.scatter(gaps, watts)`.' }
const foamDots = { test: '_close(_dots(1), list(zip(mm, held)))', say: 'The second graph should show `plt.scatter(mm, held)`, after the first `plt.figure()`.' }

export const HOLD_CODE = [
  { id: 'steady', title: 'Draw the measurements', teach: `
A new program, and an empty page. Our example this time is a bucket with sand at the bottom. Water drips through the sand, and the higher the water stands, the faster it drips:

~~~python
import matplotlib.pyplot as plt

heights = [5, 10, 20]
drips = [2.3, 4.5, 9.1]

plt.scatter(heights, drips)
plt.xlabel("height of the water in cm")
plt.ylabel("drips through, in ml a minute")
plt.show()
~~~`,
    ask: 'Draw the five measurements of the hot can.\n\n| Gap, degrees | 10 | 20 | 30 | 40 | 60 |\n|---|---|---|---|---|---|\n| **Heater, W** | 5.1 | 9.8 | 15.3 | 19.9 | 30.3 |',
    steps: [
      { add: 'import', do: 'Fetch the drawing library.' },
      { add: 'gaps', do: 'Save the two rows as lists called `gaps` and `watts`.' },
      { add: 'plt.scatter', do: 'Draw them with `plt.scatter(…)`. Somebody chose the gaps, so they go along the bottom.' },
      { add: 'plt.xlabel', do: 'Name both axes.' },
      { add: 'plt.show', do: 'Finish with `plt.show()`.' },
      'Press Run. You should see five dots that climb.',
    ],
    hint: 'Copy the shape of the bucket program, with your own names and numbers. The first line is `import matplotlib.pyplot as plt`.',
    lines: file(IMPORT, DATA, `${DOTS}\n${SHOW}`), program: file(IMPORT, DATA, `${DOTS}\n${SHOW}`),
    checks: [has('gaps'), has('watts'),
      { test: 'gaps == [10, 20, 30, 40, 60]', say: 'Compare your gaps with the table: {gaps}.' },
      { test: 'watts == [5.1, 9.8, 15.3, 19.9, 30.3]', say: 'Compare your watts with the table: {watts}.' }, shown,
      { test: 'not _close(_dots(), list(zip(watts, gaps)))', say: 'The dots are there, but the watts are along the bottom. The gaps were *chosen*, so give `gaps` first.' },
      { test: '_close(_dots(), list(zip(gaps, watts)))', say: 'The five dots aren\'t right. Use `plt.scatter(gaps, watts)`, before `plt.show()`.' }, named(0, 'the gap, in degrees', 'the heat flow, in W')],
    because: 'They climb, and it looks as if a ruler would fit, one that starts in the corner: no gap, no flow. But "it looks like" isn\'t enough. Let\'s ask the numbers.' },

  { id: 'each', look: 'printed', title: 'A list in one line', teach: `
You've made many lists like this: an empty list, a loop, and \`append\`. It's so common that Python has a short way to write it. For the bucket, how much drips through for each cm of height?

The way you know:

~~~python
shares = []
for h, m in zip(heights, drips):
    shares.append(m / h)
~~~

The short way, which does exactly the same:

~~~python
shares = [m / h for h, m in zip(heights, drips)]
print(shares)
~~~

Read it from the *middle*: for each \`h\` and \`m\` in the two lists, put \`m / h\` into a new list. What \`append\` had in its brackets now stands at the front. The loop comes behind it, without a colon.

It's called a **list comprehension**. You don't have to use it. But you'll see it everywhere, and it saves typing.`,
    ask: 'How many watts does the can lose for each *degree* of gap? Work it out for all five measurements, in one line.',
    steps: [
      { add: 'each', do: 'Make a list called `each` in one line: `w / d`, for each `d` and `w` in `gaps` and `watts`.' },
      { add: 'each', do: 'Below it, print `each`.' },
      'Press Run. Do the five numbers climb, or do they stay the same?',
    ],
    hint: 'Take the short line of the bucket. `gaps` comes first in `zip`, so `d` comes first after `for`.',
    lines: EACH, program: file(IMPORT, DATA, EACH, `${DOTS}\n${SHOW}`),
    checks: [has('each'), { test: 'isinstance(each, list) and len(each) == 5', say: '`each` should be a list with 5 values. Did you put square brackets around the whole line, with `for` inside them?' },
      { test: 'not _close([1 / x for x in each], [w / d for d, w in zip(gaps, watts)])', say: 'You divided the gap by the watts. We want the watts for one degree, so it\'s `w / d`.' },
      { test: '_close(each, [w / d for d, w in zip(gaps, watts)])', say: 'The first should be 5.1 ÷ 10 = 0.51. Your list begins with {each[0]:g}.' },
      { test: '_output.strip()', say: 'The list is right. Print it too.' }],
    because: 'All about 0.5, from a gap of 10 degrees up to 60. The gap grew six times, and this number didn\'t move. So the flow really is proportional to the gap, for this can.' },

  { id: 'per_degree', look: 'printed', title: 'One number for the can', teach: `
One average for all of them, as you've done before:

~~~python
per_cm = sum(shares) / len(shares)
print(per_cm)
~~~

That's about 0.455 ml a minute for each cm.`,
    ask: 'Take the average of your five numbers.',
    steps: [
      { add: 'per_degree', do: 'Save the average of `each` as `per_degree`, and print it.' },
      'Press Run. We expected 10 W for a square metre and a degree. The can has 0.05 square metres. Does it fit?',
    ],
    hint: 'The sum of the list, divided by its length.',
    lines: MEAN, program: file(IMPORT, DATA, EACH, MEAN, `${DOTS}\n${SHOW}`),
    checks: [has('per_degree'), { test: 'abs(per_degree - sum(each) / 5) < 0.0005', say: '`per_degree` is {per_degree:g}. It should be the sum of your five numbers, {sum(each):.3f}, divided by 5.' }, { test: '_printed(per_degree)', say: 'It\'s saved. Print it too.' }],
    because: '0.5025 W for each degree. And 10 × 0.05 = 0.5. The rough number from the lesson fits this can, and now you know it from a measurement and not only from a book.' },

  { id: 'loss', title: 'The rule for the can', teach: `
Now turn the number into a rule, and draw it over the dots. It's straight, so two points are enough:

~~~python
def leak(h):
    return per_cm * h
print(leak(15))

plt.plot([0, 20], [leak(0), leak(20)])
~~~

There is no starting value this time. At a height of 0 nothing drips, so the rule has to begin at 0.`,
    ask: 'Write the rule for the can, use it on a gap that nobody has measured yet, and draw it.',
    steps: [
      { add: 'loss', do: 'Write a function `loss(d)` that gives back the watts for a gap of `d` degrees.' },
      { add: 'loss', do: 'Below it, and not moved in, print `loss(50)`.' },
      { add: 'plt.plot', do: 'Draw the rule from 0 to 60 degrees.' },
      'Press Run. Then compare: for a gap of 50 degrees the heater needed 25.2 W.',
    ],
    hint: 'Each degree costs `per_degree`, so `d` degrees cost `per_degree * d`. For the line, use `[0, 60]` and what `loss` says at both.',
    lines: `${LOSS}\n\n${LOSS_LINE}`, program: file(IMPORT, DATA, EACH, MEAN, LOSS, `${DOTS}\n${LOSS_LINE}\n${SHOW}`),
    checks: [has('loss'), back('loss(10)', 'loss(10)'),
      { test: 'abs(loss(0)) < 1e-9', say: 'With no gap, nothing flows, so `loss(0)` should be 0. Yours says {loss(0):g}.' },
      { test: 'abs(loss(50) - per_degree * 50) < 0.001', say: 'For 50 degrees it should be 50 × {per_degree:g} = {per_degree * 50:g}. Yours says {loss(50):g}.' },
      { test: '_printed(loss(50))', say: 'The function is right. Now print `loss(50)`.' }, shown, firstDots,
      { test: 'any(len(line) > 1 and all(abs(y - loss(x)) < 0.01 for x, y in line) and line[0][0] == 0 and line[-1][0] >= 60 for line in _lines(0))', say: 'The line isn\'t on the graph yet, or it doesn\'t go from 0 to 60: `plt.plot([0, 60], [loss(0), loss(60)])`.' }],
    because: 'It says 25.1 W, and 25.2 was measured. That one had no say when you made the rule, so it was a fair test. Keep `loss`. You\'ll need it once more, for a surprise.' },
]

const CAN = file(EACH, MEAN, LOSS), can = `${DOTS}\n${LOSS_LINE}`

export const WRAP_CODE = [
  { id: 'foam', look: 1, title: 'The can in foam', teach: `
A second experiment gets a graph of its own. For the bucket, the water stood at 20 cm each time, and the sand got thicker:

~~~python
sand = [2, 4, 8]
slower = [14.3, 9.1, 5.3]

plt.figure()
plt.scatter(sand, slower)
plt.xlabel("sand in cm")
plt.ylabel("drips through, in ml a minute")
~~~`,
    ask: 'Draw what the foam does, on a new graph. The can was always 40 degrees warmer than the room.\n\n| Foam, mm | 5 | 10 | 20 | 40 |\n|---|---|---|---|---|\n| **Heater, W** | 8.8 | 5.8 | 3.3 | 1.8 |',
    steps: [
      { add: 'mm', do: 'Save the two rows as lists called `mm` and `held`.' },
      { add: 'plt.figure', do: 'Start a new graph with `plt.figure()`.' },
      { add: 'plt.scatter#2', do: 'Draw the four dots. The foam was chosen.' },
      { add: 'plt.xlabel#2', do: 'Name both axes.' },
      'Press Run. Could you lay a ruler along these dots?',
    ],
    hint: 'All that draws goes below your first graph, and above `plt.show()`.',
    lines: `${FOAM}\n\n${DOTS1}`, program: file(IMPORT, DATA, CAN, FOAM, can, `${DOTS1}\n${SHOW}`),
    checks: [has('mm'), has('held'), { test: 'mm == [5, 10, 20, 40]', say: 'Compare your foam with the table: {mm}.' }, { test: 'held == [8.8, 5.8, 3.3, 1.8]', say: 'Compare your watts with the table: {held}.' }, shown, graphs(2), firstDots, foamDots, named(1, 'the foam in mm', 'the heat flow in W')],
    because: 'No ruler fits. It drops quickly and then flattens. Every further mm still helps, but less and less.' },

  { id: 'through', look: 1, title: 'Try the wall rule', teach: `
You know a rule for walls: conductivity × area × gap ÷ thickness. Let's believe it for a moment, and see how it does. The sand has a rule like it. At 20 cm of water, sand that is \`k\` cm thick lets through 50 ÷ \`k\` ml:

~~~python
def sand_only(k):
    return 50 / k
print(sand_only(2))

layers = list(range(1, 9))
plt.plot(layers, [sand_only(k) for k in layers], label="sand alone")
~~~

Look at the last line. The list in one line can stand right where it's needed, without a name.

It prints 25, and 14.3 was measured. Something else must be slowing the water down.`,
    ask: 'What does the wall rule say for the foam? The conductivity is 0.04, the area 0.05 square metres and the gap 40 degrees.',
    steps: [
      { add: 'through', do: 'Write a function `through(t)` for foam that is `t` **millimetres** thick. The rule wants metres, so divide by `(t / 1000)`.' },
      { add: 'through', do: 'Below it, print `through(5)`.' },
      { add: 'thin', do: 'Save the whole numbers from 3 to 40 as a list called `thin`.' },
      { add: 'plt.plot#2', do: 'On the second graph, draw `thin` against what `through` says for each of them, with the label `"foam alone"`.' },
      'Press Run. Where is the rule nearly right, and where is it far off?',
    ],
    hint: 'Inside the function: `0.04 * 0.05 * 40 / (t / 1000)`. `range` stops before its second number, so you need 41.',
    lines: `${THROUGH}\n\n${THIN}\n\n${NAIVE}`, program: file(IMPORT, DATA, CAN, FOAM, THROUGH, THIN, can, `${DOTS1}\n${NAIVE}\n${SHOW}`),
    checks: [has('through'), back('through(5)', 'through(5)'),
      { test: 'abs(through(5) - 0.016) > 0.0001', say: 'That\'s for foam 5 *metres* thick. `t` is in millimetres, so divide by `(t / 1000)`.' },
      { test: 'abs(through(5) - 0.000016) > 0.0000001', say: 'Python divided by `t`, and then by 1000 as well. Put brackets around the thickness: `/ (t / 1000)`.' },
      { test: 'abs(through(5) - 16) < 0.001', say: 'For 5 mm it should be 0.04 × 0.05 × 40 = 0.08, divided by 0.005 m, so 16 W. Yours says {through(5):g}.' },
      { test: '_printed(through(5))', say: 'The function is right. Now print `through(5)`.' }, has('thin'),
      { test: 'list(thin) == list(range(3, 41))', say: '`thin` should go from 3 to 40. Yours begins with {list(thin)[:3]} and ends at {thin[-1]}.' }, shown, graphs(2), foamDots,
      { test: 'any(_close(line, [[t, through(t)] for t in thin]) for line in _lines(1))', say: 'The second graph has no curve for `through` yet. It goes after the first `plt.figure()`.' }],
    because: 'For 40 mm it says 2 W, and 1.8 was measured. Not bad. But for 5 mm it says 16 W, and it was 8.8. For very thin foam it even climbs towards endless heat, and yet the bare can loses only 20 W. **The rule forgets that the heat still has to get into the air.** With thick foam that hardly matters, and with thin foam it\'s most of the story.' },

  { id: 'resists', look: 2, title: 'Turn it round', teach: `
Layers in a row add up if you count them as resistance. So turn the measurements round: height ÷ flow, in place of the flow.

~~~python
holds = [20 / s for s in slower]
print(holds)

plt.figure()
plt.scatter(sand, holds)
plt.xlabel("sand in cm")
plt.ylabel("cm of water for each ml a minute")
~~~

It prints 1.4, 2.2 and 3.8. From 2 to 4 cm that's 0.8 more, and from 4 to 8 cm it's 1.6 more: twice the sand, twice the step. That's a straight line.`,
    ask: 'Work out the resistance for each thickness of foam, and draw it on a third graph. The gap was 40 degrees.',
    steps: [
      { add: 'resists', do: 'In one line, make a list called `resists`: 40 divided by each of the watts in `held`.' },
      { add: 'resists', do: 'Below it, print `resists`.' },
      { add: 'plt.figure#2', do: 'Start a new graph.' },
      { add: 'plt.scatter#3', do: 'Draw `mm` against `resists`.' },
      { add: 'plt.xlabel#3', do: 'Name both axes. The new number is degrees for each watt.' },
      'Press Run. Try the ruler again.',
    ],
    hint: 'There is only one list to walk through, so no `zip`: `[… for w in held]`.',
    lines: `${RESISTS}\n\n${DOTS2}`, program: file(IMPORT, DATA, CAN, FOAM, THROUGH, THIN, RESISTS, can, `${DOTS1}\n${NAIVE}`, `${DOTS2}\n${SHOW}`),
    checks: [has('resists'), { test: 'len(resists) == 4', say: '`resists` has {len(resists)} values and should have 4.' },
      { test: 'not _close(resists, [w / 40 for w in held])', say: 'You divided the watts by the gap. Resistance is degrees for each watt, so it\'s `40 / w`.' },
      { test: '_close(resists, [40 / w for w in held])', say: 'The first should be 40 ÷ 8.8 = 4.55. Your list begins with {resists[0]:g}.' }, shown, graphs(3), foamDots,
      { test: '_close(_dots(2), list(zip(mm, resists)))', say: 'The third graph should show `plt.scatter(mm, resists)`, after the second `plt.figure()`.' }, named(2, 'the foam in mm', 'the resistance, in degrees for each W')],
    because: 'The same four measurements, and now a ruler fits. Your idea said that they *must* be straight like this. They could have bent, and then the idea would have been wrong.' },

  { id: 'air', look: 2, title: 'What the line knows', teach: `
You made a line from two points in lesson 1: the slope first, and then go back to 0 for the starting value. \`[-1]\` is the last value of a list.

~~~python
per_sand = (holds[-1] - holds[0]) / (8 - 2)
print(per_sand)
tap = holds[0] - per_sand * 2
print(tap)

plt.plot([0, 8], [tap, tap + per_sand * 8])
~~~

Each cm of sand adds 0.4. And at 0 cm of sand, 0.6 is still there. That's the tap under the bucket! Nobody measured the tap, but it was in the numbers all the time.`,
    ask: 'Read the slope and the starting value off the first and the last of your resistances, and draw the line.',
    steps: [
      { add: 'per_mm', do: 'Work out what one mm of foam adds: the last resistance minus the first, divided by the mm between them. Save it as `per_mm`, and print it.' },
      { add: 'air', do: 'Go back to no foam: the first resistance, minus 5 times `per_mm`. Save it as `air`, and print it.' },
      { add: 'plt.plot#3', do: 'On the third graph, draw the line from 0 to 40 mm.' },
      'Press Run. The lesson worked out the resistance of the air for a can like this. What was it?',
    ],
    hint: 'From 5 mm to 40 mm it\'s `(40 - 5)`, in brackets. The line goes from `air` up to `air + per_mm * 40`.',
    lines: `${SLOPE}\n${AIR}\n\n${RESIST_LINE}`, program: file(IMPORT, DATA, CAN, FOAM, THROUGH, THIN, RESISTS, `${SLOPE}\n${AIR}`, can, `${DOTS1}\n${NAIVE}`, `${DOTS2}\n${RESIST_LINE}\n${SHOW}`),
    checks: [has('per_mm'),
      { test: 'abs(per_mm - (resists[-1] - resists[0]) / 40) > 0.0005', say: 'You divided by 40. But the first dot is at 5 mm, so there are only 40 − 5 = 35 mm between the two.' },
      { test: 'abs(per_mm - (resists[-1] - resists[0]) / 35) < 0.0005', say: 'It climbs from {resists[0]:.2f} to {resists[-1]:.2f}, over 35 mm. That\'s {(resists[-1] - resists[0]) / 35:.3f} for each mm, and yours is {per_mm:g}. Are there brackets around both differences?' }, has('air'),
      { test: 'abs(air - (resists[0] - 5 * per_mm)) < 0.0005', say: 'The first dot, {resists[0]:.2f}, has 5 mm of foam in it. Take away 5 × {per_mm:.3f}, and {resists[0] - 5 * per_mm:.2f} is left. Yours is {air:g}.' },
      { test: '_printed(air)', say: 'It\'s right. Print `air` too.' }, shown, graphs(3),
      { test: 'any(len(line) > 1 and all(abs(y - (air + per_mm * x)) < 0.01 for x, y in line) and line[0][0] == 0 and line[-1][0] >= 40 for line in _lines(2))', say: 'The line isn\'t on the third graph yet, or it doesn\'t go from 0 to 40 mm.' }],
    because: 'It passes the two dots in the middle as well, although you didn\'t use them. Each mm adds 0.505, and with no foam 2.02 is left. The lesson said **2** for the air around this can. You found the air without ever measuring it.\n\n(And 0.505 for a mm belongs to a conductivity of 0.0396. The table says 0.04 for foam.)' },

  { id: 'flow', look: 1, title: 'Turn it back', teach: `
Now turn the straight rule back into the curve you wanted:

~~~python
def drip(k):
    return 20 / (tap + per_sand * k)
print(drip(16))

plt.plot(layers, [drip(k) for k in layers], label="sand and tap")
plt.legend()
~~~

For 16 cm it says 2.88, and 2.8 was measured.`,
    ask: 'Write the full rule for the wrapped can, and test it on foam that is twice as thick as any so far.',
    steps: [
      { add: 'flow', do: 'Write a function `flow(t)` that gives back the watts for `t` mm of foam: the gap of 40, divided by the resistance of the air and the foam together.' },
      { add: 'flow', do: 'Below it, print `flow(80)`.' },
      { add: 'plt.plot#3', do: 'On the **second** graph, draw it for `thin`, with the label `"foam and air"`.' },
      { add: 'plt.legend', do: 'Show the labels with `plt.legend()`.' },
      'Press Run. With 80 mm of foam, 0.95 W was measured.',
    ],
    hint: 'The two resistances are in a row, so add them, in brackets: `(air + per_mm * t)`.',
    lines: `${FLOW}\n\n${FLOW_LINE}\n${LEGEND}`, program: file(IMPORT, DATA, CAN, FOAM, THROUGH, THIN, RESISTS, `${SLOPE}\n${AIR}`, FLOW, can, `${DOTS1}\n${NAIVE}\n${FLOW_LINE}\n${LEGEND}`, `${DOTS2}\n${RESIST_LINE}\n${SHOW}`),
    checks: [has('flow'), back('flow(5)', 'flow(5)'),
      { test: 'abs(flow(5) - (40 / air + per_mm * 5)) > 0.001', say: 'Python divided by `air` only. Put brackets around all of the resistance: `40 / (air + per_mm * t)`.' },
      { test: 'abs(flow(5) - 40 / (air + per_mm * 5)) < 0.001', say: 'For 5 mm the resistance is {air + per_mm * 5:.2f}, so it should be {40 / (air + per_mm * 5):.2f} W. Yours says {flow(5):g}.' },
      { test: '_printed(flow(80))', say: 'The function is right. Now print `flow(80)`.' }, shown, graphs(3), foamDots,
      { test: 'any(_close(line, [[t, flow(t)] for t in thin]) for line in _lines(1))', say: 'The second graph has no curve for `flow` yet. It belongs to the graph with the four bent dots.' }],
    because: 'The new curve runs through all four dots. And for 80 mm it says 0.94, where 0.95 was measured. What was missing from the wall rule was only one thing: the air.' },

  { id: 'bare', look: 'printed', title: 'The surprise', teach: `
A rule can also be asked about the end where it began. What does it say for a bucket with no sand, only the tap?

~~~python
only_tap = drip(0)
print(only_tap)
~~~

About 33 ml a minute. And if somebody has measured the tap alone, you can compare the two.`,
    ask: 'What does your foam rule say about a can **without** foam? You have a second rule for that, from quite another experiment.',
    steps: [
      { add: 'bare', do: 'Save what `flow` says for 0 mm as `bare`.' },
      { add: 'bare', do: 'Below it, print `bare` and `loss(40)`, in one `print`.' },
      'Press Run. How far apart are they?',
    ],
    hint: '`print(bare, loss(40))` prints both on one line.',
    lines: CHECK, program: file(IMPORT, DATA, CAN, FOAM, THROUGH, THIN, RESISTS, `${SLOPE}\n${AIR}`, FLOW, CHECK, can, `${DOTS1}\n${NAIVE}\n${FLOW_LINE}\n${LEGEND}`, `${DOTS2}\n${RESIST_LINE}\n${SHOW}`),
    checks: [has('bare'), { test: 'abs(bare - flow(0)) < 0.001', say: '`bare` is {bare:g}. It should be `flow(0)`, which is {flow(0):.2f}.' }, { test: '_printed(loss(40))', say: 'Print both on one line, `loss(40)` last: `print(bare, loss(40))`.' }],
    because: '19.8 and 20.1 W. One number comes from four cans *in foam*, and the other from a can that never saw any. They agree to within 2%. Your model knew something that it had never been told, and that\'s the best sign a model can give.' },
]

const WRAP = file(FOAM, THROUGH, THIN, RESISTS, `${SLOPE}\n${AIR}`, FLOW, CHECK)
const drawn = file(can, `${DOTS1}\n${NAIVE}\n${FLOW_LINE}\n${LEGEND}`, `${DOTS2}\n${RESIST_LINE}`)

export const WAYS_CODE = [
  { id: 'steam', look: 'printed', title: 'What does the lid stop?', teach: `
Now away from the bucket, and on to a house. It uses 130 litres a day, and 90 with the garden tap shut. With the shower off as well, it uses 55:

~~~python
all_on = 130
no_garden = 90
no_shower = 55

garden = all_on - no_garden
shower = no_garden - no_shower
print(garden, shower)
~~~

It prints 40 and 35. Each time only one thing was switched off, so each difference belongs to one thing.`,
    ask: 'Find out what the lid saves, and what the foam saves.\n\n| The mug | Heater, W |\n|---|---|\n| open | 60.5 |\n| with a lid | 22.4 |\n| with a lid and foam | 9.1 |',
    steps: [
      { add: 'open_mug', do: 'Save the three numbers as `open_mug`, `lidded` and `wrapped`.' },
      { add: 'steam', do: 'Save what the lid stops as `steam`: open minus lidded.' },
      { add: 'sides', do: 'Save what the foam stops as `sides`: lidded minus wrapped.' },
      { add: 'sides', do: 'Below them, print `steam` and `sides`.' },
      'Press Run. Which would you buy first, a lid or foam?',
    ],
    hint: 'It has the same shape as the house. The bigger number comes first.',
    lines: `${MUG}\n${SAVED}`, program: file(IMPORT, DATA, CAN, WRAP, `${MUG}\n${SAVED}`, `${drawn}\n${SHOW}`),
    checks: [has('open_mug'), has('lidded'), has('wrapped'), { test: '[open_mug, lidded, wrapped] == [60.5, 22.4, 9.1]', say: 'Compare your three numbers with the table: {open_mug}, {lidded} and {wrapped}.' }, has('steam'),
      { test: 'abs(steam - 38.1) < 0.01', say: 'The lid takes it from 60.5 down to 22.4, so it saves 38.1 W. Yours is {steam:g}.' }, has('sides'),
      { test: 'abs(sides - 13.3) < 0.01', say: 'The foam takes it from 22.4 down to 9.1, so it saves 13.3 W. Yours is {sides:g}. The foam came *after* the lid, so compare it with the mug that has a lid.' }, { test: '_printed(sides)', say: 'Print both on one line: `print(steam, sides)`.' }],
    because: 'The lid saves 38.1 W and the foam only 13.3. A bit of plastic does nearly three times as much as a thick coat. But is what the lid stops really *steam*? The name of a variable proves nothing.' },

  { id: 'scales', look: 'printed', title: 'A second road', teach: `
How much runs into the garden? You can also hold a bucket under the tap. 10 litres take 3 minutes, and the tap runs for 12 minutes a day:

~~~python
by_bucket = 10 / 3 * 12
print(by_bucket)
~~~

40 litres again, and nobody looked at the house's meter.`,
    ask: 'The open mug stood on kitchen scales, held at 80 °C. In **5 minutes** it got **5.0 g** lighter. Each gram of steam takes 2300 J. How many watts is that?',
    steps: [
      { add: 'by_scale', do: 'Work out the joules that left with the steam, and divide them by the **seconds**. Save it as `by_scale`, and print it.' },
      'Press Run. Compare it with `steam`.',
    ],
    hint: '5 minutes are `5 * 60` seconds. Put that in brackets when you divide by it.',
    lines: SCALES, program: file(IMPORT, DATA, CAN, WRAP, `${MUG}\n${SAVED}`, SCALES, `${drawn}\n${SHOW}`),
    checks: [has('by_scale'),
      { test: 'abs(by_scale - 2300) > 0.1', say: 'That\'s how many joules leave in a *minute*. A watt is a joule every second, so divide by the seconds: 5 × 60.' },
      { test: 'abs(by_scale - 138000) > 1', say: 'Python divided by 5, and then *multiplied* by 60. Put the seconds in brackets: `(5 * 60)`.' },
      { test: 'abs(by_scale - 11500 / 300) < 0.01', say: '5.0 × 2300 = 11,500 J in 300 seconds, so about 38.3 W. Yours is {by_scale:g}.' }, { test: '_printed(by_scale)', say: 'It\'s right. Print it too.' }],
    because: '38.3 W from the scales, and 38.1 from the heater. One knows nothing about grams, and the other nothing about watts. So what the lid stops *is* the steam.' },

  { id: 'bars', look: 3, title: 'Draw the parts', teach: `
"Garden" and "shower" aren't numbers, so there's no place for them on an axis. For things with names, draw a column for each:

~~~python
plt.figure()
plt.bar(["garden", "shower", "rest"], [garden, shower, no_shower])
plt.ylabel("litres a day")
~~~

\`plt.bar\` takes two lists, like \`scatter\`: the names, in quotation marks, and the heights. The bottom needs no label, because the names say it all.`,
    ask: 'Draw where the 60.5 W of the open mug go: steam, sides, and what is still lost with a lid and foam. And what percent of it all is steam?',
    steps: [
      { add: 'percent', do: 'Work out what percent of `open_mug` is `steam`. Save it as `percent`, and print it.' },
      { add: 'plt.figure#3', do: 'Start a new graph.' },
      { add: 'plt.bar', do: 'Draw three columns with `plt.bar(…)`: `"steam"`, `"sides"` and `"still lost"`. Their heights are `steam`, `sides` and `wrapped`.' },
      { add: 'plt.ylabel#4', do: 'Name the side of the graph.' },
      'Press Run. If you could do only one thing for your tea, what would it be?',
    ],
    hint: 'The part, divided by the whole, times 100. For the columns, one list with three names, and one with three numbers.',
    lines: `${SHARE}\n\n${BARS}`, program: file(IMPORT, DATA, CAN, WRAP, `${MUG}\n${SAVED}`, SCALES, SHARE, drawn, `${BARS}\n${SHOW}`),
    checks: [has('percent'), { test: 'abs(percent - 0.6298) > 0.001', say: 'That\'s the part of the whole, as a number below 1. For percent, multiply by 100.' },
      { test: 'abs(percent - steam / open_mug * 100) < 0.01', say: 'It\'s the steam divided by all of it, times 100: {steam / open_mug * 100:.1f}. Yours is {percent:g}.' }, { test: '_printed(percent)', say: 'It\'s right. Print it too.' }, shown, graphs(4),
      { test: 'len(_bars(3)) == 3', say: 'The new graph should have 3 columns, and it has {len(_bars(3))}. Use `plt.bar(…)` after the third `plt.figure()`.' },
      { test: '_near(_bars(3), [steam, sides, wrapped])', say: 'The columns should be as high as `steam`, `sides` and `wrapped`, in that order.' }, { test: '_names(3)[1].strip()', say: 'The side of the new graph has no name yet. It shows the heat flow in W.' }],
    because: '63% is steam. That\'s the answer to the question at the top of the lesson, and you didn\'t have to believe anybody. The three columns together are the 60.5 W of the open mug, so nothing is missing.' },
]

const MUGS = file(`${MUG}\n${SAVED}`, SCALES, SHARE), drawn2 = file(drawn, BARS)

export const COOL_CODE = [
  { id: 'pace', look: 'printed', title: 'How fast does it cool?', teach: `
A tank loses water at so many litres a minute. How fast does the *level* drop? That depends on how many litres there are in one cm of the tank:

~~~python
def sinks(litres, per_level):
    return litres / per_level
print(sinks(6, 40))
print(sinks(2, 0.5))
~~~

It prints 0.15 and 4. The wide tank loses three times as much water, and yet its level hardly moves. The narrow pipe loses little, and is soon empty.`,
    ask: 'Write a function that says how many degrees a thing cools in one **minute**. Use it for the mug and for the spoon.\n\n| | Loses | One degree is worth |\n|---|---|---|\n| mug with a lid | 22.4 W | 1110 J |\n| iron spoon | 2.4 W | 13.5 J |',
    steps: [
      { add: 'pace', do: 'Write a function `pace(power, capacity)`. It gives back the joules lost in a minute, divided by what one degree is worth.' },
      { add: 'pace', do: 'Below it, print it for the mug, and on the next line for the spoon.' },
      'Press Run. Which one is cold first?',
    ],
    hint: 'Watts are joules each second, and a minute has 60 of them: `power * 60`.',
    lines: PACE, program: file(IMPORT, DATA, CAN, WRAP, MUGS, PACE, drawn2, SHOW),
    checks: [has('pace'), back('pace(10, 100)', 'pace(10, 100)'),
      { test: 'abs(pace(10, 100) - 0.1) > 0.0001', say: 'That\'s how far it cools in a *second*. A minute has 60.' },
      { test: 'abs(pace(10, 100) - 6) < 0.0001', say: '10 W are 600 J in a minute. If one degree is worth 100 J, that\'s 6 degrees. Yours says {pace(10, 100):g}.' },
      { test: '_printed(pace(22.4, 1110))', say: 'The function is right. Now print `pace(22.4, 1110)` for the mug.' }, { test: '_printed(pace(2.4, 13.5))', say: 'And print it for the spoon, on a line of its own: `pace(2.4, 13.5)`.' }],
    because: 'The mug cools by 1.2 degrees a minute, and the spoon by 10.7. The spoon loses a tenth of the watts and still cools nine times as fast, because it holds so little heat.' },

  { id: 'minutes', look: 'printed', title: 'The easy way', teach: `
If a level sinks by 0.15 cm a minute, how long does it take to sink by 30 cm? Divide:

~~~python
wait = 30 / sinks(6, 40)
print(wait)
~~~

200 minutes, *if* it goes on sinking at the same rate.`,
    ask: 'How many minutes does the mug with a lid take from 80 °C down to 60 °C, if it goes on cooling as fast as at the start?',
    steps: [
      { add: 'minutes', do: 'Divide the degrees it has to lose by what `pace` says for the mug. Save it as `minutes`, and print it.' },
      'Press Run. The clock said 20.0 minutes. What did we forget?',
    ],
    hint: 'From 80 to 60 is 20 degrees. The mug is `pace(22.4, 1110)`.',
    lines: MINUTES, program: file(IMPORT, DATA, CAN, WRAP, MUGS, PACE, MINUTES, drawn2, SHOW),
    checks: [has('minutes'), { test: 'abs(minutes - pace(22.4, 1110) / 20) > 0.001', say: 'You divided the other way round. How many times do {pace(22.4, 1110):.2f} degrees fit into 20?' },
      { test: 'abs(minutes - 20 / pace(22.4, 1110)) < 0.001', say: '20 degrees at {pace(22.4, 1110):.2f} a minute take {20 / pace(22.4, 1110):.1f} minutes. Yours is {minutes:g}.' }, { test: '_printed(minutes)', say: 'It\'s right. Print it too.' }],
    because: '16.5 minutes, and the clock said 20.0. That isn\'t wobble. The mug loses 22.4 W only while it\'s at 80 °C. As it cools the gap shrinks, and the loss with it.' },

  { id: 'pieces', look: 'printed', title: 'In four pieces', teach: `
The tank has the same problem. As the level sinks, less water is pushed out. At 30 cm it loses 6 litres a minute, so 0.2 for each cm.

So cut the way into pieces, and look again before each one. Keep the clock in a list. It begins at 0, and \`clock[-1]\` is always the latest time:

~~~python
clock = [0]
for h in [30, 20, 10]:
    litres = 0.2 * h
    clock.append(clock[-1] + 10 / sinks(litres, 40))
print(clock[-1])
~~~

Read the loop slowly, for the first \`h\`. At 30 cm it loses 6 litres a minute. Sinking by 10 cm takes 10 ÷ 0.15 = 66.7 minutes. Add that to the latest time, 0, and write it down. Then the next \`h\` begins from there.`,
    ask: 'Do the same for the mug, in four pieces of 5 degrees: from 80 to 75, 70, 65 and 60 °C. The room is at 20 °C, so at the start of each piece the gap is 60, 55, 50 and 45 degrees.',
    steps: [
      { add: 'times', do: 'Make a list called `times` that has only a 0 in it.' },
      { add: 'times', do: 'Below it, write a loop in which `d` goes through the four gaps.' },
      { add: 'times', do: 'Inside, work out the loss for this gap: `power` is `lidded / 60 * d`. (It lost `lidded` at a gap of 60.)' },
      { add: 'times', do: 'Then append the latest time, plus what 5 degrees take at this `power`.' },
      { add: 'times', do: 'After the loop, print the last time.' },
      'Press Run. Is it closer to 20.0?',
    ],
    hint: 'One piece takes `5 / pace(power, 1110)` minutes. The latest time is `times[-1]`.',
    lines: TIMES, program: file(IMPORT, DATA, CAN, WRAP, MUGS, PACE, MINUTES, TIMES, drawn2, SHOW),
    checks: [has('times'), { test: 'len(times) == 5', say: '`times` should have 5 values: the 0, and one after each piece. It has {len(times)}. Is `append` moved in, so that it happens every time round?' },
      { test: 'abs(times[1] - 5 / pace(22.4, 1110)) < 0.001', say: 'The first piece is at a gap of 60, so it loses 22.4 W, and 5 degrees take {5 / pace(22.4, 1110):.2f} minutes. Yours is {times[1]:g}.' },
      { test: 'abs(times[4] - 4 * times[1]) > 0.001', say: 'All your pieces take equally long. The loss has to be worked out again for each gap, *inside* the loop: `power = lidded / 60 * d`.' },
      { test: 'times[2] > times[1] and times[4] > 15', say: 'Each piece should be added to the time before it: `times[-1] + …`. Yours are {[round(t, 1) for t in times]}.' },
      { test: '_close(times, [sum(5 / pace(lidded / 60 * d, 1110) for d in [60, 55, 50, 45][:i]) for i in range(5)])', say: 'The gaps should be 60, 55, 50 and 45, one for each piece. Your times are {[round(t, 1) for t in times]}.' },
      { test: '_printed(times[-1])', say: 'The times are right. Now print the last one: `times[-1]`.' }],
    because: '19.1 minutes in place of 16.5, and the clock said 20.0. You\'ve added nothing new. It\'s the same rule, only used four times in place of once. And what do you think would happen with *twenty* pieces?' },

  { id: 'compare', look: 4, title: 'See the bend', teach: `
Draw both ways, and what was measured. The lists for the tank had a time at the start and after each piece, so the levels need as many values:

~~~python
plt.figure()
plt.plot([0, wait], [30, 0], label="the easy way")
plt.plot(clock, [30, 20, 10, 0], label="in pieces")
plt.scatter([60, 120], [22.2, 16.5])
plt.xlabel("time in minutes")
plt.ylabel("level in cm")
plt.legend()
~~~`,
    ask: 'Draw the mug as it cools, with one piece, with four, and as it was measured.\n\n| Minutes | 5 | 10 | 15 | 20 |\n|---|---|---|---|---|\n| **Tea, °C** | 74.3 | 68.9 | 64.4 | 60.0 |',
    steps: [
      { add: 'plt.figure#4', do: 'Start a new graph.' },
      { add: 'plt.plot#5', do: 'Draw the easy way: from 0 to `minutes`, and from 80 to 60 °C. Give it the label `"one piece"`.' },
      { add: 'plt.plot#6', do: 'Draw `times` against the five temperatures 80, 75, 70, 65 and 60, with the label `"four pieces"`.' },
      { add: 'plt.scatter#4', do: 'Draw the four measurements as dots.' },
      { add: 'plt.xlabel#4', do: 'Name both axes, and show the labels with `plt.legend()`.' },
      'Press Run. Look at how the four pieces bend, and on which side of them the dots lie.',
    ],
    hint: 'Everything goes at the very end, after the graph with the columns and before `plt.show()`. Each list of times needs a list of temperatures that\'s just as long.',
    lines: DOTS4, program: file(IMPORT, DATA, CAN, WRAP, MUGS, PACE, MINUTES, TIMES, drawn2, `${DOTS4}\n${SHOW}`),
    checks: [shown, graphs(5),
      { test: 'any(_close(line, sorted([[0, 80], [minutes, 60]])) for line in _lines(4))', say: 'The easy way isn\'t on the new graph yet. It\'s one line from 80 °C at the start to 60 °C after `minutes`: `plt.plot([0, minutes], [80, 60], …)`.' },
      { test: 'any(_close(line, [[t, c] for t, c in zip(times, [80, 75, 70, 65, 60])]) for line in _lines(4))', say: 'The four pieces aren\'t there yet. Draw `times` against `[80, 75, 70, 65, 60]`.' },
      { test: '_close(_dots(4), [[5, 74.3], [10, 68.9], [15, 64.4], [20, 60.0]])', say: 'The four measurements aren\'t right yet. The minutes go along the bottom: 5, 10, 15 and 20.' }, named(4, 'the time in minutes', 'the temperature of the tea in °C')],
    because: 'The easy way runs straight down, away from the dots. The four pieces bend with them, and stay a little below. **That bend is the shrinking gap.** With every piece you add, you get closer to the dots. That\'s where the next lesson begins.' },
]
