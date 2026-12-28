// The program of lesson 3, metal.py. The same shape as bottleProgram.js: each task shows its Python
// on something else (syrup in a jug, mostly), and asks for it on the metal, the mug or the atoms.
// `look` is what the page shows after a run: a graph, counted from 0, or 'printed'.
const IMPORT = 'import matplotlib.pyplot as plt'
const DATA = `grams = [100, 200, 300, 400, 500]
ends = [24.1, 27.7, 31.2, 34.0, 37.0]`
const DOTS = `plt.scatter(grams, ends)
plt.xlabel("metal in g")
plt.ylabel("settled at, in °C")`
const SHOW = 'plt.show()'
const GOT = `got = []
for e in ends:
    got.append(4.2 * 400 * (e - 20))
print(got)`
const EACH = `each = []
for g, e, j in zip(grams, ends, got):
    each.append(j / (g * (100 - e)))
print(each)`
const MEAN = `c = sum(each) / len(each)
print(c)`
const SETTLES = `def settles(g):
    water = 4.2 * 400
    metal = c * g
    extra = metal * 80
    return 20 + extra / (water + metal)
print(settles(100))`
const MANY = `many = list(range(0, 501, 10))
heights = []
for g in many:
    heights.append(settles(g))`
const CURVE = 'plt.plot(many, heights)'
const STRAIGHT = `per_gram = (ends[0] - 20) / 100
def straight(g):
    return 20 + per_gram * g
print(straight(500), straight(2000))`
const FAR = `far = list(range(0, 3001, 50))
bends = []
for g in far:
    bends.append(settles(g))`
const DOTS2 = `plt.figure()
plt.plot(far, bends, label="settles")
plt.plot([0, 3000], [straight(0), straight(3000)], label="straight")
plt.axhline(100)
plt.xlabel("metal in g")
plt.ylabel("settled at, in °C")
plt.legend()`
const TESTED = `tested = 61.0
print(tested - settles(2000))
print(tested - straight(2000))`
const RED = 'plt.scatter([2000], [tested], color="red")'
const MIXED = `def mixed(hot, mug):
    hot_water = 4.2 * 200
    cold_water = 4.2 * 300
    extra = hot_water * (hot - 20)
    return 20 + extra / (hot_water + cold_water + mug)
print(mixed(70, 0), mixed(70, 500))`
const TOTAL = `hots = [30, 50, 70, 90]
measured = [23.6, 30.5, 37.8, 44.7]
def total_miss(mug):
    total = 0
    for h, m in zip(hots, measured):
        total = total + abs(m - mixed(h, mug))
    return total
print(total_miss(0), total_miss(500))`
const TOTALS = `mugs = list(range(0, 601, 10))
totals = []
for k in mugs:
    totals.append(total_miss(k))`
const DOTS3 = `plt.figure()
plt.plot(mugs, totals)
plt.xlabel("heat capacity of the mug, in J a degree")
plt.ylabel("total miss, in °C")`
const BEST = `best = 0
for k in mugs:
    if total_miss(k) < total_miss(best):
        best = k
print(best)`
const WEIGHED = `weighed = 0.9 * 300
apart = (best - weighed) / weighed * 100
print(weighed, apart)`
const ATOMS = `weights = [24, 27, 56, 64, 108, 207]
needs = [1.02, 0.90, 0.45, 0.39, 0.24, 0.13]`
const DOTS4 = `plt.figure()
plt.scatter(weights, needs)
plt.xlabel("weight of one atom")
plt.ylabel("specific heat in J")`
const PRODUCTS = `products = []
for w, n in zip(weights, needs):
    products.append(w * n)
print(products)`
const PER_ATOM = `per_atom = sum(products) / len(products)
print(per_atom)`
const GUESS = `def guess(w):
    return per_atom / w`
const SWEEP = `sweep = list(range(20, 221, 5))
guesses = []
for w in sweep:
    guesses.append(guess(w))`
const LINE4 = 'plt.plot(sweep, guesses)'
const GOLD = `gold_miss = (0.129 - guess(197)) / 0.129 * 100
print(guess(197), gold_miss)`
const DIAMOND = `diamond_miss = (0.51 - guess(12)) / 0.51 * 100
print(guess(12), diamond_miss)`
const file = (...blocks) => blocks.join('\n\n')

const has = (name) => ({ test: `'${name}' in globals()`, say: `Your program has nothing called \`${name}\` yet. One of the numbered steps makes it. Is the name spelled exactly like that?` })
const back = (call, name) => ({ test: `${call} is not None`, say: `\`${name}\` gives nothing back. Did you forget the word \`return\`?` })
const shown = { test: 'len(_shown) > 0', say: 'No graph was shown. End your program with `plt.show()`, after everything that draws.' }
const graphs = (n) => ({ test: `len(_shown) == ${n}`, say: `There should be ${n} graphs now, and there are {len(_shown)}. Each \`plt.figure()\` starts a new one, and it goes *before* what belongs to the new graph.` })
const named = (i, bottom, side) => ({ test: `_names(${i})[0].strip() and _names(${i})[1].strip()`, say: `One of the axes of this graph has no name. Along the bottom it's ${bottom}, and up the side ${side}.` })
const firstDots = { test: '_close(_dots(0), list(zip(grams, ends)))', say: 'The first graph should show `plt.scatter(grams, ends)`.' }
const firstCurve = { test: 'any(_close(line, [[g, settles(g)] for g in many]) for line in _lines(0))', say: 'The first graph should also show your rule: `plt.plot(many, heights)`. It goes before any `plt.figure()`.' }

