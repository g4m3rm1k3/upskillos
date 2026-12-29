// Machine learning, lesson 5: k-means, the within-group sum of squares when nobody gives you the groups.
import { int, pick, show } from '../handwork.js'
import { NP, array } from '../drills/make.js'
import { avg, squares } from '../../whyMaths.js'

const R = String.raw
export const clustersLesson = {
  id: 'stat-clusters', module: 'Machine learning', title: 'Clusters: finding groups nobody named', minutes: 35, playground: 'clusters', course: 'Going further',
  why: { title: 'Fifty-three pumps, and no labels', story: 'In ANOVA you knew which part came from which machine, and asked whether the groups differ. Now turn it round. You have measurements of 53 pumps, and nobody says what kinds there are. Are there kinds at all? Which pump belongs to which? There is no right answer to learn from. That is why it\'s called *unsupervised* learning.' },
  objective: 'Do k-means by hand, explain why it always stops and why it may stop at a bad place, choose k with care, and put columns on the same scale first.',
  prose: [
    '**k-means** looks for k groups so that the rows in each are close together. "Close together" is measured by something you know: the squares around each group\'s average, added up. It is **SSW from ANOVA**. In ANOVA the groups are given and you work out SSW. Here you look for the groups that make SSW **smallest**.',
    'To try all possible groupings is hopeless. So it goes step by step. Pick k rows as the first **centres**. Then repeat: **(1)** each row joins the nearest centre, and **(2)** each centre moves to the average of its rows. When nothing changes any more, stop.',
    'Neither step can make SSW larger, so it can\'t go round in circles. It always comes to an end. But this end may be **a bad one**, depending on where it started. The cure is simple: start many times and keep the best (`n_init=10`).',
    '**How many groups?** The data won\'t tell you outright. SSW always falls when you add a group, down to 0 when every row is alone. Draw SSW against k and look for the **elbow**: the place after which another group helps only a little. Then ask whether the groups **mean** something.',
    '**Scale first.** A distance adds up squared differences over all columns. If one column is in dollars (thousands) and another in kilograms (tens), the dollars decide everything. Turn every column into **z-scores** first, so that one standard deviation counts the same in each.',
    '**It always finds groups, even where there are none.** Give it a cloud without any structure and ask for 3, and it returns 3. A cluster is a proposal, not a discovery. Check it with something you didn\'t use for making it.',
  ],
  history: 'Hugo Steinhaus described the idea in 1956. Stuart Lloyd at Bell Labs had the algorithm in 1957, for turning a smooth signal into a few levels with the smallest error, which is what digital telephones needed. He only published it in 1982. In between, James MacQueen had given it its name.',
  notation: [
    { tex: 'SSW = \\sum_{j=1}^{k} \\sum_{i \\in j} (x_i - \\bar x_j)^2', say: 'For each group j, the squared distances of its rows from its average, and all groups added up. "i ∈ j" reads: row i belongs to group j. scikit-learn calls it `inertia_`.' },
    { tex: 'd^2 = (x_1 - c_1)^2 + (x_2 - c_2)^2', say: 'The squared distance from a row to a centre: the squared differences of all columns, added up.' },
  ],
  procedure: ['Choose columns that should matter for the question.', 'Turn them into z-scores.', 'Run k-means for k = 1 to 8, with many starts each.', 'Look for an elbow in SSW.', 'Turn the averages of each group back into real units, and try to give each group a name.', 'Check with something that wasn\'t used.'],
  byHand: {
    title: 'Two groups, two rounds',
    work: `Six values: **1, 2, 3, 10, 11, 15**. We want k = 2 groups, and start with the first two values as centres: **1** and **2**.

**Round 1.** Join the nearest centre. Only 1 is nearer to 1. All the others are nearer to 2.

| group | values | new centre |
|---|---|---|
| A | 1 | **1** |
| B | 2, 3, 10, 11, 15 | 41 ÷ 5 = **8.2** |

**Round 2.** The border is halfway between 1 and 8.2, at 4.6. So 2 and 3 change over to A.

| group | values | new centre | squares inside |
|---|---|---|---|
| A | 1, 2, 3 | **2** | 1 + 0 + 1 = 2 |
| B | 10, 11, 15 | **12** | 4 + 1 + 9 = 14 |

**Round 3.** The border is now at 7. Nobody changes. Done, with SSW = **16**.

With a single group it was 166. With three it is 2.5: {1, 2, 3}, {10, 11} and {15}. From 1 to 2 it falls by 150, and from 2 to 3 only by 13.5. **The elbow is at k = 2.**`,
    code: `import numpy as np
from sklearn.cluster import KMeans

x = np.array([1, 2, 3, 10, 11, 15])
centres = np.array([1.0, 2.0])
for step in range(3):
    to_first = np.abs(x - centres[0])
    to_second = np.abs(x - centres[1])
    group = np.where(to_first <= to_second, 0, 1)      # the nearer one
    centres = np.array([x[group == 0].mean(), x[group == 1].mean()])
    print('round', step + 1, ' groups', group, ' centres', centres)
inside = ((x - centres[group]) ** 2).sum()
print('squares inside:', inside)

best = [KMeans(n_clusters=k, n_init=10, random_state=0).fit(x.reshape(-1, 1)).inertia_ for k in [1, 2, 3]]
print('scikit-learn, for 1, 2 and 3 groups:', best)`,
    expect: [
      { name: 'by hand', expr: 'list(centres) == [2.0, 12.0] and inside == 16', message: '' },
      { name: 'the library', expr: 'np.allclose(best, [166, 16, 2.5])', message: '' },
    ],
    after: '`np.where(test, 0, 1)` gives 0 where the test is True and 1 elsewhere. `centres[group]` puts the right centre next to every value.',
  },
  atWork: {
    title: 'What kinds of e-bike are there?',
    story: `Take the 32 e-bikes, and pretend that nobody wrote down the type. Use motor, battery, weight and price, as z-scores, and ask for three groups.

| group | bikes | motor | battery | weight | price |
|---|---:|---:|---:|---:|---:|
| 1 | 16 | 300 W | 455 Wh | 22 kg | $1,508 |
| 2 | 10 | 625 W | 795 Wh | 28 kg | $2,487 |
| 3 | 6 | 792 W | 625 Wh | 37 kg | $2,852 |

You can name them: light town bikes, sporty ones with a big battery, and heavy haulers. Now compare them with the types that we kept hidden:

| | group 1 | group 2 | group 3 |
|---|---:|---:|---:|
| city | 10 | 0 | 0 |
| folding | 6 | 0 | 0 |
| mountain | 0 | 8 | 1 |
| cargo | 0 | 2 | 5 |

It found most of it without being told. It couldn't tell city bikes from folding ones, since in these four columns they hardly differ.

**And without z-scores?** Then price, with its thousands, decides nearly alone. Six of the seven cargo bikes end up with three mountain bikes that happen to cost as much. The machine isn't wrong. You asked for something else: "group them by price".`,
    code: `import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

df = pd.read_csv('ebikes.csv')
columns = ['motor_w', 'battery_wh', 'weight_kg', 'price_usd']
Z = StandardScaler().fit_transform(df[columns])

groups = KMeans(n_clusters=3, n_init=10, random_state=0).fit(Z).labels_
averages = df[columns].groupby(groups).mean().round()
print(averages)
print(pd.crosstab(df['type'], groups))

raw = KMeans(n_clusters=3, n_init=10, random_state=0).fit(df[columns]).labels_
print('without z-scores')
print(pd.crosstab(df['type'], raw))`,
    expect: [
      { name: 'the three groups', expr: 'sorted(np.bincount(groups).tolist()) == [6, 10, 16] and sorted(averages["price_usd"].tolist()) == [1508.0, 2487.0, 2852.0]', message: '' },
      { name: 'against the types', expr: 'sorted(map(sorted, pd.crosstab(df["type"], groups).values.tolist())) == [[0, 0, 6], [0, 0, 10], [0, 1, 8], [0, 2, 5]]', message: '' },
      { name: 'without z-scores', expr: 'sorted(map(sorted, pd.crosstab(df["type"], raw).values.tolist())) == [[0, 0, 6], [0, 0, 10], [0, 1, 6], [1, 3, 5]]', message: '' },
    ],
  },
  ml: `Clusters are used to sort customers, to group documents, or to find readings that belong to no group (which may be faults). k-means also makes pictures smaller: put 16 centres among the colours of a photo, and keep for each dot only the number of its centre. Its big limit is that it likes **round groups of about the same size**. For long or tangled ones there are others, such as DBSCAN or Gaussian mixtures. And language models turn words into lists of numbers in which "near" means "similar", so grouping those is grouping by meaning.`,
  prediction: { question: 'You ask k-means for 3 groups in 200 points spread completely evenly over a square. What happens?', answer: 'It gives you 3 groups, neatly divided, with three centres. No warning. It only answers "how do I cut this into 3 with the smallest SSW?" and never "are there 3?". That\'s why you look at the elbow (there won\'t be one) and at a picture.' },
  demo: {
    code: `import pandas as pd
import matplotlib.pyplot as plt
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

df = pd.read_csv('ebikes.csv')
Z = StandardScaler().fit_transform(df[['motor_w', 'battery_wh', 'weight_kg', 'price_usd']])

inside = []
for k in range(1, 9):
    model = KMeans(n_clusters=k, n_init=10, random_state=0).fit(Z)
    inside.append(model.inertia_)
    print(k, 'groups: squares left inside', round(model.inertia_, 1))
plt.plot(range(1, 9), inside, marker='o')
plt.xlabel('number of groups k')
plt.ylabel('squares left inside')
plt.show()

groups = KMeans(n_clusters=3, n_init=10, random_state=0).fit(Z).labels_
plt.scatter(df['weight_kg'], df['price_usd'], c=groups)
plt.xlabel('weight (kg)')
plt.ylabel('price ($)')
plt.show()`,
    explain: [
      { code: "Z = StandardScaler().fit_transform(df[['motor_w', 'battery_wh', 'weight_kg', 'price_usd']])", meaning: 'z-scores for each column. After this, 1 means "one standard deviation above the average" everywhere.' },
      { code: '    model = KMeans(n_clusters=k, n_init=10, random_state=0).fit(Z)', meaning: 'Ten starts, and the best is kept. There\'s no `y` in the brackets of `fit`: nobody knows the right answer.' },
      { code: "plt.scatter(df['weight_kg'], df['price_usd'], c=groups)", meaning: 'The groups were found in z-scores, but the picture is drawn in real units, because those are what people can read. `c=groups` colours the dots by group.' },
    ],
  },
  tasks: [
    { id: 'clusters-elbow', title: 'Find the elbow', predict: { q: 'Look at the cloud of pumps. How many groups do you see?', options: ['Three', 'Two', 'Five'], answer: 0, why: 'Two at the bottom and one at the top. In two dimensions your eyes are better than any algorithm. With ten columns you couldn\'t look.' },
      task: 'Choose the k at the **elbow** of the bars, and let the centres move until they stop at the best grouping for this k.', goal: s => s.k === 3 && s.still && s.within < s.best * 1.01,
      done: 'From 2 to 3 groups the squares fall from 47 to 11, and to 4 only from 11 to about 8. After the elbow, you\'re only cutting real groups into pieces.' },
    { id: 'clusters-stuck', title: 'Stuck in a bad place', predict: { q: 'With k = 3, can it stop at a grouping that is much worse than the best?', options: ['Yes, if the starting centres are unlucky', 'No, it always finds the best', 'Only if there are fewer than 3 groups'], answer: 0, why: 'Each step improves only what is there. Two centres that share one group have no reason to let go.' },
      task: 'With **k = 3**, try other starting centres and let each run until it stops, until you get one that is **stuck**: at least twice the best sum of squares.', goal: s => s.k === 3 && s.still && s.within > 2 * s.best,
      done: 'Two centres share one group, and the third has to cover two. No single step can repair that. This is why `n_init` tries many starts.' },
    { id: 'clusters-many', title: 'Smaller is not better', predict: { q: 'Can you get a smaller sum of squares than with the 3 true groups?', options: ['Yes, easily: more groups always make it smaller', 'No, 3 is the best', 'Only by luck'], answer: 0, why: 'With 53 groups every pump would be its own centre, and the sum would be 0.' },
      task: 'Get the squares inside **below half** of what the best 3 groups have.', goal: s => s.within < s.best3 / 2,
      done: 'A smaller sum, and a worse answer. It is the same trap as the training error, and there\'s no test set to help you out. So look for the elbow, and for a meaning.' },
  ],
  challenge: {
    prompt: 'Group the e-bikes by `motor_w`, `battery_wh` and `weight_kg`. Turn them into z-scores in `Z`. Store the squares left inside for k = 1 to 5 in the list `inside` (`n_init=10, random_state=0`). Then store the group of each bike for k = 3 in `groups`, and the size of the largest group in `largest`.',
    starter: `import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

df = pd.read_csv('ebikes.csv')
Z = df[['motor_w', 'battery_wh', 'weight_kg']]
inside = []
groups = None
largest = None`,
    solution: `import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

df = pd.read_csv('ebikes.csv')
Z = StandardScaler().fit_transform(df[['motor_w', 'battery_wh', 'weight_kg']])
inside = []
for k in range(1, 6):
    inside.append(KMeans(n_clusters=k, n_init=10, random_state=0).fit(Z).inertia_)
groups = KMeans(n_clusters=3, n_init=10, random_state=0).fit(Z).labels_
largest = np.bincount(groups).max()`,
    checks: [
      { name: 'z-scores', expr: 'abs(float(np.asarray(Z).mean())) < 1e-9 and abs(float(np.asarray(Z).std()) - 1) < 1e-6', message: '`StandardScaler().fit_transform(...)` around the three columns.' },
      { name: 'the squares inside', expr: 'len(inside) == 5 and abs(inside[0] - 96) < 1e-6 and abs(inside[1] - 40.251) < 0.01 and abs(inside[2] - 27.489) < 0.01', message: 'Go through `range(1, 6)`, and take `.inertia_` of each fitted model.' },
      { name: 'the groups', expr: 'len(groups) == 32 and len(set(groups)) == 3 and largest == max(np.bincount(groups))', message: '`.labels_` holds the group of each row. `np.bincount(groups)` counts how many are in each.' },
    ],
    hints: ['`KMeans(n_clusters=k, n_init=10, random_state=0).fit(Z)` is the model. What you want from it are `.inertia_` and `.labels_`.', '`range(1, 6)` stops before 6.'],
    transfer: 'With k = 1 the sum is 96: 32 bikes times 3 columns, since every column has a variance of 1 as a z-score. Then 40, 27, 19 and 16. The big step is the first one, light bikes against heavy ones, and there is no sharp elbow after it. An honest report says that: two kinds for certain, and a third if it helps you.',
  },
  quiz: [
    { q: 'What does k-means make as small as it can?', options: ['The squares around each group\'s own average', 'The number of groups', 'The distance between the centres'], answer: 0, why: 'SSW, the sum that you know from ANOVA.' },
    { q: 'Column A runs from 0 to 1, and column B from 0 to 10,000. You don\'t scale. What happens?', options: ['Column B decides nearly alone', 'Both count the same', 'Column A decides'], answer: 0, why: 'Squared differences in B are millions, and in A at most 1.' },
    { q: 'You run it twice and get different groups. What is the most likely reason?', options: ['Different starting centres', 'A mistake in the data', 'The rows were in another order, and that always matters'], answer: 0, why: 'It can stop at different places. Use many starts, and `random_state` if you want the same result again.' },
    { q: 'After finding 3 clusters you run an ANOVA on them, with the same columns, and get p < 0.001. What does this prove?', options: ['Nothing: the groups were made to be different', 'The groups are real', 'The groups have equal sizes'], answer: 0, why: 'You\'d get that with pure noise, too. It is the leak of lesson 2 again. Test with data that had no part in making the groups.' },
  ],
}

