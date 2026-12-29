// Machine learning, lesson 1: judge a model on rows it has never seen. Shapes as in ../logistic.js.
import { int, pick, show } from '../handwork.js'
import { NP, array, list } from '../drills/make.js'

const R = String.raw

export const holdoutLesson = {
  id: 'stat-holdout', module: 'Machine learning', title: 'Old data, new data: does it really predict?', minutes: 35, playground: 'holdout', course: 'Going further',
  why: { title: 'The model that knew everything, and nothing', story: 'A curve goes exactly through every point you have. Its error is 0. Then two new parts come in, and it misses them by 10 and by 36. It hadn\'t learned the machine. It had learned the list by heart. Machine learning begins with one rule that stops this: judge a model only on data it has not seen.' },
  objective: 'Keep some rows back, fit on the rest, compare the typical miss on old and new rows, and say whether a model beats a plain average.',
  prose: [
    'In module 5 you asked a regression: **does x matter, and how much?** You looked at slopes, intervals and p-values. Machine learning asks something else of the same model: **how far off will it be next time?** The tools are the ones you know. The question is new.',
    'So you need rows that play the part of "next time". **Keep some back** before you fit anything, often a quarter. The rows the model learns from are the **training set**, and the ones kept back are the **test set**. Which row goes where is decided **by chance**, for the reason you know from sampling: any other way may be biased.',
    'Fit on the training set. Then predict the test set and look at the misses (the residuals, from module 5). Two ways to sum them up: **MAE**, the average size of a miss, and **RMSE**, the root of the average squared miss. Both are in the units of y. RMSE is worked out like a standard deviation, and like it, it makes big misses count for more.',
    '**Two ways to go wrong.** A model that is too simple misses on old and new rows alike: it **underfits**. A model with too much freedom bends to every accident in the training rows. It looks wonderful there and bad on new rows: it **overfits**.',
    '**A number alone says little.** Is a typical miss of 4 km good? Compare it with a **baseline**: always predict the average of the training rows. If your model isn\'t clearly better than that, it has learned nothing useful.',
    '**The test set is for one look, at the end.** If you try ten models and keep the one that does best on it, you\'ve used it for choosing, and it isn\'t new any more. The next lesson shows how to choose without that.',
  ],
  history: 'Splitting data and predicting one half from the other goes back at least to the 1930s, when psychologists noticed that test scores predicted by a regression came out worse on a second group of people. They called it *shrinkage*. With computers, models got so much freedom that nobody could do without it, and Mervyn Stone gave the idea its theory in 1974.',
  notation: [
    { tex: '\\hat y_i', say: '"y-hat": what the model predicts for row i.' },
    { tex: '\\text{MAE} = \\frac{1}{n}\\sum |y_i - \\hat y_i|', say: 'The average size of a miss, without its sign.' },
    { tex: '\\text{RMSE} = \\sqrt{\\frac{1}{n}\\sum (y_i - \\hat y_i)^2}', say: 'Square each miss, take the average, take the root. Here n is the number of rows you judge on.' },
  ],
  procedure: ['Say what a prediction is for, and what a miss costs.', 'Keep a random quarter of the rows back.', 'Fit on the others only.', 'Work out the MAE or RMSE on the rows kept back.', 'Compare with the baseline: the average of the training rows.', 'Compare with the training error: a big gap means overfitting.'],
  byHand: {
    title: 'A line and a perfect curve meet two new points',
    work: `Four measurements to learn from, and two that came in later:

| | old | old | old | old | **new** | **new** |
|---|---|---|---|---|---|---|
| x | 1 | 2 | 3 | 4 | **5** | **6** |
| y | 3 | 5 | 4 | 6 | **7** | **7** |

**Model A, the least-squares line** (module 5): ŷ = 2.5 + 0.8x.

**Model B, a curve with x, x² and x³.** Four coefficients for four points, so it goes exactly through all of them.

| | misses on the old rows | RMSE old | predicts for 5 and 6 | misses on the new rows | RMSE new |
|---|---|---|---|---|---|
| line | −0.3, 0.9, −0.9, 0.3 | √0.45 = **0.67** | 6.5 and 7.3 | 0.5, −0.3 | √0.17 = **0.41** |
| curve | 0, 0, 0, 0 | **0** | 17 and 43 | −10, −36 | √698 = **26.4** |

On the old rows the curve wins. On the new ones it is 64 times worse. **Which model is better can't be seen on the rows it was fitted to.**`,
    code: `import numpy as np

old_x, old_y = np.array([1, 2, 3, 4]), np.array([3, 5, 4, 6])
new_x, new_y = np.array([5, 6]), np.array([7, 7])

line = np.polyfit(old_x, old_y, 1)        # slope and intercept
curve = np.polyfit(old_x, old_y, 3)       # x, x squared, x cubed and an intercept

line_old = np.sqrt(np.mean((old_y - np.polyval(line, old_x)) ** 2))
line_new = np.sqrt(np.mean((new_y - np.polyval(line, new_x)) ** 2))
curve_old = np.sqrt(np.mean((old_y - np.polyval(curve, old_x)) ** 2))
curve_new = np.sqrt(np.mean((new_y - np.polyval(curve, new_x)) ** 2))
print('line:  old', round(line_old, 2), ' new', round(line_new, 2))
print('curve: old', round(curve_old, 2), ' new', round(curve_new, 2))
print('the curve says', np.polyval(curve, new_x).round(1))`,
    expect: [
      { name: 'the line', expr: 'np.allclose(line, [0.8, 2.5]) and round(line_old, 2) == 0.67 and round(line_new, 2) == 0.41', message: '' },
      { name: 'the curve', expr: 'curve_old < 1e-6 and round(curve_new, 1) == 26.4 and np.allclose(np.polyval(curve, new_x), [17, 43]) and round(curve_new / line_new) == 64', message: '' },
    ],
    after: '`np.polyfit(x, y, 3)` is least squares with x, x² and x³ as predictors. `np.polyval` puts numbers into the fitted formula.',
  },
  atWork: {
    title: 'How long will this job take?',
    story: `A shop quotes milling jobs. Sixty finished jobs are on file, each with its number of holes, the area to be faced (cm²) and the minutes it took. Can a model quote the next one?

Fifteen jobs, picked by chance, are kept back. A regression on the other 45 says: 11 minutes to set up, about **1.03 minutes for each hole** and 0.09 for each cm².

| typical miss (MAE) | minutes |
|---|---:|
| on the 45 jobs it learned from | 2.4 |
| **on the 15 it had never seen** | **3.2** |
| always quoting the average job | 10.0 |

The number to give to the boss is **3.2 minutes**, not 2.4. The model is worth having, because the average alone is off by 10. And the worst miss was **8.4 minutes**: if a late job is expensive, plan for that and not for the typical one.

One warning. All 60 jobs came from the same shop and the same year. "New rows" kept back at random tell you about **more of the same**. For a new machine, you need jobs from the new machine.`,
    code: `import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(5)
holes = rng.integers(2, 40, 60)
area = rng.integers(20, 200, 60).round(-1)
minutes = (12 + 0.9 * holes + 0.11 * area + rng.normal(0, 4, 60)).round(1)
X = np.column_stack([holes, area])

X_train, X_test, y_train, y_test = train_test_split(X, minutes, test_size=15, random_state=1)
model = LinearRegression().fit(X_train, y_train)
guess = model.predict(X_test)
old_miss = mean_absolute_error(y_train, model.predict(X_train))
new_miss = mean_absolute_error(y_test, guess)
baseline = mean_absolute_error(y_test, np.full(15, y_train.mean()))
worst = np.abs(y_test - guess).max()
print('set-up', round(model.intercept_, 1), ' per hole and per cm2', model.coef_.round(2))
print('old rows', round(old_miss, 1), ' new rows', round(new_miss, 1), ' the average', round(baseline, 1))
print('worst miss', round(worst, 1))`,
    expect: [
      { name: 'the model', expr: 'round(model.intercept_) == 11 and list(model.coef_.round(2)) == [1.03, 0.09]', message: '' },
      { name: 'the misses', expr: '(round(old_miss, 1), round(new_miss, 1), round(baseline, 1), round(worst, 1)) == (2.4, 3.2, 10.0, 8.4)', message: '' },
    ],
  },
  ml: `This lesson is where machine learning starts. **scikit-learn**, its most used Python library, treats every model in the same way: make it, \`fit\` it on the training rows, \`predict\` the test rows. If you swap \`LinearRegression\` for a forest or a neural network, nothing else in the program changes. That's why the test set matters so much: it's the one judge that treats all of them alike, whether they have p-values or not.`,
  prediction: { question: 'You add a column of random numbers to a regression, which can\'t have anything to do with y. What happens to the error on the training rows? And on new rows?', answer: 'On the training rows it goes **down** a little, always: least squares finds some use even for noise. On new rows it goes up a little on average. It is the same effect that made R² climb with every predictor in module 5, and that adjusted R² charges for.' },
  demo: {
    code: `import pandas as pd
import matplotlib.pyplot as plt
from sklearn.linear_model import LinearRegression
from sklearn.metrics import root_mean_squared_error
from sklearn.model_selection import train_test_split

df = pd.read_csv('ebikes.csv')
X = df[['battery_wh', 'motor_w']]
y = df['range_km']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0)
print(len(X_train), 'bikes to learn from,', len(X_test), 'kept back')

model = LinearRegression().fit(X_train, y_train)
guess = model.predict(X_test)
print('miss on the old bikes:', round(root_mean_squared_error(y_train, model.predict(X_train)), 1), 'km')
print('miss on the new bikes:', round(root_mean_squared_error(y_test, guess), 1), 'km')
print('always the average:', round(root_mean_squared_error(y_test, [y_train.mean()] * len(y_test)), 1), 'km')

plt.scatter(y_test, guess)
plt.plot([25, 75], [25, 75], linestyle='--')
plt.xlabel('real range (km)')
plt.ylabel('predicted range (km)')
plt.show()`,
    explain: [
      { code: 'X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0)', meaning: 'Shuffles the rows and keeps a quarter back. It gives four things, in this order: the predictors for learning and for testing, then the answers for both. `random_state` is the seed, so you get the same split every time.' },
      { code: 'model = LinearRegression().fit(X_train, y_train)', meaning: 'Least squares, exactly as in module 5. scikit-learn adds the intercept by itself. **Only the training rows go in.**' },
      { code: "print('always the average:', round(root_mean_squared_error(y_test, [y_train.mean()] * len(y_test)), 1), 'km')", meaning: 'The baseline: the same prediction for each new bike. The average comes from the training rows, because at this point you aren\'t supposed to know the others.' },
      { code: "plt.plot([25, 75], [25, 75], linestyle='--')", meaning: 'The line where the prediction equals the truth. Points above it were predicted too high.' },
    ],
  },
  tasks: [
    { id: 'holdout-overfit', title: 'Learn it by heart', predict: { q: 'You let the curve bend more and more. What happens to the miss on the **old** tools?', options: ['It only ever goes down', 'It goes down, then up', 'It stays the same'], answer: 0, why: 'A curve with x³ can do everything that one with x² can, and more. So on the rows it is fitted to, it is never worse.' },
      task: 'Raise the power until the miss on the new tools is **more than twice** the miss on the old ones.', goal: s => s.test > 2 * s.train,
      done: 'The filled dots are hit beautifully, and the hollow ones are missed. The curve has fitted the luck of the old tools, and new tools have other luck.' },
    { id: 'holdout-sweet', title: 'Just enough', predict: { q: 'Which power will do best on the new tools?', options: ['One in the middle', 'The highest', 'The lowest'], answer: 0, why: 'Too stiff misses the shape, and too loose follows the accidents. The best is in between, and only the new tools can show you where.' },
      task: 'Find the power with the **smallest miss on the new tools** for the deal you have.', goal: s => s.degree === s.best && s.degree > 1,
      done: 'You chose by looking at the test set. For learning, that\'s fine. In real work this number is now a little too good to be true, since you picked the winner with it.' },
    { id: 'holdout-luck', title: 'Another deal, another winner', predict: { q: 'You keep back eight **other** tools. Will the same power win again?', options: ['Not always: eight tools are few, so luck has a say', 'Yes, the true shape hasn\'t changed', 'No, it is different each time'], answer: 0, why: 'The miss on eight tools is a statistic from a small sample. Like every one of those, it varies from sample to sample.' },
      task: 'Deal the tools again until **another power than 3** does best on the new ones.', goal: s => s.best !== 3,
      done: 'The tools and their true shape are the same as before. One split is one sample. The next lesson lets every row be "new" once and takes the average, and that is much steadier.' },
  ],
  challenge: {
    prompt: 'Predict `price_usd` of the e-bikes from `motor_w`, `battery_wh` and `weight_kg`. Keep back a quarter with `random_state=3`. Store the RMSE on the training rows in `old_miss`, on the test rows in `new_miss`, and the RMSE on the test rows when you always say the training average in `baseline`.',
    starter: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import root_mean_squared_error
from sklearn.model_selection import train_test_split

df = pd.read_csv('ebikes.csv')
X = df[['motor_w', 'battery_wh', 'weight_kg']]
y = df['price_usd']
old_miss = None
new_miss = None
baseline = None`,
    solution: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import root_mean_squared_error
from sklearn.model_selection import train_test_split

df = pd.read_csv('ebikes.csv')
X = df[['motor_w', 'battery_wh', 'weight_kg']]
y = df['price_usd']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=3)
model = LinearRegression().fit(X_train, y_train)
old_miss = root_mean_squared_error(y_train, model.predict(X_train))
new_miss = root_mean_squared_error(y_test, model.predict(X_test))
baseline = root_mean_squared_error(y_test, [y_train.mean()] * len(y_test))`,
    checks: [
      { name: 'the miss on the old rows', expr: 'abs(old_miss - 240.189) < 0.01', message: 'Fit on `X_train` and `y_train` only. Then compare `y_train` with `model.predict(X_train)`.' },
      { name: 'the miss on the new rows', expr: 'abs(new_miss - 238.778) < 0.01', message: 'The same model, not fitted again: compare `y_test` with `model.predict(X_test)`.' },
      { name: 'the baseline', expr: 'abs(baseline - 597.137) < 0.01', message: 'One number for every test row: `y_train.mean()`. Not the mean of `y_test`, because you wouldn\'t know that.' },
    ],
    hints: ['`train_test_split(X, y, test_size=0.25, random_state=3)` gives four things. Mind their order.', '`[y_train.mean()] * len(y_test)` is a list with the same number as often as you need it.'],
    transfer: 'The typical miss is about 240 dollars on old and new bikes alike, against 597 for the plain average. So the model has learned something real, and it isn\'t fooling itself. Don\'t read much into the new rows being a hair better than the old ones: eight bikes are few, and another seed would turn it round.',
  },
  quiz: [
    { q: 'A model misses by 1 on the training rows and by 9 on the test rows. What is wrong?', options: ['It overfits', 'It underfits', 'Nothing, test rows are always harder'], answer: 0, why: 'A small gap is normal. A gap like this means it learned the accidents of the training rows.' },
    { q: 'It misses by 9 on both. The baseline misses by 10. What now?', options: ['It underfits: it needs better predictors or more freedom', 'It overfits', 'It is finished, since both are the same'], answer: 0, why: 'Equal errors only mean that it isn\'t fooling itself. It is hardly better than the average.' },
    { q: 'Why are the test rows picked by chance and not taken from the end of the file?', options: ['The end of the file may differ: last month, another machine, the biggest parts', 'It is faster', 'So that the test error comes out smaller'], answer: 0, why: 'The same reason as for any sample. (If you\'ll predict the **future**, though, keep back the latest rows: that is what your model will face.)' },
    { q: 'You try 20 models and report the best test error. What is wrong with that number?', options: ['It is probably too good: the winner was also lucky', 'Nothing', 'It is probably too bad'], answer: 0, why: 'The best of 20 has skill and luck. It is the problem of many tests from module 6 again.' },
  ],
}

