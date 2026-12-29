// Machine learning, lesson 2: every row is "new" once, and how a leak fools the test.
import { int, pick, show } from '../handwork.js'
import { NP, array, list } from '../drills/make.js'

const R = String.raw
export const crossvalLesson = {
  id: 'stat-crossval', module: 'Machine learning', title: 'Cross-validation: every row gets its turn', minutes: 35, playground: 'crossval', course: 'Going further',
  why: { title: 'Two people, one data set, two winners', story: 'You and a colleague compare the same two models. You kept back one quarter of the rows, and your colleague another. You say A is better, and your colleague says B. Neither of you made a mistake. One small test set is one small sample. The way out: let every row be in the test set once, and take the average.' },
  objective: 'Run k-fold cross-validation, use it to choose between models, and keep every step that learns from data inside the folds.',
  prose: [
    'In the last lesson, dealing the tools again changed the winner. The miss on 8 tools is a **statistic of a small sample**, so it varies from deal to deal. And 8 of your 24 rows were never used for learning.',
    '**k-fold cross-validation** solves both. Deal the rows into k piles (**folds**), often 5 or 10. Then go k rounds. In each round one pile is kept back, the model learns from all the others, and is judged on the pile it hasn\'t seen. At the end, every row has been new exactly once. **The average of the k misses** is your estimate.',
    'Note that it fits the model k times and throws all of them away. Cross-validation judges a **way of making** a model. Once you\'ve chosen, fit it one last time on **all** rows, and use that one.',
    '**To choose** between models, run each through the same folds and take the smallest average. If two are close (compare the difference with how much the folds vary), take the simpler one.',
    '**The leak.** Everything that learns from data belongs **inside** the rounds. Not only the model: also choosing columns, filling in missing values with an average, and turning values into z-scores. If you choose the best 5 of 500 columns on all the rows first, the rows kept back have already helped you choose. They aren\'t new any more, and the test lies.',
    'In scikit-learn a **pipeline** guards you against this. It ties the steps together into one model, so that each round does all of them from the start, on its own training rows.',
    '**When rows belong together** (five readings of the same part, or days in a row), a random deal puts near-copies on both sides, and that is a leak as well. Keep whole parts together (`GroupKFold`), or test on later days only (`TimeSeriesSplit`).',
  ],
  history: 'Seymour Geisser and Mervyn Stone worked out cross-validation independently in the 1970s. The leak has a longer list of victims. In 2002, Christophe Ambroise and Geoffrey McLachlan looked again at well-known studies that claimed to tell cancers apart by a few of thousands of genes. The genes had been chosen before the split. Done properly, the errors were much larger.',
  notation: [
    { tex: 'k', say: 'The number of folds, and of rounds. (Not the k of regression, which counts predictors.)' },
    { tex: 'CV = \\frac{1}{k}\\sum_{j=1}^{k} \\text{RMSE}_j', say: 'The average of the misses of all the rounds. RMSEⱼ is the typical miss on fold j, by a model that never saw fold j.' },
  ],
  procedure: ['Choose k: 5 or 10, or fewer if fitting is slow.', 'Put every step that learns from data into one pipeline.', 'Shuffle, unless the rows have an order that matters.', 'Run every candidate through the same folds.', 'Compare averages, and look at how much the folds vary.', 'Fit the winner on all rows.'],
  byHand: {
    title: 'Three rounds with the simplest model',
    work: `Six cycle times (seconds): **4, 6, 5, 9, 10, 8**. The model is as simple as can be: "always say the average of what you learned from". Take three folds with two values each.

| round | kept back | learns from | says | misses | MAE |
|---|---|---|---|---|---|
| 1 | 4, 6 | 5, 9, 10, 8 | 32 ÷ 4 = **8** | 4, 2 | **3** |
| 2 | 5, 9 | 4, 6, 10, 8 | 28 ÷ 4 = **7** | 2, 2 | **2** |
| 3 | 10, 8 | 4, 6, 5, 9 | 24 ÷ 4 = **6** | 4, 2 | **3** |

Cross-validated MAE = (3 + 2 + 3) ÷ 3 = **2.67 seconds**.

And without keeping anything back? The average of all six is 7, and the misses are 3, 1, 2, 2, 3, 1: an MAE of **2**. Too good, for the reason you worked out in the last lesson.`,
    code: `import numpy as np

times = np.array([4, 6, 5, 9, 10, 8])
folds = [[0, 1], [2, 3], [4, 5]]         # which rows are kept back in each round

misses = []
for kept_back in folds:
    learn = np.delete(times, kept_back)  # all the others
    says = learn.mean()
    misses.append(np.abs(times[kept_back] - says).mean())
print('each round:', misses)
print('cross-validated:', round(np.mean(misses), 2))
print('on its own rows:', np.abs(times - times.mean()).mean())`,
    expect: [
      { name: 'the rounds', expr: '[float(m) for m in misses] == [3.0, 2.0, 3.0] and round(float(np.mean(misses)), 2) == 2.67', message: '' },
      { name: 'on its own rows', expr: 'np.abs(times - times.mean()).mean() == 2', message: '' },
    ],
    after: '`np.delete(times, [0, 1])` gives a copy without places 0 and 1. The original stays as it is.',
  },
  atWork: {
    title: 'The 500 sensors that knew nothing',
    story: `A plant records 500 sensor readings for each of 40 batches, and wants to know which ones predict the quality. An analyst takes the five that go best with the quality, fits a regression, and cross-validates it: **R² = 0.35**. With only 40 batches! The report is nearly written.

Then somebody repeats it with everything inside a pipeline, so that the five sensors are chosen again in every round, without the batches kept back: **R² = −0.90**. Worse than always saying the average.

Who is right? In this case we know, because we made the data: **all 500 columns and the quality are random numbers.** There's nothing to find.

Why did it look so good? Each useless sensor has a 5% chance of looking "significant" (module 3). With 500 of them that's about 25, and here it is exactly **25**. The best five were picked with the help of all 40 batches, so also of those that were "kept back" afterwards.

An R² below 0 isn't an error. It means that on new rows the model misses by more than the plain average does.`,
    code: `import numpy as np
from sklearn.feature_selection import SelectKBest, f_regression
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, cross_val_score
from sklearn.pipeline import make_pipeline

rng = np.random.default_rng(1)
sensors = rng.normal(size=(40, 500))     # nothing but noise
quality = rng.normal(size=40)            # and so is this
folds = KFold(5, shuffle=True, random_state=0)

# wrong: the five are chosen with all 40 batches, before the split
five = SelectKBest(f_regression, k=5).fit_transform(sensors, quality)
leaky = cross_val_score(LinearRegression(), five, quality, cv=folds).mean()

# right: each round chooses its own five
model = make_pipeline(SelectKBest(f_regression, k=5), LinearRegression())
honest = cross_val_score(model, sensors, quality, cv=folds).mean()

p_values = f_regression(sensors, quality)[1]
print('chosen before the split: R2 =', round(leaky, 2))
print('chosen in every round:   R2 =', round(honest, 2))
print('sensors with p < 0.05:', (p_values < 0.05).sum())`,
    expect: [
      { name: 'the two scores', expr: 'round(leaky, 2) == 0.35 and round(honest, 2) == -0.90', message: '' },
      { name: 'false alarms', expr: '(p_values < 0.05).sum() == 25', message: '' },
    ],
  },
  ml: `Every serious model is chosen in this way. How deep should a tree be, how strong a penalty, which columns? Such settings are called **hyperparameters**, and \`GridSearchCV\` simply runs a cross-validation for each combination. On competition sites such as Kaggle, the people at the top say "trust your CV", because the public ranking is only one test set and rewards luck. And leaks are the most common reason why a model that shone in the lab fails in use.`,
  prediction: { question: 'You turn all columns into z-scores with the mean and standard deviation of **all** rows, and then you cross-validate. Is that a leak?', answer: 'Yes. The mean and the standard deviation were worked out with the rows kept back. Here the harm is mostly small, because two numbers from many rows give little away. But the rule is easier to follow without exceptions: whatever is worked out from data goes into the pipeline.' },
  demo: {
    code: `import pandas as pd
import matplotlib.pyplot as plt
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, cross_val_score

df = pd.read_csv('ebikes.csv')
y = df['range_km']
folds = KFold(5, shuffle=True, random_state=1)

candidates = {
    'battery': ['battery_wh'],
    '+ motor': ['battery_wh', 'motor_w'],
    '+ weight': ['battery_wh', 'motor_w', 'weight_kg'],
    '+ gears, price': ['battery_wh', 'motor_w', 'weight_kg', 'gears', 'price_usd'],
}
averages = []
for name, columns in candidates.items():
    misses = -cross_val_score(LinearRegression(), df[columns], y, cv=folds, scoring='neg_root_mean_squared_error')
    averages.append(misses.mean())
    print(name, misses.round(1), ' average', round(misses.mean(), 2))

plt.bar(list(candidates), averages)
plt.ylabel('typical miss on new bikes (km)')
plt.show()

final = LinearRegression().fit(df[candidates['+ weight']], y)
print('the model to use:', final.coef_.round(3), round(final.intercept_, 1))`,
    explain: [
      { code: 'folds = KFold(5, shuffle=True, random_state=1)', meaning: 'Five piles, dealt after shuffling. All four candidates get the **same** folds, so that none has an easier test.' },
      { code: "    misses = -cross_val_score(LinearRegression(), df[columns], y, cv=folds, scoring='neg_root_mean_squared_error')", meaning: 'Five rounds of fitting and testing in one line. scikit-learn always wants "more is better", so it gives the RMSE with a minus sign. The minus in front turns it back.' },
      { code: "final = LinearRegression().fit(df[candidates['+ weight']], y)", meaning: 'The choice is made. Now all 32 bikes may help to fit the model that you\'ll really use.' },
    ],
  },
  tasks: [
    { id: 'crossval-choose', title: 'Let all the tools decide', predict: { q: 'You deal the tools again. Will the winner change as easily as with a single test set?', options: ['No: now all 24 tools have a say, whatever the deal', 'Yes, just as easily', 'It changes every time'], answer: 0, why: 'A single split was judged by 8 tools. Here all 24 are judged once, and only the grouping changes.' },
      task: 'Find the power with the **smallest average miss**. Then deal again twice, and see whether it stays the winner.', goal: s => s.degree === s.best && s.deal >= 3,
      done: 'With four rounds, power 3 wins in 19 of the first 20 deals. Now and then a neighbour is just ahead: close calls stay close. And a 3 makes sense: wear is quick at first, then steady, then quick again, and a curve needs an x³ for that.' },
    { id: 'crossval-loo', title: 'One at a time', predict: { q: 'With k = 24, how many tools does each curve learn from?', options: ['23', '24', '1'], answer: 0, why: 'One is kept back each time, and the other 23 are used for learning. So 24 curves are fitted.' },
      task: 'Set the rounds to **24**, and compare the misses of the single rounds.', goal: s => s.k === 24,
      done: 'This is called **leave-one-out**. Each round is judged on one tool, so the rounds vary wildly, and only their average means something. Dealing again changes nothing here: there\'s only one way to leave each out once.' },
    { id: 'crossval-leak', title: 'Make noise look like knowledge', predict: { q: 'You have 500 useless sensors and choose the best 5 **before** splitting. What will the R² do?', options: ['Come out clearly above 0', 'Stay at about 0', 'Come out below 0'], answer: 0, why: 'The five were chosen because they fit these 40 parts by luck, including the ones you test on.' },
      task: 'In the lower part, get an R² of **0.3 or more** out of pure noise.', goal: s => s.noise >= 0.3,
      done: 'Now take the tick away. The same noise, the same 500 sensors, and the R² falls below 0. Nothing in the result itself warned you. Only the order of the steps was wrong.' },
  ],
  challenge: {
    prompt: 'Which columns predict `price_usd` best? Compare three lists with the same five folds, `KFold(5, shuffle=True, random_state=1)`: `[\'motor_w\']`, `[\'motor_w\', \'battery_wh\']`, and `[\'motor_w\', \'battery_wh\', \'weight_kg\']`. Store the three average RMSEs, in this order, in the list `averages`, and the winning list of columns in `best`.',
    starter: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, cross_val_score

df = pd.read_csv('ebikes.csv')
y = df['price_usd']
folds = KFold(5, shuffle=True, random_state=1)
choices = [['motor_w'], ['motor_w', 'battery_wh'], ['motor_w', 'battery_wh', 'weight_kg']]
averages = []
best = None`,
    solution: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, cross_val_score

df = pd.read_csv('ebikes.csv')
y = df['price_usd']
folds = KFold(5, shuffle=True, random_state=1)
choices = [['motor_w'], ['motor_w', 'battery_wh'], ['motor_w', 'battery_wh', 'weight_kg']]
averages = []
for columns in choices:
    misses = -cross_val_score(LinearRegression(), df[columns], y, cv=folds, scoring='neg_root_mean_squared_error')
    averages.append(misses.mean())
best = choices[averages.index(min(averages))]`,
    checks: [
      { name: 'three averages', expr: 'len(averages) == 3 and all(abs(a - b) < 0.01 for a, b in zip(averages, [383.307, 301.916, 258.195]))', message: 'Go through `choices` with a loop. Mind the minus sign in front of `cross_val_score`, and take the `.mean()` of the five.' },
      { name: 'the winner', expr: "best == ['motor_w', 'battery_wh', 'weight_kg']", message: 'The smallest miss wins, not the largest.' },
    ],
    hints: ["`cross_val_score(LinearRegression(), df[columns], y, cv=folds, scoring='neg_root_mean_squared_error')` gives five numbers.", '`averages.index(min(averages))` is the place of the smallest one.'],
    transfer: 'From 383 to 302 to 258 dollars: each column earns its place on bikes the model hadn\'t seen. In module 5 you would have asked for the p-value of each slope. Here you asked how much it helps to predict. Often both say the same, but not always.',
  },
  quiz: [
    { q: 'You run 10-fold cross-validation on 200 rows. How many rows does each model learn from?', options: ['180', '20', '200'], answer: 0, why: 'One fold of 20 is kept back, and the other nine are for learning.' },
    { q: 'After choosing the best model with 5 folds, which one do you use?', options: ['A new one, fitted on all the rows', 'The one from the best fold', 'The average of the five coefficients'], answer: 0, why: 'The five were only there to judge. Using all the rows gives the best fit you can get.' },
    { q: 'You fill in missing values with the column\'s average. Where does that belong?', options: ['Inside the pipeline, so that each round uses only its own training rows', 'Before the split, to save time', 'After the test'], answer: 0, why: 'The average is worked out from data, so it learns from data.' },
    { q: 'Each patient has five rows. You shuffle all rows and deal them into folds. What goes wrong?', options: ['Rows of the same patient land on both sides, so the model has seen the "new" patient before', 'Nothing, more rows are better', 'The folds get different sizes'], answer: 0, why: 'You\'ll use the model on new patients. So whole patients have to be kept back.' },
  ],
}