export const clustersTurn = {
  title: 'One round of k-means',
  intro: 'Six values and two starting centres. Let each value join the nearer centre, move the centres, and add up the squares.',
  make(rng) {
    const group = base => { for (;;) { const v = Array.from({ length: 3 }, () => base + int(rng, 0, 9)); if (v.reduce((a, b) => a + b, 0) % 3 === 0 && new Set(v).size > 1) return v.sort((a, b) => a - b) } }
    const low = group(int(rng, 2, 12)), high = group(low[2] + int(rng, 16, 24)), centres = [low[0], high[2]]
    return { low, high, centres, border: (centres[0] + centres[1]) / 2, all: [...low, ...high] }
  },
  show: d => `The values: **${d.all.join(', ')}**.\n\nThe starting centres: **A = ${d.centres[0]}** and **B = ${d.centres[1]}**.`,
  steps: d => [
    { ask: 'Where is the **border**, halfway between the two centres?', answer: d.border, tol: 0.001, hint: `(${d.centres[0]} + ${d.centres[1]}) ÷ 2.` },
    { ask: 'How many values join centre **A**?', answer: 3, tol: 0.001, hint: `Count the values below ${show(d.border, 1)}.` },
    { ask: 'The new centre **A**:', answer: avg(d.low), tol: 0.001, hint: `The average of ${d.low.join(', ')}.` },
    { ask: 'The new centre **B**:', answer: avg(d.high), tol: 0.001, hint: `The average of ${d.high.join(', ')}.` },
    { ask: 'The squares left inside group A:', answer: squares(d.low), tol: 0.001, hint: `The distances from ${avg(d.low)}, squared and added.` },
    { ask: '**SSW**, both groups together:', answer: squares(d.low) + squares(d.high), tol: 0.001, hint: `Group B has ${show(squares(d.high))}. Add the ${show(squares(d.low))} of group A.` },
    { ask: 'Will anybody change groups in the next round?', options: ['No, it has finished', 'Yes'], correct: 0, hint: `The new border is at ${show((avg(d.low) + avg(d.high)) / 2, 1)}. Is anybody on the wrong side?` },
  ],
  working: d => `The border is at **${show(d.border, 1)}**. A gets ${d.low.join(', ')}, and B gets ${d.high.join(', ')}.\n\nNew centres: **${avg(d.low)}** and **${avg(d.high)}**. Squares inside: ${show(squares(d.low))} + ${show(squares(d.high))} = **${show(squares(d.low) + squares(d.high))}**.\n\nThe new border, ${show((avg(d.low) + avg(d.high)) / 2, 1)}, has the same values on each side, so nothing changes any more.`,
}

