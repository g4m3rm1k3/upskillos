// Two-way ANOVA, the last lesson of module 6: the lesson, its hand work, its maths steps and its drills
// (shapes as in anova.js, anovaTurns.js, describeWhys.js and drills/describe.js). The story is the
// interaction: two causes whose averages say "no effect" while the pair of them decides everything.
import { twoWayAnova } from '../bench/models.js'
import { avg, squares } from '../whyMaths.js'
import { int, pick, show } from './handwork.js'
import { NP } from './drills/make.js'

const M = 'ANOVA and chi-square'
const R = String.raw

export const twoWayLesson = {
  id: 'stat-two-way', module: M, title: 'Two-way ANOVA: two causes, and how they mix', minutes: 30, playground: 'twoway',
  course: 'Going further',
  why: { title: 'The test said the glue doesn\'t matter. It was wrong.', story: 'Two glues are tested, and their average strengths are the same. The choice looks free, so you buy the cheaper one, and joints start failing in the hot part of the oven. One glue is best cold and the other best hot; averaged over all temperatures they tie. To see that, you have to vary both things in the same experiment.' },
  objective: 'Read an interaction from a table of cell means, split the variation into two main effects, an interaction and noise, and know why the interaction must be read first.',
  prose: [
    'A **factor** is something you change on purpose (glue, temperature). Its settings are its **levels**. Try every level of one with every level of the other and each combination is a **cell**. Measure two or more parts in each cell, so that you can see the noise.',
    'You now have three questions. **Main effect of A:** averaged over B, do the levels of A differ? **Main effect of B:** the same the other way round. **Interaction A × B:** does the effect of A **depend on** the level of B?',
    '**See it in a picture.** Plot the cell means, with one line for each level of A. If the lines are **parallel**, moving from one level to another does the same wherever you are: no interaction. If they spread apart or cross, it depends.',
    'The arithmetic is one-way ANOVA with one more split: **SST = SS_A + SS_B + SS_AB + SSE** (when every cell has the same number of parts). SSE is the scatter inside the cells. SS_AB is what the cell means still have left after you add up the two main effects.',
    'Every F has the same bottom: **MSE = SSE ÷ (N − ab)**, for a levels of A and b levels of B. There are three F tests, one for each question.',
    '**Always read the interaction first.** If it is significant, "the average effect of A" may describe no real situation at all. Compare the cells. If it is not, read the two main effects one at a time.',
    '**Why not two separate experiments?** Changing one thing at a time can never show an interaction, and it needs more parts: in a two-way design every part counts for both questions. There is a second gain. Taking B out of the noise makes the test of A sharper, even if you did not care about B.',
  ],
  history: 'Fisher and his colleague Winifred Mackenzie published a first two-way analysis in 1923: twelve potato varieties under six manures at Rothamsted. They wanted to know whether some varieties responded to manure better than others, which is an interaction. Farmers had been told to vary one thing at a time; Fisher argued that nature "will best respond to a logical and carefully thought out questionnaire".',
  notation: [
    { tex: '\\bar x_{ij}', say: 'The mean of one cell: level i of factor A with level j of factor B.' },
    { tex: '\\bar x_{i\\cdot}, \\; \\bar x_{\\cdot j}', say: 'The mean of a whole row, and of a whole column. The dot says "averaged over this one".' },
    { tex: '\\bar x_{ij} - \\bar x_{i\\cdot} - \\bar x_{\\cdot j} + \\bar{\\bar x}', say: 'What is left of a cell mean after the row effect and the column effect. All zero means no interaction.' },
    { tex: 'SST = SS_A + SS_B + SS_{AB} + SSE', say: 'The split, for equal cell sizes. (With unequal cells the parts overlap, and software has to choose how to share the overlap.)' },
    { tex: 'F_{AB} = \\frac{SS_{AB} / ((a - 1)(b - 1))}{SSE / (N - ab)}', say: 'The F test of the interaction: how large the leftovers are, compared with the noise inside the cells.' },
  ],
  procedure: ['Measure two or more parts in every combination, in random order.', 'Work out the cell means and plot them, one line per level of A.', 'Look: parallel, or not?', 'Build the table: SS_A, SS_B, SS_AB, SSE.', 'Read the interaction first. Significant? Then compare cells.', 'Not significant? Then read each main effect.'],
  byHand: {
    title: 'Two speeds, two materials',
    work: `Surface roughness, two parts in each cell. Does speed matter?

| | steel | brass | mean of the row |
|---|---:|---:|---:|
| **low speed** | 10, 12 → **11** | 14, 16 → **15** | **13** |
| **high speed** | 18, 20 → **19** | 14, 16 → **15** | **17** |
| mean of the column | **15** | **15** | **15** |

**Main effect of speed.** Rows are 13 and 17, each 2 from the grand mean, and each stands for 4 parts: SS = 4 × 2² + 4 × 2² = **32**.

**Main effect of material.** Columns are 15 and 15: SS = **0**.

**Interaction.** With only the main effects, low speed on steel should be 15 − 2 + 0 = 13. It is 11, so **−2** is left over. The four leftovers are −2, +2, +2 and −2, each for 2 parts: SS = 4 × (2 × 2²) = **32**.

**Noise.** Every part is 1 from its cell mean: SSE = 8 × 1² = **8**, with 8 − 4 = 4 df, so MSE = **2**.

| Source | SS | df | MS | F | p |
|---|---:|---:|---:|---:|---:|
| speed | 32 | 1 | 32 | **16** | 0.016 |
| material | 0 | 1 | 0 | **0** | 1.000 |
| speed × material | 32 | 1 | 32 | **16** | 0.016 |
| error | 8 | 4 | 2 | | |

"Material doesn't matter" is what its own line says, and it is wrong. **On steel, high speed costs 8 units of roughness. On brass, nothing.** The interaction says so, and you read it first.`,
    code: `import numpy as np
from scipy import stats

# first index: speed (low, high); second: material (steel, brass); third: the two parts
y = np.array([[[10, 12], [14, 16]],
              [[18, 20], [14, 16]]])
n = y.shape[2]                                   # parts in each cell
cell = y.mean(axis=2)
row = cell.mean(axis=1, keepdims=True)           # one mean per speed
col = cell.mean(axis=0, keepdims=True)           # one mean per material
grand = y.mean()

left = cell - row - col + grand                  # what the main effects cannot explain
ss_speed = 2 * n * ((row - grand) ** 2).sum()
ss_material = 2 * n * ((col - grand) ** 2).sum()
ss_both = n * (left ** 2).sum()
sse = ((y - cell[:, :, None]) ** 2).sum()
mse = sse / (y.size - 4)
F_both = ss_both / 1 / mse
print(cell)
print(left)
print('SS:', ss_speed, ss_material, ss_both, sse, ' MSE', mse)
print('interaction F =', F_both, ' p =', round(stats.f.sf(F_both, 1, 4), 3))`,
    expect: [
      { name: 'cell means and leftovers', expr: 'cell.tolist() == [[11, 15], [19, 15]] and left.tolist() == [[-2, 2], [2, -2]]', message: '' },
      { name: 'sums of squares', expr: '(ss_speed, ss_material, ss_both, sse) == (32, 0, 32, 8) and ss_speed + ss_material + ss_both + sse == ((y - 15) ** 2).sum()', message: '' },
      { name: 'F and p', expr: 'F_both == 16 and round(stats.f.sf(F_both, 1, 4), 3) == 0.016', message: '' },
    ],
    after: '`keepdims=True` keeps the row means as a column, so that subtracting them from the table lines up. `cell[:, :, None]` gives each cell mean a third direction, to match the parts inside it.',
  },
  atWork: {
    title: 'Which glue for the oven line?',
    story: `Joint strength (MPa) for two glues at three curing temperatures, three joints in each cell:

| mean strength | 20 °C | 40 °C | 60 °C | over all |
|---|---:|---:|---:|---:|
| glue A | 14.5 | 18.0 | **22.0** | 18.2 |
| glue B | 18.1 | **20.1** | 15.8 | 18.0 |

Compare the glues with a t test on all 18 joints: **p = 0.90**. "No difference: buy the cheaper one."

The two-way table: glue F = 0.42, **p = 0.53**; temperature F = 53.9, p < 0.0001; **glue × temperature F = 157, p < 0.0001**.

A keeps getting stronger with heat. B peaks at 40 °C and then breaks down. At 60 °C the "same" glues are 6 MPa apart. The answer is not "A" or "B" but "**A at 60 °C, B if you can only cure cold**".`,
    code: `import pandas as pd
import statsmodels.api as sm
from statsmodels.formula.api import ols
from scipy import stats

df = pd.DataFrame({
    'glue': ['A'] * 9 + ['B'] * 9,
    'temp': [20, 20, 20, 40, 40, 40, 60, 60, 60] * 2,
    'mpa': [14.1, 15.0, 14.5, 18.2, 17.5, 18.4, 21.9, 22.6, 21.4,
            17.8, 18.5, 18.1, 20.2, 19.6, 20.5, 16.0, 15.1, 16.4],
})
cells = df.groupby(['glue', 'temp'])['mpa'].mean().unstack()
print(cells.round(1))
p_t = stats.ttest_ind(df[df['glue'] == 'A']['mpa'], df[df['glue'] == 'B']['mpa']).pvalue
print('t test on the glues alone: p =', round(p_t, 2))

model = ols('mpa ~ C(glue) * C(temp)', data=df).fit()
table = sm.stats.anova_lm(model, typ=2)
print(table)`,
    expect: [
      { name: 't test', expr: 'round(p_t, 2) == 0.90', message: '' },
      { name: 'cells', expr: 'cells.round(1).values.tolist() == [[14.5, 18.0, 22.0], [18.1, 20.1, 15.8]]', message: '' },
      { name: 'table', expr: "round(table['F'].iloc[0], 2) == 0.42 and round(table['PR(>F)'].iloc[0], 2) == 0.53 and round(table['F'].iloc[1], 1) == 53.9 and round(table['F'].iloc[2]) == 157 and table['PR(>F)'].iloc[2] < 0.0001", message: '' },
    ],
  },
  ml: `An interaction is why a linear model often needs a **product column** such as glue × temperature: without it, the model can only add the two effects up. Scikit-learn's **PolynomialFeatures** makes these columns, and decision trees find them by themselves, because a split on temperature below a split on glue is an interaction. In an A/B test, "the new page works on phones and hurts on desktops" is the same thing.`,
  prediction: { question: 'Coffee improves test scores by 5 points on average, and a good night\'s sleep by 10. Will a rested person with coffee score 15 points higher?', answer: 'Only if the two effects simply add up. If coffee helps tired people and does nothing for rested ones, the total is 10. "It depends" is an interaction, and only an experiment that tries all four combinations can show it.' },
  demo: {
    code: `import pandas as pd
import matplotlib.pyplot as plt
import statsmodels.api as sm
from statsmodels.formula.api import ols

df = pd.DataFrame({
    'speed':    ['low'] * 4 + ['high'] * 4,
    'material': ['steel', 'steel', 'brass', 'brass'] * 2,
    'rough':    [10, 12, 14, 16, 18, 20, 14, 16],
})
cells = df.groupby(['material', 'speed'])['rough'].mean().unstack()
print(cells)

cells.plot(marker='o')
plt.ylabel('mean roughness')
plt.title('Not parallel: the effect of speed depends on the material')
plt.show()

model = ols('rough ~ C(speed) * C(material)', data=df).fit()
print(sm.stats.anova_lm(model, typ=2))`,
    explain: [
      { code: "cells = df.groupby(['material', 'speed'])['rough'].mean().unstack()", meaning: 'One mean for each combination. `unstack` turns the long list into a table: materials down, speeds across.' },
      { code: "cells.plot(marker='o')", meaning: 'One line per speed. This picture is the most useful thing in the whole analysis.' },
      { code: "model = ols('rough ~ C(speed) * C(material)', data=df).fit()", meaning: 'The star means "both main effects **and** their interaction". With a plus sign you would get only the main effects.' },
      { code: 'print(sm.stats.anova_lm(model, typ=2))', meaning: 'Three F tests in one table. The row with the colon, C(speed):C(material), is the interaction: read it first.' },
    ],
  },
  tasks: [
    { id: 'twoway-parallel', title: 'Two effects that just add up', predict: { q: 'What do the two lines look like when there is no interaction?', options: ['Parallel', 'Crossing', 'Flat'], answer: 0, why: 'The gap between the glues is then the same at every temperature.' },
      task: 'Make **both main effects significant** and the **interaction not significant**.', goal: s => s.pA < 0.05 && s.pB < 0.05 && s.pAB >= 0.05,
      done: 'Parallel lines (or nearly). Now "glue B adds this much" is true at every temperature, so one number per factor says it all.' },
    { id: 'twoway-hidden', title: 'Averages that see nothing', predict: { q: 'Can an interaction be large when both main effects are exactly 0?', options: ['Yes', 'No: an interaction needs a main effect', 'Only with a lot of noise'], answer: 0, why: 'If the lines form an X, each glue and each temperature has the same average. The effects cancel out.' },
      task: 'Make the **interaction significant** while **neither main effect** is (all in one table).', goal: s => s.pA >= 0.05 && s.pB >= 0.05 && s.pAB < 0.05,
      done: 'An X. Two separate one-way ANOVAs would have told you that nothing matters, and nearly everything does.' },
    { id: 'twoway-noise', title: 'Bury it in noise', predict: { q: 'The cell means stay where they are and the parts get twice as variable. What happens to the interaction\'s F?', options: ['It falls to a quarter', 'It falls to a half', 'It stays the same'], answer: 0, why: 'Twice the spread is four times the variance, and MSE is on the bottom of every F.' },
      task: 'Keep the twist at **2 or more**, and raise the spread until the interaction is **no longer significant**.', goal: s => Math.abs(s.twist) >= 2 && s.pAB >= 0.05,
      done: 'The lines are exactly as crooked as before. You just cannot be sure of it any more. More parts per cell would bring it back.' },
  ],
  challenge: {
    prompt: 'Cycle times (s) for two machines on two shifts are in `y`: first index shift (day, night), second machine (M1, M2), third the three readings. Store the cell means in `cell`, the leftovers after both main effects in `left`, the interaction sum of squares in `ss_both`, its F in `F_both` and its p-value in `p_both`.',
    starter: `import numpy as np
from scipy import stats

y = np.array([[[31, 33, 32], [36, 35, 38]],
              [[34, 36, 35], [32, 31, 33]]])
cell = None
left = None
ss_both = None
F_both = None
p_both = None`,
    solution: `import numpy as np
from scipy import stats

y = np.array([[[31, 33, 32], [36, 35, 38]],
              [[34, 36, 35], [32, 31, 33]]])
cell = y.mean(axis=2)
row = cell.mean(axis=1, keepdims=True)
col = cell.mean(axis=0, keepdims=True)
left = cell - row - col + y.mean()
ss_both = 3 * (left ** 2).sum()
sse = ((y - cell[:, :, None]) ** 2).sum()
mse = sse / (12 - 4)
F_both = ss_both / mse
p_both = stats.f.sf(F_both, 1, 8)`,
    checks: [
      { name: 'cell means', expr: 'np.allclose(cell, y.mean(axis=2))', message: 'Average over the readings: `y.mean(axis=2)`.' },
      { name: 'leftovers', expr: 'np.allclose(left, cell - cell.mean(axis=1, keepdims=True) - cell.mean(axis=0, keepdims=True) + y.mean())', message: 'Each cell mean, less its row mean, less its column mean, plus the grand mean. `keepdims=True` keeps the shapes in line.' },
      { name: 'the interaction', expr: 'abs(ss_both - 3 * (left ** 2).sum()) < 1e-9 and abs(F_both - ss_both / (((y - y.mean(axis=2, keepdims=True)) ** 2).sum() / 8)) < 1e-9 and abs(p_both - stats.f.sf(F_both, 1, 8)) < 1e-9', message: 'SS = 3 readings × the squared leftovers, added up, with 1 df. MSE = the scatter inside the cells ÷ (12 − 4). Then `stats.f.sf(F_both, 1, 8)`.' },
    ],
    hints: ['The row means are `cell.mean(axis=1, keepdims=True)`; the column means use `axis=0`.', 'For the scatter inside the cells, subtract `cell[:, :, None]` from y.'],
    transfer: 'M2 is slower by day and faster by night. "Which machine is faster?" has no single answer here. The next question is what is different at night: the operator, the material, the temperature?',
  },
  quiz: [
    { q: 'What does an interaction between glue and temperature mean?', options: ['The effect of the glue depends on the temperature', 'Glue and temperature both matter', 'Glue changes the temperature'], answer: 0, why: 'Both can matter with no interaction at all, as long as their effects simply add up.' },
    { q: 'Cell means: 10 and 14 in the first row, 13 and 17 in the second. Is there an interaction?', options: ['No', 'Yes', 'You cannot tell from the means'], answer: 0, why: 'The step across is 4 in both rows, so the lines are parallel. (Whether a small difference in the steps is real is a question for the F test.)' },
    { q: 'The interaction is significant. What do you do next?', options: ['Compare the cell means', 'Report the main effects', 'Leave the interaction out'], answer: 0, why: 'A main effect is an average over situations that behave differently.' },
    { q: 'Why does every cell need two or more parts?', options: ['Otherwise you cannot tell an interaction from noise', 'To make the means whole numbers', 'So that the lines are parallel'], answer: 0, why: 'The scatter inside the cells is the ruler for everything else. With one part per cell there is none.' },
  ],
}

