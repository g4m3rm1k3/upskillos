// The program of lesson 2, water.py. The same shape as bottleProgram.js: each task shows its Python
// on a tub that is filled from a tap, and asks for it on the water that is warmed.
// `look` is what the page shows after a run: a graph, counted from 0, or 'printed'.
const IMPORT = 'import matplotlib.pyplot as plt'
const DATA = `degrees = [5, 10, 20, 30, 40]
seconds = [36, 69, 142, 211, 278]`
const FIRST = `plt.scatter(degrees, seconds)
plt.xlabel("warmed by, in °C")
plt.ylabel("time in seconds")`
const SHOW = 'plt.show()'
const ENERGY = `power = 300
energy = []
for s in seconds:
    energy.append(power * s)
print(energy)`
const DOTS = `plt.scatter(degrees, energy)
plt.xlabel("warmed by, in °C")
plt.ylabel("energy in J")`
const EACH = `each = []
for d, e in zip(degrees, energy):
    each.append(e / d)
print(each)`
const MEAN = `per_degree = sum(each) / len(each)
print(per_degree)`
const NEEDS = `def needs(d):
    return per_degree * d`
const LINE = 'plt.plot([0, 40], [needs(0), needs(40)])'
const SECOND = `grams = [250, 500, 750, 1000, 1500]
times = [71, 142, 208, 283, 417]
energy2 = []
for s in times:
    energy2.append(power * s)`
const DOTS2 = `plt.figure()
plt.scatter(grams, energy2)
plt.xlabel("water in g")
plt.ylabel("energy in J")`
const ONE = `one_gram = per_degree / 500
print(one_gram)`
const HEAT = `def heat(g, d):
    return one_gram * g * d
print(heat(1000, 20))`
const LINE2 = 'plt.plot([0, 1500], [heat(0, 20), heat(1500, 20)])'
const PERCENT = `percents = []
for g, e in zip(grams, energy2):
    miss = e - heat(g, 20)
    percents.append(miss / e * 100)
print(percents)`
const GIVEN = `def given(t):
    return heat(200, 70 - t)
def got(t):
    return heat(300, t - 20)
print(given(30), got(30))`
const CROSS = `plt.figure()
plt.plot([20, 70], [given(20), given(70)], label="given")
plt.plot([20, 70], [got(20), got(70)], label="got")
plt.xlabel("it settles at, in °C")
plt.ylabel("energy in J")
plt.legend()`
const SEARCH = `settled = 20
while got(settled) < given(settled):
    settled = settled + 0.01
print(round(settled, 1))`
const MIX = `def mix(hot):
    extra = 200 * (hot - 20)
    return 20 + extra / 500
print(mix(70))`
const GAPS = `hots = [30, 50, 70, 90]
measured = [23.6, 30.5, 37.8, 44.7]
gaps = []
for h, m in zip(hots, measured):
    gaps.append(m - mix(h))
print(gaps)`
const DOTS4 = `plt.figure()
plt.scatter(hots, gaps)
plt.axhline(0)
plt.xlabel("hot water in °C")
plt.ylabel("measured minus predicted, in °C")`
const MISSING = `gave = heat(200, 70 - 37.8)
took = heat(300, 37.8 - 20)
missing = gave - took
print(missing)`
const MINUTES = `def minutes(g, start, end, watts):
    joules = heat(g, end - start)
    return joules / watts / 60
print(minutes(1000, 15, 100, 2000))`
const BATH = `cup = heat(200, 25)
bath = heat(150000, 25)
print(cup / 1000, bath / 1000)
print(bath / cup)`
const AFTER = `def after(g, start, joules):
    end = start + joules / (one_gram * g)
    if end > 100:
        print("It boils. The rest makes steam.")
        return 100
    return end
print(after(1000, 20, 100000))
print(after(250, 20, 200000))`
const file = (...blocks) => blocks.join('\n\n')

const has = (name) => ({ test: `'${name}' in globals()`, say: `Your program has nothing called \`${name}\` yet. One of the numbered steps makes it. Is the name spelled exactly like that?` })
const shown = { test: 'len(_shown) > 0', say: 'No graph was shown. End your program with `plt.show()`, after everything that draws.' }
const graphs = (n) => ({ test: `len(_shown) == ${n}`, say: `There should be ${n} graphs now, and there are {len(_shown)}. Each \`plt.figure()\` starts a new one, and it goes *before* what belongs to the new graph.` })
const named = (i, bottom, side) => ({ test: `_names(${i})[0].strip() and _names(${i})[1].strip()`, say: `One of the axes of this graph has no name. Along the bottom it's ${bottom}, and up the side ${side}.` })
const firstDots = { test: '_close(_dots(0), list(zip(degrees, energy)))', say: 'The first graph should show the energy for each number of degrees: `plt.scatter(degrees, energy)`.' }

