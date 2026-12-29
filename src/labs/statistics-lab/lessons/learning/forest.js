// Machine learning, lesson 4: a tree cuts by ANOVA's sum of squares, and a forest averages resamples.
import { pick, int, show } from '../handwork.js'
import { NP, array, readings } from '../drills/make.js'
import { everyDraw, squares } from '../../whyMaths.js'

const R = String.raw
export const forestLesson = {
  id: 'stat-forest', module: 'Machine learning', title: 'Trees and forests: cut, then average', minutes: 40, playground: 'forest', course: 'Going further',
  why: { title: 'When no line will do', story: 'Harden steel at 800 °C and it stays soft. At 890 it is hard. At 1,000 it is soft again. A straight line through this says that temperature doesn\'t matter. You could add x², if you knew the shape. A tree doesn\'t need to be told: it only asks "above or below?", again and again. And it chooses its questions with a sum of squares that you know from ANOVA.' },
  objective: 'Find the best cut of a small data set by hand, explain why a deep tree overfits and why an average of resampled trees doesn\'t, and say when a plain regression is the better choice.',
  prose: [
    'A **regression tree** predicts by asking questions. "Is the temperature below 929?" If so go left, otherwise right, and ask the next one. At the end stands a group of training rows, and the prediction is **their average**.',
    'Which question comes first? Try **every possible cut** of every column. Each cut makes two groups. Work out the squares left inside them, and take the cut with the smallest sum. That sum is **SSW from ANOVA**, and since SST = SSB + SSW, the best cut is also the one whose two averages differ most for their size.',
    'Then cut each group again in the same way, and so on. If you never stop, every row ends up alone, and the tree repeats the training data exactly. You know what that means: it **overfits**. The **depth** (how many cuts one after the other) is what you have to choose, by cross-validation.',
    '**One tree is nervous.** Change a few rows, and the first cut moves, and with it everything below. In the language of module 3: its predictions have a **large standard error**.',
    'And what do you do against a large standard error? **You take an average.** You have only one data set, but from module 7 you know how to make more: **resample with replacement**. Grow a deep tree on each resample, and average their predictions. This is called **bagging**, for *bootstrap aggregating*.',
    'A **random forest** adds one trick. At each cut, a tree may look at only some of the columns, picked at random. So the trees differ more from each other, and an average helps more, the less its parts agree in their mistakes.',
    '**What a tree can\'t do:** go on beyond its data. It can only say averages of rows it has seen. Ask for 1,200 °C, and it gives the answer for the hottest it knows. And if the truth **is** a straight line, a regression is better, because it doesn\'t have to build the line out of steps.',
  ],
  history: 'James Morgan and John Sonquist cut survey data into groups with a program called AID in 1963. Statisticians were not amused: it found patterns even in noise. In 1984 Leo Breiman and three colleagues made trees respectable with cross-validation in their book *CART*. Breiman then turned the weakness into the method: bagging in 1996, random forests in 2001.',
  notation: [
    { tex: 'SSW = \\sum_{\\text{left}} (y_i - \\bar y_L)^2 + \\sum_{\\text{right}} (y_i - \\bar y_R)^2', say: 'The squares left inside the two groups of a cut. The tree takes the cut that makes this smallest.' },
    { tex: '\\hat y = \\frac{1}{B}\\sum_{b=1}^{B} \\text{tree}_b(x)', say: 'A forest\'s prediction: the average of what its B trees say.' },
  ],
  procedure: ['Fit a plain regression first. It is the one to beat.', 'Plot y against each column: are there bends, steps or humps?', 'Grow a forest with a few hundred trees.', 'Compare both by cross-validation, on the same folds.', 'If the forest wins clearly, look at the importances and at some single cases.', 'Don\'t use it outside the range of its data.'],
  byHand: {
    title: 'Where would you cut?',
    work: `Six parts, x = 1 to 6, with y = **4, 6, 5, 13, 15, 14**. Without a cut, the average is 9.5 and the squares add up to SST = **125.5**.

Try three of the five possible cuts:

| cut | left | its average | squares | right | its average | squares | **SSW** |
|---|---|---|---|---|---|---|---|
| after 2 | 4, 6 | 5 | 2 | 5, 13, 15, 14 | 11.75 | 62.75 | 64.75 |
| **after 3** | 4, 6, 5 | **5** | 2 | 13, 15, 14 | **14** | 2 | **4** |
| after 4 | 4, 6, 5, 13 | 7 | 50 | 15, 14 | 14.5 | 0.5 | 50.5 |

The cut after 3 wins by far. It leaves 4 of 125.5, so it explains 121.5. The tree now says: **below 3.5 the answer is 5, otherwise it is 14.**

Then it would go on cutting inside {4, 6, 5}, and so on down to single parts. There it would fit luck: 4, 6 and 5 differ by hardly more than noise.`,
    code: `import numpy as np
from sklearn.tree import DecisionTreeRegressor, export_text

x = np.array([1, 2, 3, 4, 5, 6])
y = np.array([4, 6, 5, 13, 15, 14])

def squares(values):
    return ((values - values.mean()) ** 2).sum()

inside = {}
for cut in [1.5, 2.5, 3.5, 4.5, 5.5]:
    left, right = y[x < cut], y[x > cut]
    inside[cut] = float(squares(left) + squares(right))
    print('cut at', cut, ' squares left inside:', round(inside[cut], 2))
print('without a cut:', squares(y))

tree = DecisionTreeRegressor(max_depth=1).fit(x.reshape(-1, 1), y)
print(export_text(tree, feature_names=['x']))`,
    expect: [
      { name: 'the cuts', expr: 'squares(y) == 125.5 and (inside[2.5], inside[3.5], inside[4.5]) == (64.75, 4.0, 50.5) and min(inside, key=inside.get) == 3.5', message: '' },
      { name: 'the library agrees', expr: 'list(tree.predict([[1], [6]])) == [5.0, 14.0]', message: '' },
    ],
    after: '`x.reshape(-1, 1)` makes a column out of the list, since scikit-learn always wants a table with rows and columns. The −1 means "as many rows as it takes".',
  },
  atWork: {
    title: 'The furnace, and the e-bikes',
    story: `**The furnace.** 300 parts, each with its temperature, its time in the furnace, the load, and its hardness afterwards. A quarter is kept back.

| model | typical miss (MAE) on new parts |
|---|---:|
| always the average | 6.7 |
| linear regression | 5.0 |
| one deep tree | 2.4 |
| **forest of 200 trees** | **1.4** |

The regression is only a little better than the average, because hardness goes up and then down with temperature. The forest found that by itself. It says that time (0.47) and temperature (0.43) matter most, and load (0.10) a little.

**The e-bikes.** Now the same contest for the range of our 32 bikes, with cross-validation:

| model | typical miss (RMSE) |
|---|---:|
| **linear regression** | **3.6 km** |
| one deep tree | 8.9 km |
| forest of 200 trees | 8.6 km |

Here the plain regression wins by a wide margin. A bigger battery gives more range, nearly in a straight line, and 32 rows are too few to build that line out of steps.

**So there is no best model.** Start with the simple one. Let new rows decide.`,
    code: `import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import KFold, cross_val_score, train_test_split
from sklearn.tree import DecisionTreeRegressor

rng = np.random.default_rng(3)
temp = rng.uniform(800, 1000, 300).round()
time = rng.uniform(10, 60, 300).round()
load = rng.uniform(100, 500, 300).round()
hard = (40 + 14 * np.exp(-((temp - 890) / 45) ** 2) + 6 * np.tanh((time - 25) / 8) - (load > 380) * 5 + rng.normal(0, 1.5, 300)).round(1)
X = np.column_stack([temp, time, load])
X_train, X_test, y_train, y_test = train_test_split(X, hard, test_size=0.25, random_state=0)

line, tree, forest = LinearRegression(), DecisionTreeRegressor(random_state=0), RandomForestRegressor(n_estimators=200, random_state=0)
furnace = [mean_absolute_error(y_test, np.full(75, y_train.mean()))]
for model in [line, tree, forest]:
    model.fit(X_train, y_train)
    furnace.append(mean_absolute_error(y_test, model.predict(X_test)))
print('furnace: average, line, tree, forest', np.round(furnace, 1))
furnace_importance = forest.feature_importances_
print('importance of temperature, time, load', furnace_importance.round(2))

df = pd.read_csv('ebikes.csv')
folds = KFold(5, shuffle=True, random_state=1)
bikes = [-cross_val_score(m, df[['battery_wh', 'motor_w', 'weight_kg']], df['range_km'], cv=folds, scoring='neg_root_mean_squared_error').mean() for m in [line, tree, forest]]
print('e-bikes: line, tree, forest', np.round(bikes, 1))`,
    expect: [
      { name: 'the furnace', expr: 'list(np.round(furnace, 1)) == [6.7, 5.0, 2.4, 1.4]', message: '' },
      { name: 'the importances', expr: 'list(np.round(furnace_importance, 2)) == [0.43, 0.47, 0.1]', message: '' },
      { name: 'the e-bikes', expr: 'round(bikes[0], 1) == 3.6 and abs(bikes[1] - 8.9) < 0.06 and abs(bikes[2] - 8.6) < 0.06', message: '' },
    ],
  },
  ml: `For tables of data (rows and named columns), forests and their relatives are often the best tools there are, and they often beat neural networks there. The relative you'll hear most about is **gradient boosting** (XGBoost, LightGBM, \`HistGradientBoostingRegressor\`). It grows small trees one after the other, each fitted to the **residuals** that the ones before have left. So it, too, is made of parts you know: residuals, cuts by SSW, and cross-validation to know when to stop.`,
  prediction: { question: 'A forest was trained on parts hardened between 800 and 1,000 °C. You ask it about 1,200 °C. What will it say?', answer: 'About what it says for 1,000 °C. Each tree asks "above or below?", and 1,200 goes the same way as the hottest parts it knows. It gives a number without any warning. A regression would go on in a straight line, which may be just as wrong. **No model knows what it hasn\'t seen.**' },
  demo: {
    code: `import numpy as np
import matplotlib.pyplot as plt
from sklearn.ensemble import RandomForestRegressor
from sklearn.tree import DecisionTreeRegressor, export_text

rng = np.random.default_rng(2)
temp = np.sort(rng.uniform(800, 1000, 60)).round()
hard = 42 + 14 * np.exp(-((temp - 890) / 42) ** 2) + rng.normal(0, 1.8, 60)
X = temp.reshape(-1, 1)

small = DecisionTreeRegressor(max_depth=2).fit(X, hard)
print(export_text(small, feature_names=['temp'], decimals=0))
forest = RandomForestRegressor(n_estimators=100, min_samples_leaf=3, random_state=0).fit(X, hard)

grid = np.linspace(800, 1000, 300).reshape(-1, 1)
plt.scatter(temp, hard, alpha=0.5)
plt.plot(grid, small.predict(grid), label='a tree of depth 2')
plt.plot(grid, forest.predict(grid), label='a forest')
plt.xlabel('temperature')
plt.ylabel('hardness')
plt.legend()
plt.show()`,
    explain: [
      { code: 'small = DecisionTreeRegressor(max_depth=2).fit(X, hard)', meaning: 'At most two questions one after the other, so at most four groups. Four numbers are all this tree can say.' },
      { code: "print(export_text(small, feature_names=['temp'], decimals=0))", meaning: 'Read it from the left. Each step to the right is one more question. `value` is the average of the rows that end up there.' },
      { code: 'forest = RandomForestRegressor(n_estimators=100, min_samples_leaf=3, random_state=0).fit(X, hard)', meaning: 'A hundred trees on a hundred resamples. `min_samples_leaf=3` stops each tree before a group gets smaller than three rows.' },
    ],
  },
  tasks: [
    { id: 'forest-cut', title: 'Make the best cut', predict: { q: 'Where will the best single cut be?', options: ['Where the hardness changes most from one side to the other', 'In the middle of the temperatures', 'At the hardest part'], answer: 0, why: 'A cut is good if the two sides have different averages and little spread inside. The middle is nothing special.' },
      task: 'Stay with one cut, and move it until the **squares left inside** are within 1% of the smallest possible.', goal: s => s.mode === 'cut' && s.within <= s.best * 1.01,
      done: 'You\'ve done by hand what a tree does at every step. One cut isn\'t enough for a hump, though: next, it would cut each side again.' },
    { id: 'forest-deep', title: 'A tree that knows it all', predict: { q: 'A tree of depth 10 has a group of its own for nearly every part. What are its misses?', options: ['About 0 on old parts, clearly more on new ones', 'About 0 on both', 'Large on both'], answer: 0, why: 'It repeats every training part, with its luck. A new part has other luck.' },
      task: 'Switch to **A tree**, and make the miss on the **old** parts smaller than 0.2.', goal: s => s.mode === 'tree' && s.train < 0.2,
      done: 'Look at the jagged line. It isn\'t a law of steel, but the noise of 40 parts.' },
    { id: 'forest-average', title: 'Many wrong trees, one good answer', predict: { q: 'You average 30 such overfitted trees, each grown on its own resample. How will the average do on new parts?', options: ['Better than a single one', 'Just as badly, since all of them overfit', 'Worse'], answer: 0, why: 'Each of them overfits to other luck. In the average, the luck cancels out, and what they agree on stays.' },
      task: 'Switch to **A forest** with a depth of **8 or more**, and use at least **30 trees**.', goal: s => s.mode === 'forest' && s.depth >= 8 && s.count >= 30,
      done: 'The thin lines jump about, and the thick one is calm. Compare its miss on new parts with that of the single tree. More trees never make it overfit. They only make the average steadier.' },
  ],
  challenge: {
    prompt: 'Is a forest better than a line for the range of an e-bike? Use `battery_wh` and `motor_w`, the five folds given, and the **MAE** (`scoring=\'neg_mean_absolute_error\'`). Store the average miss of a linear regression in `line_miss`, that of a tree with `max_depth=3, random_state=0` in `tree_miss`, and the name of the better one, `\'line\'` or `\'tree\'`, in `better`.',
    starter: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, cross_val_score
from sklearn.tree import DecisionTreeRegressor

df = pd.read_csv('ebikes.csv')
X = df[['battery_wh', 'motor_w']]
y = df['range_km']
folds = KFold(5, shuffle=True, random_state=1)
line_miss = None
tree_miss = None
better = None`,
    solution: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, cross_val_score
from sklearn.tree import DecisionTreeRegressor

df = pd.read_csv('ebikes.csv')
X = df[['battery_wh', 'motor_w']]
y = df['range_km']
folds = KFold(5, shuffle=True, random_state=1)
line_miss = -cross_val_score(LinearRegression(), X, y, cv=folds, scoring='neg_mean_absolute_error').mean()
tree_miss = -cross_val_score(DecisionTreeRegressor(max_depth=3, random_state=0), X, y, cv=folds, scoring='neg_mean_absolute_error').mean()
better = 'line' if line_miss < tree_miss else 'tree'`,
    checks: [
      { name: 'the line', expr: 'abs(line_miss - 3.3128) < 0.001', message: '`-cross_val_score(LinearRegression(), X, y, cv=folds, scoring=\'neg_mean_absolute_error\').mean()`. Mind the minus.' },
      { name: 'the tree', expr: 'abs(tree_miss - 8.716) < 0.05', message: 'The same line with `DecisionTreeRegressor(max_depth=3, random_state=0)` as the model.' },
      { name: 'the better one', expr: "better == 'line'", message: 'These are misses. Smaller is better.' },
    ],
    hints: ['Only the model changes. Everything else in the two lines is the same.'],
    transfer: 'The line misses by 3.3 km and the tree by 8.7. With 32 bikes and a relation that is nearly straight, a tree has no chance. If anybody tells you that they "used AI" for a table with 32 rows, ask what a plain regression scored.',
  },
  quiz: [
    { q: 'What does a regression tree predict for a new row?', options: ['The average of the training rows that end up in the same group', 'The value of the nearest row', 'A point on a line'], answer: 0, why: 'It follows the questions down to a group and says its average.' },
    { q: 'Which cut does a tree take first?', options: ['The one that leaves the smallest squares inside the two groups', 'The one that makes two equal halves', 'A random one'], answer: 0, why: 'The smallest SSW, and so the largest SSB.' },
    { q: 'Why is each tree of a forest grown on a resample?', options: ['So that the trees differ, and their mistakes can cancel out', 'Because the data is too big', 'So that no tree overfits'], answer: 0, why: 'Each of them does overfit, but each to other luck. Without resampling and random columns, all trees would be the same, and an average of the same is the same.' },
    { q: 'You need a model that explains how much each 100 Wh of battery adds. What do you take?', options: ['A linear regression', 'A forest', 'A deep tree'], answer: 0, why: 'A slope with its interval answers exactly this. A forest\'s importance says that a column matters, but not how, nor in which direction.' },
  ],
}