export const crossvalTurn = {
  title: 'Three rounds of your own',
  intro: 'Six measurements in three folds of two. The model always says the average of what it learned from. Go through the rounds.',
  make(rng) {
    for (;;) {
      const c = pick(rng, [0, 2]), folds = Array.from({ length: 3 }, () => { const s = 4 * int(rng, 3, 9) + c, a = int(rng, Math.max(1, Math.floor(s / 2) - 5), Math.floor(s / 2) + 4); return [a, s - a] })
      const all = folds.flat(), sum = all.reduce((p, q) => p + q, 0), says = folds.map(f => (sum - f[0] - f[1]) / 4), maes = folds.map((f, i) => (Math.abs(f[0] - says[i]) + Math.abs(f[1] - says[i])) / 2)
      if (all.every(v => v > 0) && new Set(all).size > 4 && new Set(says).size > 1 && maes.every(m => m > 0)) return { folds, says, maes, average: maes.reduce((p, q) => p + q, 0) / 3 }
    }
  },
  show: d => `| fold | values |\n|---|---|\n${d.folds.map((f, i) => `| ${i + 1} | ${f.join(', ')} |`).join('\n')}`,
  steps: d => [
    { ask: 'Round 1 keeps fold 1 back. What does the model say (the average of the other four)?', answer: d.says[0], tol: 0.001, hint: `(${[...d.folds[1], ...d.folds[2]].join(' + ')}) ÷ 4.` },
    { ask: 'The **MAE** of round 1:', answer: d.maes[0], tol: 0.001, hint: `How far are ${d.folds[0].join(' and ')} from ${d.says[0]}? Average the two distances.` },
    { ask: 'What does the model say in round 2?', answer: d.says[1], tol: 0.001, hint: `(${[...d.folds[0], ...d.folds[2]].join(' + ')}) ÷ 4.` },
    { ask: 'The **MAE** of round 2:', answer: d.maes[1], tol: 0.001, hint: `The distances of ${d.folds[1].join(' and ')} from ${d.says[1]}.` },
    { ask: 'The **MAE** of round 3:', answer: d.maes[2], tol: 0.001, hint: `This time it says (${[...d.folds[0], ...d.folds[1]].join(' + ')}) ÷ 4 = ${d.says[2]}.` },
    { ask: 'The cross-validated MAE, to two decimals:', answer: d.average, shown: show(d.average), tol: 0.011, hint: `(${d.maes.map(m => show(m)).join(' + ')}) ÷ 3.` },
  ],
  working: d => `${d.folds.map((f, i) => `Round ${i + 1}: says **${d.says[i]}**, misses ${f.map(v => Math.abs(v - d.says[i])).join(' and ')}, MAE **${show(d.maes[i])}**.`).join('\n\n')}\n\nAverage: (${d.maes.map(m => show(m)).join(' + ')}) ÷ 3 = **${show(d.average)}**.\n\nThe model said something else in each round, because it learned from other rows. No value was ever judged by a model that had seen it.`,
}

