// Machine learning, lesson 3: judging a yes/no model. Error types, costs, and AUC as a rank test.
import { afterFlag } from '../../whyMaths.js'
import { int, pick, show } from '../handwork.js'
import { NP, array } from '../drills/make.js'

const R = String.raw
export const verdictLesson = {
  id: 'stat-verdict', module: 'Machine learning', title: 'Judging yes or no: recall, precision and AUC', minutes: 40, playground: 'verdict', course: 'Going further',
  why: { title: '92% right, and completely useless', story: 'A model checks welds and is right 92% of the time. Your boss is delighted. Then you notice that 92% of all welds are good. A sign saying "all welds are good" would be right just as often. For yes/no questions, "how often is it right?" is nearly always the wrong thing to ask.' },
  objective: 'Read a confusion matrix, work out recall and precision, choose a cutoff from what mistakes cost, and explain AUC as a comparison of pairs.',
  prose: [
    'A logistic regression gives a chance. With a cutoff, it becomes a decision: **flag** it or let it through. Then there are four outcomes, and you know the two wrong ones. A **false alarm** is a Type I error, and a **miss** is a Type II error. The table with all four counts is called a **confusion matrix**.',
    '**Accuracy**, the share of right calls, treats both mistakes alike and is ruled by the bigger group. If one weld in twelve is bad, doing nothing is already 92% right. So always compare it with the laziest rule.',
    'Ask two questions instead. **Recall: of the bad ones, how many did we catch?** (In a test, this is the power. In medicine it\'s called sensitivity.) **Precision: of the ones we flagged, how many are really bad?** This is the chance after a flag that you worked out with Bayes in module 2.',
    '**The two pull against each other.** Lower the cutoff, and you catch more and flag more good ones. You can\'t have more of both by moving the cutoff. For that you need a better model.',
    '**The costs choose the cutoff**, not a habit. If a missed weld costs 200 dollars and a check costs 8, then checking pays as soon as the chance is above 8 ÷ 200 = 0.04. That is a long way from 0.5.',
    '**To compare models without a cutoff**, draw the recall against the share of good ones flagged, for every cutoff there is. That\'s the **ROC curve**. The area under it, **AUC**, has a simple meaning: take one bad and one good part at random. AUC is the chance that the bad one got the higher number. 0.5 is a coin, and 1 is perfect.',
    '**You\'ve met it before.** The Mann–Whitney test of module 7 counts exactly these pairs: AUC = U ÷ (number of pairs).',
  ],
  history: 'ROC stands for *receiver operating characteristic*. The receivers were radar sets of the Second World War: turn up the gain, and the operator sees more aircraft, and more flocks of birds. In 1884 the American geologist John Finley had reported tornado forecasts that were 96.6% accurate. It was soon pointed out that saying "no tornado" every day would have scored 98.2%.',
  notation: [
    { tex: 'TP, \\; FN', say: 'Of the real yeses: caught (true positives), and missed (false negatives).' },
    { tex: 'FP, \\; TN', say: 'Of the real noes: flagged for nothing (false positives), and rightly let through (true negatives).' },
    { tex: '\\text{recall} = \\frac{TP}{TP + FN}', say: 'Of all the bad ones, the share you caught.' },
    { tex: '\\text{precision} = \\frac{TP}{TP + FP}', say: 'Of all you flagged, the share that is bad.' },
    { tex: 'AUC = \\frac{U}{n_1 n_2}', say: 'The share of (bad, good) pairs in which the bad one got the higher chance. U is from the Mann–Whitney test.' },
  ],
  procedure: ['Say what a "yes" is, and how rare it is.', 'Write down what the laziest rule would score.', 'Judge on rows the model has never seen.', 'Fill in the four counts, then recall and precision.', 'Put a price on each mistake, and choose the cutoff with the lowest cost.', 'Compare models by AUC, and look at your own cutoff too.'],
  byHand: {
    title: 'A hundred parts and seven chances',
    work: `**Part 1.** Of 100 parts, 10 are bad. The model flags 14, and 8 of them are bad.

| | flagged | let through | |
|---|---|---|---|
| **really bad** | 8 | 2 | 10 |
| **really good** | 6 | 84 | 90 |

- recall = 8 ÷ 10 = **0.80**
- precision = 8 ÷ 14 = **0.57**
- accuracy = (8 + 84) ÷ 100 = **0.92**. "All good" would have scored **0.90**.

**Part 2: AUC by counting pairs.** The model gave three bad parts the chances 0.9, 0.6 and 0.3, and four good ones 0.5, 0.4, 0.2 and 0.1. There are 3 × 4 = 12 pairs. In how many does the bad one have the higher chance?

| bad part | beats | |
|---|---|---|
| 0.9 | 0.5, 0.4, 0.2, 0.1 | 4 |
| 0.6 | 0.5, 0.4, 0.2, 0.1 | 4 |
| 0.3 | 0.2, 0.1 | 2 |

10 of 12: **AUC = 0.83**. And 10 is the U of the Mann–Whitney test.`,
    code: `import numpy as np
from scipy import stats
from sklearn.metrics import roc_auc_score

caught, missed, false_alarm, passed = 8, 2, 6, 84
recall = caught / (caught + missed)
precision = caught / (caught + false_alarm)
accuracy = (caught + passed) / 100
print('recall', recall, ' precision', round(precision, 2), ' accuracy', accuracy)

bad = [0.9, 0.6, 0.3]
good = [0.5, 0.4, 0.2, 0.1]
wins = sum([b > g for b in bad for g in good])
auc = wins / (len(bad) * len(good))
print('pairs won:', wins, ' AUC', round(auc, 2))
print('Mann-Whitney U:', stats.mannwhitneyu(bad, good).statistic)
print('scikit-learn:', round(roc_auc_score([1, 1, 1, 0, 0, 0, 0], bad + good), 2))`,
    expect: [
      { name: 'recall and precision', expr: 'recall == 0.8 and round(precision, 2) == 0.57 and accuracy == 0.92', message: '' },
      { name: 'AUC three ways', expr: 'wins == 10 and round(auc, 2) == 0.83 and stats.mannwhitneyu(bad, good).statistic == 10 and abs(roc_auc_score([1, 1, 1, 0, 0, 0, 0], bad + good) - auc) < 1e-9', message: '' },
    ],
    after: '`[b > g for b in bad for g in good]` goes through all the pairs and gives True or False for each. Adding them up counts the Trues.',
  },
  atWork: {
    title: 'Which welds should be X-rayed?',
    story: `A welding line records the current and the speed of each weld. An X-ray costs **8 dollars**. A bad weld that gets to the customer costs **200**. Of 500 welds, all X-rayed for this trial, 40 were bad. The model learns from 300, and is judged on the other 200, of which 16 are bad.

| rule | bad ones caught | welds X-rayed | cost |
|---|---:|---:|---:|
| X-ray nothing | 0 of 16 | 0 | $3,200 |
| X-ray everything | 16 of 16 | 200 | $1,600 |
| model, cutoff 0.5 | 2 of 16 | 4 | $2,832 |
| model, cutoff 0.1 | 13 of 16 | 43 | $944 |
| **model, cutoff 0.05** | **15 of 16** | **67** | **$736** |

At the "normal" cutoff of 0.5 the model is **92% right and catches 2 of 16**. Doing nothing is 92% right, too. The same model with a cutoff of 0.05 is right less often, and saves more than half of the cost of X-raying everything.

The AUC is **0.91**: in 91% of all pairs, the bad weld got the higher chance. So the model knew a lot. It was the cutoff that threw it away.

One caution: we've looked at the test welds to pick this cutoff. Before you rely on the 736 dollars, choose the cutoff by cross-validation on the training welds.`,
    code: `import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(1)
current = rng.normal(200, 12, 500).round()
speed = rng.normal(30, 4, 500).round(1)
z = -3.6 - 0.11 * (current - 200) + 0.35 * (speed - 30)
bad = (rng.random(500) < 1 / (1 + np.exp(-z))).astype(int)
X = np.column_stack([current, speed])

X_train, X_test, y_train, y_test = train_test_split(X, bad, test_size=0.4, random_state=0, stratify=bad)
model = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_train, y_train)
chance = model.predict_proba(X_test)[:, 1]
auc = roc_auc_score(y_test, chance)
print('bad welds in the test:', y_test.sum(), 'of', len(y_test), ' AUC', round(auc, 2))

results = {}
for cutoff in [0.5, 0.1, 0.05]:
    table = confusion_matrix(y_test, chance >= cutoff)
    false_alarm, missed, caught = table[0, 1], table[1, 0], table[1, 1]
    cost = missed * 200 + (caught + false_alarm) * 8
    results[cutoff] = (int(caught), int(caught + false_alarm), int(cost))
    print('cutoff', cutoff, ' caught', caught, ' X-rayed', caught + false_alarm, ' cost', cost)`,
    expect: [
      { name: 'the welds', expr: 'bad.sum() == 40 and y_test.sum() == 16 and round(auc, 2) == 0.91', message: '' },
      { name: 'the cutoffs', expr: 'results == {0.5: (2, 4, 2832), 0.1: (13, 43, 944), 0.05: (15, 67, 736)}', message: '' },
    ],
  },
  ml: `All of this holds for **every** classifier, from logistic regression to a neural network that looks at X-ray pictures. They all give a score, and somebody has to choose a cutoff. When a paper reports "97% accuracy", look for how rare the yeses are. You'll also meet the **F1 score**, a kind of average of precision and recall that is only high if both are. It's handy for comparing, but it assumes that both mistakes matter about equally. If you know the costs, use them.`,
  prediction: { question: 'A test catches 80% of bad parts and flags 5% of good ones. You take it from a line with 10% bad parts to a very good line with 1%. What happens to the precision?', answer: 'It falls, from 64% to 14%. The test itself hasn\'t changed: recall and the rate of false alarms stay the same. But now there are so many good parts that 5% of them are more than all the bad ones. It is the base rate from module 2, and you\'ll work it out on the next tab.' },
  demo: {
    code: `import numpy as np
import matplotlib.pyplot as plt
from sklearn.metrics import confusion_matrix, precision_score, recall_score, roc_auc_score

bad = np.array([1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
chance = np.array([0.92, 0.71, 0.55, 0.38, 0.12, 0.64, 0.41, 0.33, 0.30, 0.26,
                   0.22, 0.19, 0.17, 0.14, 0.11, 0.09, 0.07, 0.05, 0.04, 0.02])

for cutoff in [0.5, 0.35, 0.1]:
    flagged = chance >= cutoff
    print('cutoff', cutoff)
    print(confusion_matrix(bad, flagged))
    print('  recall', recall_score(bad, flagged), ' precision', round(precision_score(bad, flagged), 2))
print('AUC', round(roc_auc_score(bad, chance), 3))

caught = [chance[bad == 1].tolist(), chance[bad == 0].tolist()]
plt.hist(caught, bins=10, label=['bad', 'good'])
plt.xlabel('chance of being bad')
plt.ylabel('parts')
plt.show()`,
    explain: [
      { code: '    flagged = chance >= cutoff', meaning: 'The decision. It is your line of code, not the model\'s.' },
      { code: '    print(confusion_matrix(bad, flagged))', meaning: 'Truth in the rows, decision in the columns, and **0 comes first**. So the top left are the good parts that were let through, and the bottom right are the bad ones caught.' },
      { code: "print('AUC', round(roc_auc_score(bad, chance), 3))", meaning: 'It gets the **chances**, not `flagged`. AUC looks at the order of all parts, before anybody chooses a cutoff.' },
    ],
  },
  tasks: [
    { id: 'verdict-lazy', title: 'Right, and useless', predict: { q: '12 of the 60 parts are bad. How often is "all of them are good" right?', options: ['80% of the time', '20% of the time', '50% of the time'], answer: 0, why: '48 of 60 are good, and 48 ÷ 60 = 0.8.' },
      task: 'Move the cutoff so that **no bad part is caught**, and look at the accuracy.', goal: s => s.hit === 0,
      done: '80% accuracy with a recall of 0. Whenever you\'re told an accuracy, ask what doing nothing would score.' },
    { id: 'verdict-all', title: 'Catch every one', predict: { q: 'You lower the cutoff until every bad part is caught. What happens to the precision?', options: ['It falls: more good parts are flagged too', 'It rises along with the recall', 'It stays the same'], answer: 0, why: 'The last bad parts to be caught look much like good ones. So good ones get flagged with them.' },
      task: 'Get a **recall of 1** with a cutoff as high as you can: at least 0.2.', goal: s => s.recall === 1 && s.cutoff >= 0.2,
      done: 'All 12 are caught, and as many good ones are checked for nothing. Whether that\'s worth it depends on what a check costs.' },
    { id: 'verdict-cost', title: 'Let the money decide', predict: { q: 'A missed bad part costs 20 times as much as a check. Is the cheapest cutoff above or below 0.5?', options: ['Well below', 'Well above', 'At 0.5'], answer: 0, why: 'Checking pays even when a bad part is unlikely, because a miss is so expensive.' },
      task: 'Make a miss cost **at least 20 times** as much as a check. Then find a cutoff with the lowest possible cost.', goal: s => s.missCost >= 20 * s.checkCost && s.cost === s.cheapest,
      done: 'The model is the same as at the start. Only the price of a mistake has changed, and so the best decision has.' },
  ],
  challenge: {
    prompt: 'A maintenance log: `hours` and `load` of 300 pumps, and whether each one failed. The split and the fit are done. Store the chance of a failure for the test pumps in `chance`. Flag a pump at **0.2 or more**. Store the recall in `recall`, the precision in `precision`, and the AUC in `auc`.',
    starter: `import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score, roc_auc_score
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(8)
hours = rng.uniform(0, 100, 300).round()
load = rng.normal(50, 10, 300).round(1)
z = -6 + 0.07 * hours + 0.1 * (load - 50)
failed = (rng.random(300) < 1 / (1 + np.exp(-z))).astype(int)
X = np.column_stack([hours, load])

X_train, X_test, y_train, y_test = train_test_split(X, failed, test_size=100, random_state=0, stratify=failed)
model = LogisticRegression().fit(X_train, y_train)
chance = None
recall = None
precision = None
auc = None`,
    solution: `import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score, roc_auc_score
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(8)
hours = rng.uniform(0, 100, 300).round()
load = rng.normal(50, 10, 300).round(1)
z = -6 + 0.07 * hours + 0.1 * (load - 50)
failed = (rng.random(300) < 1 / (1 + np.exp(-z))).astype(int)
X = np.column_stack([hours, load])

X_train, X_test, y_train, y_test = train_test_split(X, failed, test_size=100, random_state=0, stratify=failed)
model = LogisticRegression().fit(X_train, y_train)
chance = model.predict_proba(X_test)[:, 1]
flagged = chance >= 0.2
recall = recall_score(y_test, flagged)
precision = precision_score(y_test, flagged)
auc = roc_auc_score(y_test, chance)`,
    checks: [
      { name: 'the chances', expr: 'len(chance) == 100 and abs(float(np.mean(chance)) - float(model.predict_proba(X_test)[:, 1].mean())) < 1e-9', message: '`model.predict_proba(X_test)` has two columns. You want the one for "yes": `[:, 1]`.' },
      { name: 'recall', expr: 'abs(recall - 13 / 15) < 1e-6', message: 'Decide first, `flagged = chance >= 0.2`, then `recall_score(y_test, flagged)`. The truth goes first.' },
      { name: 'precision', expr: 'abs(precision - 13 / 34) < 1e-6', message: '`precision_score(y_test, flagged)`, with the same cutoff of 0.2.' },
      { name: 'AUC', expr: 'abs(auc - 0.908235) < 1e-4', message: 'Give `roc_auc_score` the chances. With the yes/no decisions it comes out too low.' },
    ],
    hints: ['`model.predict` would use a cutoff of 0.5. You need `predict_proba`.', 'For AUC, no cutoff is needed.'],
    transfer: 'It catches 13 of 15 pumps that fail, and of 34 pumps it sends to be looked at, 13 needed it. An inspection of a pump that turns out to be fine takes minutes, and a failure stops the line, so that is a good trade. At a cutoff of 0.5 it would have caught only 8.',
  },
  quiz: [
    { q: 'A disease hits 1 in 1,000. A model is 99.9% accurate. How good is it?', options: ['You can\'t tell: "nobody has it" is also 99.9% right', 'Excellent', 'Better than any doctor'], answer: 0, why: 'Ask for the recall and the precision.' },
    { q: 'A spam filter must never throw away a real mail. What do you want to be high?', options: ['Precision: what it flags must really be spam', 'Recall: it must catch all spam', 'Accuracy'], answer: 0, why: 'A false alarm is the expensive mistake here. Some spam in the inbox does little harm.' },
    { q: 'You raise the cutoff. What happens to the AUC?', options: ['Nothing', 'It rises', 'It falls'], answer: 0, why: 'AUC compares the chances with each other and knows no cutoff.' },
    { q: 'A model has an AUC of 0.2. What does this suggest?', options: ['It has yes and no the wrong way round: reversed, it would be 0.8', 'It knows nothing', 'It is nearly perfect'], answer: 0, why: 'Knowing nothing gives 0.5. Being wrong far more often than a coin means that the order is turned round.' },
  ],
}