export const METAL_CODE = [
  { id: 'drops', title: 'Draw the measurements', teach: `
A new program, and an empty page again. You've begun this way twice now, so the example is short. Somebody stirred syrup into 500 g of water, and measured how sweet it got:

~~~python
import matplotlib.pyplot as plt

syrup = [50, 100, 200]
sweet = [5.5, 9.9, 17.2]

plt.scatter(syrup, sweet)
plt.xlabel("syrup in g")
plt.ylabel("sugar in %")
plt.show()
~~~`,
    ask: 'Draw the five experiments with the hot metal.\n\n| Metal, g | 100 | 200 | 300 | 400 | 500 |\n|---|---|---|---|---|---|\n| **Settled at, °C** | 24.1 | 27.7 | 31.2 | 34.0 | 37.0 |',
    steps: [
      { add: 'import', do: 'Fetch the drawing library.' },
      { add: 'grams', do: 'Save the two rows as lists called `grams` and `ends`.' },
      { add: 'plt.scatter', do: 'Draw them with `plt.scatter(…)`. The grams were chosen, so they go along the bottom.' },
      { add: 'plt.xlabel', do: 'Name both axes.' },
      { add: 'plt.show', do: 'Finish with `plt.show()`.' },
      'Press Run. You should see five dots that climb.',
    ],
    hint: 'Copy the shape of the syrup program, with your own names and numbers. The first line is `import matplotlib.pyplot as plt`.',
    lines: file(IMPORT, DATA, `${DOTS}\n${SHOW}`), program: file(IMPORT, DATA, `${DOTS}\n${SHOW}`),
    checks: [has('grams'), has('ends'),
      { test: 'grams == [100, 200, 300, 400, 500]', say: 'Compare your grams with the table: {grams}.' },
      { test: 'ends == [24.1, 27.7, 31.2, 34.0, 37.0]', say: 'Compare your temperatures with the table: {ends}.' }, shown,
      { test: 'not _close(_dots(), list(zip(ends, grams)))', say: 'The dots are there, but the temperatures are along the bottom. The grams were *chosen*, so give `grams` first.' },
      { test: '_close(_dots(), list(zip(grams, ends)))', say: 'The five dots aren\'t right. Use `plt.scatter(grams, ends)`, before `plt.show()`.' }, named(0, 'the metal in g', 'where it settled, in °C')],
    because: 'It climbs, and it looks nearly straight. Look closely, though: the first 100 g brought 4.1 degrees, and the last 100 g only 3.0. Keep that in mind.' },

  { id: 'got', look: 'printed', title: 'What did the water get?', teach: `
The heat has to come from how far the water *climbed*. So first take something away, and then multiply. When both happen in one line, brackets say what comes first.

A taxi costs 3 to get in, and then 2 for each kilometre. Here are three bills. How far did those people go?

~~~python
bills = [13, 23, 9]
trips = []
for b in bills:
    trips.append((b - 3) / 2)
print(trips)
~~~

It prints 5, 10 and 3 kilometres. Without the brackets, Python would work out 3 ÷ 2 first, because × and ÷ go before + and −.`,
    ask: 'Work out how many joules the water got in each experiment. It was always 400 g of water, at 20 °C, and water costs 4.2 J.',
    steps: [
      { add: 'got', do: 'Make an empty list called `got`.' },
      { add: 'got', do: 'Below it, write a loop that walks through `ends`. Inside, append the joules: 4.2 times 400 times how far the water climbed from 20.' },
      { add: 'got', do: 'After the loop, print `got`.' },
      'Press Run. The first number should be about 6888.',
    ],
    hint: 'The climb is `(e - 20)`, in brackets. Then it\'s the rule from lesson 2: 4.2 × grams × degrees.',
    lines: GOT, program: file(IMPORT, DATA, GOT, `${DOTS}\n${SHOW}`),
    checks: [has('got'), { test: 'len(got) == 5', say: '`got` has {len(got)} values and should have 5. Is `append` moved in, so that it happens every time round? And is `got = []` *above* the loop?' },
      { test: 'not _close(got, [4.2 * 400 * e - 20 for e in ends])', say: 'Python multiplied first, and took 20 away at the very end. Put the climb in brackets: `(e - 20)`.' },
      { test: 'not _close(got, [4.2 * 400 * e for e in ends])', say: 'You counted from 0 °C. The water was at 20 °C already, so only the climb counts.' },
      { test: '_close(got, [1680 * (e - 20) for e in ends])', say: 'The first water climbed 24.1 − 20 = 4.1 degrees, and 4.2 × 400 × 4.1 = 6888 J. Your list begins with {got[0]:g}.' }],
    because: 'You counted the heat *in the water*, where you know the price. All of it came out of the metal. So now you know what the metal gave, without knowing anything about metal.' },

  { id: 'prices', look: 'printed', title: 'Let every drop answer', teach: `
Each experiment can tell you the specific heat by itself: joules, divided by the gram-degrees of the metal. For that you need three lists at once. \`zip\` takes as many as you like.

Three walls were painted. How much paint does one square metre take?

~~~python
widths = [2, 3, 4]
lengths = [5, 4, 6]
paint = [1.02, 1.17, 2.42]
cover = []
for w, l, p in zip(widths, lengths, paint):
    cover.append(p / (w * l))
print(cover)
~~~

Look at the brackets around \`w * l\`. They're needed. Without them, Python would divide by \`w\` and then *multiply* by \`l\`.`,
    ask: 'Find the specific heat of the metal, five times. Every piece came out of boiling water, so it dropped from 100 °C to where it settled.',
    steps: [
      { add: 'each', do: 'Make an empty list called `each`.' },
      { add: 'each', do: 'Below it, write a loop that walks through `grams`, `ends` and `got` together. Call them `g`, `e` and `j`.' },
      { add: 'each', do: 'Inside, append `j` divided by the gram-degrees of the metal: `g` times how far it dropped, from 100 to `e`. Put the gram-degrees in brackets.' },
      { add: 'each', do: 'After the loop, print `each`.' },
      'Press Run. All five should be close to 0.9.',
    ],
    hint: 'The metal dropped `(100 - e)` degrees. So the gram-degrees are `(g * (100 - e))`.',
    lines: EACH, program: file(IMPORT, DATA, GOT, EACH, `${DOTS}\n${SHOW}`),
    checks: [has('each'), { test: 'len(each) == 5', say: '`each` has {len(each)} values and should have 5.' },
      { test: 'not _close(each, [j / g * (100 - e) for g, e, j in zip(grams, ends, got)])', say: 'Python divided by the grams, and then *multiplied* by the degrees. Put brackets around all of the gram-degrees: `(g * (100 - e))`.' },
      { test: 'not all(abs(x - j / (g * (e - 20))) < 0.001 for x, g, e, j in zip(each, grams, ends, got))', say: 'You used the climb of the *water*. The metal dropped from 100 to `e`, so that\'s `100 - e`.' },
      { test: 'all(abs(x - j / (g * (100 - e))) < 0.001 for x, g, e, j in zip(each, grams, ends, got))', say: 'The first piece has 100 g and dropped 100 − 24.1 = 75.9 degrees. So that\'s 6888 ÷ 7590 = 0.908. Your list begins with {each[0]:g}.' }],
    because: 'Between 0.89 and 0.91, with a tiny piece and with a big one. That\'s what a property of the *material* should do. If the number had grown with the grams, something would be wrong with the idea.' },

  { id: 'metal', look: 'printed', title: 'Which metal is it?', teach: `
You know how to make one number out of five:

~~~python
litres = sum(cover) / len(cover)
print(litres)
~~~

For the walls that's about 0.1 litres for each square metre.`,
    ask: 'Take the average, and find out what the metal is.',
    steps: [
      { add: 'c', do: 'Save the average of `each` as `c`, and print it. (`c` is what people call a specific heat.)' },
      'Press Run. Which metal in the table of this lesson has that number?',
    ],
    hint: 'One line like the one for the walls, below your loop.',
    lines: MEAN, program: file(IMPORT, DATA, GOT, EACH, MEAN, `${DOTS}\n${SHOW}`),
    checks: [has('c'), { test: 'abs(c - sum(each) / 5) < 0.0005', say: '`c` is {c:g}. It should be the sum of your five answers, {sum(each):.3f}, divided by 5.' }, { test: '_printed(c)', say: 'It\'s saved. Print it too.' }],
    because: '0.902. The table says 0.9 for **aluminium**. You found out what a grey lump is made of without scratching it or melting it. (China has 0.9 too, but china isn\'t a metal. One number is a good clue, and not always enough.)' },
]