export const crossvalWhy = {
  title: 'What the rounds buy, and what a leak steals',
  goal: 'Count what a single split wastes, and then work out how noise can look like knowledge.',
  steps: [
    { say: 'You have 24 rows, and a single split keeps back 8.',
      ask: { q: 'How many rows judge the model?', answer: 8, tol: 0.001, calc: () => 24 - 16, hint: '24 − 16.', why: 'The other 16 never judge anything.' } },
    { say: 'Now three folds of 8. Each round keeps back another fold.',
      ask: { q: 'How many rows have judged a model at the end of all rounds?', answer: 24, tol: 0.001, calc: () => 3 * 8, hint: '3 × 8.', why: 'All of them, each once. The random error of an average shrinks with the root of the number (module 3), so three times as many judges is worth a lot.' } },
    { say: 'The model you\'ll use learns from all your rows. The ones you test learn from fewer, so they are a little worse. Take 100 rows.',
      ask: { q: 'With k = 5, how many rows does each model learn from?', answer: 80, tol: 0.001, calc: () => 100 - 100 / 5, hint: 'One fifth is kept back.', why: 'With k = 2 it would be only 50, a much poorer model than your final one. With k = 100 it would be 99, but you would have to fit 100 times. So 5 or 10 is a sensible middle.' } },
    { say: 'Now the leak. A sensor that has nothing to do with the result still has a p-value below 0.05 in 5% of the cases. That\'s what 0.05 means.',
      ask: { q: 'You have 500 useless sensors. How many do you expect to look significant?', answer: 25, tol: 0.001, calc: () => 500 * 0.05, hint: '500 × 0.05.', why: 'Twenty-five "discoveries" without anything to discover. The best five of them look excellent.' } },
    { say: R`With 40 rows, a sensor needs a correlation of about $r = 0.31$ to have a p-value of 0.05. And r² is the share of the variation it "explains".`,
      ask: { q: 'What is r² for r = 0.31, to two decimals?', answer: 0.1, tol: 0.006, calc: () => 0.31 ** 2, hint: '0.31 × 0.31.', why: 'One sensor "explains" a tenth by luck. The best of the 500 are even stronger. Add up five of them, and you get to the R² in the example.' } },
    { say: 'The lucky agreement is with **these 40 rows**. Suppose you choose the sensors on 32 rows only, and keep back 8 that had no say.',
      ask: { q: 'What agreement do you expect on those 8 rows, on average?', options: ['None: r is 0 on average', 'The same as on the 32', 'Half as much'], answer: 0, why: 'Luck doesn\'t carry over to new rows. That is the whole reason for keeping rows back. If you choose first and split later, all 40 rows were part of the luck.' } },
  ],
  end: 'Folds let every row judge once. That only works if a row had no say at all before it judges, neither in the fitting nor in the choosing.',
}