export const verdictTurn = {
  title: 'Read a table of verdicts',
  intro: 'A model checked a batch of parts. Work out how good it is, and whether it earns its money.',
  make(rng) {
    const bad = pick(rng, [10, 20]), caught = bad * pick(rng, [6, 7, 8, 9]) / 10, precision = pick(rng, [0.4, 0.5, 0.75, 0.8].filter(p => Number.isInteger(caught / p))), alarm = caught / precision - caught, n = pick(rng, [100, 200])
    return { bad, caught, missed: bad - caught, alarm, n, good: n - bad, passed: n - bad - alarm, precision, missCost: pick(rng, [50, 100, 200]), checkCost: pick(rng, [2, 5]) }
  },
  show: d => `Of **${d.n}** parts, **${d.bad}** are bad. The model flags **${d.caught + d.alarm}**, and **${d.caught}** of these are bad.\n\nEvery flagged part is checked, for **$${d.checkCost}**. A bad part that isn't flagged costs **$${d.missCost}**.`,
  steps: d => [
    { ask: 'How many bad parts were **missed**?', answer: d.missed, tol: 0.001, hint: `${d.bad} are bad, and ${d.caught} were caught.` },
    { ask: 'How many **false alarms** were there?', answer: d.alarm, tol: 0.001, hint: `${d.caught + d.alarm} were flagged, and ${d.caught} of them are bad.` },
    { ask: 'The **recall**:', answer: d.caught / d.bad, tol: 0.006, hint: `Caught ÷ all bad ones: ${d.caught} ÷ ${d.bad}.` },
    { ask: 'The **precision**:', answer: d.precision, tol: 0.006, hint: `Caught ÷ all flagged: ${d.caught} ÷ ${d.caught + d.alarm}.` },
    { ask: 'What **accuracy** would "all parts are good" have?', answer: d.good / d.n, tol: 0.006, hint: `It is right for the ${d.good} good ones, out of ${d.n}.` },
    { ask: 'What does the model cost, in dollars (checks and missed parts together)?', answer: d.missed * d.missCost + (d.caught + d.alarm) * d.checkCost, tol: 0.001, hint: `${d.missed} × ${d.missCost} + ${d.caught + d.alarm} × ${d.checkCost}.` },
    { ask: `Letting everything through would cost ${d.bad} × ${d.missCost} = $${d.bad * d.missCost}. Does the model pay?`, options: ['Yes', 'No'], correct: d.missed * d.missCost + (d.caught + d.alarm) * d.checkCost < d.bad * d.missCost ? 0 : 1, hint: 'Which is less?' },
  ],
  working: d => `| | flagged | let through |\n|---|---|---|\n| bad | ${d.caught} | ${d.missed} |\n| good | ${d.alarm} | ${d.passed} |\n\nRecall = ${d.caught} ÷ ${d.bad} = **${show(d.caught / d.bad)}**. Precision = ${d.caught} ÷ ${d.caught + d.alarm} = **${show(d.precision)}**. The lazy rule: ${d.good} ÷ ${d.n} = **${show(d.good / d.n)}**.\n\nCost: ${d.missed} × $${d.missCost} + ${d.caught + d.alarm} × $${d.checkCost} = **$${d.missed * d.missCost + (d.caught + d.alarm) * d.checkCost}**, against $${d.bad * d.missCost} for doing nothing.`,
}