export const NEED_CODE = [
  { id: 'clock', title: 'Draw the measurements', teach: `
Begin as you did with the bottle: two lists, five dots, names on the axes. You know every line of this already. Here it is for a tub that fills from a tap. Somebody chose how high to fill it, and read off how long it took:

~~~python
import matplotlib.pyplot as plt

level = [5, 10, 20]
clock = [31, 59, 121]

plt.scatter(level, clock)
plt.xlabel("height in cm")
plt.ylabel("time in seconds")
plt.show()
~~~`,
    ask: 'Draw the measurements of the water in the foam cup.\n\n| Warmed by, °C | 5 | 10 | 20 | 30 | 40 |\n|---|---|---|---|---|---|\n| **Seconds** | 36 | 69 | 142 | 211 | 278 |',
    steps: [
      { add: 'import', do: 'Fetch the drawing library: `import matplotlib.pyplot as plt`.' },
      { add: 'degrees', do: 'Make a list called `degrees` with the first row.' },
      { add: 'seconds', do: 'Make a list called `seconds` with the second row.' },
      { add: 'plt.scatter', do: 'Draw them with `plt.scatter(…)`. What was *chosen* goes along the bottom, so it comes first.' },
      { add: 'plt.xlabel', do: 'Name both axes, with `plt.xlabel("…")` and `plt.ylabel("…")`.' },
      { add: 'plt.show', do: 'Finish with `plt.show()`.' },
      'Press Run. You should see five dots that climb.',
    ],
    hint: 'Copy the shape of the tub program and change the names and numbers. The degrees were chosen, so they come first in `scatter`.',
    lines: file(IMPORT, DATA, `${FIRST}\n${SHOW}`), program: file(IMPORT, DATA, `${FIRST}\n${SHOW}`),
    checks: [has('degrees'), has('seconds'),
      { test: 'degrees == [5, 10, 20, 30, 40]', say: 'Compare your degrees with the table: {degrees}.' },
      { test: 'seconds == [36, 69, 142, 211, 278]', say: 'Compare your seconds with the table: {seconds}.' }, shown,
      { test: 'not _close(_dots(), list(zip(seconds, degrees)))', say: 'The dots are there, but the seconds are along the bottom. The degrees were *chosen*, so give `degrees` first.' },
      { test: '_close(_dots(), list(zip(degrees, seconds)))', say: 'The five dots aren\'t right. Use `plt.scatter(degrees, seconds)`, before `plt.show()`.' }, named(0, 'how far it was warmed, in °C', 'the time in seconds')],
    because: 'A straight climb, as we hoped. Follow it back to the left with your eye: it points at zero. But seconds belong to *this heater*. With a stronger one they\'d all be shorter. So next you\'ll turn them into something that belongs to the water.' },

  { id: 'joules', title: 'Turn seconds into energy', teach: `
The tap gives 0.2 litres every second. So the litres are 0.2 × seconds, for each reading. That's a loop which fills a new list:

~~~python
tap = 0.2
litres = []
for s in clock:
    litres.append(tap * s)
print(litres)
~~~

Now the graph can show litres instead of seconds, by changing one word in \`scatter\`, and the name of the side.

One thing about Python: big numbers have no comma in them. Ten thousand is \`10000\`. With a comma, Python would see two numbers.`,
    ask: 'The heater gives 300 J every second. Turn each time into energy, and show the energy on your graph.',
    steps: [
      { add: 'power', do: 'Save the heater\'s 300 J a second as `power`.' },
      { add: 'energy', do: 'Make an empty list called `energy`. Below it, write a loop that walks through `seconds` and appends the joules for each: `power` times the seconds. After the loop, print `energy`.' },
      { change: 'plt.scatter', do: 'Draw `energy` up the side instead of `seconds`.' },
      { change: 'plt.ylabel', do: 'The side shows energy now, in J. Change its name.' },
      'Press Run. The list should begin with 10800.',
    ],
    hint: 'joules = watts × seconds, so inside the loop you append `power * s`. The loop goes below the lists and above the lines that draw.',
    lines: `${ENERGY}\n\n${DOTS}`, program: file(IMPORT, DATA, ENERGY, `${DOTS}\n${SHOW}`),
    checks: [has('power'), { test: 'power == 300', say: 'The heater has 300 W, and `power` is {power}.' }, has('energy'),
      { test: 'len(energy) == 5', say: '`energy` has {len(energy)} values and should have 5. Is `append` moved in, so that it happens every time round? And is `energy = []` *above* the loop?' },
      { test: '_close(energy, [300 * s for s in seconds])', say: 'The first reading is 36 seconds at 300 J each, so 10800 J. Your list begins with {energy[0]:g}.' }, shown, firstDots,
      { test: "'sec' not in _names(0)[1].lower() and 'time' not in _names(0)[1].lower() and _names(0)[1].strip()", say: 'The dots are right, but up the side it still says “{_names(0)[1]}”. It\'s energy in J now.' }],
    because: 'The dots look the same, but the side now says joules. Anybody can compare that with their own experiment, whatever heater they have.' },

  { id: 'each', look: 'printed', title: 'Let every reading answer', teach: `
No height needs no water. So litres and height are proportional, and *every* reading tells you how much one centimetre needs: litres ÷ height.

~~~python
each = []
for h, l in zip(level, litres):
    each.append(l / h)
print(each)
~~~

You've seen \`zip\` before: it walks through two lists side by side. This prints 1.24, 1.18 and 1.21 litres for each centimetre. Three answers to one question, and all of them nearly the same.`,
    ask: 'Find out what *one* degree costs, according to each of the five readings.',
    steps: [
      { add: 'each', do: 'Make an empty list called `each`.' },
      { add: 'each', do: 'Below it, write a loop that walks through `degrees` and `energy` together, with `zip`. Inside, append the energy divided by the degrees.' },
      { add: 'each', do: 'After the loop, print `each`.' },
      'Press Run. The five numbers should be nearly the same.',
    ],
    hint: 'Energy divided by degrees. Walk through `degrees` and `energy` together.',
    lines: EACH, program: file(IMPORT, DATA, ENERGY, EACH, `${DOTS}\n${SHOW}`),
    checks: [has('each'), { test: 'len(each) == 5', say: '`each` has {len(each)} values and should have 5.' },
      { test: 'not _close(each, [d / e for d, e in zip(degrees, energy)])', say: 'You divided the degrees by the energy. That\'s how many degrees you get for one joule. We want the joules for one degree, so turn it round.' },
      { test: '_close(each, [e / d for d, e in zip(degrees, energy)])', say: 'The first reading is 10800 J for 5 degrees, so 10800 ÷ 5 = 2160 J for one. Your list begins with {each[0]:g}.' }],
    because: 'Between 2070 and 2160 J for each degree. If water and heater were perfect, all five would be the same. So how far they\'re apart tells you how good the measurements are.' },

  { id: 'average', look: 'printed', title: 'Give all five a say', teach: `
You know what an average is: add everything up, and divide by how many there are. Python has a word for both:

~~~python
per_cm = sum(each) / len(each)
print(per_cm)
~~~

\`sum\` adds up a list. \`len\` is short for *length*, and counts its values. For the tub: (1.24 + 1.18 + 1.21) ÷ 3 = 1.21 litres for each centimetre.`,
    ask: 'Turn your five answers into one.',
    steps: [
      { add: 'per_degree', do: 'Save the average of your list `each` as `per_degree`, and print it.' },
      'Press Run. It should be a bit over 2100.',
    ],
    hint: 'One line, like the one for the tub, below your loop. Only the name in front changes.',
    lines: MEAN, program: file(IMPORT, DATA, ENERGY, EACH, MEAN, `${DOTS}\n${SHOW}`),
    checks: [has('per_degree'), { test: 'abs(per_degree - 2111) < 0.01', say: '`per_degree` is {per_degree:g}. It should be the sum of the five answers, {sum(each):g}, divided by 5.' }, { test: '_printed(per_degree)', say: 'It\'s saved. Print it too.' }],
    because: 'About 2111 J for each degree. One reading that\'s off can no longer spoil the result, because the other four hold against it.' },

  { id: 'needs', title: 'Draw your rule', teach: `
The rule of the tub has only one number in it. There's no starting value, because it would be 0:

~~~python
def water(h):
    return per_cm * h

plt.plot([0, 20], [water(0), water(20)])
~~~`,
    ask: 'Write the rule for the 500 g of water, and draw it over the dots.',
    steps: [
      { add: 'needs', do: 'Write a function called `needs` that takes the degrees `d`, and gives back the energy: `per_degree` times `d`.' },
      { add: 'plt.plot', do: 'Draw it as a line from 0 to 40 degrees, with `plt.plot([…], […])`. Let `needs` work out the two heights.' },
      'Press Run. The line should start at zero and run through the dots.',
    ],
    hint: 'The function goes below `per_degree`. The line that draws goes near `scatter`, before `plt.show()`.',
    lines: `${NEEDS}\n\n${LINE}`, program: file(IMPORT, DATA, ENERGY, EACH, MEAN, NEEDS, `${DOTS}\n${LINE}\n${SHOW}`),
    checks: [has('needs'), { test: 'needs(10) is not None', say: '`needs(10)` gives nothing back. Did you forget the word `return`?' },
      { test: 'abs(needs(10) - per_degree * 10) < 0.01 and abs(needs(0)) < 0.01', say: 'For 10 degrees it should give {per_degree * 10:g}, and for 0 degrees nothing. Yours gives {needs(10):g} and {needs(0):g}.' }, shown, firstDots,
      { test: 'len(_lines()) > 0', say: 'There\'s no line on the graph yet. `plt.plot(…)` has to come before `plt.show()`.' },
      { test: 'any(all(abs(needs(x) - y) < 0.01 for x, y in line) and abs(line[0][0]) < 0.01 and line[-1][0] >= 39.9 for line in _lines())', say: 'There is a line, but it isn\'t your rule from 0 to 40. It needs `[0, 40]` for the degrees, and `[needs(0), needs(40)]` for the energy.' }],
    because: 'It starts at zero and runs through the middle of the dots, although it goes exactly through none of them. That\'s what an average does. But it\'s only a model of 500 g of water. Ask it about a full bath, and it knows nothing.' },
]

