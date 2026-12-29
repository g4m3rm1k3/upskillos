// The program of lesson 6, steps.py. The same shape as bottleProgram.js: each task shows its Python
// on something else (money in a bank, mostly), and asks for it on the mug.
// `look` is what the page shows after a run: a graph, counted from 0, or 'printed'.
const IMPORTS = 'import math\nimport matplotlib.pyplot as plt', IMPORT = 'import matplotlib.pyplot as plt'
const LEFT = `def left(n):
    return (1 - 1 / n) ** n`
const LEFTS = `counts = [1, 2, 5, 10, 20, 50, 100]
lefts = [left(n) for n in counts]
print(lefts)`
const DOTS = `plt.scatter(counts, lefts)
plt.xlabel("number of steps")
plt.ylabel("part of the gap that is left")`
const SHOW = 'plt.show()'
const GOAL = `goal = math.exp(-1)
print(goal)`
const GOAL_LINE = 'plt.axhline(goal)'
const PRODUCTS = `products = [(goal - v) * n for n, v in zip(counts, lefts)]
print(products)`
const BETTER = `better = left(20) + (left(20) - left(10))
print(better)
print(goal - left(20), goal - better)`
const TEA_AT = `def tea_at(t, rate):
    return 20 + 60 * math.exp(-rate * t)
print(tea_at(60, 0.02))`
const TEA = `minutes = [10, 20, 30, 45, 60, 90]
tea = [68.9, 60.0, 52.9, 44.1, 37.8, 29.9]
clock = list(range(91))`
const DOTS1 = `plt.figure()
plt.scatter(minutes, tea)
plt.plot(clock, [tea_at(t, 0.02) for t in clock])
plt.xlabel("time in minutes")
plt.ylabel("tea in °C")`
const MISSES = `rounded = [v - tea_at(m, 0.02) for m, v in zip(minutes, tea)]
print(rounded)
sharper = [v - tea_at(m, 22.4 / 1110) for m, v in zip(minutes, tea)]
print(sharper)`
const PLAIN = `def plain(size):
    temp = 80
    for k in range(round(60 / size)):
        temp = temp - 0.02 * size * (temp - 20)
    return temp
sizes = [10, 5, 2.5, 1.25]
off = [tea_at(60, 0.02) - plain(s) for s in sizes]
print(off)`
const DOTS2 = `plt.figure()
plt.scatter(sizes, off)
plt.xlabel("step size in minutes")
plt.ylabel("off by, in °C")`
const MIDDLE = `def middle(size):
    temp = 80
    for k in range(round(60 / size)):
        half = temp - 0.02 * size / 2 * (temp - 20)
        temp = temp - 0.02 * size * (half - 20)
    return temp
off_middle = [tea_at(60, 0.02) - middle(s) for s in sizes]
print(off_middle)`
const RED = 'plt.scatter(sizes, off_middle, color="red")'
const SPEED = `def speed(t, little):
    return (tea_at(t + little, 0.02) - tea_at(t, 0.02)) / little
print(speed(0, 10))
print(speed(0, 1))
print(speed(0, 0.1))`
const RULE = `moments = [0, 20, 40, 60, 80]
gaps = [tea_at(t, 0.02) - 20 for t in moments]
speeds = [speed(t, 0.001) for t in moments]
shares = [v / g for g, v in zip(gaps, speeds)]
print(shares)`
const DOTS3 = `plt.figure()
plt.scatter(gaps, speeds)
plt.xlabel("gap in °C")
plt.ylabel("speed in °C a minute")`
const ARRIVE = `arrive = -60 / speed(0, 0.001)
print(arrive, tea_at(arrive, 0.02))`
const TOUCH = `plt.plot([0, arrive], [80, 20])
plt.axhline(20)`
const JUMPS = `def jumps(size):
    line = [80]
    for k in range(8):
        line.append(line[-1] - 0.02 * size * (line[-1] - 20))
    return line
print(jumps(80))`
const DOTS4 = `plt.figure()
plt.plot(list(range(9)), jumps(20), label="20 minutes")
plt.plot(list(range(9)), jumps(80), label="80 minutes")
plt.axhline(20)
plt.xlabel("number of steps")
plt.ylabel("tea in °C")
plt.legend()`
const KEPT = `kept = [1 - 0.02 * s for s in [20, 80, 110]]
print(kept)
print(jumps(110)[-1])`
const WILD = `plt.figure()
plt.plot(list(range(9)), jumps(110))
plt.xlabel("number of steps")
plt.ylabel("tea in °C, says the model")`
const file = (...blocks) => blocks.join('\n\n')

const has = (name) => ({ test: `'${name}' in globals()`, say: `Your program has nothing called \`${name}\` yet. One of the numbered steps makes it. Is the name spelled exactly like that?` })
const back = (call, name) => ({ test: `${call} is not None`, say: `\`${name}\` gives nothing back. Did you forget the word \`return\`?` })
const shown = { test: 'len(_shown) > 0', say: 'No graph was shown. End your program with `plt.show()`, after everything that draws.' }
const graphs = (n) => ({ test: `len(_shown) == ${n}`, say: `There should be ${n} graphs now, and there are {len(_shown)}. Each \`plt.figure()\` starts a new one, and it goes *before* what belongs to the new graph.` })
const named = (i, bottom, side) => ({ test: `_names(${i})[0].strip() and _names(${i})[1].strip()`, say: `One of the axes of this graph has no name. Along the bottom it's ${bottom}, and up the side ${side}.` })
const firstDots = { test: '_close(_dots(0), list(zip(counts, lefts)))', say: 'The first graph should still show `plt.scatter(counts, lefts)`.' }
const teaDots = { test: '_close(_dots(1), list(zip(minutes, tea)))', say: 'The second graph should show `plt.scatter(minutes, tea)`, after the first `plt.figure()`.' }
const level = (i, value, name) => ({ test: `any(len(line) > 1 and all(abs(y - ${value}) < 0.0001 for x, y in line) for line in _lines(${i}))`, say: `The level line isn't there yet: \`plt.axhline(${name})\`.` })

