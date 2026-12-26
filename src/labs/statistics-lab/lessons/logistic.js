// Logistic regression, the last lesson of module 5: the lesson, its hand work, its maths steps and its
// drills (shapes as in regression.js, regressionTurns.js, describeWhys.js and drills/describe.js).
import { logistic } from '../bench/models.js'
import { total } from '../whyMaths.js'
import { int, pick, show } from './handwork.js'
import { NP } from './drills/make.js'

const M = 'Regression'
const R = String.raw
const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], CHIPPED = [0, 0, 0, 0, 1, 0, 1, 1, 1, 1]

export const logisticLesson = {
  id: 'stat-logistic', module: M, title: 'Logistic regression: predicting yes or no', minutes: 30, playground: 'logistic',
  course: 'Going further',
  why: { title: 'A line that promises a −13% chance', story: 'Will this drill chip? Will this seal leak? Will this customer come back? The answer is yes or no, and what you want is a chance. Fit an ordinary line to ones and zeros and it will soon predict a chance below 0% or above 100%. Logistic regression bends the line so that it cannot, and it is the first real classifier most people in machine learning meet.' },
  objective: 'Turn a chance into odds and log-odds and back, read a logistic regression\'s coefficients as odds ratios, and turn a predicted chance into a decision.',
  prose: [
    'Write the outcome as **1 for yes and 0 for no**. The average of such a column is the share of yeses (module 1\'s pass rate), so the quantity to predict is **p, the chance of a yes**.',
    'A straight line is wrong for p: a line goes on for ever, and p must stay between 0 and 1. So change what the line predicts. First turn the chance into **odds = p ÷ (1 − p)**. A chance of 0.8 is odds of 4: four yeses for every no. Odds run from 0 up, without a limit.',
    'Then take the logarithm. **Log-odds** run from minus to plus infinity, with 0 at p = 0.5. That is something a straight line can predict: **ln(p ÷ (1 − p)) = b₀ + b₁x**.',
    'To get a chance back, undo both steps: **p = 1 ÷ (1 + e^−(b₀ + b₁x))**. This S-shaped curve is the **logistic function** (or *sigmoid*). It is steep in the middle and flattens towards 0 and 1.',
    '**Reading a coefficient.** One more unit of x adds b₁ to the log-odds, so it **multiplies the odds by e^b₁**. That number is the **odds ratio**. 1 means no effect, 2 means the odds double, 0.5 means they halve. It is not "twice as likely": from p = 0.5, doubling the odds gives p = 0.67.',
    '**Where is the tipping point?** The chance is 50% where the log-odds are 0: at **x = −b₀ ÷ b₁**.',
    '**How it is fitted.** Not by least squares. The computer looks for the b₀ and b₁ that make the outcomes you saw **as likely as possible** (*maximum likelihood*). Each coefficient gets a z test and an interval, as in ordinary regression.',
    '**From a chance to a decision** you need a **cutoff**, and 0.5 is only a habit. If missing a bad seal is much worse than checking a good one, stop the line at a chance of 0.2.',
    '**Watch out for:** too few of the rarer outcome (aim for 10 or more per predictor), outcomes that a predictor separates perfectly (the slope runs off to infinity), and a curve that rises and then falls, which this model cannot follow.',
  ],
  history: 'Pierre Verhulst drew the S-curve in the 1830s to describe populations that run out of room, and called it *logistique*. Joseph Berkson proposed it for yes/no data in 1944 and coined the word **logit**. David Cox\'s work from 1958 made it a general regression method, and it has been a workhorse of medicine, credit scoring and machine learning ever since.',
  notation: [
    { tex: '\\text{odds} = \\frac{p}{1 - p}', say: 'Yeses for every no. p = 0.75 gives odds of 3.' },
    { tex: '\\ln\\!\\left(\\frac{p}{1 - p}\\right) = b_0 + b_1 x', say: 'The model: the log of the odds is a straight line in x. ln is the natural logarithm, `np.log`.' },
    { tex: 'p = \\frac{1}{1 + e^{-(b_0 + b_1 x)}}', say: 'The same model, turned round to give the chance. e is about 2.718, and e to a power is `np.exp`.' },
    { tex: 'e^{b_1}', say: 'The odds ratio: what one more unit of x multiplies the odds by.' },
    { tex: 'x_{50\\%} = -\\frac{b_0}{b_1}', say: 'Where the chance is exactly one half.' },
  ],
  procedure: ['Code the outcome as 1 and 0, and say which one is "yes".', 'Plot it against x: do the ones sit at one end?', 'Fit: `sm.Logit(y, sm.add_constant(x)).fit()`.', 'Read e^b as "the odds are multiplied by this", with its interval.', 'Work out chances for the values of x you care about.', 'Pick a cutoff from what each kind of mistake costs.'],
  byHand: {
    title: 'When does a drill bit chip?',
    work: `Ten drill bits, each used for 1 to 10 hours. Chipped (1) or not (0):

| hours | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| chipped | 0 | 0 | 0 | 0 | 1 | 0 | 1 | 1 | 1 | 1 |

An ordinary line through these gives −0.267 + 0.139 × hours: at 1 hour a chance of **−0.13**, at 10 hours **1.13**. Impossible.

Software fits the logistic model: **log-odds = −7.159 + 1.302 × hours**. (Finding those two numbers takes a computer. Using them does not.)

**The chance at 7 hours.**
- log-odds = −7.159 + 1.302 × 7 = **1.95**
- odds = e^1.95 = **7.05**, about 7 chipped for every 1 that is not
- p = 7.05 ÷ (1 + 7.05) = **0.876**

**The tipping point:** 7.159 ÷ 1.302 = **5.5 hours**.

**One more hour** multiplies the odds by e^1.302 = **3.68**. From 7 to 8 hours the odds go from 7.05 to 25.9, so p goes from 0.876 to 0.963. From 1 to 2 hours the odds are multiplied by the same 3.68, but p only goes from 0.003 to 0.010. **Same step in the odds, very different steps in the chance.**`,
    code: `import numpy as np
import statsmodels.api as sm

hours = np.arange(1, 11)
chipped = np.array([0, 0, 0, 0, 1, 0, 1, 1, 1, 1])
slope, start = np.polyfit(hours, chipped, 1)
print('a straight line says', round(start + slope * 1, 2), 'at 1 hour and', round(start + slope * 10, 2), 'at 10')

model = sm.Logit(chipped, sm.add_constant(hours)).fit(disp=0)
b0, b1 = model.params
z = b0 + b1 * 7                       # log-odds at 7 hours
odds = np.exp(z)
p = odds / (1 + odds)
tipping = -b0 / b1
print('b0', round(b0, 3), ' b1', round(b1, 3))
print('at 7 hours: log-odds', round(z, 2), ' odds', round(odds, 2), ' chance', round(p, 3))
print('50% at', round(tipping, 2), 'hours; one more hour multiplies the odds by', round(np.exp(b1), 2))`,
    expect: [
      { name: 'the line', expr: 'round(start + slope, 2) == -0.13 and round(start + slope * 10, 2) == 1.13', message: '' },
      { name: 'coefficients', expr: 'round(b0, 3) == -7.159 and round(b1, 3) == 1.302 and round(np.exp(b1), 2) == 3.68', message: '' },
      { name: 'the chance at 7 hours', expr: 'round(z, 2) == 1.95 and round(p, 3) == 0.876 and abs(tipping - 5.5) < 1e-4', message: '' },
      { name: 'other hours', expr: 'round(float(model.predict([[1, 8]])[0]), 3) == 0.963 and round(float(model.predict([[1, 1]])[0]), 3) == 0.003 and round(float(model.predict([[1, 2]])[0]), 3) == 0.010', message: '' },
    ],
    after: '`add_constant` puts a column of ones beside the hours, for b₀. `np.exp(z)` is e to the power z, which undoes the logarithm. `disp=0` keeps the fitting quiet.',
  },
  atWork: {
    title: 'How hot must the sealing bar be?',
    story: `A packing line seals bags with a hot bar. Sixteen trial bags, sealed at temperatures from 150 to 225 °C, are tested: does the seal hold (1) or not (0)? The outcomes are mixed in the middle: a bag held at 165 °C, and one failed at 200 °C.

The fit: b₁ = 0.081 per degree, p = 0.034. In steps that mean something: **10 °C more multiplies the odds of a good seal by 2.2** (95% interval 1.1 to 4.8).

| temperature | chance that it holds |
|---|---:|
| 182 °C | 50% |
| 200 °C | 81% |
| 209 °C | 90% |
| 225 °C | 97% |

If you need 90% good seals, run at **209 °C or more**. A plain "average temperature of good and bad bags" could never have told you that.

The interval is wide: 16 bags are few for a yes/no outcome. Before you change the setpoint, seal 30 more bags near 209 °C and count.`,
    code: `import numpy as np
import statsmodels.api as sm

temp = np.arange(150, 230, 5)
holds = np.array([0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1])
model = sm.Logit(holds, sm.add_constant(temp)).fit(disp=0)
b0, b1 = model.params
ratio10 = np.exp(10 * b1)
low, high = np.exp(10 * model.conf_int()[1])
print('p for the slope:', round(model.pvalues[1], 3))
print('10 degrees more: odds x', round(ratio10, 1), ' interval', round(low, 1), 'to', round(high, 1))

for t in (182, 200, 209, 225):
    print(t, 'C:', round(1 / (1 + np.exp(-(b0 + b1 * t))), 2))

wanted = 0.90
t90 = (np.log(wanted / (1 - wanted)) - b0) / b1
print('for 90% good seals:', round(t90), 'C')`,
    expect: [
      { name: 'slope', expr: 'round(b1, 3) == 0.081 and round(model.pvalues[1], 3) == 0.034', message: '' },
      { name: 'odds ratio', expr: '(round(ratio10, 1), round(low, 1), round(high, 1)) == (2.2, 1.1, 4.8)', message: '' },
      { name: 'chances', expr: '[round(float(1 / (1 + np.exp(-(b0 + b1 * t)))), 2) for t in (182, 200, 209, 225)] == [0.50, 0.81, 0.90, 0.97] and round(t90) == 209', message: '' },
    ],
  },
  ml: `This **is** a machine-learning classifier: scikit-learn's **LogisticRegression**. (By default it also shrinks the coefficients a little, so its numbers differ from statsmodels'.) A single neuron with a sigmoid is the same formula, and the last layer of a yes/no neural network is exactly this lesson. The fitting rule, "make what you saw as likely as possible", is the **log loss** or cross-entropy that such networks minimise. With more than two classes the sigmoid becomes a **softmax**.`,
  prediction: { question: 'At 10 hours a drill has a 90% chance of being chipped. Will five more hours raise that by much?', answer: 'It cannot: there are only 10 points left before 100%. The same five hours in the middle of the range could take the chance from 20% to 80%. A chance has a floor and a ceiling, so the effect of x cannot be a fixed number of points.' },
  demo: {
    code: `import numpy as np
import matplotlib.pyplot as plt
import statsmodels.api as sm

hours = np.arange(1, 11)
chipped = np.array([0, 0, 0, 0, 1, 0, 1, 1, 1, 1])
model = sm.Logit(chipped, sm.add_constant(hours)).fit(disp=0)
print(model.params)
print('odds ratio per hour:', round(np.exp(model.params[1]), 2))

grid = np.linspace(0, 12, 100)
chance = model.predict(sm.add_constant(grid))
plt.scatter(hours, chipped)
plt.plot(grid, chance)
plt.axhline(0.5, linestyle='--')
plt.xlabel('hours used')
plt.ylabel('chance of a chip')
plt.show()

flagged = model.predict() >= 0.5
print('right calls:', (flagged == chipped).sum(), 'of', len(chipped))`,
    explain: [
      { code: 'model = sm.Logit(chipped, sm.add_constant(hours)).fit(disp=0)', meaning: 'Logit, not OLS: the outcome is 0 or 1. `fit` searches step by step for the most likely coefficients, and `disp=0` stops it from reporting each step.' },
      { code: "print('odds ratio per hour:', round(np.exp(model.params[1]), 2))", meaning: '`params[1]` is the slope on the log-odds. e to that power is what an hour multiplies the odds by.' },
      { code: 'chance = model.predict(sm.add_constant(grid))', meaning: 'Predict gives **chances**, already between 0 and 1. New x values need the column of ones too.' },
      { code: 'flagged = model.predict() >= 0.5', meaning: 'With nothing in the brackets it predicts for the data it was fitted on. The cutoff of 0.5 is your decision and not part of the model.' },
    ],
  },
  tasks: [
    { id: 'logistic-line', title: 'Ask a straight line for a chance', predict: { q: 'What will the straight line say about a drill with 12 hours?', options: ['More than 100%', 'Exactly 100%', 'About 95%'], answer: 0, why: 'A line keeps climbing at the same rate for ever: −0.267 + 0.139 × 12 = 1.41.' },
      task: 'Switch on the **straight line**, and move "hours to ask about" until the line gives an **impossible** chance.', goal: s => s.showLine && (s.linePrediction < 0 || s.linePrediction > 1),
      done: 'The S-curve can never do that. In the middle the two nearly agree, and that is why a line can look fine until you use it at the ends.' },
    { id: 'logistic-cutoff', title: 'Miss nothing', predict: { q: 'You lower the cutoff so that fewer chipped drills slip through. What do you pay?', options: ['More good drills are thrown away', 'Nothing', 'The curve gets flatter'], answer: 0, why: 'A lower cutoff flags more of everything. The model has not changed, only your decision rule.' },
      task: 'With **one or more chipped drills below 6 hours** in the data, lower the cutoff until **no chipped drill is missed**.', goal: s => s.fits && s.early && s.missed === 0 && s.cutoff < 0.5,
      done: 'Every chipped drill is caught now, and the number of false alarms is the price. Which is worse depends on what a mistake costs, and the maths cannot decide that for you.' },
    { id: 'logistic-perfect', title: 'Too good to be fitted', predict: { q: 'Suppose no drill below 6 hours chipped and every one from 6 hours on did. How steep will the fitted curve be?', options: ['Infinitely steep: there is no answer', 'About as steep as now', 'Flat'], answer: 0, why: 'A steeper curve always fits such data a little better, so the search never ends.' },
      task: 'Click the dots until the chipped and the good drills are **perfectly separated**: all zeros on the left, all ones on the right.', goal: s => s.perfect,
      done: 'This is called **perfect separation**. Software gives an error, or enormous coefficients with enormous standard errors. It often means too little data, or a predictor that is really the answer in disguise.' },
  ],
  challenge: {
    prompt: 'For twelve parts, `speed` is the cutting speed and `cracked` says whether the part cracked (1) or not (0). Fit a logistic regression. Store the intercept in `b0` and the slope in `b1`, the chance of a crack at speed 45 in `p45` (work it out from b0 and b1), the speed where the chance is 50% in `x50`, and what 5 more units of speed multiply the odds by in `ratio5`.',
    starter: `import numpy as np
import statsmodels.api as sm

speed = np.array([20, 24, 27, 30, 33, 36, 40, 44, 48, 52, 55, 60])
cracked = np.array([0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1])
b0 = None
b1 = None
p45 = None
x50 = None
ratio5 = None`,
    solution: `import numpy as np
import statsmodels.api as sm

speed = np.array([20, 24, 27, 30, 33, 36, 40, 44, 48, 52, 55, 60])
cracked = np.array([0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1])
model = sm.Logit(cracked, sm.add_constant(speed)).fit(disp=0)
b0, b1 = model.params
z = b0 + b1 * 45
p45 = 1 / (1 + np.exp(-z))
x50 = -b0 / b1
ratio5 = np.exp(5 * b1)`,
    checks: [
      { name: 'the fit', expr: 'abs(b0 + 6.5688) < 0.001 and abs(b1 - 0.16973) < 0.0001', message: '`sm.Logit(cracked, sm.add_constant(speed)).fit(disp=0)`, then `.params` holds b0 and b1.' },
      { name: 'the chance at 45', expr: 'abs(p45 - 1 / (1 + np.exp(-(b0 + b1 * 45)))) < 1e-6', message: 'Log-odds first: z = b0 + b1 × 45. Then p = 1 ÷ (1 + e^−z).' },
      { name: 'tipping point and odds ratio', expr: 'abs(x50 + b0 / b1) < 1e-6 and abs(ratio5 - np.exp(5 * b1)) < 1e-6', message: 'x50 = −b0 ÷ b1. Five units add 5 × b1 to the log-odds, so the odds are multiplied by e^(5 b1).' },
    ],
    hints: ['Do not forget `sm.add_constant`: without it there is no b0.', '`np.exp(-z)` is e to the power −z.'],
    transfer: 'At speed 45 the chance of a crack is 74%, and 5 more units multiply the odds by 2.3. The slope\'s p-value is 0.060: suggestive, but twelve yes/no answers hold little information. Measuring **how large** each crack is would tell you more per part than yes or no.',
  },
  quiz: [
    { q: 'A chance of 0.75 is what in odds?', options: ['3', '0.75', '4'], answer: 0, why: '0.75 ÷ 0.25 = 3: three yeses for every no.' },
    { q: 'The odds ratio for one more year is 1.0. What does age do?', options: ['Nothing', 'It makes a yes certain', 'It doubles the odds'], answer: 0, why: 'Multiplying by 1 changes nothing. An odds ratio of 1 is a coefficient of 0.' },
    { q: 'The log-odds are 0. What is the chance?', options: ['0.5', '0', '1'], answer: 0, why: 'e⁰ = 1, so the odds are 1 to 1.' },
    { q: 'Missing a cracked part costs 100 times as much as checking a good one. What cutoff makes sense?', options: ['Well below 0.5', '0.5', 'Well above 0.5'], answer: 0, why: 'Flag a part even when a crack is not very likely: an unnecessary check is cheap.' },
  ],
}