const NEEDED = file(ENERGY, EACH, MEAN, NEEDS)
const drawn = `${DOTS}\n${LINE}`
const secondDots = { test: '_close(_dots(1), list(zip(grams, energy2)))', say: 'The second graph should show `plt.scatter(grams, energy2)`, after `plt.figure()`.' }

export const AMOUNT_CODE = [
  { id: 'second', look: 1, title: 'Draw the second experiment', teach: `
A second tub experiment: three tubs with floors of different size, each filled to the same height, 10 cm. The first graph stays as it is, and this gets its own:

~~~python
floor = [6, 12, 24]
clock2 = [30, 61, 119]
litres2 = []
for s in clock2:
    litres2.append(tap * s)
~~~

And for the picture, below everything that draws the first one:

~~~python
plt.figure()
plt.scatter(floor, litres2)
~~~

There's nothing new here. It's what you've just done, once more, with other lists.`,
    ask: 'Draw the second experiment in a graph of its own. The water was always warmed by 20 degrees, with the same heater.\n\n| Water, g | 250 | 500 | 750 | 1000 | 1500 |\n|---|---|---|---|---|---|\n| **Seconds** | 71 | 142 | 208 | 283 | 417 |',
    steps: [
      { add: 'grams', do: 'Save the two rows as lists called `grams` and `times`.' },
      { add: 'energy2', do: 'Work out the joules in a new list called `energy2`. It\'s the loop you wrote for `energy`, but it walks through `times`.' },
      { add: 'plt.figure', do: 'Start a new graph with `plt.figure()`.' },
      { add: 'plt.scatter#2', do: 'Draw `grams` along the bottom and `energy2` up the side, and name both axes.' },
      'Check that `plt.show()` is still the very last line, and press Run. You should see two graphs.',
    ],
    hint: 'The loop is the one you made for `energy`, but it walks through `times`. It can go anywhere below `power`.',
    lines: `${SECOND}\n\n${DOTS2}`, program: file(IMPORT, DATA, NEEDED, SECOND, drawn, `${DOTS2}\n${SHOW}`),
    checks: [has('grams'), has('times'), { test: 'grams == [250, 500, 750, 1000, 1500] and times == [71, 142, 208, 283, 417]', say: 'Compare your lists with the table: {grams} and {times}.' },
      has('energy2'), { test: '_close(energy2, [300 * s for s in times])', say: '`energy2` should hold 300 times each of the `times`, so it begins with 21300. Yours is {energy2}.' }, shown, graphs(2), firstDots, secondDots, named(1, 'the water in g', 'the energy in J')],
    because: 'Again a straight climb from zero. More water needs more energy, in step. Now, can the *first* experiment tell you how steep this one is?' },

  { id: 'one', look: 'printed', title: 'What does one gram need?', teach: `
The first tub had a floor of 12 (counted in squares of 10 by 10 cm), and needed 1.21 litres for each centimetre. If every square gets the same, one square needs 12 times less:

~~~python
one_square = per_cm / 12
print(one_square)
~~~

That's 0.1008 litres, for one square and one centimetre.`,
    ask: 'Your `per_degree` is for 500 g of water. Find out what *one* gram needs.',
    steps: [
      { add: 'one_gram', do: 'Divide `per_degree` by the 500 g, save it as `one_gram`, and print it.' },
      'Press Run. Do you know that number?',
    ],
    hint: 'Share `per_degree` out over the 500 grams.',
    lines: ONE, program: file(IMPORT, DATA, NEEDED, SECOND, ONE, drawn, `${DOTS2}\n${SHOW}`),
    checks: [has('one_gram'), { test: 'abs(one_gram - per_degree / 500) < 1e-6', say: '`one_gram` is {one_gram:g}. The {per_degree:g} J are shared by 500 g, so divide by 500.' }, { test: '_printed(one_gram)', say: 'It\'s saved. Print it too.' }],
    because: 'There it is: 4.22 J. I told you 4.2, and now you\'ve measured it yourself, with a heater and a clock. (Careful experiments give 4.18.)' },

  { id: 'heat', look: 'printed', title: 'A rule with two inputs', teach: `
A function can take more than one value. Put a comma between them:

~~~python
def fill(f, h):
    return one_square * f * h
print(fill(24, 10))
~~~

The order matters: when you write \`fill(24, 10)\`, 24 goes into \`f\` and 10 into \`h\`. So that's a floor of 24 squares, filled 10 cm high: about 24.2 litres.`,
    ask: 'Write one rule for any amount of water and any number of degrees.',
    steps: [
      { add: 'heat', do: 'Write a function called `heat` that takes the grams `g` first, and then the degrees `d`. It gives back `one_gram` times `g` times `d`.' },
      { add: 'heat', do: 'Below it, and not moved in, print what 1000 g need for 20 degrees.' },
      'Press Run. It should print about 84440.',
    ],
    hint: 'What one gram needs, times the grams, times the degrees.',
    lines: HEAT, program: file(IMPORT, DATA, NEEDED, SECOND, ONE, HEAT, drawn, `${DOTS2}\n${SHOW}`),
    checks: [has('heat'), { test: 'heat(1000, 20) is not None', say: '`heat(1000, 20)` gives nothing back. Did you forget the word `return`?' },
      { test: 'abs(heat(1000, 20) - one_gram * 20000) < 0.01', say: 'For 1000 g and 20 degrees it should be {one_gram * 20000:.0f} J, and yours gives {heat(1000, 20):g}.' },
      { test: 'abs(heat(500, 10) - needs(10)) < 0.01', say: 'For 500 g and 10 degrees it should agree with your first rule: {needs(10):g} J. Yours gives {heat(500, 10):g}.' },
      { test: '_printed(heat(1000, 20))', say: 'The function is right. Now print `heat(1000, 20)`.' }],
    because: 'It says 84,440 J. Look at your second table: 1000 g took 283 seconds, and that\'s 84,900 J. Your model never saw that table.' },

  { id: 'compare', look: 1, title: 'Lay it over the new dots', teach: `
Now the fair test. The dots of the second graph come from the second experiment. The line comes from a rule that was made from the first:

~~~python
plt.plot([0, 24], [fill(0, 10), fill(24, 10)])
~~~

Only the floor changes along the bottom. The height is 10 both times, because that's how these tubs were filled.`,
    ask: 'Draw your rule over the dots of the second experiment, which it has never seen.',
    steps: [
      { add: 'plt.plot#2', do: 'Draw a line from 0 to 1500 g, with `plt.plot([…], […])`. Let `heat` work out the two heights. How many degrees was this water warmed by, every time?' },
      'Press Run, and look at the second graph.',
    ],
    hint: 'Always 20 degrees. The line goes after the second `plt.scatter`, before `plt.show()`.',
    lines: LINE2, program: file(IMPORT, DATA, NEEDED, SECOND, ONE, HEAT, drawn, `${DOTS2}\n${LINE2}\n${SHOW}`),
    checks: [shown, graphs(2), firstDots, secondDots, { test: 'len(_lines(1)) > 0', say: 'The second graph has no line yet. Whatever comes after `plt.figure()` is drawn on the new graph.' },
      { test: 'any(all(abs(heat(x, 20) - y) < 0.01 for x, y in line) and abs(line[0][0]) < 0.01 and line[-1][0] >= 1499 for line in _lines(1))', say: 'There is a line, but it isn\'t your rule for 20 degrees, from 0 to 1500 g. It needs `[0, 1500]` and `[heat(0, 20), heat(1500, 20)]`.' }],
    because: 'It runs right through dots that it had never seen. You didn\'t fit anything here. That\'s much stronger than a line that was *made* to go through them.' },

  { id: 'percent', look: 'printed', title: 'How good is that, in percent?', teach: `
The line looks good, but how good is it? Work out each miss, and compare it with the whole:

~~~python
percents = []
for f, l in zip(floor, litres2):
    miss = l - fill(f, 10)
    percents.append(miss / l * 100)
print(percents)
~~~

The \`miss\` is measured minus predicted, as always. Dividing it by what was measured and multiplying by 100 gives percent.`,
    ask: 'Work out how far your rule is off in the second experiment, in percent.',
    steps: [
      { add: 'percents', do: 'Make an empty list called `percents`.' },
      { add: 'percents', do: 'Below it, write a loop that walks through `grams` and `energy2` together. Call the pair `g` and `e`.' },
      { add: 'percents', do: 'Inside the loop: work out `miss`, the measured energy `e` minus what `heat` says for `g` grams and 20 degrees. Then append the miss in percent of `e`.' },
      { add: 'percents', do: 'After the loop, print `percents`.' },
      'Press Run. No number should be further from 0 than 1.5.',
    ],
    hint: 'Walk through `grams` and `energy2`. What does your rule say for `g` grams and 20 degrees?',
    lines: PERCENT, program: file(IMPORT, DATA, NEEDED, SECOND, ONE, HEAT, PERCENT, drawn, `${DOTS2}\n${LINE2}\n${SHOW}`),
    checks: [has('percents'), { test: 'len(percents) == 5', say: '`percents` has {len(percents)} values and should have 5.' },
      { test: 'not _close(percents, [(heat(g, 20) - e) / e * 100 for g, e in zip(grams, energy2)])', say: 'The sizes are right, but the signs are the wrong way round. It\'s measured minus what the rule says.' },
      { test: 'not _close(percents, [(e - heat(g, 20)) / e for g, e in zip(grams, energy2)])', say: 'That\'s the miss divided by the whole. To get percent, multiply by 100.' },
      { test: '_close(percents, [(e - heat(g, 20)) / e * 100 for g, e in zip(grams, energy2)])', say: 'The first one should be (21300 − {heat(250, 20):.0f}) ÷ 21300 × 100 = {(21300 - heat(250, 20)) / 213:.2f}. Yours is {percents[0]:.2f}.' }],
    because: 'No miss is bigger than 1.5%, and they go both ways. So one rule covers any amount of water and any warming, and it stands on a single number that you measured.' },
]