export const holdoutTurn = {
  title: 'Judge a model on two new parts',
  intro: 'A line was fitted to old parts. Two new parts come in. Work out its typical miss, and see whether it beats a plain average.',
  make(rng) {
    const [a, b, rmse] = pick(rng, [[1, 7, 5], [7, 1, 5], [2, 14, 10], [14, 2, 10]]), slope = int(rng, 2, 5), start = int(rng, 10, 30), x1 = int(rng, 4, 8), x2 = x1 + int(rng, 8, 12)
    const p1 = start + slope * x1, p2 = start + slope * x2, y1 = p1 + a, y2 = p2 - b, average = Math.round((y1 + y2) / 2)
    return { a, b, rmse, slope, start, x1, x2, p1, p2, y1, y2, average }
  },
  show: d => `The line from the old parts: **ŷ = ${d.start} + ${d.slope}x**. The old parts had an average y of **${d.average}**.\n\n| new part | x | y |\n|---|---|---|\n| 1 | ${d.x1} | ${d.y1} |\n| 2 | ${d.x2} | ${d.y2} |`,
  steps: d => [
    { ask: 'What does the line predict for part 1?', answer: d.p1, tol: 0.001, hint: `${d.start} + ${d.slope} × ${d.x1}.` },
    { ask: 'The miss on part 1, y − ŷ:', answer: d.a, tol: 0.001, hint: `${d.y1} − ${d.p1}.` },
    { ask: 'The miss on part 2 (mind the sign):', answer: -d.b, tol: 0.001, hint: `The line says ${d.p2} for part 2. ${d.y2} − ${d.p2}.` },
    { ask: 'The **MAE**, the average size of a miss:', answer: (d.a + d.b) / 2, tol: 0.001, hint: `Drop the signs: (${d.a} + ${d.b}) ÷ 2.` },
    { ask: 'The **RMSE**: square both, average, take the root.', answer: d.rmse, tol: 0.001, hint: `(${d.a ** 2} + ${d.b ** 2}) ÷ 2 = ${d.rmse ** 2}. What is its root?` },
    { ask: `If you always say ${d.average}, the average miss on these two is about ${show((Math.abs(d.y1 - d.average) + Math.abs(d.y2 - d.average)) / 2, 1)}. Is the line better?`, options: ['Yes', 'No'], correct: (Math.abs(d.y1 - d.average) + Math.abs(d.y2 - d.average)) / 2 > (d.a + d.b) / 2 ? 0 : 1, hint: 'Compare it with the MAE of the line.' },
  ],
  working: d => `Predictions: ${d.p1} and ${d.p2}. Misses: ${d.y1} − ${d.p1} = **${d.a}** and ${d.y2} − ${d.p2} = **−${d.b}**.\n\nMAE = (${d.a} + ${d.b}) ÷ 2 = **${(d.a + d.b) / 2}**. RMSE = √((${d.a ** 2} + ${d.b ** 2}) ÷ 2) = √${d.rmse ** 2} = **${d.rmse}**.\n\nThe RMSE is larger than the MAE, because squaring lets the big miss count for more. If all misses had the same size, the two would be equal.`,
}