const EXP = { '-2': 0.14, '-1': 0.37, 0: 1, 1: 2.72, 2: 7.39 }
export const logisticTurn = {
  title: 'From a line to a chance, by hand',
  intro: 'The model has been fitted for you. Turn its line into a chance, and then into a decision.',
  make(rng) {
    const b1 = pick(rng, [1, 2, 0.5]), tip = int(rng, 4, 9), z = pick(rng, [-2, -1, 1, 2]), cutoff = pick(rng, [0.5, 0.2])
    return { b1, b0: -b1 * tip, tip, z, x: tip + z / b1, cutoff }
  },
  show: d => `A model for the chance that a seal leaks after x days: **log-odds = ${show(d.b0)} + ${d.b1} × x**.\n\nYou inspect a seal when the chance is **${d.cutoff} or more**.\n\n| z | −2 | −1 | 0 | 1 | 2 |\n|---|---|---|---|---|---|\n| e to the power z | 0.14 | 0.37 | 1 | 2.72 | 7.39 |`,
  steps: d => {
    const odds = EXP[d.z], p = odds / (1 + odds)
    return [
      { ask: `The **log-odds** at x = ${d.x} days:`, answer: d.z, tol: 0.001, hint: `${show(d.b0)} + ${d.b1} × ${d.x}.` },
      { ask: 'The **odds** (use the table):', answer: odds, tol: 0.011, hint: `Look under ${show(d.z)}.` },
      { ask: 'The **chance**, odds ÷ (1 + odds), to two decimals:', answer: p, shown: show(p), tol: 0.011, hint: `${odds} ÷ ${show(1 + odds)}.` },
      { ask: 'Do you inspect this seal?', options: ['Yes', 'No'], correct: p >= d.cutoff ? 0 : 1, hint: `Is ${show(p)} at least ${d.cutoff}?` },
      { ask: 'After how many days is the chance exactly **50%**? (−b₀ ÷ b₁)', answer: d.tip, tol: 0.001, hint: `${show(-d.b0)} ÷ ${d.b1}. That is where the log-odds are 0.` },
      { ask: 'You wait until the log-odds have gone up by 1. What are the odds **multiplied** by?', answer: 2.72, tol: 0.011, hint: 'e to the power 1, from the table.' },
    ]
  },
  working: d => { const odds = EXP[d.z], p = odds / (1 + odds); return `Log-odds = ${show(d.b0)} + ${d.b1} × ${d.x} = **${show(d.z)}**. Odds = **${odds}**. Chance = ${odds} ÷ ${show(1 + odds)} = **${show(p)}**, ${p >= d.cutoff ? `at or above the cutoff of ${d.cutoff}: **inspect**` : `below the cutoff of ${d.cutoff}: **leave it**`}.\n\nThe tipping point is ${show(-d.b0)} ÷ ${d.b1} = **${d.tip} days**. Each extra 1 on the log-odds multiplies the odds by 2.72, wherever you start.` },
}