export const verdictWhy = {
  title: 'Where the cutoff comes from',
  goal: 'Two results with a surprise in them: why rare things have low precision, and the exact cutoff that costs least.',
  steps: [
    { say: 'A test catches 80% of bad parts and flags 5% of good ones. Of 1,000 parts, 10% are bad.',
      ask: { q: 'How many bad parts are caught?', answer: 80, tol: 0.001, calc: () => 1000 * 0.1 * 0.8, hint: '100 are bad. 80% of them.', why: 'And 5% of the 900 good ones are flagged, too: 45.' } },
    { say: 'So 80 bad ones and 45 good ones are flagged.', see: 'flags',
      ask: { q: 'What is the precision, to two decimals?', answer: 0.64, tol: 0.006, calc: () => afterFlag(0.1, 0.8, 0.05), hint: '80 ÷ (80 + 45).', why: 'About two of three flags are right.' } },
    { say: 'Now the same test on a very good line, where only 1% are bad: 10 of 1,000. It catches 8 of them. Of the 990 good ones it flags 5%, that is 49.5.',
      ask: { q: 'What is the precision now, to two decimals?', answer: 0.14, tol: 0.006, calc: () => afterFlag(0.01, 0.8, 0.05), hint: '8 ÷ (8 + 49.5).', why: 'The test is the same, and six of seven flags are now wrong. **Recall belongs to the model. Precision belongs to the model and to the place where you use it.** Measure it where you\'ll use it.' } },
    { say: 'Next, the cutoff. A part has the chance p of being bad. If you let it through, you expect to pay p × 200 dollars. If you check it, you pay 8, whatever it is.',
      ask: { q: 'What do you expect to pay for letting a part with p = 0.1 through?', answer: 20, tol: 0.001, calc: () => 0.1 * 200, hint: '0.1 × 200. An expected value, as in module 2.', why: '20 is more than 8, so check it, although nine of ten such parts are fine.' } },
    { say: 'Checking pays as soon as p × 200 is more than 8.',
      ask: { q: 'From which p on does checking pay?', answer: 0.04, tol: 0.0001, calc: () => 8 / 200, hint: 'Divide both sides by 200.', why: R`In general, $p > \frac{\text{cost of a check}}{\text{cost of a miss}}$. No 0.5 anywhere. That was only right for the case where the check costs half as much as the miss. (It needs chances you can believe: of the parts with p = 0.1, about one in ten should really be bad.)` } },
    { say: 'Last, AUC. A model that knows nothing gives out chances at random. You pick one bad and one good part.',
      ask: { q: 'How likely is it that the bad one has the higher chance?', answer: 0.5, tol: 0.001, calc: () => 1 / 2, hint: 'It has no reason to prefer either.', why: 'So 0.5 is the zero point of AUC. And the Mann–Whitney test asks whether the share of pairs won differs from one half by more than luck. That is the same question: **does this model know anything at all?**' } },
  ],
  end: 'Precision depends on how rare the bad ones are, the best cutoff is the ratio of the two costs, and AUC is the share of pairs in the right order.',
}