const F_CUT = 7.709 // F(1, 4), 5%
const cellsOf = d => { const m = d.m, grand = avg(m.flat()), delta = (m[0][0] - m[0][1] - m[1][0] + m[1][1]) / 4, ss = 8 * delta ** 2, mse = 2 * d.e ** 2; return { grand, rows: m.map(avg), cols: [0, 1].map(j => (m[0][j] + m[1][j]) / 2), delta, ss, mse, F: ss / mse } }
export const twoWayTurn = {
  title: 'Is there an interaction?',
  intro: 'Two pressures and two moulds, two parts in each cell. Find what the main effects leave over, and test it at α = 0.05.',
  make(rng) {
    for (;;) {
      const g = int(rng, 20, 40), a = int(rng, -3, 3), b = int(rng, -3, 3), t = pick(rng, [0, 1, -1, 3, -3, 4, -4]), e = int(rng, 1, 2)
      const d = { m: [[g - a - b + t, g - a + b - t], [g + a - b - t, g + a + b + t]], e }
      if (Math.abs(cellsOf(d).F - F_CUT) > 3) return d
    }
  },
  show: d => `| | mould 1 | mould 2 |\n|---|---|---|\n${d.m.map((r, i) => `| **${['low', 'high'][i]} pressure** | ${r.map(v => `${v - d.e}, ${v + d.e}`).join(' | ')} |`).join('\n')}\n\nThe F table gives **${F_CUT}** for (1, 4) degrees of freedom at 5%.`,
  steps: d => {
    const c = cellsOf(d), plain = c.rows[0] + c.cols[0] - c.grand
    return [
      ...[[0, 0], [0, 1], [1, 0], [1, 1]].map(([i, j]) => ({ ask: `The **cell mean** for ${['low', 'high'][i]} pressure, mould ${j + 1}:`, answer: d.m[i][j], tol: 0.001, hint: `(${d.m[i][j] - d.e} + ${d.m[i][j] + d.e}) ÷ 2.` })),
      { ask: 'At **low** pressure, how much higher is mould 2 than mould 1?', answer: d.m[0][1] - d.m[0][0], tol: 0.001, hint: `${d.m[0][1]} − ${d.m[0][0]}. It can be negative.` },
      { ask: 'And at **high** pressure?', answer: d.m[1][1] - d.m[1][0], tol: 0.001, hint: `${d.m[1][1]} − ${d.m[1][0]}. Is it the same step? If so, the lines are parallel.` },
      { ask: 'With only the main effects, low pressure on mould 1 should be: row mean + column mean − grand mean =', answer: plain, tol: 0.001, hint: `Row mean ${show(c.rows[0])}, column mean ${show(c.cols[0])}, grand mean ${show(c.grand)}.` },
      { ask: 'How much is **left over** in that cell? (cell mean − what you just found)', answer: c.delta, tol: 0.001, hint: `${d.m[0][0]} − ${show(plain)}.` },
      { ask: 'All four leftovers have the same size. **SS_AB**: 8 parts × leftover²:', answer: c.ss, tol: 0.001, hint: `8 × (${show(c.delta)})².` },
      { ask: `Each part is ${d.e} from its cell mean, so SSE = 8 × ${d.e}² = ${8 * d.e ** 2}, with 4 df. What is **F** for the interaction?`, answer: c.F, tol: 0.01, hint: `MSE = ${8 * d.e ** 2} ÷ 4 = ${c.mse}. Then ${show(c.ss)} ÷ ${c.mse}.` },
      { ask: `Decision (compare F with ${F_CUT}):`, options: ['The effect of the mould depends on the pressure', 'No interaction shown: read the main effects'], correct: c.F > F_CUT ? 0 : 1, hint: 'Reject "no interaction" only if F is larger than the table value.' },
    ]
  },
  working: d => { const c = cellsOf(d); return `Cell means: ${d.m[0].join(' and ')} at low pressure, ${d.m[1].join(' and ')} at high. The step from mould 1 to mould 2 is **${show(d.m[0][1] - d.m[0][0])}** at low and **${show(d.m[1][1] - d.m[1][0])}** at high pressure.\n\nLeftover in each cell: ±**${show(Math.abs(c.delta))}**, so SS_AB = 8 × ${show(c.delta ** 2)} = **${show(c.ss)}**. MSE = **${c.mse}**, F = **${show(c.F)}**. ${c.F > F_CUT ? `Larger than ${F_CUT}: there **is** an interaction. Choose the mould for the pressure you run at.` : `Not larger than ${F_CUT}: **no interaction shown**. Now the two main effects can be read one at a time.`}` },
}