export const SETTLE_CODE = [
  { id: 'lefts', title: 'From 1 step to 100', teach: `
Our example this time is money. 1 coin, 100% a year, paid in \`n\` equal parts. Each payment is a share of 1 ÷ n, and there are n of them:

~~~python
import matplotlib.pyplot as plt

def grown(n):
    return (1 + 1 / n) ** n

parts = [1, 2, 10, 100]
coins = [grown(n) for n in parts]
print(coins)

plt.scatter(parts, coins)
plt.xlabel("payments in the year")
plt.ylabel("coins at the end")
plt.show()
~~~

It prints 2, 2.25, 2.59 and 2.70.`,
    ask: 'What part of the gap is left after 50 minutes at 2%, with 1, 2, 5, 10, 20, 50 and 100 steps? Each step takes a share of 1 ÷ n. Draw it.',
    steps: [
      { add: 'import', do: 'Fetch the drawing library.' },
      { add: 'left', do: 'Write a function `left(n)` that gives back what is kept in one step, 1 − 1 ÷ n, with exponent `n`.' },
      { add: 'counts', do: 'Save the numbers of steps as a list called `counts`.' },
      { add: 'lefts', do: 'In one line, make a list called `lefts` with what `left` says for each. Print it.' },
      { add: 'plt.scatter', do: 'Draw `counts` against `lefts`.' },
      { add: 'plt.xlabel', do: 'Name both axes, and finish with `plt.show()`.' },
      'Press Run. Where do the dots settle?',
    ],
    hint: 'It\'s the bank\'s function with a minus: `(1 - 1 / n) ** n`. The brackets are needed.',
    lines: file(IMPORT, LEFT, LEFTS, `${DOTS}\n${SHOW}`), program: file(IMPORT, LEFT, LEFTS, `${DOTS}\n${SHOW}`),
    checks: [has('left'), back('left(2)', 'left(2)'),
      { test: 'abs(left(2) - 2.25) > 0.001', say: 'That\'s the bank. Our gap *shrinks*, so each step keeps 1 *minus* 1 ÷ n.' },
      { test: 'abs(left(2) - 0.25) < 0.001', say: 'With 2 steps, each keeps 0.5, so 0.25 should be left. Yours says {left(2):g}. Are there brackets around `(1 - 1 / n)`?' }, has('counts'), has('lefts'),
      { test: 'counts == [1, 2, 5, 10, 20, 50, 100]', say: 'The numbers of steps should be 1, 2, 5, 10, 20, 50 and 100. Yours are {counts}.' },
      { test: '_close(lefts, [left(n) for n in counts])', say: '`lefts` should hold `left(n)` for each of the counts. It has {len(lefts)} values.' }, shown,
      { test: '_close(_dots(), list(zip(counts, lefts)))', say: 'The dots aren\'t right. Use `plt.scatter(counts, lefts)`, before `plt.show()`.' }, named(0, 'the number of steps', 'the part of the gap that is left')],
    because: 'It shoots up from 0, bends over, and hardly moves any more after 20 steps. But is it *going* somewhere, or does it creep on for ever? You can\'t tell that from dots. Put the claim to the test.' },

  { id: 'goal', title: 'Draw the limit', teach: `
Python keeps e in a part called \`math\`. \`math.exp(x)\` is e with exponent x. The bank is said to settle on e itself, so the exponent is 1:

~~~python
import math

top = math.exp(1)
print(top)
plt.axhline(top)
~~~

It prints 2.718281828. A level line shows whether the dots really head for it.`,
    ask: 'The gap is said to settle on e⁻¹. Work that out, and draw it as a level line.',
    steps: [
      { add: 'import', do: 'At the top of your program, load `math`.' },
      { add: 'goal', do: 'Save e with exponent −1 as `goal`, and print it.' },
      { add: 'plt.axhline', do: 'Draw a level line at `goal`.' },
      'Press Run. Do the dots stop below the line, or go through it?',
    ],
    hint: '`import math` is a line of its own. A minus in the brackets is fine: `math.exp(-1)`.',
    lines: `import math\n\n${GOAL}\n\n${GOAL_LINE}`, program: file(IMPORTS, LEFT, LEFTS, GOAL, `${DOTS}\n${GOAL_LINE}\n${SHOW}`),
    checks: [has('math'), has('goal'), { test: 'abs(goal - 2.71828) > 0.001', say: 'That\'s e itself, for something that grows. Ours shrinks, so the exponent is −1.' },
      { test: 'abs(goal - math.exp(-1)) < 0.00001', say: '`goal` should be `math.exp(-1)`, which is 0.3679. Yours is {goal:g}.' }, { test: '_printed(goal)', say: 'It\'s right. Print it too.' }, shown, firstDots, level(0, 'goal', 'goal')],
    because: 'The dots nestle up to the line from below, and don\'t cross it. A number from a bank and a cup of tea have met. Now we know *where* it settles. Next: how quickly?' },

  { id: 'products', look: 'printed', title: 'Is the miss really halved?', teach: `
"Twice the steps, half the miss" means that the miss *times* the steps stays the same. For the bank:

~~~python
same = [(top - c) * n for n, c in zip(parts, coins)]
print(same)
~~~

It prints 0.72, 0.94, 1.25 and 1.35. That settles too, at about 1.36. So with small steps, the miss is about 1.36 ÷ n. With big ones, it isn't.`,
    ask: 'Do the same for the gap: how far each answer is below `goal`, times its number of steps.',
    steps: [
      { add: 'products', do: 'In one line, make a list called `products`: for each `n` and `v` in `counts` and `lefts`, the miss `goal - v`, times `n`.' },
      { add: 'products', do: 'Below it, print `products`.' },
      'Press Run. From how many steps on is the claim true?',
    ],
    hint: 'The miss needs brackets: `(goal - v) * n`.',
    lines: PRODUCTS, program: file(IMPORTS, LEFT, LEFTS, GOAL, PRODUCTS, `${DOTS}\n${GOAL_LINE}\n${SHOW}`),
    checks: [has('products'), { test: 'len(products) == 7', say: '`products` has {len(products)} values and should have 7.' },
      { test: 'not _close(products, [goal - v * n for n, v in zip(counts, lefts)])', say: 'Python multiplied first. Put the miss in brackets: `(goal - v) * n`.' },
      { test: '_close(products, [(goal - v) * n for n, v in zip(counts, lefts)])', say: 'The second should be (0.3679 − 0.25) × 2 = 0.236. Yours is {products[1]:g}.' }, { test: 'str(products[0])[:5] in _output', say: 'The list is right. Print it too.' }],
    because: 'The first few still move: 0.37, 0.24, 0.20. From 10 steps on it hardly changes: 0.192, 0.188, 0.186, 0.185. So the claim is right, *once the steps are small*. And you can plan now: the miss is about 0.185 ÷ n. For a miss of 0.001 you need about 185 steps.' },

  { id: 'better', look: 'printed', title: 'Win for free', teach: `
If you know how the miss shrinks, you can guess what is still missing. From 10 to 20 payments, the coins moved by some amount. As much is still to come:

~~~python
guess = grown(20) + (grown(20) - grown(10))
print(guess)
print(top - grown(20), top - guess)
~~~

It prints 2.713. The last line shows the misses: 0.065 for 20 payments, and 0.005 for the guess.`,
    ask: 'Guess the limit of the gap from nothing but the answers for 10 and 20 steps.',
    steps: [
      { add: 'better', do: 'Save as `better`: the answer for 20 steps, plus as much as it moved from 10 to 20.' },
      { add: 'better', do: 'Below it, print `better`.' },
      { add: 'better', do: 'On the next line, print two misses: `goal` minus the answer for 20 steps, and `goal` minus `better`.' },
      'Press Run. How many times better is it?',
    ],
    hint: 'It moved by `left(20) - left(10)`.',
    lines: BETTER, program: file(IMPORTS, LEFT, LEFTS, GOAL, PRODUCTS, BETTER, `${DOTS}\n${GOAL_LINE}\n${SHOW}`),
    checks: [has('better'), { test: 'abs(better - (left(20) + left(10)) / 2) > 0.00001', say: 'That\'s the average of the two. The limit doesn\'t lie *between* them. It lies further on, in the direction they\'re moving.' },
      { test: 'abs(better - (2 * left(20) - left(10))) < 0.00001', say: 'It moved from {left(10):.4f} to {left(20):.4f}. Go the same distance once more, to {2 * left(20) - left(10):.4f}. Yours is {better:g}.' }, { test: '_printed(better)', say: 'It\'s right. Print it too.' },
      { test: 'str(goal - better)[:6] in _output or str(better - goal)[:6] in _output', say: 'Print the two misses as well: `print(goal - left(20), goal - better)`.' }],
    because: 'With 20 steps it\'s off by 0.0094, and your guess only by −0.0004. That\'s more than 20 times better, and it cost one subtraction. People who predict the weather or the loads on a bridge use this very trick.' },
]