export const clustersWhy = {
  title: 'Why it always stops, and why scaling matters',
  goal: 'Two short arguments. First, that neither of the two steps can make things worse. Then, what a distance does with dollars and kilograms.',
  steps: [
    { say: 'A group has the values 2, 4 and 9, and its centre is at 4.',
      ask: { q: 'What do the squared distances from 4 add up to?', answer: 29, tol: 0.001, calc: () => squares([2, 4, 9], 4), hint: '(−2)² + 0² + 5².', why: 'Now let the centre move to the average, 5.' } },
    { say: 'The centre is at the average, 5.',
      ask: { q: 'What do they add up to now?', answer: 26, tol: 0.001, calc: () => squares([2, 4, 9]), hint: '(−3)² + (−1)² + 4².', why: R`Smaller by 3, which is $n \times (\bar x - 4)^2 = 3 \times 1$. No place is better than the average, so **step 2 can never make the sum larger**.` } },
    { say: 'Now step 1. A value of 6 belongs to a centre at 1, but there is another centre at 8.',
      ask: { q: 'By how much does the sum fall if it changes over?', answer: 21, tol: 0.001, calc: () => (6 - 1) ** 2 - (6 - 8) ** 2, hint: '5² − 2².', why: 'A row only changes to a **nearer** centre, so step 1 can\'t make the sum larger either.' } },
    { say: 'Both steps only go down, and there are only so many ways to put n rows into k groups. So it can\'t go on for ever, and it can\'t come back to an earlier grouping. How many ways are there? Each of 10 rows can go into one of 2 groups.',
      ask: { q: 'How many ways, if the groups have names?', answer: 1024, tol: 0.001, calc: () => 2 ** 10, hint: '2 multiplied 10 times.', why: 'Finite, so it must stop. But for 53 pumps and 3 groups it is 3⁵³, a number with 26 digits. That\'s why nobody tries them all, and why "the best of ten starts" is what you get.' } },
    { say: 'Now the scale. Bike 1 weighs 20 kg and costs $1,500. Bike 2 weighs 40 kg, a huge difference, and costs $1,600.',
      ask: { q: 'What is the squared distance without scaling?', answer: 10400, tol: 0.001, calc: () => 20 ** 2 + 100 ** 2, hint: '20² + 100².', why: '10,000 of the 10,400 come from a price difference of 100 dollars that hardly matters. The doubled weight adds only 400.' } },
    { say: 'Use z-scores. The weight has a standard deviation of 5 kg, and the price of $500.',
      ask: { q: 'What is the squared distance now?', answer: 16.04, tol: 0.001, calc: () => (20 / 5) ** 2 + (100 / 500) ** 2, hint: '(20 ÷ 5)² + (100 ÷ 500)².', why: 'Now 16 of it come from the weight. The two bikes are far apart, and for the right reason. The bikes haven\'t changed. You\'ve changed what "near" means, and that is **your decision**.' } },
  ],
  end: 'Averages and nearest centres both only lower SSW, so k-means must stop. What it finds depends on where it starts, and on what you let "near" mean.',
}