export const forestTurn = {
  title: 'Choose between two cuts',
  intro: 'Four parts in order of x. A tree has two cuts to choose from. Work out the squares that each leaves inside, and use the better one.',
  make(rng) {
    for (;;) {
      const y = Array.from({ length: 4 }, () => int(rng, 2, 24)), [a, b, c, d] = y
      if ((a + b) % 2 || (c + d) % 2 || (b + c + d) % 3 || new Set(y).size < 4) continue
      const two = squares([a, b]) + squares([c, d]), one = squares([b, c, d])
      if (Math.abs(two - one) < 4) continue
      const ask = pick(rng, [1.2, 3.8]), cut = two < one ? 2.5 : 1.5
      return { y, two, one, ask, cut, says: ask < cut ? (cut === 2.5 ? (a + b) / 2 : a) : (cut === 2.5 ? (c + d) / 2 : (b + c + d) / 3) }
    }
  },
  show: d => `| x | 1 | 2 | 3 | 4 |\n|---|---|---|---|---|\n| y | ${d.y.join(' | ')} |\n\n**Cut A** is at 2.5 (two and two). **Cut B** is at 1.5 (one and three).`,
  steps: d => {
    const [a, b, c1, d1] = d.y
    return [
      { ask: 'Cut A: the average of the **left** group:', answer: (a + b) / 2, tol: 0.001, hint: `(${a} + ${b}) ÷ 2.` },
      { ask: 'Cut A: the average of the **right** group:', answer: (c1 + d1) / 2, tol: 0.001, hint: `(${c1} + ${d1}) ÷ 2.` },
      { ask: 'Cut A: the squares left inside **both** groups together:', answer: d.two, tol: 0.001, hint: `Left ${show(squares([a, b]))}, and right ${show(squares([c1, d1]))}.` },
      { ask: 'Cut B: the average of the right group:', answer: (b + c1 + d1) / 3, tol: 0.001, hint: `(${b} + ${c1} + ${d1}) ÷ 3.` },
      { ask: 'Cut B: the squares left inside. (A group of one has none.)', answer: d.one, tol: 0.001, hint: `The distances of ${b}, ${c1} and ${d1} from ${(b + c1 + d1) / 3}, squared and added.` },
      { ask: 'Which cut does the tree take?', options: ['Cut A', 'Cut B'], correct: d.two < d.one ? 0 : 1, hint: 'The one that leaves less inside.' },
      { ask: `What does this tree predict for x = ${d.ask}?`, answer: d.says, tol: 0.001, hint: `${d.ask} is ${d.ask < d.cut ? 'left' : 'right'} of the cut at ${d.cut}. Take the average there.` },
    ]
  },
  working: d => { const [a, b, c1, d1] = d.y; return `**Cut A:** averages ${(a + b) / 2} and ${(c1 + d1) / 2}. Squares inside: ${show(squares([a, b]))} + ${show(squares([c1, d1]))} = **${show(d.two)}**.\n\n**Cut B:** ${a} alone, and an average of ${(b + c1 + d1) / 3}. Squares inside: 0 + ${show(d.one)} = **${show(d.one)}**.\n\nThe tree takes cut **${d.two < d.one ? 'A' : 'B'}**, and says **${show(d.says)}** for x = ${d.ask}. A real tree would also try the cut at 3.5.` },
}