const LIMIT = file(LEFT, LEFTS, GOAL, PRODUCTS, BETTER), first = `${DOTS}\n${GOAL_LINE}`

export const EXACT_CODE = [
  { id: 'tea_at', look: 1, title: 'The formula against the tea', teach: `
100 coins, at 5% a year, paid at every moment. The formula, as a function that takes the time and the rate:

~~~python
def bank(t, pay):
    return 100 * math.exp(pay * t)
print(bank(10, 0.05))

years = list(range(11))
plt.figure()
plt.scatter([4, 8], [122, 149])
plt.plot(years, [bank(t, 0.05) for t in years])
plt.xlabel("time in years")
plt.ylabel("coins")
~~~

It prints 164.87. There's no minus, because money grows. (If you're lucky.)`,
    ask: 'Write the formula for the mug: a room at 20 °C, and a first gap of 60 degrees. Draw it over the readings from lesson 5.\n\n| Minutes | 10 | 20 | 30 | 45 | 60 | 90 |\n|---|---|---|---|---|---|---|\n| **Tea, °C** | 68.9 | 60.0 | 52.9 | 44.1 | 37.8 | 29.9 |',
    steps: [
      { add: 'tea_at', do: 'Write a function `tea_at(t, rate)` that gives the temperature after `t` minutes. Below it, print `tea_at(60, 0.02)`.' },
      { add: 'minutes', do: 'Save the two rows as lists called `minutes` and `tea`, and the minutes from 0 to 90 as `clock`.' },
      { add: 'plt.figure', do: 'Start a new graph, and draw the readings as dots.' },
      { add: 'plt.plot', do: 'Draw the formula over them: `clock`, against what `tea_at` says for each, at a rate of 0.02.' },
      { add: 'plt.xlabel#2', do: 'Name both axes.' },
      'Press Run. Lesson 5 said 37.85 °C after an hour, with 60 steps.',
    ],
    hint: 'The gap shrinks, so the exponent has a minus: `math.exp(-rate * t)`. And the room comes on top: `20 + 60 * …`.',
    lines: `${TEA_AT}\n\n${TEA}\n\n${DOTS1}`, program: file(IMPORTS, LIMIT, TEA_AT, TEA, first, `${DOTS1}\n${SHOW}`),
    checks: [has('tea_at'), back('tea_at(60, 0.02)', 'tea_at(60, 0.02)'),
      { test: 'abs(tea_at(0, 0.02) - 80) < 0.001', say: 'At time 0 the tea is at 80 °C. Yours says {tea_at(0, 0.02):g}. It should be 20 for the room, plus 60 times `math.exp(…)`.' },
      { test: 'tea_at(10, 0.02) < 80', say: 'Your tea gets hotter. The gap shrinks, so the exponent needs a minus: `-rate * t`.' },
      { test: 'abs(tea_at(60, 0.02) - 38.0717) < 0.001 and abs(tea_at(60, 0.04) - 25.443) < 0.001', say: 'After 60 minutes at a rate of 0.02 it should be 38.07 °C. Yours says {tea_at(60, 0.02):g}. Does it use both `rate` and `t`?' },
      { test: '_printed(tea_at(60, 0.02))', say: 'The function is right. Now print `tea_at(60, 0.02)`.' }, has('minutes'), has('tea'), has('clock'),
      { test: 'minutes == [10, 20, 30, 45, 60, 90] and tea == [68.9, 60.0, 52.9, 44.1, 37.8, 29.9]', say: 'Compare your two lists with the table: {minutes} and {tea}.' }, shown, graphs(2), firstDots, teaDots,
      { test: 'any(len(line) > 20 and all(abs(y - tea_at(x, 0.02)) < 0.01 for x, y in line) for line in _lines(1))', say: 'The curve isn\'t on the second graph yet: `plt.plot(clock, [tea_at(t, 0.02) for t in clock])`.' }, named(1, 'the time in minutes', 'the tea in °C')],
    because: '38.07 °C after an hour. That\'s the number your dots in lesson 5 were heading for: 37.85, 38.0, 38.05. Endlessly many steps, in one line. And it fits the readings. But how well? Never trust your eye with that.' },

  { id: 'misses', look: 'printed', title: 'A fault comes to light', teach: `
The bank says 5%. But two receipts show 122.4 coins after 4 years, and 150.0 after 8. Let's see how far off the formula is, and then try the 5.07% from the small print:

~~~python
before = [c - bank(y, 0.05) for y, c in zip([4, 8], [122.4, 150.0])]
print(before)
after = [c - bank(y, 0.0507) for y, c in zip([4, 8], [122.4, 150.0])]
print(after)
~~~

First 0.26 and 0.82: always too low, and more and more. Then −0.08 and −0.02. A tiny change in the rate, and the lean has gone.`,
    ask: 'Work out the misses of the formula for the six readings. First with the rate 0.02, and then with the one that wasn\'t rounded: 22.4 ÷ 1110.',
    steps: [
      { add: 'rounded', do: 'In one line, make a list called `rounded`: measured minus `tea_at`, at a rate of 0.02. Print it.' },
      { add: 'sharper', do: 'Make a second list called `sharper`, with a rate of `22.4 / 1110`. Print it.' },
      'Press Run. Look at the signs in the first list, and then in the second.',
    ],
    hint: 'It has the shape of the misses in lesson 5: `[v - … for m, v in zip(minutes, tea)]`.',
    lines: MISSES, program: file(IMPORTS, LIMIT, TEA_AT, TEA, MISSES, first, `${DOTS1}\n${SHOW}`),
    checks: [has('rounded'), { test: 'not _close(rounded, [tea_at(m, 0.02) - v for m, v in zip(minutes, tea)])', say: 'The sizes are right, but they\'re the wrong way round. It\'s measured minus predicted.' },
      { test: '_close(rounded, [v - tea_at(m, 0.02) for m, v in zip(minutes, tea)])', say: 'The first should be 68.9 − {tea_at(10, 0.02):.2f} = {68.9 - tea_at(10, 0.02):.2f}. Yours is {rounded[0]:g}.' }, has('sharper'),
      { test: '_close(sharper, [v - tea_at(m, 22.4 / 1110) for m, v in zip(minutes, tea)]) and abs(sharper[2] - rounded[2]) > 0.05', say: '`sharper` should use the rate `22.4 / 1110`, which is 0.02018. Its first value should be {68.9 - tea_at(10, 22.4 / 1110):.2f}, and yours is {sharper[0]:g}.' },
      { test: '_output.count("[") >= 4', say: 'Both lists are right. Print them both.' }],
    because: 'With 0.02, **all six are below 0**. That can\'t be wobble. The formula is always a bit too warm. With the number that nobody had rounded, four are below and two above, and none is bigger than 0.15.\n\nWhy did lesson 5 look so good, then? Because it had *two* mistakes. The rounded rate made the tea too warm, and the steps of a minute made it too cold. They cancelled each other out. That was luck, and you can\'t build on luck.' },

  { id: 'plain', look: 2, title: 'What a step costs', teach: `
Now you know the exact answer, so you can say how far off every step size is. For the bank, 10 years at 5%, in steps of \`w\` years:

~~~python
def by_steps(w):
    have = 100
    for i in range(round(10 / w)):
        have = have + 0.05 * w * have
    return have
widths = [5, 2, 1]
short = [bank(10, 0.05) - by_steps(w) for w in widths]
print(short)

plt.figure()
plt.scatter(widths, short)
plt.xlabel("step size in years")
plt.ylabel("coins too few")
~~~

It prints 8.6, 3.8 and 2.0.`,
    ask: 'How far off is the tea after an hour, with steps of 10, 5, 2.5 and 1.25 minutes? Use a rate of 0.02 all the time.',
    steps: [
      { add: 'plain', do: 'Write a function `plain(size)` that walks from 80 °C through 60 minutes in steps of `size`, and gives back the last temperature. (It\'s `at_hour` from lesson 5.)' },
      { add: 'sizes', do: 'Save the four step sizes as a list called `sizes`.' },
      { add: 'off', do: 'In one line, make a list called `off`: `tea_at(60, 0.02)` minus `plain(s)`, for each size. Print it.' },
      { add: 'plt.figure#2', do: 'Start a new graph.' },
      { add: 'plt.scatter#3', do: 'Draw `sizes` against `off`, and name both axes.' },
      'Press Run. Could you lay a ruler along the dots? Where would it meet the corner?',
    ],
    hint: 'One round is `temp = temp - 0.02 * size * (temp - 20)`, and there are `round(60 / size)` of them.',
    lines: `${PLAIN}\n\n${DOTS2}`, program: file(IMPORTS, LIMIT, TEA_AT, TEA, MISSES, PLAIN, first, DOTS1, `${DOTS2}\n${SHOW}`),
    checks: [has('plain'), back('plain(10)', 'plain(10)'),
      { test: 'abs(plain(60) - 8) < 0.001', say: 'One single step of 60 minutes should end at 8 °C, as in lesson 5. Yours ends at {plain(60):g}.' },
      { test: 'abs(plain(10) - 35.7286) < 0.001', say: 'Six steps of 10 minutes should end at 35.73 °C. Yours end at {plain(10):g}. Is `return` level with `for`?' }, has('sizes'),
      { test: 'sizes == [10, 5, 2.5, 1.25]', say: 'The sizes should be 10, 5, 2.5 and 1.25. Yours are {sizes}.' }, has('off'),
      { test: 'not _close(off, [plain(s) - tea_at(60, 0.02) for s in sizes])', say: 'The sizes are right, but the other way round, please: the exact answer minus the one with steps.' },
      { test: '_close(off, [tea_at(60, 0.02) - plain(s) for s in sizes])', say: 'With steps of 10 minutes it should be {tea_at(60, 0.02):.2f} − {plain(10):.2f} = {tea_at(60, 0.02) - plain(10):.2f}. Yours is {off[0]:g}.' }, { test: 'str(off[0])[:5] in _output', say: 'The list is right. Print it too.' }, shown, graphs(3),
      { test: '_close(_dots(2), list(zip(sizes, off)))', say: 'The third graph should show `plt.scatter(sizes, off)`, after the second `plt.figure()`.' }, named(2, 'the step size in minutes', 'how far off it is, in °C')],
    because: '2.34, 1.13, 0.55, 0.27. Half the step, half the miss, as promised. And the dots lie nearly on a straight line that runs into the corner: *no step, no miss*. That\'s the limit, seen from the other side.' },

  { id: 'middle', look: 2, title: 'A cleverer step', teach: `
Use the value from the *middle* of the step. First half a step, only to look. Then the whole step, from the old start, with what you saw:

~~~python
def by_middle(w):
    have = 100
    for i in range(round(10 / w)):
        look = have + 0.05 * w / 2 * have
        have = have + 0.05 * w * look
    return have
short_middle = [bank(10, 0.05) - by_middle(w) for w in widths]
print(short_middle)

plt.scatter(widths, short_middle, color="red")
~~~

It prints 0.71, 0.13 and 0.03, in place of 8.6, 3.8 and 2.0. \`look\` is only used to see what's going on in the middle. The step itself starts from \`have\`.`,
    ask: 'Do that for the tea, and draw the new misses in red on the same graph as the old ones.',
    steps: [
      { add: 'middle', do: 'Write a function `middle(size)` in the shape of `plain`. In each round, first save as `half` where the tea is after *half* a step.' },
      { add: 'middle', do: 'Then take the whole step from `temp`, but with the gap that `half` has to the room. After the loop, give back `temp`.' },
      { add: 'off_middle', do: 'In one line, make a list called `off_middle` with its misses for the same `sizes`. Print it.' },
      { add: 'plt.scatter#4', do: 'Draw them on the third graph, in red.' },
      'Press Run. What happens to the red ones when the step is halved?',
    ],
    hint: 'Half a step is `0.02 * size / 2`. The second line of the round begins `temp = temp - …`, and ends with `(half - 20)`.',
    lines: `${MIDDLE}\n\n${RED}`, program: file(IMPORTS, LIMIT, TEA_AT, TEA, MISSES, PLAIN, MIDDLE, first, DOTS1, `${DOTS2}\n${RED}\n${SHOW}`),
    checks: [has('middle'), back('middle(10)', 'middle(10)'),
      { test: 'abs(middle(10) - plain(10)) > 0.001', say: 'It gives the same as `plain`. The whole step should use the gap of `half`: `(half - 20)`.' },
      { test: 'abs(middle(60) - (80 - 1.2 * 24)) < 0.001', say: 'Try one step of 60 minutes by hand. Half a step takes 0.6 × 60 = 36, so `half` is 44. The whole step takes 1.2 × (44 − 20) = 28.8 from 80, so 51.2. Yours says {middle(60):g}. Does the whole step start from `temp`, and not from `half`?' },
      { test: 'abs(middle(10) - 38.2404) < 0.001', say: 'With steps of 10 minutes it should end at 38.24 °C. Yours ends at {middle(10):g}.' }, has('off_middle'),
      { test: '_close(off_middle, [tea_at(60, 0.02) - middle(s) for s in sizes])', say: '`off_middle` should be the exact answer minus `middle(s)`, for each of the sizes. Its first value should be {tea_at(60, 0.02) - middle(10):.3f}.' }, { test: 'str(off_middle[0])[:5] in _output', say: 'The list is right. Print it too.' }, shown, graphs(3),
      { test: 'all(any(_near(d, [s, o]) for d in _dots(2)) for s, o in zip(sizes, off_middle))', say: 'The new misses aren\'t on the third graph yet: `plt.scatter(sizes, off_middle, color="red")`.' }],
    because: '−0.17, −0.04, −0.009, −0.002. Halve the step, and the miss is cut to a **quarter**. With six steps of 10 minutes, you\'re now closer than with 48 plain ones. When somebody tells you that a simulation needs a faster computer, ask first whether it needs a better step.' },
]