const values = rng => list(rng, 12, 10, 60, true)
export const crossvalDrills = [
  { title: 'Four rounds', given: rng => `${NP}\n\n${array('times', values(rng))}`,
    ask: 'Four folds of three rows each: rows 0 to 2, 3 to 5, 6 to 8 and 9 to 11. The model says the average of the other nine. Store the four MAEs in the list `misses`, and their average in `cv`.', wants: ['misses', 'cv'],
    start: 'misses = []\nfor start in [0, 3, 6, 9]:\n    kept_back = [start, start + 1, start + 2]\n    learn = times\n    misses.append(0)\ncv = None', solution: 'misses = []\nfor start in [0, 3, 6, 9]:\n    kept_back = [start, start + 1, start + 2]\n    learn = np.delete(times, kept_back)\n    misses.append(np.abs(times[kept_back] - learn.mean()).mean())\ncv = np.mean(misses)', hint: '`np.delete(times, kept_back)` are the rows to learn from, and `times[kept_back]` the ones to judge on.', why: 'This loop is all that `cross_val_score` does, whatever the model is.' },
  { title: 'The scale that knew too much', fix: true, given: rng => `${NP}\n\n${array('x', values(rng))}\ntrain = np.arange(9)\ntest = np.arange(9, 12)`,
    ask: 'Turn the test rows into z-scores. But the mean and the standard deviation (`ddof=1`) may only come from the **training** rows, and here they come from all. Fix it.', wants: ['z_test'],
    start: 'mean = x.mean()\nsd = x.std(ddof=1)\nz_test = (x[test] - mean) / sd', solution: 'mean = x[train].mean()\nsd = x[train].std(ddof=1)\nz_test = (x[test] - mean) / sd', hint: '`x[train]` are the training rows.', why: 'It is what `StandardScaler` does inside a pipeline: it learns the mean and the spread from the training rows, and uses them on the test rows.' },
  { title: 'Which one would you take?', given: rng => { const base = int(rng, 20, 40) / 10, one = () => Array.from({ length: 5 }, () => Math.round((base + (rng() - 0.3) * 2) * 100) / 100); return `${NP}\n\n${array('model_a', one())}\n${array('model_b', one())}` },
    ask: 'These are the misses of two models on the same five folds. Store the two averages in `average_a` and `average_b`, and the name of the better one, `\'A\'` or `\'B\'`, in `better`.', wants: ['average_a', 'average_b', 'better'],
    start: "average_a = None\naverage_b = None\nbetter = None", solution: "average_a = model_a.mean()\naverage_b = model_b.mean()\nbetter = 'A' if average_a < average_b else 'B'", hint: 'These are misses, so smaller is better.', why: 'Because both had the same folds, you could also compare them fold by fold. That is the paired design of module 4.' },
]