const FOUND = file(GOT, EACH, MEAN)
export const CURVE_CODE = [
  { id: 'settles', look: 'printed', title: 'Turn it round', teach: `
You went from the temperature to the specific heat. Now go the other way: from the grams to the temperature. That's a rule with several steps, and a function can hold them all. Names that you make inside a function live only there.

If the syrup is 60% sugar, how sweet does the jug get?

~~~python
def sweetness(s):
    sugar = 60 * s
    everything = 500 + s
    return sugar / everything
print(sweetness(100))
~~~

It prints 10. The syrup adds sugar, but it also adds to the amount that shares it. That's why \`s\` appears twice.`,
    ask: 'Write a function that predicts where it settles, for any amount of this metal at 100 °C in 400 g of water at 20 °C.',
    steps: [
      { add: 'settles', do: 'Write a function called `settles` that takes the grams `g`.' },
      { add: 'settles', do: 'Inside, save what one degree costs: `water` is 4.2 times 400, and `metal` is `c` times `g`.' },
      { add: 'settles', do: 'Then save the `extra`: the metal is 80 degrees hotter, and each of those is worth `metal` joules.' },
      { add: 'settles', do: 'Give back 20 plus the extra, shared by `water` and `metal` together.' },
      { add: 'settles', do: 'Below the function, and not moved in, print `settles(100)`.' },
      'Press Run. Compare it with your first measurement.',
    ],
    hint: 'It\'s the working from "Hot metal, cold water". The last line divides by `(water + metal)`, in brackets.',
    lines: SETTLES, program: file(IMPORT, DATA, FOUND, SETTLES, `${DOTS}\n${SHOW}`),
    checks: [has('settles'), back('settles(100)', 'settles(100)'),
      { test: 'abs(settles(0) - 20) < 0.001', say: 'With no metal at all, the water stays at 20 °C. Yours says {settles(0):g}. Did you add the 20 that everybody starts from?' },
      { test: 'abs(settles(100) - (20 + 80 * c * 100 / 1680)) > 0.001', say: 'You shared the extra over the water only. The metal keeps a part too, so divide by `(water + metal)`.' },
      { test: 'abs(settles(100) - (20 + 80 * c * 100 / (1680 + c * 100))) < 0.001', say: 'For 100 g, one degree costs {c * 100:.1f} J for the metal and 1680 J for the water. The extra is {c * 8000:.0f} J, so it goes up {80 * c * 100 / (1680 + c * 100):.2f} degrees. Yours says {settles(100):g}.' },
      { test: '_printed(settles(100))', say: 'The function is right. Now print `settles(100)`.' }],
    because: 'It says 24.08, and 24.1 was measured. But a rule should at least know what it was made from. The real test comes soon.' },

  { id: 'curve', title: 'Draw a line that bends', teach: `
Until now two points were enough for a line, because all your rules were straight. This one might not be. So ask it at *many* places and join them up. If they're close together, it looks smooth.

You won't type 51 numbers. \`range\` counts for you:

~~~python
steps = list(range(0, 201, 10))
levels = []
for s in steps:
    levels.append(sweetness(s))

plt.plot(steps, levels)
~~~

\`range(0, 201, 10)\` begins at 0, goes up by 10, and stops *before* 201. So the last one is 200. If you wrote 200 there, the last one would be 190. \`list(…)\` makes a list of them.`,
    ask: 'Draw your rule over the dots, from 0 to 500 g.',
    steps: [
      { add: 'many', do: 'Save the grams from 0 to 500, in steps of 10, as a list called `many`. Use `range`.' },
      { add: 'heights', do: 'Make an empty list called `heights`. Below it, write a loop that walks through `many` and appends what `settles` says for each.' },
      { add: 'plt.plot', do: 'Draw `many` against `heights` with `plt.plot(…)`.' },
      'Press Run. Lay a ruler against the screen: is it straight?',
    ],
    hint: '`range` stops before its second number. To get as far as 500, it has to be a bit more than 500.',
    lines: `${MANY}\n\n${CURVE}`, program: file(IMPORT, DATA, FOUND, SETTLES, MANY, `${DOTS}\n${CURVE}\n${SHOW}`),
    checks: [has('many'), { test: 'many[-1] != 490', say: 'Your list ends at 490. `range` stops *before* its second number, so write 501 there.' },
      { test: 'list(many) == list(range(0, 501, 10))', say: 'It should go from 0 to 500 in steps of 10. Yours begins with {list(many)[:3]} and ends at {many[-1]}.' }, has('heights'),
      { test: 'len(heights) == len(many)', say: '`many` has {len(many)} values, and `heights` has {len(heights)}. Each time round, one should be appended.' },
      { test: '_close(heights, [settles(g) for g in many])', say: '`heights` should hold `settles(g)` for each of the grams. Yours begins with {heights[:2]}.' }, shown, firstDots, firstCurve],
    because: 'It runs through the dots, and it bends a little. Each further 100 g brings less than the one before, because the metal that\'s already there wants its share too.' },

  { id: 'straight', look: 'printed', title: 'What would a straight rule say?', teach: `
Is the bend important? It's so small. Many people would take the first reading and go on in a straight line. Let's do that on purpose, and see where it leads.

For the syrup: 50 g gave 5.5%, so each gram gives 0.11%.

~~~python
each_gram = (sweet[0] - 0) / 50
def simple(s):
    return 0 + each_gram * s
print(simple(200), simple(1000))
~~~

It says 22% and 110%. More than all of it is sugar!`,
    ask: 'Make a straight rule out of the first reading only: 100 g of metal, which settled at `ends[0]`.',
    steps: [
      { add: 'per_gram', do: 'Work out how many degrees *one* gram brings: how far the first reading is above 20, divided by its 100 g. Save it as `per_gram`.' },
      { add: 'straight', do: 'Write a function `straight(g)` that gives back 20 plus `per_gram` times `g`.' },
      { add: 'straight', do: 'Below it, print `straight(500)` and `straight(2000)`.' },
      'Press Run. Where did the metal come from, and how hot was it there?',
    ],
    hint: 'It\'s a rule like in lesson 1: a starting value, 20, and a slope, `per_gram`.',
    lines: STRAIGHT, program: file(IMPORT, DATA, FOUND, SETTLES, MANY, STRAIGHT, `${DOTS}\n${CURVE}\n${SHOW}`),
    checks: [has('per_gram'), { test: 'abs(per_gram - 0.041) < 0.0002', say: 'The first 100 g brought 24.1 − 20 = 4.1 degrees, so one gram brings 0.041. Yours is {per_gram:g}.' }, has('straight'), back('straight(500)', 'straight(500)'),
      { test: 'abs(straight(0) - 20) < 0.001 and abs(straight(2000) - (20 + per_gram * 2000)) < 0.001', say: 'It should begin at 20 and go up by `per_gram` for each gram. For 0 g yours says {straight(0):g}, and for 2000 g {straight(2000):g}.' },
      { test: '_printed(straight(2000))', say: 'The function is right. Now print `straight(500)` and `straight(2000)`, in that order.' }],
    because: 'For 500 g it says 40.5 °C, and 37 was measured. That\'s off, but not foolish. For 2000 g it says 102 °C. The metal came out of water at 100 °C. It can\'t make anything hotter than it is itself, because then heat would flow from cold to hot. This rule breaks a law of nature.' },

  { id: 'far', look: 1, title: 'Look further', teach: `
Now both rules on one graph, much further out than anybody measured. You've done every part of this before: a longer \`range\`, a new graph, labels, and a level line.

~~~python
wide = list(range(0, 3001, 100))
sweets = []
for s in wide:
    sweets.append(sweetness(s))

plt.figure()
plt.plot(wide, sweets, label="sweetness")
plt.plot([0, 3000], [simple(0), simple(3000)], label="simple")
plt.axhline(60)
plt.legend()
~~~

The level line is the limit. A jug can't get sweeter than the syrup itself, at 60%.`,
    ask: 'Draw both rules from 0 to 3000 g on a new graph, with the limit that no metal can pass.',
    steps: [
      { add: 'far', do: 'Save the grams from 0 to 3000, in steps of 50, as a list called `far`.' },
      { add: 'bends', do: 'Make an empty list called `bends`, and fill it with what `settles` says for each value in `far`.' },
      { add: 'plt.figure', do: 'Start a new graph with `plt.figure()`.' },
      { add: 'plt.plot#2', do: 'Draw `far` against `bends`, with the label `"settles"`.' },
      { add: 'plt.plot#3', do: 'Draw the straight rule from 0 to 3000, with the label `"straight"`. Two points are enough for this one.' },
      { add: 'plt.axhline', do: 'Draw the limit: a level line at the temperature the metal had.' },
      { add: 'plt.xlabel#2', do: 'Name both axes, and show the labels with `plt.legend()`.' },
      'Press Run. Which of the two rules respects the limit?',
    ],
    hint: 'The metal was at 100 °C, so `plt.axhline(100)`. All that draws goes after `plt.figure()` and before `plt.show()`.',
    lines: `${FAR}\n\n${DOTS2}`, program: file(IMPORT, DATA, FOUND, SETTLES, MANY, STRAIGHT, FAR, `${DOTS}\n${CURVE}`, `${DOTS2}\n${SHOW}`),
    checks: [has('far'), { test: 'list(far) == list(range(0, 3001, 50))', say: '`far` should go from 0 to 3000 in steps of 50. Yours begins with {list(far)[:3]} and ends at {far[-1]}.' }, has('bends'),
      { test: '_close(bends, [settles(g) for g in far])', say: '`bends` should hold `settles(g)` for each value in `far`. It has {len(bends)} values.' }, shown, graphs(2), firstDots,
      { test: 'any(_close(line, [[g, settles(g)] for g in far]) for line in _lines(1))', say: 'The second graph has no curve for `settles` yet: `plt.plot(far, bends, label="settles")`.' },
      { test: 'any(len(line) > 1 and all(abs(straight(x) - y) < 0.01 for x, y in line) and line[0][0] == 0 and line[-1][0] == 3000 for line in _lines(1))', say: 'The second graph has no line for `straight` from 0 to 3000 yet.' },
      { test: 'any(all(abs(y - 100) < 1e-9 for x, y in line) for line in _lines(1))', say: 'Now add the limit. The metal was at 100 °C: `plt.axhline(100)`.' }, named(1, 'the metal in g', 'where it settles, in °C')],
    because: 'At the start the two can hardly be told apart. Then the straight one shoots through the limit, and the bent one leans over and creeps up to it. Nobody told it about the limit. It *follows*, because the rule was built from what really happens.' },

  { id: 'tested', look: 1, title: 'Let nature decide', teach: `
Two rules, two answers. So measure where they disagree the most. For the syrup, with 1000 g, 39.6% was measured:

~~~python
real = 39.6
print(real - sweetness(1000))
print(real - simple(1000))

plt.scatter([1000], [real], color="red")
~~~`,
    ask: 'Somebody has done the experiment with 2000 g of the metal. It settled at 61.0 °C. Test both rules on it.',
    steps: [
      { add: 'tested', do: 'Save the measured temperature as `tested`.' },
      { add: 'tested', do: 'Below it, print how far off `settles` is for 2000 g: measured minus predicted.' },
      { add: 'tested', do: 'On the next line, print the same for `straight`.' },
      { add: 'plt.scatter#2', do: 'Put the measurement on the second graph as a red dot.' },
      'Press Run. Which rule did nature choose?',
    ],
    hint: '`plt.scatter` wants lists, even for one dot: `[2000]` and `[tested]`. It goes after `plt.figure()`.',
    lines: `${TESTED}\n\n${RED}`, program: file(IMPORT, DATA, FOUND, SETTLES, MANY, STRAIGHT, FAR, TESTED, `${DOTS}\n${CURVE}`, `${DOTS2}\n${RED}\n${SHOW}`),
    checks: [has('tested'), { test: 'tested == 61.0', say: 'It settled at 61.0 °C, and `tested` is {tested:g}.' },
      { test: '_printed(tested - settles(2000))', say: 'Print the measured temperature minus `settles(2000)`. That\'s {tested - settles(2000):.2f}.' },
      { test: '_printed(tested - straight(2000))', say: 'Now the same for the other rule. Print the measured temperature minus `straight(2000)`, on a line of its own.' }, shown, graphs(2), firstDots,
      { test: '_close(_dots(1), [[2000, 61.0]])', say: 'The red dot isn\'t on the second graph yet: `plt.scatter([2000], [tested], color="red")`, after `plt.figure()`.' }],
    because: 'The bent rule is off by less than half a degree, at four times the biggest piece it had ever seen. The straight one is off by 41 degrees. **Both fitted the first readings.** A rule that\'s built from reasons can be trusted further out than one that only copies the look of the dots.' },
]