const KNOWN = file(NEEDED, SECOND, ONE, HEAT, PERCENT)
const drawn2 = file(drawn, `${DOTS2}\n${LINE2}`)

export const MIX_CODE = [
  { id: 'given', look: 'printed', title: 'Suppose it settles at t', teach: `
One function can use another. Two tubs are joined by a pipe. The left one has a floor of 10 squares and is filled 50 cm high. The right one has a floor of 20 and is filled 5 cm high. Suppose both end at height \`h\`. How much water did the left one give, and how much did the right one get?

~~~python
def left_gives(h):
    return fill(10, 50 - h)
def right_gets(h):
    return fill(20, h - 5)
print(left_gives(10), right_gets(10))
~~~

The left one *drops* from 50 to \`h\`, so that's \`50 - h\`. The right one *climbs* from 5 to \`h\`, so that's \`h - 5\`.`,
    ask: 'You pour 200 g at 70 °C into 300 g at 20 °C. Suppose it settles at `t`. Write down what is given and what is got.',
    steps: [
      { add: 'given', do: 'Write a function called `given` that takes `t`. It gives back the joules from the hot water: 200 g that *drop* from 70 to `t`. Let `heat` do the work.' },
      { add: 'got', do: 'Write a function called `got` that takes `t`. It gives back the joules for the cold water: 300 g that *climb* from 20 to `t`.' },
      { add: 'got', do: 'Below them, print `given(30)` and `got(30)`.' },
      'Press Run. The first number should be much bigger than the second.',
    ],
    hint: 'Let `heat` do the work. The hot water drops from 70 to t, and the cold water climbs from 20 to t.',
    lines: GIVEN, program: file(IMPORT, DATA, KNOWN, GIVEN, `${drawn2}\n${SHOW}`),
    checks: [has('given'), has('got'), { test: 'given(30) is not None and got(30) is not None', say: 'One of the two gives nothing back. Is there a `return` in both?' },
      { test: 'given(30) > 0 and got(30) > 0', say: 'One of them is below zero. Going from 70 down to t is `70 - t` degrees, and from 20 up to t is `t - 20`.' },
      { test: 'abs(given(30) - heat(200, 40)) < 0.01', say: 'If it settles at 30 °C, the 200 g of hot water drop 40 degrees and give {heat(200, 40):.0f} J. Yours says {given(30):.0f}.' },
      { test: 'abs(got(30) - heat(300, 10)) < 0.01', say: 'If it settles at 30 °C, the 300 g of cold water climb 10 degrees and get {heat(300, 10):.0f} J. Yours says {got(30):.0f}.' }],
    because: 'At 30 °C the hot water would give almost 34,000 J, and the cold water would take only 13,000. The books don\'t balance, so it can\'t settle there. It has to be higher.' },

  { id: 'cross', look: 2, title: 'See where they meet', teach: `
Draw both for every height it could end at, from 5 to 50:

~~~python
plt.figure()
plt.plot([5, 50], [left_gives(5), left_gives(50)], label="given")
plt.plot([5, 50], [right_gets(5), right_gets(50)], label="got")
plt.legend()
~~~

With two lines on one graph, people need to know which is which. \`label=\` gives each its name, and \`plt.legend()\` shows the names in a corner.`,
    ask: 'Draw `given` and `got` as two lines, and see where they cross.',
    steps: [
      { add: 'plt.figure#2', do: 'Start a third graph with `plt.figure()`.' },
      { add: 'plt.plot#3', do: 'Draw `given` from 20 °C to 70 °C, with `plt.plot([…], […], label="given")`.' },
      { add: 'plt.plot#4', do: 'Draw `got` in the same way, with its own label.' },
      { add: 'plt.xlabel#3', do: 'Name the axes. Along the bottom is the temperature where it settles, in °C, and up the side the energy in J.' },
      { add: 'plt.legend', do: 'Show the labels with `plt.legend()`.' },
      'Press Run. At what temperature do they cross?',
    ],
    hint: 'Along the bottom goes the temperature where it might settle, and up the side the energy in J. All of it goes after the second graph and before `plt.show()`.',
    lines: CROSS, program: file(IMPORT, DATA, KNOWN, GIVEN, drawn2, `${CROSS}\n${SHOW}`),
    checks: [shown, graphs(3),
      { test: 'any(all(abs(given(x) - y) < 0.01 for x, y in line) and line[0][0] <= 20 and line[-1][0] >= 70 for line in _lines(2))', say: 'The line for `given`, from 20 to 70 °C, isn\'t on the third graph yet.' },
      { test: 'any(all(abs(got(x) - y) < 0.01 for x, y in line) and line[0][0] <= 20 and line[-1][0] >= 70 for line in _lines(2))', say: 'The line for `got`, from 20 to 70 °C, isn\'t on the third graph yet.' }, named(2, 'where it settles, in °C', 'the energy in J')],
    because: 'They cross at 40 °C. To the left of that, more is given than taken, and to the right it\'s the other way round. You\'ve just solved an equation by looking at it.' },

  { id: 'search', look: 'printed', title: 'Let Python search', teach: `
Your eye is good to about a degree. Python can creep up on the answer in tiny steps:

~~~python
height = 5
while right_gets(height) < left_gives(height):
    height = height + 0.01
print(round(height, 1))
~~~

- \`while\` does the lines moved in below it again and again, *as long as* what follows it is true.
- Each time round, \`height\` becomes 0.01 more than it was.
- As soon as the right one gets as much as the left one gives, it stops. \`height\` is then the answer.
- \`round(height, 1)\` keeps one digit after the point, because steps of 0.01 aren't better than that.

**Careful:** if nothing changes inside a \`while\`, it never ends. Here Python gets stopped after 20 seconds.`,
    ask: 'Let Python find the crossing, by creeping up on it from 20 °C.',
    steps: [
      { add: 'settled', do: 'Begin with `settled = 20`.' },
      { add: 'settled', do: 'Below it, write a `while` loop that goes on as long as `got(settled)` is less than `given(settled)`. Inside, make `settled` 0.01 bigger.' },
      { add: 'settled', do: 'After the loop, print `settled`, rounded to one digit after the point.' },
      'Press Run. It should agree with what you read off the graph.',
    ],
    hint: 'It\'s the same loop, with `settled` for the height, `got` for what the right one gets and `given` for what the left one gives.',
    lines: SEARCH, program: file(IMPORT, DATA, KNOWN, GIVEN, SEARCH, drawn2, `${CROSS}\n${SHOW}`),
    checks: [has('settled'), { test: 'settled > 20.5', say: '`settled` is still {settled:g}, so the loop stopped at once. It should go on while `got(settled)` is *less* than `given(settled)`.' },
      { test: 'abs(settled - 40) < 0.1', say: '`settled` ended at {settled:.2f}. At that point the hot water gives {given(settled):.0f} J and the cold water gets {got(settled):.0f} J, and those should be the same.' },
      { test: '_printed(40)', say: 'The search works. Now print the answer: `print(round(settled, 1))`.' }],
    because: '40.0 °C. This is a rough way to solve something, but it works on almost everything. Later you\'ll have rules that no formula can undo, and searching will still find the answer.' },

  { id: 'mix', look: 'printed', title: 'Check it by sharing', teach: `
When you can get the same answer in two different ways, do it. If they agree, you've probably made no mistake in either. This is the *sharing* that you learned, for a tub of 10 squares with \`high\` cm in it, joined to one of 20 squares with 5 cm:

~~~python
def level_out(high):
    extra = 10 * (high - 5)
    return 5 + extra / 30
print(level_out(50))
~~~

The extra is spread over 10 + 20 = 30 squares, on top of the 5 cm that both have anyway.`,
    ask: 'Work out the same answer in another way: by sharing. There are always 200 g of hot water, and 300 g of cold water at 20 °C.',
    steps: [
      { add: 'mix', do: 'Write a function called `mix` that takes the temperature of the hot water, `hot`.' },
      { add: 'mix', do: 'Inside, work out `extra`: 200 times how far `hot` is above 20. Give back 20 plus the extra, shared by all 500 g.' },
      { add: 'mix', do: 'Below it, and not moved in, print what `mix` gives for 70 °C.' },
      'Press Run. Is it the same as before?',
    ],
    hint: 'The extra is 200 × (hot − 20) gram-degrees. How many grams share it? And what do they all have anyway?',
    lines: MIX, program: file(IMPORT, DATA, KNOWN, GIVEN, SEARCH, MIX, drawn2, `${CROSS}\n${SHOW}`),
    checks: [has('mix'), { test: 'mix(70) is not None', say: '`mix(70)` gives nothing back. Did you forget the word `return`?' },
      { test: 'abs(mix(20) - 20) < 0.001', say: 'If the "hot" water is at 20 °C too, nothing changes, so `mix(20)` should be 20. Yours gives {mix(20):g}. Did you add the 20 that they all have anyway?' },
      { test: 'abs(mix(70) - 40) < 0.001', say: 'For 70 °C the extra is 200 × 50 = 10000, shared by all 500 g. That\'s 20 degrees on top of 20. Yours gives {mix(70):g}.' }],
    because: '40 again. Two ways and one answer. The search found it with your measured 4.22, and this one didn\'t need that number at all, because it\'s on both sides of the books.' },

  { id: 'gaps', look: 3, title: 'Now ask real water', teach: `
You have a prediction, so test it. This is the residual from lesson 1, on a graph of its own:

~~~python
highs = [20, 35, 50]
seen = [9.6, 14.1, 18.9]
gaps = []
for h, s in zip(highs, seen):
    gaps.append(s - level_out(h))
print(gaps)
~~~

Then \`plt.figure()\`, a \`scatter\` of the gaps, and \`plt.axhline(0)\` for "no miss at all".`,
    ask: 'Compare your predictions with four mixtures that were really made, in a china mug.\n\n| Hot water, °C | 30 | 50 | 70 | 90 |\n|---|---|---|---|---|\n| **Settled at, °C** | 23.6 | 30.5 | 37.8 | 44.7 |',
    steps: [
      { add: 'hots', do: 'Save the two rows as lists called `hots` and `measured`.' },
      { add: 'gaps', do: 'Make an empty list called `gaps`. Below it, write a loop that walks through both lists together, and appends the measured temperature minus what `mix` says. After the loop, print `gaps`.' },
      { add: 'plt.figure#3', do: 'Start a fourth graph with `plt.figure()`.' },
      { add: 'plt.scatter#3', do: 'Draw `hots` along the bottom and `gaps` up the side, with a level line at 0: `plt.axhline(0)`.' },
      { add: 'plt.xlabel#4', do: 'Name both axes.' },
      'Press Run. On which side of the line are the dots?',
    ],
    hint: '`mix(h)` is the prediction for one of them. Along the bottom goes what was chosen: how hot the water was.',
    lines: `${GAPS}\n\n${DOTS4}`, program: file(IMPORT, DATA, KNOWN, GIVEN, SEARCH, MIX, GAPS, drawn2, CROSS, `${DOTS4}\n${SHOW}`),
    checks: [has('hots'), has('measured'), { test: 'hots == [30, 50, 70, 90] and measured == [23.6, 30.5, 37.8, 44.7]', say: 'Compare your lists with the table: {hots} and {measured}.' }, has('gaps'),
      { test: 'len(gaps) == 4', say: '`gaps` has {len(gaps)} values and should have 4.' },
      { test: 'not _close(gaps, [mix(h) - m for h, m in zip(hots, measured)])', say: 'The sizes are right, but they\'re the wrong way round. It\'s measured minus predicted.' },
      { test: '_close(gaps, [m - mix(h) for h, m in zip(hots, measured)])', say: 'For each pair it should be the measured temperature minus `mix` of the hot one. The first is 23.6 − 24 = −0.4, and yours is {gaps[0]:.2f}.' }, shown, graphs(4),
      { test: '_close(_dots(3), list(zip(hots, gaps)))', say: 'The fourth graph should show `plt.scatter(hots, gaps)`, after a new `plt.figure()`.' },
      { test: 'any(all(abs(y) < 1e-9 for x, y in line) for line in _lines(3))', say: 'The dots are right. Now add the line at 0 with `plt.axhline(0)`.' }, named(3, 'the hot water in °C', 'measured minus predicted, in °C')],
    because: 'All four are below zero, and the hotter the water was, the bigger the gap. That\'s no wobble. Every mixture ended colder than the model says, so heat went somewhere, and more of it each time.' },

  { id: 'missing', look: 'printed', title: 'Follow the missing heat', teach: `
Energy is never lost. So count what was given and what was got, with the height that was *measured*, 18.9 cm, and not the predicted one:

~~~python
left_gave = fill(10, 50 - 18.9)
right_got = fill(20, 18.9 - 5)
gone = left_gave - right_got
print(gone)
~~~

For the tubs that's 3.3 litres. There must be a wet floor somewhere.`,
    ask: 'Take the mixture with water at 70 °C, which settled at 37.8 °C. Find out how much heat is missing.',
    steps: [
      { add: 'gave', do: 'Save the joules that the 200 g of hot water gave as `gave`. They dropped from 70 to 37.8.' },
      { add: 'took', do: 'Save the joules that the 300 g of cold water got as `took`. They climbed from 20 to 37.8.' },
      { add: 'missing', do: 'Save the difference, `gave` minus `took`, as `missing`, and print it.' },
      'Press Run. How many joules never arrived?',
    ],
    hint: 'You already have functions for this: `given(37.8)` and `got(37.8)`. Or use `heat`, as in the example.',
    lines: MISSING, program: file(IMPORT, DATA, KNOWN, GIVEN, SEARCH, MIX, GAPS, MISSING, drawn2, CROSS, `${DOTS4}\n${SHOW}`),
    checks: [has('gave'), { test: 'abs(gave - heat(200, 32.2)) < 0.1', say: 'The 200 g of hot water dropped from 70 to 37.8, which is 32.2 degrees. That gives {heat(200, 32.2):.0f} J, and `gave` is {gave:.0f}.' },
      has('took'), { test: 'abs(took - heat(300, 17.8)) < 0.1', say: 'The 300 g of cold water climbed from 20 to 37.8, which is 17.8 degrees. That takes {heat(300, 17.8):.0f} J, and `took` is {took:.0f}.' },
      has('missing'), { test: 'abs(missing - (gave - took)) < 0.1', say: '`missing` should be what was given minus what was taken: {gave - took:.0f} J. Yours is {missing:.0f}.' }, { test: '_printed(missing)', say: 'It\'s saved. Print it too.' }],
    because: 'About 4600 J never reached the cold water. What else was there, at 20 °C before and at 37.8 °C after? **The mug.** Your model wasn\'t wrong about water. It had simply forgotten the mug, and the misses told you so.' },
]