export const holdoutWhy = {
  title: 'Why old rows always flatter a model',
  goal: 'It isn\'t bad luck that a model looks better on its own training rows. It must. Work out by how much, with the simplest model there is: a single average.',
  steps: [
    { say: 'Two old parts measure 10 and 14. The model is their average, 12.',
      ask: { q: 'What do the squared misses on these two add up to?', answer: 8, tol: 0.001, calc: () => (10 - 12) ** 2 + (14 - 12) ** 2, hint: '(−2)² + 2².', why: 'No other number gives a smaller sum. That\'s what makes the average the best fit, as you saw in module 1.' } },
    { say: 'Suppose the machine\'s true mean is 13. Judge the same two parts by the truth.',
      ask: { q: 'What do the squared misses from 13 add up to?', answer: 10, tol: 0.001, calc: () => (10 - 13) ** 2 + (14 - 13) ** 2, hint: '(−3)² + 1².', why: 'More than 8. **On its own rows, the fitted model beats even the truth.** It always does, whatever the numbers are, because it was moved to where the misses are smallest.' } },
    { say: R`You know by how much, on average. In module 1 the sum of squares around x̄ was too small, and dividing by $n - 1$ made up for it. So the average squared miss on the old rows is about $\sigma^2 \times \frac{n-1}{n}$. Say the luck has a variance of σ² = 4, and there are n = 20 rows.`,
      ask: { q: 'What average squared miss do you expect on the **old** rows?', answer: 3.8, tol: 0.001, calc: () => 4 * 19 / 20, hint: '4 × 19 ÷ 20.', why: 'Less than 4. The model has soaked up a twentieth of the luck.' } },
    { say: R`Now a **new** row. Its miss has two causes. It has its own luck, with a variance of σ². And your average isn't exactly right: its variance is σ² ÷ n (module 3). They have nothing to do with each other, so they add up.`,
      ask: { q: 'What average squared miss do you expect on **new** rows, with σ² = 4 and n = 20?', answer: 4.2, tol: 0.001, calc: () => 4 + 4 / 20, hint: '4 + 4 ÷ 20.', why: '3.8 on the old rows, and 4.2 on new ones. As much as the old rows look too good, the new ones come out worse.' } },
    { say: 'An average has one coefficient. Each further one soaks up a bit more luck. With k of them it is about σ² × (n − k) ÷ n on old rows, and about σ² × (n + k) ÷ n on new ones. Slide k.', see: 'optimism',
      ask: { q: 'With k = 10 coefficients and n = 20 rows, what do you expect on **new** rows?', answer: 6, tol: 0.001, calc: () => 4 * 30 / 20, hint: '4 × (20 + 10) ÷ 20.', why: 'On the old rows it is 4 × 10 ÷ 20 = 2. The model looks three times as good as it is. (The rule for new rows is for new parts with about the same x values. Outside them it gets worse, as the curve in the example showed.)' } },
    { say: 'And with as many coefficients as rows?',
      ask: { q: 'With k = 20 and n = 20, what is the average squared miss on the **old** rows?', answer: 0, tol: 0.001, calc: () => 4 * 0 / 20, hint: '4 × (20 − 20) ÷ 20.', why: 'A perfect fit, whatever the data is. A training error of 0 tells you nothing about the world. It tells you that the model had room for everything.' } },
    { say: 'Now you see the cure, too. Keep the 10 coefficients, and collect 200 rows.',
      ask: { q: 'What do you expect on **new** rows now?', answer: 4.2, tol: 0.001, calc: () => 4 * 210 / 200, hint: '4 × (200 + 10) ÷ 200.', why: 'Nearly down to the luck itself, 4, and no model gets below that. What counts is **coefficients per row**. That\'s why big models need big data.' } },
  ],
  end: 'A model is moved to where its own rows look best, so they flatter it, and more so with each coefficient. Only rows that had no say in the fitting are honest.',
}