const drawn = `${DOTS}\n${CURVE}`, drawn2 = file(drawn, `${DOTS2}\n${RED}`)
const TRIED = file(FOUND, SETTLES, MANY, STRAIGHT, FAR, TESTED)

export const MUG_CODE = [
  { id: 'mixed', look: 'printed', title: 'Put the mug into the model', teach: `
In lesson 2 your model forgot the mug. Now you know what a mug does: it takes part, with a heat capacity of its own. So it becomes one more input.

For the syrup: suppose somebody left some water in the jug before you started, and you don't know how much.

~~~python
def jug(s, forgotten):
    sugar = 60 * s
    everything = 500 + s + forgotten
    return sugar / everything
print(jug(100, 0), jug(100, 150))
~~~

It prints 10 and 8. With nothing forgotten it's the old rule.`,
    ask: 'Write the mixture of lesson 2 again, with a mug in it: 200 g of water at `hot` °C, poured into 300 g at 20 °C, in a mug at 20 °C whose heat capacity is `mug`.',
    steps: [
      { add: 'mixed', do: 'Write a function `mixed(hot, mug)`.' },
      { add: 'mixed', do: 'Inside, save what one degree costs: `hot_water` for the 200 g, and `cold_water` for the 300 g. Water costs 4.2 J.' },
      { add: 'mixed', do: 'Then save the `extra`: what the hot water has above 20 °C, times `hot_water`.' },
      { add: 'mixed', do: 'Give back 20 plus the extra, shared by all three: the hot water, the cold water and the mug.' },
      { add: 'mixed', do: 'Below it, and not moved in, print `mixed(70, 0)` and `mixed(70, 500)`.' },
      'Press Run. The first should be your old answer from lesson 2.',
    ],
    hint: 'The mug starts out as cold as the cold water, so it only shares. It adds nothing to the extra. Put the three in brackets when you divide.',
    lines: MIXED, program: file(IMPORT, DATA, TRIED, MIXED, `${drawn2}\n${SHOW}`),
    checks: [has('mixed'), back('mixed(70, 0)', 'mixed(70, 0)'),
      { test: 'abs(mixed(20, 0) - 20) < 0.001', say: 'If the "hot" water is at 20 °C too, nothing changes, so `mixed(20, 0)` should be 20. Yours says {mixed(20, 0):g}.' },
      { test: 'abs(mixed(70, 0) - 40) < 0.001', say: 'Without a mug it should be 40 °C, as in lesson 2. Yours says {mixed(70, 0):g}. The extra is 840 × 50 = 42000 J, and one degree for all of the water costs 840 + 1260 = 2100 J.' },
      { test: 'abs(mixed(70, 500) - (20 + 42000 / 2600)) < 0.001', say: 'Without a mug it\'s right. With a mug of 500 J a degree, the 42000 J are shared by 2100 + 500 = 2600, so it should be {20 + 42000 / 2600:.1f}. Yours says {mixed(70, 500):g}.' },
      { test: '_printed(mixed(70, 500))', say: 'The function is right. Now print `mixed(70, 0)` and `mixed(70, 500)`, in that order.' }],
    because: 'Without a mug it\'s 40 °C, as before. With a big one it\'s 36.2. The real mixture settled at 37.8, so the truth lies in between. But where?' },

  { id: 'totals', look: 'printed', title: 'How bad is a guess?', teach: `
To find the best mug, you must be able to say how good *one* guess is, in a single number. Add up the sizes of all the misses. A small total means a good guess.

Use \`abs\`, as in lesson 1, so that a miss of −2 and one of +2 don't cancel out. To add things up in a loop, begin with 0 and add each one to what you have:

~~~python
syrups = [100, 200]
sweets2 = [8.8, 15.3]
def jug_miss(forgotten):
    total = 0
    for s, p in zip(syrups, sweets2):
        total = total + abs(p - jug(s, forgotten))
    return total
print(jug_miss(0), jug_miss(80))
~~~

\`total = total + …\` looks odd if you read it as maths. Read it as an instruction: *work out the right side, and call that the new total*. \`return\` is level with \`for\`, so it happens once, after the loop.`,
    ask: 'Write a function that says how far a mug misses all four mixtures of lesson 2 together.\n\n| Hot water, °C | 30 | 50 | 70 | 90 |\n|---|---|---|---|---|\n| **Settled at, °C** | 23.6 | 30.5 | 37.8 | 44.7 |',
    steps: [
      { add: 'hots', do: 'Save the two rows as lists called `hots` and `measured`.' },
      { add: 'total_miss', do: 'Write a function `total_miss(mug)`. Inside, begin with `total = 0`.' },
      { add: 'total_miss', do: 'Then loop through `hots` and `measured` together. For each pair, add the size of the miss to `total`: `abs` of the measured temperature minus what `mixed` says.' },
      { add: 'total_miss', do: 'After the loop, but still inside the function, give back `total`.' },
      { add: 'total_miss', do: 'Below the function, print `total_miss(0)` and `total_miss(500)`.' },
      'Press Run. Both are bad guesses. Which is worse?',
    ],
    hint: 'Pass the mug on: inside the loop it\'s `mixed(h, mug)`.',
    lines: TOTAL, program: file(IMPORT, DATA, TRIED, MIXED, TOTAL, `${drawn2}\n${SHOW}`),
    checks: [has('hots'), has('measured'), { test: 'hots == [30, 50, 70, 90] and measured == [23.6, 30.5, 37.8, 44.7]', say: 'Compare your lists with the table: {hots} and {measured}.' }, has('total_miss'), back('total_miss(0)', 'total_miss(0)'),
      { test: 'abs(total_miss(0) - 0.4) > 0.001', say: 'It gives back only the first miss, 0.4. `return` is inside the loop, so it stops after one round. Move it left, level with `for`.' },
      { test: 'abs(total_miss(0) - 3.3) > 0.001', say: 'It gives back only the last miss, 3.3. Inside the loop it should be `total = total + …`, so that they add up.' },
      { test: 'abs(total_miss(280) - sum(m - mixed(h, 280) for h, m in zip(hots, measured))) > 0.001', say: 'Misses above and below zero cancel out here. Take the size of each with `abs(…)`.' },
      { test: 'abs(total_miss(0) - 7.4) < 0.001', say: 'Without a mug, the misses are 0.4, 1.5, 2.2 and 3.3, so the total should be 7.4. Yours says {total_miss(0):g}.' },
      { test: 'abs(total_miss(500) - total_miss(0)) > 0.01', say: 'It says {total_miss(0):g} for every mug. Pass the mug on to the model: `mixed(h, mug)`.' },
      { test: 'abs(total_miss(500) - sum(abs(m - mixed(h, 500)) for h, m in zip(hots, measured))) < 0.001', say: 'For no mug it\'s right, but not for a mug of 500 J. Inside the loop it should be `mixed(h, mug)`.' },
      { test: '_printed(total_miss(500))', say: 'The function is right. Now print `total_miss(0)` and `total_miss(500)`, in that order.' }],
    because: 'No mug misses by 7.4 degrees altogether, and a huge mug by 4.9. One number for how wrong you are: a great deal of statistics and machine learning begins with exactly this.' },

  { id: 'valley', look: 2, title: 'Try every mug', teach: `
Now ask that question for many guesses, and draw the answers:

~~~python
guesses_ml = list(range(0, 201, 5))
jug_misses = []
for f in guesses_ml:
    jug_misses.append(jug_miss(f))

plt.figure()
plt.plot(guesses_ml, jug_misses)
~~~

Along the bottom is what you *guess*, and up the side is how bad the guess is. So the best guess is where the line is lowest.`,
    ask: 'Draw the total miss for every mug from 0 to 600 J a degree.',
    steps: [
      { add: 'mugs', do: 'Save the numbers from 0 to 600, in steps of 10, as a list called `mugs`.' },
      { add: 'totals', do: 'Make an empty list called `totals`, and fill it with `total_miss` of each one.' },
      { add: 'plt.figure#2', do: 'Start a third graph.' },
      { add: 'plt.plot#4', do: 'Draw `mugs` along the bottom and `totals` up the side.' },
      { add: 'plt.xlabel#3', do: 'Name both axes. Along the bottom is the heat capacity of the mug, in J a degree, and up the side the total miss, in °C.' },
      'Press Run. Where is the lowest point?',
    ],
    hint: 'The same shape as `many` and `heights`. To get as far as 600, `range` needs a bit more than 600.',
    lines: `${TOTALS}\n\n${DOTS3}`, program: file(IMPORT, DATA, TRIED, MIXED, TOTAL, TOTALS, drawn2, `${DOTS3}\n${SHOW}`),
    checks: [has('mugs'), { test: 'list(mugs) == list(range(0, 601, 10))', say: '`mugs` should go from 0 to 600 in steps of 10. Yours begins with {list(mugs)[:3]} and ends at {mugs[-1]}.' }, has('totals'),
      { test: '_close(totals, [total_miss(k) for k in mugs])', say: '`totals` should hold `total_miss` for each value in `mugs`. It has {len(totals)} values.' }, shown, graphs(3),
      { test: 'any(_close(line, [[k, total_miss(k)] for k in mugs]) for line in _lines(2))', say: 'The third graph should show `plt.plot(mugs, totals)`, after a new `plt.figure()`.' }, named(2, 'the heat capacity of the mug, in J a degree', 'the total miss, in °C')],
    because: 'A valley. Too small a mug is bad, too big a mug is bad, and somewhere between 250 and 300 J a degree the model fits best. The measurements themselves tell you how big the mug is.' },

  { id: 'best', look: 'printed', title: 'Let Python find the bottom', teach: `
How do you find the lowest of many, when you can only look at one at a time? Remember the best so far. Whenever you see a better one, take that instead.

~~~python
winner = 0
for f in guesses_ml:
    if jug_miss(f) < jug_miss(winner):
        winner = f
print(winner)
~~~

You begin with any guess as the best so far. The loop looks at each one, and the \`if\` swaps it in only when it's better. At the end, nothing better is left.`,
    ask: 'Let Python find the mug with the smallest total miss.',
    steps: [
      { add: 'best', do: 'Begin with `best = 0`.' },
      { add: 'best', do: 'Below it, write a loop that walks through `mugs`. Inside, check with `if` whether this one\'s total miss is smaller than that of `best`. If so, it becomes the new `best`.' },
      { add: 'best', do: 'After the loop, print `best`.' },
      'Press Run. Is it where you saw the lowest point?',
    ],
    hint: 'Compare `total_miss(k)` with `total_miss(best)`. The line below the `if` is moved in twice, by 8 spaces.',
    lines: BEST, program: file(IMPORT, DATA, TRIED, MIXED, TOTAL, TOTALS, BEST, drawn2, `${DOTS3}\n${SHOW}`),
    checks: [has('best'), { test: 'best != 600', say: '`best` ended at 600, the last one. Is `best = k` moved in below the `if`, so that it only happens for a better mug? And does the `if` ask for a *smaller* miss?' },
      { test: 'best != 0', say: '`best` is still 0. It should change whenever `total_miss(k)` is less than `total_miss(best)`.' },
      { test: 'best == 280', say: '`best` is {best:g}, with a total miss of {total_miss(best):.2f}. But a mug of 280 misses by only {total_miss(280):.2f}.' }, { test: '_printed(best)', say: 'It\'s found. Print it too.' }],
    because: '280 J for each degree. The total miss fell from 7.4 to 0.3 degrees, for four mixtures together. You **fitted** a model: you left one number open, and let the measurements choose it.' },

  { id: 'weighed', look: 'printed', title: 'Ask the kitchen scales', teach: `
A number that was chosen to fit will always fit. So how do you know that it means something? Find it in a second way, one that has nothing to do with the first.

For the jug: you think that 75 g of water were forgotten in it. Its owner remembers leaving about 70 g.

~~~python
remembered = 70
difference = (75 - remembered) / remembered * 100
print(remembered, difference)
~~~

That's 7% apart. Not bad for a memory.`,
    ask: 'The mug weighs 300 g, and china has a specific heat of 0.9. Compare that with the mug that the mixtures chose.',
    steps: [
      { add: 'weighed', do: 'Work out the heat capacity of the mug from its weight, and save it as `weighed`.' },
      { add: 'apart', do: 'Work out how far `best` is above `weighed`, in percent of `weighed`. Save it as `apart`.' },
      { add: 'apart', do: 'Below it, print `weighed` and `apart`.' },
      'Press Run. Do the thermometer and the scales agree?',
    ],
    hint: 'Heat capacity = specific heat × grams. Percent = the difference ÷ the whole × 100, with the difference in brackets.',
    lines: WEIGHED, program: file(IMPORT, DATA, TRIED, MIXED, TOTAL, TOTALS, BEST, WEIGHED, drawn2, `${DOTS3}\n${SHOW}`),
    checks: [has('weighed'), { test: 'abs(weighed - 270) < 0.01', say: '300 g, each 0.9 J for a degree, makes 270 J. `weighed` is {weighed:g}.' }, has('apart'),
      { test: 'abs(apart - (best / weighed * 100)) > 0.01', say: 'That\'s `best` in percent of `weighed`. How much is it *above*? Take the difference first.' },
      { test: 'abs(apart - (best - weighed) / weighed * 100) < 0.01', say: 'They are {best - weighed:g} J apart, and out of {weighed:g} that\'s {(best - weighed) / weighed * 100:.1f}%. `apart` is {apart:g}. Is the difference in brackets?' }, { test: '_printed(apart)', say: 'They\'re saved. Print both, `apart` last.' }],
    because: '270 from the scales, and 280 from the thermometer: less than 4% apart. The mixtures knew nothing about the weight of the mug. **The hole in your model from lesson 2 is filled**, and with the right thing.' },
]