export const forestWhy = {
  title: 'Why an average of bad trees is good',
  goal: 'First, how much of the data each resample leaves out. Then the rule for the average of things that partly agree, which is the whole secret of forests.',
  steps: [
    { say: 'A group of parts measures 4, 6 and 5. The tree has to say one number for all three.',
      ask: { q: 'Which number makes the squared misses smallest?', answer: 5, tol: 0.001, calc: () => (4 + 6 + 5) / 3, hint: 'You know this from module 1.', why: 'The average. That\'s why a tree says averages, and why it chooses its cuts by the squares around them.' } },
    { say: 'Now a resample. There are 3 parts, and you draw 3 times with replacement. How many of the 27 possible resamples don\'t have part 1 in them?', see: 'resamples',
      ask: { q: 'Count them: each of the three draws has to miss part 1.', answer: 8, tol: 0.001, calc: () => everyDraw([1, 2, 3], 3).filter(d => !d.includes(1)).length, hint: '2 choices for each draw: 2 × 2 × 2.', why: R`8 of 27, a share of $(1 - \frac{1}{3})^3 = 0.30$.` } },
    { say: R`With n parts it is $(1 - \frac{1}{n})^n$. Take 100 parts.`,
      ask: { q: 'What share of the resamples misses a given part, to two decimals?', answer: 0.37, tol: 0.006, calc: () => (1 - 1 / 100) ** 100, hint: '0.99 to the power 100.', why: 'It hardly changes from here on: 37%, which is 1 ÷ e. So each tree has never seen about a third of the rows. You can test it on those, without folds. This is the **out-of-bag** score, and it\'s free: `oob_score=True`.' } },
    { say: 'Next, the average. Single trees vary with a variance of σ² = 8. Suppose you had 4 trees that have nothing to do with each other.',
      ask: { q: 'What is the variance of their average?', answer: 2, tol: 0.001, calc: () => 8 / 4, hint: 'σ² ÷ n, as for any average (module 3).', why: 'With 100 such trees, it would be 0.08. Too good to be true, because...' } },
    { say: R`...the trees do have something to do with each other. They grew on resamples of the same data. If two trees have a correlation of ρ ("rho"), the variance of an average of B trees is $\rho\sigma^2 + \frac{1 - \rho}{B}\sigma^2$. Take ρ = 0.5, σ² = 8 and B = 4.`,
      ask: { q: 'What is the variance of the average now?', answer: 5, tol: 0.001, calc: () => 0.5 * 8 + 0.5 / 4 * 8, hint: '0.5 × 8, plus 0.5 ÷ 4 × 8.', why: 'The part they have in common, 4, stays. Only the other part gets divided by B.' } },
    { say: 'So more trees only help with the second part. Imagine endlessly many.',
      ask: { q: 'With ρ = 0.5 and σ² = 8, what variance is left?', answer: 4, tol: 0.001, calc: () => 0.5 * 8, hint: 'The second part goes to 0.', why: 'It has a floor, ρσ². It never goes **up** with more trees, so a forest can\'t have too many.' } },
    { say: 'To get below that floor, the trees have to agree less. That\'s why each cut may only look at some of the columns. Suppose this brings ρ from 0.5 down to 0.2, while each tree gets a bit worse: σ² rises from 8 to 10.',
      ask: { q: 'What is the floor now?', answer: 2, tol: 0.001, calc: () => 0.2 * 10, hint: '0.2 × 10.', why: 'Half of what it was, **although every single tree is worse**. Breiman\'s random forest is this trade.' } },
  ],
  end: 'A deep tree is right on average, but nervous. Averaging removes the nervousness that the trees don\'t share, and randomness makes them share less.',
}