const MIXED = file(KNOWN, GIVEN, SEARCH, MIX, GAPS, MISSING)
const drawn4 = file(drawn2, CROSS, `${DOTS4}\n${SHOW}`)

export const USE_CODE = [
  { id: 'minutes', look: 'printed', title: 'How long until it boils?', teach: `
Join two models: how much is needed, and how fast it comes. For a tub:

~~~python
def fill_minutes(f, h, litres_a_second):
    needed = fill(f, h)
    return needed / litres_a_second / 60
print(fill_minutes(24, 10, 0.2))
~~~

First how much is needed. Dividing that by how fast it comes gives seconds, and dividing by 60 makes minutes of them. Here it's about 2 minutes.`,
    ask: 'Write a function that says how long it takes to heat any amount of water.',
    steps: [
      { add: 'minutes', do: 'Write a function `minutes(g, start, end, watts)`. First work out the `joules`: what `heat` gives for `g` grams that climb from `start` to `end`.' },
      { add: 'minutes', do: 'Then give back the time: the joules divided by the watts makes seconds, and dividing by 60 makes minutes.' },
      { add: 'minutes', do: 'Below it, and not moved in, print it for a kettle of 2000 W: 1000 g, from 15 to 100 °C.' },
      'Press Run. It should print about 3.',
    ],
    hint: 'The degrees are `end - start`. `heat` tells you the joules. A watt is a joule every second, so dividing by the watts gives seconds.',
    lines: MINUTES, program: file(IMPORT, DATA, MIXED, MINUTES, drawn4),
    checks: [has('minutes'), { test: 'minutes(1000, 15, 100, 2000) is not None', say: '`minutes(…)` gives nothing back. Did you forget the word `return`?' },
      { test: 'abs(minutes(1000, 15, 100, 2000) - heat(1000, 85) / 2000) > 0.01', say: 'That\'s the time in seconds. Divide it by 60 to get minutes.' },
      { test: 'abs(minutes(1000, 15, 100, 2000) - heat(1000, 85) / 120000) < 0.001', say: 'A litre climbs 85 degrees and needs {heat(1000, 85):.0f} J. At 2000 J a second that takes {heat(1000, 85) / 2000:.0f} seconds, or {heat(1000, 85) / 120000:.2f} minutes. Yours gives {minutes(1000, 15, 100, 2000):g}.' },
      { test: '_printed(minutes(1000, 15, 100, 2000))', say: 'The function is right. Now print it for the kettle.' }],
    because: 'Almost exactly 3 minutes. Try it at home, with the watts of your own kettle. It will take a little longer, and by now you know why: the kettle itself has to get hot too.' },

  { id: 'tub', look: 'printed', title: 'The bath against the cup', teach: `
You began this lesson with a question: what does the bath have more of? Your own function can answer it. For two tubs filled to 10 cm, it would look like this:

~~~python
small = fill(6, 10)
large = fill(24, 10)
print(large / small)
~~~`,
    ask: 'A cup with 200 g and a bath with 150,000 g both cool from 40 °C to 15 °C. Compare what they give off.',
    steps: [
      { add: 'cup', do: 'Save the joules that the 200 g give off as `cup`. How many degrees is it from 40 to 15?' },
      { add: 'bath', do: 'Save the joules that the bath gives off as `bath`. In Python, its grams are `150000`, with no comma.' },
      { add: 'bath', do: 'Print both in kJ: divide each by 1000.' },
      { add: 'bath', do: 'On a new line, print how many times as much the bath gives: `bath / cup`.' },
      'Press Run.',
    ],
    hint: 'Cooling from 40 to 15 is 25 degrees. For kJ, divide by 1000. And no comma in 150000.',
    lines: BATH, program: file(IMPORT, DATA, MIXED, MINUTES, BATH, drawn4),
    checks: [has('cup'), has('bath'), { test: 'abs(cup - heat(200, 25)) < 0.1', say: '`cup` should be the joules for 200 g and 25 degrees, {heat(200, 25):.0f}. It is {cup:.0f}. (Turn it into kJ only when you print it.)' },
      { test: 'abs(bath - heat(150000, 25)) < 1', say: '`bath` should be the joules for 150000 g and 25 degrees, {heat(150000, 25):.0f}. It is {bath:.0f}.' }, { test: '_printed(bath / cup)', say: 'Now print `bath / cup`, on a line of its own.' }],
    because: 'About 21 kJ against 15,800 kJ: 750 times as much, at the very same temperature. The thermometer can\'t see that. Your model can.' },

  { id: 'after', look: 'printed', title: 'A model made of two pieces', teach: `
Now the other way round: you put some energy in, so how hot does it get? The rule undone is *joules ÷ (one gram × grams)*. But at 100 °C that rule stops, and another takes over.

It's like the tub. If you let in too much, the level doesn't go on rising. It stays at the rim:

~~~python
def level_after(f, start, litres):
    end = start + litres / (one_square * f)
    if end > 40:
        print("It overflows.")
        return 40
    return end
~~~

\`return\` ends the function at once. So when the tub overflows, Python answers 40 and never gets to the last line.`,
    ask: 'Write a function that says how hot the water gets, and that knows about boiling.',
    steps: [
      { add: 'after', do: 'Write a function `after(g, start, joules)`. First work out `end`: the start plus the joules divided by `(one_gram * g)`.' },
      { add: 'after', do: 'If `end` is more than 100, print that the water boils, and give back 100.' },
      { add: 'after', do: 'Level with the `if`, give back `end`.' },
      { add: 'after', do: 'Below it, and not moved in, print `after(1000, 20, 100000)`, and then `after(250, 20, 200000)`.' },
      'Press Run. Only the second one should boil.',
    ],
    hint: 'Making all of the water one degree warmer costs `one_gram * g` joules. Put that in brackets when you divide by it.',
    lines: AFTER, program: file(IMPORT, DATA, MIXED, MINUTES, BATH, AFTER, drawn4),
    checks: [has('after'), { test: '_try(after, 1000, 20, 100000)[0] is not None and _try(after, 250, 20, 200000)[0] is not None', say: 'Sometimes no answer comes back. The last `return end` should be level with `if`, not moved in below it.' },
      { test: 'abs(_try(after, 1000, 20, 100000)[0] - (20 + 100000 / (one_gram * 1000))) < 0.01', say: '100000 J in 1000 g at 20 °C should end at {20 + 100000 / (one_gram * 1000):.1f} °C, and yours says {_try(after, 1000, 20, 100000)[0]:.1f}. Are the brackets there, and did you add `start`?' },
      { test: '_try(after, 250, 20, 200000)[0] == 100', say: '200000 J would take 250 g far past 100 °C, so it should give back 100. Yours says {_try(after, 250, 20, 200000)[0]:.1f}.' },
      { test: '_try(after, 250, 20, 200000)[1] and not _try(after, 1000, 20, 100000)[1]', say: 'The numbers are right. It should print something when the water boils, and stay quiet when it doesn\'t.' }],
    because: 'The first ends at 43.7 °C. The second would have been 209 °C by the simple rule, and now it says 100, which is what a real pot does. A model that knows where one rule ends and the next begins is a good deal wiser than one long line.' },
]