const ROUGH = [['low', 'steel', 10], ['low', 'steel', 12], ['low', 'brass', 14], ['low', 'brass', 16], ['high', 'steel', 18], ['high', 'steel', 20], ['high', 'brass', 14], ['high', 'brass', 16]]
export const twoWayWhy = {
  title: 'What is left when two effects have been added up',
  goal: 'An interaction sounds vague. Turn it into one number per cell, and see why it needs its own test.',
  steps: [
    { say: 'Four cell means. Low speed: steel **11**, brass **15**. High speed: steel **19**, brass **15**. Look at steel only.',
      ask: { q: 'How much does high speed add on steel?', answer: 8, calc: () => 19 - 11, hint: '19 − 11.', why: 'On brass it adds 15 − 15 = 0. Two different answers to the same question: that **is** the interaction.' } },
    { say: 'The main effect of speed ignores the material: the average of the high row, less the average of the low row.',
      ask: { q: 'What is it?', answer: 4, calc: () => avg([19, 15]) - avg([11, 15]), hint: '17 − 13.', why: '4, the average of 8 and 0. It is true for no material at all. That is why you read the interaction first.' } },
    { say: 'Turn the twist, and watch the averages at the edges.', see: 'crossing',
      ask: { q: 'You change only the twist. What happens to the row and column **averages**?', options: ['They stay exactly the same', 'They move apart', 'They all go up'], answer: 0, why: 'The twist adds to two opposite corners and takes the same away from the other two. Averages cannot see it, so it needs a test of its own.' } },
    { say: 'Now build one cell from the parts that averages do see. Grand mean 15, low speed 2 below it, steel 0 from it.',
      ask: { q: 'What would low speed on steel be if the effects simply added up?', answer: 13, calc: () => 15 - 2 + 0, hint: '15 − 2 + 0.', why: R`This is row mean + column mean − grand mean. The grand mean is taken away once, because both the row and the column mean already contain it.` } },
    { say: 'The real cell is 11.',
      ask: { q: 'What is left over?', answer: -2, calc: () => 11 - 13, hint: '11 − 13.', why: 'The other three cells have +2, +2 and −2. Along every row and every column they add up to 0, because the averages have already been taken out.' } },
    { say: 'So how many of the four leftovers are free? Suppose you know only the first one.',
      ask: { q: 'How many **more** do you need to be told to fill in the rest?', answer: 0, calc: () => (2 - 1) * (2 - 1) - 1, hint: 'Every row and every column must add up to 0.', why: R`None: the first one decides all of them. So there is 1 degree of freedom, $(a-1)(b-1)$. It is the same argument as in the chi-square table.` } },
    { say: 'Add up the squares over all 8 parts: speed 32, material 0, interaction 32, scatter inside the cells 8.',
      ask: { q: 'What is the total sum of squares, from the 8 raw values?', answer: 72, calc: () => squares(ROUGH.map(r => r[2])), hint: '32 + 0 + 32 + 8, or square the distances of all 8 values from 15.', why: 'Nothing is lost and nothing counted twice. That works because the cells are all the same size.' } },
    { say: 'Last: why it pays to include a second factor. A one-way ANOVA on speed alone throws everything else into the noise: (0 + 32 + 8) ÷ 6 = 6.67. The two-way MSE is only the scatter inside the cells.',
      ask: { q: 'What is F for speed in the two-way table?', answer: 16, calc: () => twoWayAnova(ROUGH).table[0].F, hint: '32 ÷ 2.', why: '16, against 32 ÷ 6.67 = 4.8 in the one-way test (p = 0.07, not significant). The same parts and the same effect: the ruler got finer, because a known cause is no longer counted as noise.' } },
  ],
  end: 'Take out the grand mean, the row effect and the column effect. What is left in the cells is the interaction.',
}