export const logisticWhy = {
  title: 'How to bend a line into a chance',
  goal: 'Why odds, why a logarithm, and why the fit is not least squares. Build it up from one number.',
  steps: [
    { say: 'Out of 10 parts, 8 crack. The chance is 0.8.',
      ask: { q: 'What are the odds: how many crack for each one that does not?', answer: 4, tol: 0.001, calc: () => 0.8 / 0.2, hint: '8 against 2.', why: R`$\frac{p}{1-p}$. It is the same information as the chance, written differently.` } },
    { say: 'A line needs room to climb. A chance stops at 1. Push a chance of 0.8 up to 0.99.',
      ask: { q: 'What are the odds at 0.99?', answer: 99, tol: 0.1, calc: () => 0.99 / 0.01, hint: '0.99 ÷ 0.01.', why: 'And at 0.999 they are 999. Odds have no ceiling: half of the problem is solved.' } },
    { say: 'The other half is the floor. Odds never go below 0, so an unlikely event has no room underneath. Slide the chance, and compare the three scales.', see: 'odds',
      ask: { q: 'Chances of 0.8 and 0.2 are mirror images. Which scale shows that?', options: ['Log-odds: +1.39 and −1.39', 'Odds: 4 and 0.25', 'Neither'], answer: 0, why: 'The log turns "4 times" and "a quarter" into the same distance either side of 0. Now there is no floor, no ceiling, and 50% sits in the middle at 0.' } },
    { say: 'So let a line predict the **log-odds**. To read off a chance, go back. At a point where the line is at 0:',
      ask: { q: 'What is the chance?', answer: 0.5, tol: 0.001, calc: () => 1 / (1 + Math.exp(-0)), hint: 'e⁰ = 1, so the odds are 1.', why: R`In one formula: $p = \frac{\text{odds}}{1 + \text{odds}} = \frac{1}{1 + e^{-z}}$. The S-curve was not chosen for its looks. It is what a straight line becomes when you undo the odds and the log.` } },
    { say: 'Each hour adds 1.302 to the log-odds of a chipped drill. Adding on the log scale is multiplying on the ordinary one.',
      ask: { q: 'What does one hour multiply the odds by?', answer: 3.68, tol: 0.01, calc: () => Math.exp(1.302), hint: 'e to the power 1.302.', why: R`$e^{a+b} = e^a \times e^b$. That is why results are reported as odds ratios: one number that holds everywhere on the curve.` } },
    { say: 'How are b₀ and b₁ found? Try a curve and ask how likely it makes what you saw. It gives three parts the crack chances 0.9, 0.8 and 0.3. The first two cracked and the third did not.',
      ask: { q: 'How likely is that whole result, if the curve is right?', answer: 0.504, tol: 0.001, calc: () => 0.9 * 0.8 * (1 - 0.3), hint: '0.9 × 0.8 × 0.7. The last one did **not** crack.', why: 'This is the **likelihood**. Another curve gives another number, and the best curve is the one with the largest. Multiplying many small chances is awkward for a computer, so it adds their logarithms.' } },
    { say: 'The cost of one prediction is minus the log of the chance you gave to what really happened. You said 0.99, and the part did not crack: you gave 0.01 to the truth.',
      ask: { q: 'What is −ln(0.01)?', answer: 4.61, tol: 0.01, calc: () => -Math.log(0.01), hint: 'The natural log of 0.01 is −4.605.', why: 'If you had been right, it would have cost −ln(0.99) = 0.01. Being sure **and** wrong is punished hard. This is the log loss of machine learning.' } },
    { say: 'Last, check a famous property. For the ten drills, add up the ten fitted chances.',
      ask: { q: 'What do they add up to?', answer: 5, tol: 0.01, calc: () => total(logistic(CHIPPED, [HOURS], ['hours']).fitted), hint: 'How many drills really chipped?', why: 'Exactly the number that chipped. A fitted logistic regression with an intercept always gets the total right, so its average chance is the real share. What it adds is **which** ones are at risk.' } },
  ],
  end: 'Chance → odds removes the ceiling, the log removes the floor, and then a straight line fits.',
}