const FILLED = file(TRIED, MIXED, TOTAL, TOTALS, BEST, WEIGHED)
const drawn3 = file(drawn2, DOTS3)

export const ATOM_CODE = [
  { id: 'atoms', look: 3, title: 'Six metals on one graph', teach: `
Is there a rule for the *specific heats* themselves? Put them on a graph against something that might explain them. For the syrup it would be:

~~~python
plt.figure()
plt.scatter(syrup, sweet)
~~~

You know all of this, so the steps are short from here on.`,
    ask: 'Draw the specific heat of six metals against the weight of one atom.\n\n| | Magnesium | Aluminium | Iron | Copper | Silver | Lead |\n|---|---|---|---|---|---|---|\n| **Weight of an atom** | 24 | 27 | 56 | 64 | 108 | 207 |\n| **Specific heat** | 1.02 | 0.90 | 0.45 | 0.39 | 0.24 | 0.13 |',
    steps: [
      { add: 'weights', do: 'Save the two rows of numbers as lists called `weights` and `needs`.' },
      { add: 'plt.figure#3', do: 'Start a fourth graph.' },
      { add: 'plt.scatter#3', do: 'Draw `weights` along the bottom and `needs` up the side, and name both axes.' },
      'Press Run. What shape do you see?',
    ],
    hint: 'Two lists, then `plt.figure()`, then `plt.scatter(weights, needs)`, all before `plt.show()`.',
    lines: `${ATOMS}\n\n${DOTS4}`, program: file(IMPORT, DATA, FILLED, ATOMS, drawn3, `${DOTS4}\n${SHOW}`),
    checks: [has('weights'), has('needs'), { test: 'weights == [24, 27, 56, 64, 108, 207] and needs == [1.02, 0.90, 0.45, 0.39, 0.24, 0.13]', say: 'Compare your lists with the table: {weights} and {needs}.' }, shown, graphs(4),
      { test: '_close(_dots(3), list(zip(weights, needs)))', say: 'The fourth graph should show `plt.scatter(weights, needs)`, after a new `plt.figure()`.' }, named(3, 'the weight of one atom', 'the specific heat in J')],
    because: 'No line, but not a cloud either. It falls steeply, and then ever more slowly. When one thing doubles and the other halves, it looks like this.' },

  { id: 'products', look: 'printed', title: 'Test the idea', teach: `
If doubling one thing halves the other, then *multiplied together* they always give the same. A trip of 120 km, at different speeds:

~~~python
speeds = [30, 60, 120]
hours = [4, 2, 1]
trips = []
for s, h in zip(speeds, hours):
    trips.append(s * h)
print(trips)
~~~

It prints 120 three times. That's the length of the trip, and it was hidden in the numbers.`,
    ask: 'Multiply the weight and the specific heat of each metal. If every atom wants the same heat, all six should come out alike.',
    steps: [
      { add: 'products', do: 'Make an empty list called `products`, and fill it with the weight times the specific heat of each metal. After the loop, print `products`.' },
      { add: 'per_atom', do: 'Save the average of `products` as `per_atom`, and print it.' },
      'Press Run. How much do the six differ?',
    ],
    hint: 'Walk through `weights` and `needs` together with `zip`.',
    lines: `${PRODUCTS}\n\n${PER_ATOM}`, program: file(IMPORT, DATA, FILLED, ATOMS, PRODUCTS, PER_ATOM, drawn3, `${DOTS4}\n${SHOW}`),
    checks: [has('products'), { test: 'len(products) == 6', say: '`products` has {len(products)} values and should have 6.' },
      { test: '_close(products, [w * n for w, n in zip(weights, needs)])', say: 'The first should be 24 × 1.02 = 24.48, and yours is {products[0]:g}.' }, has('per_atom'),
      { test: 'abs(per_atom - sum(products) / 6) < 0.01', say: '`per_atom` should be the average of the six, {sum(products) / 6:.2f}. Yours is {per_atom:g}.' }, { test: '_printed(per_atom)', say: 'It\'s saved. Print it too.' }],
    because: 'The atoms differ in weight by a factor of 9. The products lie between 24 and 27. So nearly all of the difference between metals is a matter of *how many atoms* there are in a gram.' },

  { id: 'rule6', look: 3, title: 'One rule for all metals', teach: `
Now turn it round. If speed × hours is always 120, then hours = 120 ÷ speed:

~~~python
def hours_for(s):
    return 120 / s
~~~

It bends, so it needs many points, as you did with \`range\`. This one can't start at 0, because nobody can divide by 0.`,
    ask: 'Write a rule that guesses the specific heat of any metal from the weight of its atom, and draw it over the six dots.',
    steps: [
      { add: 'guess', do: 'Write a function `guess(w)` that gives back `per_atom` divided by `w`.' },
      { add: 'sweep', do: 'Save the numbers from 20 to 220, in steps of 5, as a list called `sweep`.' },
      { add: 'guesses', do: 'Make an empty list called `guesses`, and fill it with what `guess` says for each value in `sweep`.' },
      { add: 'plt.plot#5', do: 'Draw `sweep` against `guesses` on the fourth graph.' },
      'Press Run. Does the curve find the dots?',
    ],
    hint: '`range(20, 221, 5)` begins at 20. The `plt.plot` goes after the last `plt.scatter`.',
    lines: `${GUESS}\n\n${SWEEP}\n\n${LINE4}`, program: file(IMPORT, DATA, FILLED, ATOMS, PRODUCTS, PER_ATOM, GUESS, SWEEP, drawn3, `${DOTS4}\n${LINE4}\n${SHOW}`),
    checks: [has('guess'), back('guess(50)', 'guess(50)'), { test: 'abs(guess(50) - per_atom / 50) < 0.0001', say: 'For a weight of 50 it should be {per_atom:.2f} ÷ 50 = {per_atom / 50:.3f}. Yours says {guess(50):g}.' }, has('sweep'),
      { test: 'list(sweep) == list(range(20, 221, 5))', say: '`sweep` should go from 20 to 220 in steps of 5. Yours begins with {list(sweep)[:3]} and ends at {sweep[-1]}.' }, has('guesses'),
      { test: 'len(guesses) == len(sweep) and all(abs(a - guess(b)) < 0.0001 for a, b in zip(guesses, sweep))', say: '`guesses` should hold `guess(w)` for each value in `sweep`. It has {len(guesses)} values.' }, shown, graphs(4),
      { test: '_close(_dots(3), list(zip(weights, needs)))', say: 'The fourth graph should still show the six metals: `plt.scatter(weights, needs)`.' },
      { test: 'any(len(line) == len(sweep) and all(abs(y - guess(x)) < 0.0001 for x, y in line) for line in _lines(3))', say: 'The curve isn\'t on the fourth graph yet: `plt.plot(sweep, guesses)`, after the last `plt.scatter`.' }],
    because: 'One number, about 25, and it describes six metals. Until now the table was a list of facts to look up. Now most of it *follows* from the weight of an atom.' },

  { id: 'limits', look: 'printed', title: 'Where does it break?', teach: `
Test a rule where it has never been. First on something like the others, and then on something quite different. The miss in percent is, as before, measured minus predicted, divided by measured, times 100:

~~~python
train_miss = (0.62 - hours_for(200)) / 0.62 * 100
print(hours_for(200), train_miss)
~~~

A fast train takes 0.62 hours, and the rule says 0.6. That's a miss of 3%.`,
    ask: 'Test your rule twice. **Gold**: an atom weighs 197, and 0.129 J was measured. **Diamond**: an atom weighs 12, and 0.51 J was measured. (Diamond isn\'t a metal. Its atoms are carbon.)',
    steps: [
      { add: 'gold_miss', do: 'Work out the miss for gold, in percent of what was measured, and save it as `gold_miss`. Print `guess(197)` and `gold_miss`.' },
      { add: 'diamond_miss', do: 'Do the same for diamond: save `diamond_miss`, and print `guess(12)` and `diamond_miss`.' },
      'Press Run. One of them is a triumph, and the other one isn\'t.',
    ],
    hint: 'Measured minus predicted goes in brackets, then divide by the measured, then × 100.',
    lines: `${GOLD}\n\n${DIAMOND}`, program: file(IMPORT, DATA, FILLED, ATOMS, PRODUCTS, PER_ATOM, GUESS, SWEEP, GOLD, DIAMOND, drawn3, `${DOTS4}\n${LINE4}\n${SHOW}`),
    checks: [has('gold_miss'), { test: 'abs(gold_miss - (0.129 - guess(197)) / 0.129 * 100) < 0.01', say: 'For gold the rule says {guess(197):.4f}, and 0.129 was measured. That\'s a miss of {(0.129 - guess(197)) / 0.129 * 100:.2f}%. Yours is {gold_miss:g}. Are the brackets there?' }, has('diamond_miss'),
      { test: 'abs(diamond_miss - (0.51 - guess(12)) / 0.51 * 100) < 0.01', say: 'For diamond the rule says {guess(12):.3f}, and 0.51 was measured. That\'s a miss of {(0.51 - guess(12)) / 0.51 * 100:.0f}%. Yours is {diamond_miss:g}.' },
      { test: '_printed(gold_miss) and _printed(diamond_miss)', say: 'They\'re right. Print both, each at the end of its own line.' }],
    because: 'Gold is right to within 1%, and the rule had never seen gold. Diamond should need 2.1 J and needs only 0.51, a quarter of that. The rule isn\'t slightly off there, it\'s *wrong*. For decades nobody knew why. In 1907 Einstein showed that the atoms in diamond are held so stiffly that, at room temperature, most of them can\'t take their share. It was one of the first signs of a whole new physics, and it began with a rule that failed.' },
]