const EXACT = file(LIMIT, TEA_AT, TEA, MISSES, PLAIN, MIDDLE), third = `${DOTS2}\n${RED}`

export const MOMENT_CODE = [
  { id: 'speed', look: 'printed', title: 'Shorter and shorter', teach: `
How fast does the money grow, right at the start? Take what comes in during a short time, and divide by that time:

~~~python
def pace_of(t, short_time):
    return (bank(t + short_time, 0.05) - bank(t, 0.05)) / short_time
print(pace_of(0, 10))
print(pace_of(0, 1))
print(pace_of(0, 0.1))
~~~

It prints 6.49, 5.13 and 5.01 coins a year. It's heading for 5, which is 5% of 100. The brackets around the difference are needed. Without them, Python would divide only the second part.`,
    ask: 'How fast does the tea cool, right at the start? Look at 10 minutes, at 1 minute, and at 0.1.',
    steps: [
      { add: 'speed', do: 'Write a function `speed(t, little)`: the tea at `t + little`, minus the tea at `t`, divided by `little`. Use a rate of 0.02 for both.' },
      { add: 'speed', do: 'Below it, print the speed at the start, for a `little` of 10, then 1, then 0.1.' },
      'Press Run. Where is it heading?',
    ],
    hint: 'Later minus earlier, in brackets: `(tea_at(t + little, 0.02) - tea_at(t, 0.02))`.',
    lines: SPEED, program: file(IMPORTS, EXACT, SPEED, first, DOTS1, `${third}\n${SHOW}`),
    checks: [has('speed'), back('speed(0, 1)', 'speed(0, 1)'),
      { test: 'abs(speed(0, 1) - 1.188) > 0.001', say: 'The size is right, but the tea gets *colder*. It\'s later minus earlier, so it should be below 0.' },
      { test: 'abs(speed(0, 1) + 1.18808) < 0.001 and abs(speed(0, 10) + 1.08762) < 0.001', say: 'Over 1 minute it goes from 80 to 78.81, so the speed is −1.188. Yours says {speed(0, 1):g}. Are there brackets around the difference, and is it divided by `little`?' },
      { test: 'abs(speed(60, 1) - speed(0, 1)) > 0.1', say: 'Your speed is the same at every moment. Does it use `t`?' },
      { test: '_printed(speed(0, 10)) and _printed(speed(0, 0.1))', say: 'The function is right. Now print `speed(0, 10)`, `speed(0, 1)` and `speed(0, 0.1)`, each on its own line.' }],
    because: '−1.088, −1.188, −1.1988. It\'s heading for −1.2, and that is 0.02 × 60, with a minus because it cools. Both the drop and the time are nearly nothing. What you get when you divide them isn\'t.' },

  { id: 'rule', look: 3, title: 'Does the formula obey the rule?', teach: `
The bank's rule was: at every moment, it pays 5% of what you *have*. Is that true for the formula, at other moments than the start?

~~~python
when_asked = [0, 5, 10]
owned = [bank(t, 0.05) for t in when_asked]
paces = [pace_of(t, 0.001) for t in when_asked]
parts_paid = [p / o for o, p in zip(owned, paces)]
print(parts_paid)

plt.figure()
plt.scatter(owned, paces)
~~~

It prints 0.05 three times, or very nearly.`,
    ask: 'Our rule was: at every moment, the tea cools at 0.02 × its *gap*. Test it on the formula at 0, 20, 40, 60 and 80 minutes.',
    steps: [
      { add: 'moments', do: 'Save the five times as a list called `moments`.' },
      { add: 'gaps', do: 'Make a list called `gaps`: how far the tea is above the room, at each moment.' },
      { add: 'speeds', do: 'Make a list called `speeds`: the speed at each moment, with a `little` of 0.001.' },
      { add: 'shares', do: 'Make a list called `shares`: each speed, divided by its gap. Print it.' },
      { add: 'plt.figure#3', do: 'On a new graph, draw `gaps` against `speeds` as dots, and name both axes.' },
      'Press Run. One straight line, or not?',
    ],
    hint: 'The gap is `tea_at(t, 0.02) - 20`. For the shares, walk through `gaps` and `speeds` with `zip`.',
    lines: `${RULE}\n\n${DOTS3}`, program: file(IMPORTS, EXACT, SPEED, RULE, first, DOTS1, third, `${DOTS3}\n${SHOW}`),
    checks: [has('moments'), { test: 'moments == [0, 20, 40, 60, 80]', say: 'The moments should be 0, 20, 40, 60 and 80. Yours are {moments}.' }, has('gaps'),
      { test: 'not _close(gaps, [tea_at(t, 0.02) for t in moments])', say: 'Those are the temperatures. The gap is counted from the room, so take 20 away.' },
      { test: '_close(gaps, [tea_at(t, 0.02) - 20 for t in moments])', say: 'The first gap should be 60 and the second {tea_at(20, 0.02) - 20:.1f}. Yours begin with {gaps[:2]}.' }, has('speeds'),
      { test: '_close(speeds, [speed(t, 0.001) for t in moments])', say: '`speeds` should hold `speed(t, 0.001)` for each moment. The first should be −1.2, and yours is {speeds[0]:g}.' }, has('shares'),
      { test: 'len(shares) == 5 and all(abs(s + 0.02) < 0.0001 for s in shares)', say: 'Each share should be a speed divided by its gap, so about −0.02. Yours begin with {shares[0]:g}. The speed comes first.' }, { test: '"-0.0199" in _output or "-0.02" in _output', say: 'The list is right. Print `shares` too.' }, shown, graphs(4),
      { test: '_close(_dots(3), list(zip(gaps, speeds)))', say: 'The fourth graph should show `plt.scatter(gaps, speeds)`, after the third `plt.figure()`.' }, named(3, 'the gap in °C', 'the speed in °C a minute')],
    because: '−0.02, five times, and five dots on one line through 0. The formula obeys the rule at every moment you asked about. So the circle is closed: rule → steps → limit → formula → rule. **You\'ve solved your first differential equation**, and you\'ve checked the answer too.' },

  { id: 'touch', look: 1, title: 'If it kept its first speed', teach: `
Draw the direction in which a curve sets off. For the bank: at the start it grows by 5 coins a year. If that never changed, when would the 100 coins be doubled?

~~~python
doubled = 100 / pace_of(0, 0.001)
print(doubled, bank(doubled, 0.05))

plt.plot([0, doubled], [100, 200])
~~~

It prints 20 years. But the bank really has 271.8 coins by then: e times as many.`,
    ask: 'If the tea kept the speed it has at the very start, when would it reach the room? Draw that line on the graph of the tea.',
    steps: [
      { add: 'arrive', do: 'Work out how many minutes 60 degrees take at the first speed, `speed(0, 0.001)`. The tea has to go *down*, so it\'s −60 degrees. Save it as `arrive`.' },
      { add: 'arrive', do: 'Below it, print `arrive`, and what `tea_at` says for that moment, in one `print`.' },
      { add: 'plt.plot#2', do: 'On the **second** graph, draw a line from 80 °C at the start to 20 °C at `arrive`.' },
      { add: 'plt.axhline#2', do: 'Draw a level line for the room, at 20 °C.' },
      'Press Run. How does the straight line lie against the curve, right at the start?',
    ],
    hint: '`-60 / speed(0, 0.001)`. Two minus signs give a time above 0. The line needs `[0, arrive]` and `[80, 20]`.',
    lines: `${ARRIVE}\n\n${TOUCH}`, program: file(IMPORTS, EXACT, SPEED, RULE, ARRIVE, first, `${DOTS1}\n${TOUCH}`, third, `${DOTS3}\n${SHOW}`),
    checks: [has('arrive'), { test: 'arrive > 0', say: 'Your time is below 0. The speed is below 0, and the tea has to go −60 degrees: `-60 / speed(0, 0.001)`.' },
      { test: 'abs(arrive - 50) < 0.01', say: '60 degrees at 1.2 degrees a minute take 50 minutes. Yours is {arrive:g}.' }, { test: '_printed(tea_at(arrive, 0.02))', say: 'Print both on one line: `print(arrive, tea_at(arrive, 0.02))`.' }, shown, graphs(4), teaDots,
      { test: 'any(_close(line, [[0, 80], [arrive, 20]]) for line in _lines(1))', say: 'The straight line isn\'t on the second graph yet: `plt.plot([0, arrive], [80, 20])`.' }, level(1, '20', '20')],
    because: 'It meets the room at **50 minutes**: the time constant, 1 ÷ 0.02. The tea itself is still at 42.07 °C then, because 0.368 of its gap is left. And look at the start. For the first few minutes, you can\'t tell the line and the curve apart. That\'s what a derivative is: the straight line that a curve looks like, close up.' },
]