const scores = (rng, n, lo, hi) => Array.from({ length: n }, () => int(rng, lo, hi) / 100)
const batch = rng => { const b = scores(rng, 4, 25, 95), g = scores(rng, 8, 3, 70); b[0] = 0.35; b[1] = 0.8; g[0] = 0.42; return `${NP}\n\n${array('bad', [...b.map(() => 1), ...g.map(() => 0)])}\n${array('chance', [...b, ...g])}` }
export const verdictDrills = [
  { title: 'Four counts, two shares', given: rng => `${batch(rng)}\ncutoff = ${pick(rng, [0.3, 0.4, 0.5])}`,
    ask: 'Flag every part with a chance of `cutoff` or more. Store the `recall` and the `precision`.', wants: ['recall', 'precision'],
    start: 'flagged = chance >= cutoff\ncaught = (flagged & (bad == 1)).sum()\nrecall = None\nprecision = None', solution: 'flagged = chance >= cutoff\ncaught = (flagged & (bad == 1)).sum()\nrecall = caught / (bad == 1).sum()\nprecision = caught / flagged.sum()', hint: 'Both have `caught` on top. Recall divides by all the bad ones, and precision by all the flagged ones.', why: 'The same number of hits, seen from two sides.' },
  { title: 'Divided by the wrong ones', fix: true, given: rng => `${batch(rng)}\nflagged = chance >= 0.3`,
    ask: 'This should be the share of **good** parts that are flagged for nothing. It is divided by the wrong number. Fix it.', wants: ['false_rate'],
    start: 'false_alarms = (flagged & (bad == 0)).sum()\nfalse_rate = false_alarms / flagged.sum()', solution: 'false_alarms = (flagged & (bad == 0)).sum()\nfalse_rate = false_alarms / (bad == 0).sum()', hint: 'The share **of the good parts**. How many good parts are there?', why: 'Divided by all the flagged ones, you get 1 − precision, another useful number with another meaning. Always ask: a share of what?' },
  { title: 'Count the pairs', given: batch,
    ask: 'Store the share of (bad, good) pairs in which the bad part has the **higher** chance in `auc`. A tie counts as half.', wants: ['auc'],
    start: 'bad_ones = chance[bad == 1]\ngood_ones = chance[bad == 0]\nwins = 0\nfor b in bad_ones:\n    for g in good_ones:\n        wins = wins + 1\nauc = wins / (len(bad_ones) * len(good_ones))', solution: 'bad_ones = chance[bad == 1]\ngood_ones = chance[bad == 0]\nwins = 0\nfor b in bad_ones:\n    for g in good_ones:\n        wins = wins + (b > g) + 0.5 * (b == g)\nauc = wins / (len(bad_ones) * len(good_ones))', hint: '`(b > g)` is 1 if the bad one is higher and 0 if not. `0.5 * (b == g)` adds a half for a tie.', why: 'That is `roc_auc_score`, and it is the U of Mann–Whitney divided by the number of pairs.' },
]