const rows = (rng, n) => { const x = list(rng, n, 1, 30, true), a = int(rng, 5, 20), b = pick(rng, [1.5, 2, 2.5, 3]); return `${NP}\n\n${array('x', x)}\n${array('y', x.map(v => Math.round((a + b * v + (rng() - 0.5) * 12) * 10) / 10))}` }
export const holdoutDrills = [
  { title: 'The typical miss', given: rng => { const y = list(rng, 6, 20, 60); return `${NP}\n\n${array('actual', y)}\n${array('predicted', y.map((v, i) => v + (i ? int(rng, -6, 6) : 5)))}` },
    ask: 'Store the average size of a miss in `mae`, and the root of the average squared miss in `rmse`.', wants: ['mae', 'rmse'],
    start: 'miss = actual - predicted\nmae = miss.mean()\nrmse = None', solution: 'miss = actual - predicted\nmae = np.abs(miss).mean()\nrmse = np.sqrt((miss ** 2).mean())', hint: '`np.abs(miss)` drops the signs. Without it, misses above and below cancel out.', why: 'The RMSE is never smaller than the MAE. The further apart the two are, the more a few big misses matter.' },
  { title: 'It has seen the answers', fix: true, given: rng => rows(rng, 12),
    ask: 'The first 9 rows are for learning and the last 3 for testing. But this model was fitted to **all** the rows, so its test is worthless. Fix it. `test_miss` is the RMSE on the last three.', wants: ['test_miss'],
    start: 'line = np.polyfit(x, y, 1)\nguess = np.polyval(line, x[9:])\ntest_miss = np.sqrt(np.mean((y[9:] - guess) ** 2))', solution: 'line = np.polyfit(x[:9], y[:9], 1)\nguess = np.polyval(line, x[9:])\ntest_miss = np.sqrt(np.mean((y[9:] - guess) ** 2))', hint: '`x[:9]` are the first nine rows. Which rows may `polyfit` see?', why: 'In a long program this mistake is easy to make and hard to see, because everything runs and the result even looks better.' },
  { title: 'Better than the average?', given: rng => rows(rng, 12),
    ask: 'Learn from the first 9 rows and test on the last 3. Store the MAE of a fitted line in `model_miss`, the MAE of always saying the **training** average in `baseline`, and in `worth_it` whether the model\'s is smaller.', wants: ['model_miss', 'baseline', 'worth_it'],
    start: 'line = np.polyfit(x[:9], y[:9], 1)\nmodel_miss = None\nbaseline = None\nworth_it = None', solution: 'line = np.polyfit(x[:9], y[:9], 1)\nmodel_miss = np.abs(y[9:] - np.polyval(line, x[9:])).mean()\nbaseline = np.abs(y[9:] - y[:9].mean()).mean()\nworth_it = model_miss < baseline', hint: 'The baseline predicts the same number for each of the three: `y[:9].mean()`.', why: 'With only three test rows luck decides a lot, and now and then even the average wins. That is a reason to test on more.' },
]