const model = rng => { const b1 = pick(rng, [0.4, 0.6, 0.8, 1.1, 1.5]); return { b1, b0: -Math.round(b1 * int(rng, 30, 70)) / 10 } }
export const logisticDrills = [
  { title: 'There and back', given: rng => `${NP}\n\np = ${int(rng, 5, 95) / 100}`,
    ask: 'Store the odds of `p` in `odds` and the log-odds in `z`. Then turn `z` back into a chance, in `back`.', wants: ['odds', 'z', 'back'],
    start: 'odds = None\nz = None\nback = None', solution: 'odds = p / (1 - p)\nz = np.log(odds)\nback = 1 / (1 + np.exp(-z))', hint: '`np.log(odds)` gives the log-odds, and `1 / (1 + np.exp(-z))` undoes both steps.', why: '`back` equals `p`. The two scales hold the same information, and only one of them has room for a straight line.' },
  { title: 'A chance of 1.7?', fix: true, given: rng => { const m = model(rng); return `${NP}\n\nb0, b1 = ${m.b0}, ${m.b1}\nx = np.array([${[2, 4, 6, 8, 10].join(', ')}])` },
    ask: 'These "chances" are not between 0 and 1. Fix the last line.', wants: ['chance'],
    start: 'z = b0 + b1 * x\nchance = np.exp(z)', solution: 'z = b0 + b1 * x\nchance = 1 / (1 + np.exp(-z))', hint: '`np.exp(z)` is the odds. How do you get from odds to a chance?', why: 'Odds can be anything above 0. `odds / (1 + odds)` is the same as `1 / (1 + np.exp(-z))`.' },
  { title: 'Move the cutoff', given: rng => { const p = Array.from({ length: 10 }, () => int(rng, 3, 97) / 100); p[0] = 0.35; const bad = p.map(v => +(rng() < v)); bad[0] = 1; return `${NP}\n\nchance = np.array([${p.join(', ')}])\nbad = np.array([${bad.join(', ')}])\ncutoff = ${pick(rng, [0.2, 0.3, 0.4])}` },
    ask: 'Flag every part with a chance of `cutoff` or more. Store the number of bad parts that are **not** flagged in `missed`, and the number of good parts that **are** flagged in `false_alarms`.', wants: ['missed', 'false_alarms'],
    start: 'flagged = chance >= 0.5\nmissed = None\nfalse_alarms = None', solution: 'flagged = chance >= cutoff\nmissed = ((bad == 1) & ~flagged).sum()\nfalse_alarms = ((bad == 0) & flagged).sum()', hint: '`~flagged` means "not flagged", and `&` means "and". Put each comparison in its own brackets.', why: 'Lower the cutoff and `missed` falls while `false_alarms` rises. There is no free setting, only a price for each kind of mistake.' },
]