const cube = (rng, a, b, n, mix = true) => { const base = int(rng, 20, 50), A = [0, int(rng, -4, 4), int(rng, -4, 4)], B = [0, int(rng, -4, 4), int(rng, -4, 4)]; return Array.from({ length: a }, (_, i) => Array.from({ length: b }, (_, j) => { const c = base + A[i] + B[j] + (mix ? int(rng, -4, 4) : 0); return Array.from({ length: n }, (_, k) => c + int(rng, -2, 2) + (k ? 0 : 1)) })) }
const written = y => `y = np.array(${JSON.stringify(y).replaceAll(',', ', ')})   # y[glue, temperature, part]`
export const twoWayDrills = [
  { title: 'The step in each row', given: rng => { const m = Array.from({ length: 4 }, () => int(rng, 10, 40)); return `${NP}\n\ncell = np.array([[${m[0]}, ${m[1]}], [${m[2]}, ${m[3] === m[1] - m[0] + m[2] ? m[3] + 3 : m[3]}]])   # rows: glue, columns: temperature` },
    ask: 'Store the step from the first temperature to the second for glue 1 in `step1` and for glue 2 in `step2`, and True in `depends` if the two steps differ.', wants: ['step1', 'step2', 'depends'],
    start: 'step1 = None\nstep2 = None\ndepends = None', solution: 'step1 = cell[0, 1] - cell[0, 0]\nstep2 = cell[1, 1] - cell[1, 0]\ndepends = step1 != step2', hint: '`cell[0, 1]` is glue 1 at the second temperature.', why: 'Different steps mean lines that are not parallel. Real data always differ a little; the F test says when it is more than noise.' },
  { title: 'Leftovers that do not add up to zero', fix: true, given: rng => `${NP}\n\n${written(cube(rng, 2, 3, 3))}\ncell = y.mean(axis=2)\nrow = cell.mean(axis=1, keepdims=True)\ncol = cell.mean(axis=0, keepdims=True)`,
    ask: 'Each row of `left` should add up to 0, and it does not. Fix it.', wants: ['left'],
    start: 'left = cell - row - col', solution: 'left = cell - row - col + y.mean()', hint: 'The row mean and the column mean both contain the grand mean, so it has been taken away twice.', why: 'Print `left.sum(axis=1)` to check: zeros, apart from tiny rounding errors.' },
  { title: 'The noise inside the cells', given: rng => `${NP}\n\n${written(cube(rng, 2, 3, int(rng, 2, 4)))}`,
    ask: 'Store the sum of squares inside the cells in `sse`, and its mean square (divide by N − number of cells) in `mse`.', wants: ['sse', 'mse'],
    start: 'cell = y.mean(axis=2, keepdims=True)\nsse = None\nmse = None', solution: 'cell = y.mean(axis=2, keepdims=True)\nsse = ((y - cell) ** 2).sum()\nmse = sse / (y.size - 2 * 3)', hint: '`y - cell` takes each part’s own cell mean away. There are `y.size` parts and 2 × 3 cells.', why: 'This is the ruler for all three F tests. Each cell costs one degree of freedom, for its mean.' },
]