const MOMENT = file(EXACT, SPEED, RULE, ARRIVE), upToFourth = file(first, `${DOTS1}\n${TOUCH}`, third, DOTS3)

export const BIG_CODE = [
  { id: 'jumps', look: 4, title: 'Jumping over the room', teach: `
You stand in the shower, and it's 10 degrees too cold. Each time you turn the tap, you correct by \`turn\` times what's missing. The right temperature is 38 °C:

~~~python
def shower(turn):
    felt = [28]
    for i in range(6):
        felt.append(felt[-1] - turn * (felt[-1] - 38))
    return felt
print(shower(1.5))

plt.figure()
plt.plot(list(range(7)), shower(0.5), label="gently")
plt.plot(list(range(7)), shower(1.5), label="too much")
plt.axhline(38)
plt.legend()
~~~

With 1.5 it goes 28, 43, 35.5, 39.25 and so on. Too hot, too cold, too hot. But it calms down.`,
    ask: 'Let the tea take 8 steps, in steps of 20 minutes and in steps of 80, and draw both.',
    steps: [
      { add: 'jumps', do: 'Write a function `jumps(size)`. It begins with a list `line` that holds only 80, makes 8 plain steps of `size` minutes at a rate of 0.02, and gives back the list.' },
      { add: 'jumps', do: 'Below it, print `jumps(80)`.' },
      { add: 'plt.figure#4', do: 'Start a new graph.' },
      { add: 'plt.plot#3', do: 'Draw the numbers 0 to 8 against `jumps(20)`, with the label `"20 minutes"`.' },
      { add: 'plt.plot#4', do: 'Draw them against `jumps(80)`, with the label `"80 minutes"`.' },
      { add: 'plt.axhline#3', do: 'Draw the room as a level line, name both axes, and show the labels.' },
      'Press Run. What does the orange tea do that no tea can do?',
    ],
    hint: 'One round is `line.append(line[-1] - 0.02 * size * (line[-1] - 20))`. After 8 steps the list has 9 values, so use `list(range(9))`.',
    lines: `${JUMPS}\n\n${DOTS4}`, program: file(IMPORTS, MOMENT, JUMPS, upToFourth, `${DOTS4}\n${SHOW}`),
    checks: [has('jumps'), back('jumps(20)', 'jumps(20)'), { test: 'isinstance(jumps(20), list) and len(jumps(20)) == 9', say: 'After 8 steps the list should have 9 values: the start, and one for each step. Is `return line` level with `for`, and does the loop use `range(8)`?' },
      { test: 'abs(jumps(20)[1] - 56) < 0.001', say: 'A step of 20 minutes takes 0.4 of the gap: 24 degrees. So it goes from 80 to 56. Yours goes to {jumps(20)[1]:g}.' },
      { test: '_close(jumps(80), [20 + 60 * (-0.6) ** k for k in range(9)])', say: 'In steps of 80 minutes it should go 80, −16, 41.6. Yours goes {[round(v, 1) for v in jumps(80)[:3]]}.' }, { test: '"-16" in _output or "-15.99" in _output', say: 'The function is right. Now print `jumps(80)`.' }, shown, graphs(5),
      { test: 'all(any(_close(line, [[k, v] for k, v in enumerate(jumps(s))]) for line in _lines(4)) for s in (20, 80))', say: 'The fifth graph should show both, against `list(range(9))`: `jumps(20)` and `jumps(80)`.' }, level(4, '20', '20'), named(4, 'the number of steps', 'the tea in °C')],
    because: 'In steps of 20 minutes it slides down to the room. In steps of 80 it freezes to −16 °C, then warms up to 41.6, then falls to 7. No tea does that. Each step takes away 1.6 times the gap, so it lands on the other side. At least the swings get smaller.' },

  { id: 'explode', look: 5, title: 'And over the edge', teach: `
What's left after one correction decides everything:

~~~python
rest = [1 - turn for turn in [0.5, 1.5, 2.5]]
print(rest)
print(shower(2.5)[-1])
~~~

It prints 0.5, −0.5 and −1.5. The last one is *further* from 0 than 1 is, so each swing is bigger than the one before. After six turns of the tap the shower is at −75.9 °C.`,
    ask: 'Now steps of 110 minutes. First work out what one step leaves of the gap, for 20, 80 and 110 minutes. Then draw what happens.',
    steps: [
      { add: 'kept', do: 'In one line, make a list called `kept`: 1 minus 0.02 times the step size, for 20, 80 and 110. Print it.' },
      { add: 'kept', do: 'On the next line, print the last value of `jumps(110)`.' },
      { add: 'plt.figure#5', do: 'Start a new graph.' },
      { add: 'plt.plot#5', do: 'Draw the numbers 0 to 8 against `jumps(110)`, and name both axes.' },
      'Press Run. Would you have noticed, if somebody had only told you the last number?',
    ],
    hint: 'The list is `[1 - 0.02 * s for s in [20, 80, 110]]`. The last value of a list is `[-1]`.',
    lines: `${KEPT}\n\n${WILD}`, program: file(IMPORTS, MOMENT, JUMPS, KEPT, upToFourth, DOTS4, `${WILD}\n${SHOW}`),
    checks: [has('kept'), { test: '_close(kept, [0.6, -0.6, -1.2])', say: 'It should be 1 − 0.02 × 20 = 0.6, then −0.6 and −1.2. Yours is {[round(k, 2) for k in kept]}.' }, { test: '_printed(jumps(110)[-1])', say: 'Now print the last value too: `print(jumps(110)[-1])`.' }, shown, graphs(6),
      { test: 'any(_close(line, [[k, v] for k, v in enumerate(jumps(110))]) for line in _lines(5))', say: 'The sixth graph should show `jumps(110)` against `list(range(9))`, after the fifth `plt.figure()`.' }, named(5, 'the number of steps', 'the tea in °C')],
    because: 'After 8 steps the tea is at **278 °C**, and 7 steps in it was at −195. Same rule, same mug, same Python. Only the step is too big. −1.2 is further from 0 than 1, so every swing is 1.2 times the last, for ever.\n\nRemember this picture. One day a simulation will show you something wild, and you\'ll want to believe that you\'ve discovered something. Halve the step first.' },
]