const two = rng => { const a = int(rng, 5, 15), v = [...Array.from({ length: 4 }, () => a + int(rng, 0, 6)), ...Array.from({ length: 4 }, () => a + 20 + int(rng, 0, 8))]; return v.sort((p, q) => (p * 7) % 11 - (q * 7) % 11) }
export const clustersDrills = [
  { title: 'Join, then move', given: rng => { const v = two(rng); return `${NP}\n\n${array('x', v)}\ncentres = np.array([${Math.min(...v)}, ${Math.max(...v)}])` },
    ask: 'Do one round. Store 0 or 1 for each value in `group` (the nearer centre), and the two new centres in `new_centres`.', wants: ['group', 'new_centres'],
    start: 'group = None\nnew_centres = None', solution: 'group = np.where(np.abs(x - centres[0]) <= np.abs(x - centres[1]), 0, 1)\nnew_centres = [x[group == 0].mean(), x[group == 1].mean()]', hint: '`np.where(test, 0, 1)` gives 0 where the test is True. `x[group == 0]` are the values of the first group.', why: 'These two lines, repeated until nothing changes, are all of k-means.' },
  { title: 'Around the wrong average', fix: true, given: rng => { const v = two(rng), m = (Math.min(...v) + Math.max(...v)) / 2; return `${NP}\n\n${array('x', v)}\n${array('group', v.map(a => +(a > m)))}` },
    ask: 'This should be the sum of squares **within** the two groups. But it measures every value from the average of all. Fix it.', wants: ['within'],
    start: 'within = 0\nfor g in [0, 1]:\n    mine = x[group == g]\n    within = within + ((mine - x.mean()) ** 2).sum()', solution: 'within = 0\nfor g in [0, 1]:\n    mine = x[group == g]\n    within = within + ((mine - mine.mean()) ** 2).sum()', hint: 'Which average belongs to the group `mine`?', why: 'Measured from the grand mean it is SST, and it would be the same for every grouping.' },
  { title: 'The same scale for all', given: rng => { const kg = Array.from({ length: 5 }, () => int(rng, 15, 45)), usd = Array.from({ length: 5 }, () => int(rng, 10, 35) * 100); kg[0] += 1; if (kg[0] === kg[1]) kg[1] += 3; if (usd[0] === usd[1]) usd[1] += 100; return `${NP}\n\n${array('weight', kg)}\n${array('price', usd)}` },
    ask: 'Turn both columns into z-scores (with `.std()`, as `StandardScaler` does). Store the squared distance between the first and the second bike in `raw` without scaling, and in `scaled` with z-scores.', wants: ['raw', 'scaled'],
    start: 'raw = (weight[0] - weight[1]) ** 2 + (price[0] - price[1]) ** 2\nscaled = None', solution: 'raw = (weight[0] - weight[1]) ** 2 + (price[0] - price[1]) ** 2\nzw = (weight - weight.mean()) / weight.std()\nzp = (price - price.mean()) / price.std()\nscaled = (zw[0] - zw[1]) ** 2 + (zp[0] - zp[1]) ** 2', hint: 'z = (value − mean) ÷ standard deviation, for each column with its own numbers.', why: 'In `raw`, the price decides everything. In `scaled`, both columns have a say.' },
]