const steps = rng => { const at = int(rng, 3, 5), low = int(rng, 10, 20), high = low + int(rng, 12, 20), up = rng() < 0.5; return `${NP}\n\nx = np.array([1, 2, 3, 4, 5, 6, 7, 8])\n${array('y', Array.from({ length: 8 }, (_, i) => ((i < at) === up ? high : low) + int(rng, -2, 2)))}` }
export const forestDrills = [
  { title: 'Every cut there is', given: steps,
    ask: 'Try the cuts at 1.5, 2.5 and so on up to 7.5. Store the squares left inside for each in the list `inside`, and the best cut in `best`.', wants: ['inside', 'best'],
    start: 'cuts = [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5]\ninside = []\nfor cut in cuts:\n    left, right = y[x < cut], y[x > cut]\n    inside.append(((left - y.mean()) ** 2).sum() + ((right - y.mean()) ** 2).sum())\nbest = None', solution: 'cuts = [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5]\ninside = []\nfor cut in cuts:\n    left, right = y[x < cut], y[x > cut]\n    inside.append(((left - left.mean()) ** 2).sum() + ((right - right.mean()) ** 2).sum())\nbest = cuts[inside.index(min(inside))]', hint: 'Each group is compared with **its own** average. Then `inside.index(min(inside))` is the place of the smallest.', why: 'With `y.mean()` in both groups you would get SST for every cut, and all of them would look the same.' },
  { title: 'A forest that is all one tree', fix: true, given: rng => `${NP}\n\n${array('y', readings(rng, 8, 50, 6))}\nrng = np.random.default_rng(${int(rng, 1, 99)})`,
    ask: 'Each of the 200 "trees" here is only the average of a resample. But every one gives the same answer. Fix the resampling, so that `spread`, the standard deviation of the 200 answers, isn\'t 0.', wants: ['spread'],
    start: 'answers = [rng.choice(y, size=8, replace=False).mean() for i in range(200)]\nspread = np.std(np.round(answers, 9))', solution: 'answers = [rng.choice(y, size=8, replace=True).mean() for i in range(200)]\nspread = np.std(np.round(answers, 9))', hint: 'Eight out of eight without putting any back: which ones can you get?', why: 'Without replacement a resample is the same data in another order. All trees would be twins, and an average of twins is no better than one.' },
  { title: 'Average the trees', given: rng => { const truth = int(rng, 40, 60); return `${NP}\n\ntruth = ${truth}\n${array('trees', readings(rng, 9, truth, 4))}` },
    ask: 'Nine trees predict the same part, and `truth` is what it measured. Store the forest\'s prediction in `forest`, its miss (without a sign) in `forest_miss`, and the average miss of the single trees in `tree_miss`.', wants: ['forest', 'forest_miss', 'tree_miss'],
    start: 'forest = None\nforest_miss = None\ntree_miss = None', solution: 'forest = trees.mean()\nforest_miss = abs(forest - truth)\ntree_miss = np.abs(trees - truth).mean()', hint: 'The forest averages first and misses once. The single trees each miss, and then you average the misses.', why: '`forest_miss` is never larger than `tree_miss`: misses above and below cancel out in the average. That holds for any crowd of guesses.' },
]
