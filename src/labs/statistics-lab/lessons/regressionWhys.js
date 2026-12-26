// "Why it works" for module 5: lines, slopes and residuals, worked out by the learner.
// The format is described at the top of describeWhys.js.
import { avg, line, squares, total } from '../whyMaths.js'

const R = String.raw
const THREE = [[1, 2], [2, 3], [3, 7]]
const CURVE = [0, 1, 2, 3, 4].map(x => [x, x * x])
const FAR = [1, 2, 3, 4, 10]
const leverage = i => 1 / FAR.length + (FAR[i] - avg(FAR)) ** 2 / squares(FAR)
const BIKES = [[1, 1], [2, 1], [3, 2], [4, 2]].map(([battery, weight]) => ({ battery, weight, range: 10 * battery - 5 * weight }))
const adjusted = (r2, n, k) => 1 - (1 - r2) * (n - 1) / (n - k - 1)

export const regressionWhys = {
  'stat-least-squares': {
    title: 'Where the slope formula comes from',
    goal: 'Find the best line for three points by hand, then see why the formula lands on the same one.',
    steps: [
      { say: 'Three points: **(1, 2), (2, 3), (3, 7)**. The mean of x is 2 and the mean of y is 4. The best line always goes through the middle point (2, 4), so only the tilt is left to choose. Tilt it.', see: 'fit',
        ask: { q: 'Which slope makes the squared misses smallest?', answer: 2.5, calc: () => line(THREE).slope, hint: 'Move the slider until the total stops falling.', why: 'With slope 2.5 the squared misses add up to 1.5, and no other line does better.' } },
      { say: R`Now by formula. $S_{xy}$ multiplies each point’s x distance from the mean by its y distance, and adds: (−1)(−2) + (0)(−1) + (1)(3).`,
        ask: { q: R`What is $S_{xy}$?`, answer: 5, calc: () => total(THREE.map(([x, y]) => (x - 2) * (y - 4))), hint: '2 + 0 + 3.', why: 'Points that are high on the right or low on the left add to it, just like the rectangles of the correlation lesson.' } },
      { say: R`$S_{xx}$ is the squared x distances: 1 + 0 + 1 = 2.`,
        ask: { q: R`What is the slope $S_{xy} \div S_{xx}$?`, answer: 2.5, calc: () => line(THREE).slope, hint: '5 ÷ 2.', why: R`The same 2.5 that you found by hand. The units work out too: y times x, divided by x times x, leaves y per x.` } },
      { say: R`Why is it the best? Moving the slope away from 2.5 by $d$ adds exactly $S_{xx}\,d^2$ to the squared misses, the same way that moving a guess away from the mean did:

$$SSE = 1.5 + 2d^2$$`,
        ask: { q: 'What are the squared misses for a slope of 3.5?', answer: 3.5, calc: () => total(THREE.map(([x, y]) => (y - (4 + 3.5 * (x - 2))) ** 2)), hint: 'Here d = 1.', why: '1.5 + 2 = 3.5. You can check it on the slider. A square is never negative, so 2.5 can’t be beaten.' } },
      { say: 'The line goes through (2, 4) with slope 2.5.',
        ask: { q: 'Where does it cross x = 0?', answer: -1, calc: () => line(THREE).start, hint: 'Walk back 2 steps from x = 2. Each step takes off 2.5.', why: R`4 − 2 × 2.5 = −1. That is the formula $b_0 = \bar y - b_1\bar x$: start at the middle point and walk back to zero.` } },
      { say: 'Without a line, the best guess for every y is the mean 4, and the squared misses are 4 + 1 + 9 = 14. With the line they are 1.5.',
        ask: { q: 'What share of the 14 did the line get rid of?', answer: 0.893, tol: 0.002, calc: () => 1 - line(THREE).sse / line(THREE).sst, hint: '1 − 1.5 ÷ 14.', why: 'That is R². It says how much better the line guesses than the plain mean does. 0 means no better, and 1 means no misses at all.' } },
    ],
    end: 'A least-squares line is the mean with a tilt: it goes through the middle, and the slope is the one with the smallest squared misses.',
  },

  'stat-slope-test': {
    title: 'What makes a slope trustworthy, and why one new part is harder to predict',
    goal: 'The formulas look heavy. Each piece answers a simple question.',
    steps: [
      { say: 'Any two points lie exactly on a line, so both misses are 0, even if the points are pure noise.',
        ask: { q: 'With 2 points, how many degrees of freedom are left to measure the scatter?', answer: 0, calc: () => 2 - 2, hint: 'A line uses up two: a height and a tilt.', why: R`None. That is why $s$ divides by $n - 2$: the first two points only place the line, and each further point tells you something about the scatter.` } },
      { say: R`The slope’s standard error is $s \div \sqrt{S_{xx}}$. Compare testing at x = **1, 2, 3** with testing at x = **1, 5, 9**.`,
        ask: { q: 'How many times smaller is the standard error in the second plan?', answer: 4, calc: () => Math.sqrt(squares([1, 5, 9]) / squares([1, 2, 3])), hint: R`$S_{xx}$ is 2 in the first plan and 16 + 0 + 16 = 32 in the second.`, why: '√(32 ÷ 2) = 4. The same three measurements, four times the precision. Think of a plank on two supports: put them far apart and a small bump hardly tilts it.' } },
      { say: 'Now predict. The scatter is s = 2, there are 25 points, and you predict at the average x.',
        ask: { q: 'What is the standard error of the **average** y there?', answer: 0.4, calc: () => 2 / Math.sqrt(25), hint: 'At the middle, the line’s height is just the mean of y: s ÷ √n.', why: 'Exactly the standard error of a mean, from module 3.' } },
      { say: 'Away from the middle, a wrong tilt matters more. The slope has a standard error of 0.03, and you move 10 along x. That adds an error of 10 × 0.03 = 0.3, which combines with 0.4 as squares.',
        ask: { q: 'What is the standard error of the average y there?', answer: 0.5, calc: () => Math.hypot(0.4, 0.3), hint: '√(0.4² + 0.3²).', why: R`0.5. That is why the band is narrow in the middle and flares at the ends: $\frac1n$ is the height’s part, and $\frac{(x_0 - \bar x)^2}{S_{xx}}$ is the tilt’s part.` } },
      { say: 'Now predict **one new part** at the average x. It also has its own scatter of 2.',
        ask: { q: 'What is its standard error?', answer: 2.04, tol: 0.01, calc: () => Math.hypot(2, 0.4), hint: '√(2² + 0.4²).', why: 'The extra **1** under the root in the prediction formula is this new part’s own scatter. It is nearly all of the uncertainty.' } },
      { say: 'You collect a million points.',
        ask: { q: 'What happens to the two intervals?', options: ['The one for the average shrinks to almost nothing, the one for a new part stays about ±2s', 'Both shrink to almost nothing', 'Neither changes'], answer: 0, why: 'More data pins down the line. It does not make the next part any less variable. For that you have to improve the process.' } },
    ],
    end: 'Spread out your x values, stay near the middle, and be clear whether you are predicting an average or one part.',
  },

  'stat-diagnostics': {
    title: 'How a good R² can hide a wrong line, and how one point can own it',
    goal: 'Fit a line to something that is not a line, then find out how strongly one far point can pull.',
    steps: [
      { say: R`Five points on the curve $y = x^2$: (0, 0), (1, 1), (2, 4), (3, 9), (4, 16). The least-squares line is $\hat y = -2 + 4x$.`,
        ask: { q: 'What is the residual at x = 2?', answer: -2, calc: () => 4 - line(CURVE).at(2), hint: 'The actual value is 4. The line says −2 + 8.', why: '4 − 6 = −2: the line is too high in the middle. All five residuals are 2, −1, −2, −1, 2.' } },
      { say: 'The squared residuals add up to 14, and the total variation is 174.',
        ask: { q: 'What is R²?', answer: 0.92, tol: 0.002, calc: () => 1 - line(CURVE).sse / line(CURVE).sst, hint: '1 − 14 ÷ 174.', why: '0.92 for a model that is certainly wrong. R² says how close the points are to the line, not whether a line is the right shape.' } },
      { say: 'Look at the residuals in order: **2, −1, −2, −1, 2**.',
        ask: { q: 'What gives the curve away?', options: ['They follow a pattern: high, low, high', 'They add up to 0', 'Some are negative'], answer: 0, why: 'Residuals from least squares **always** add up to 0, so that says nothing. A pattern means that something predictable was left behind, and a good model leaves only noise.' } },
      { say: 'Next, one far point. Four points sit at x = 1, 2, 3, 4 and one at x = 10. Lift the far point, then a middle one, and watch how much of the lift the line follows.', see: 'lever',
        ask: { q: 'Lift the far point by 10. By how much does the line rise there?', answer: 9.2, tol: 0.05, calc: () => 10 * leverage(4), hint: 'Choose the far point, set the lift to 10, and read the number.', why: 'The line follows it almost all the way. That share, 0.92, is the point’s **leverage**.' } },
      { say: R`The formula is $h = \frac1n + \frac{(x - \bar x)^2}{S_{xx}}$. Here the mean of x is 4 and $S_{xx} = 50$.`,
        ask: { q: 'What is the leverage of the point at x = 4?', answer: 0.2, calc: () => leverage(3), hint: '1/5 + 0 ÷ 50.', why: 'At the average x, a point has only its equal share, 1 ÷ 5. It can lift the line a little, but it has no way to tilt it.' } },
      { say: 'The far point pulls the line to itself, so the line passes close to it.',
        ask: { q: 'What does that do to its residual?', options: ['Makes it small, so it looks innocent', 'Makes it large, so it is easy to spot', 'Nothing'], answer: 0, why: 'That is the trap: the most powerful point can have a very small residual. Check the leverage as well, or fit the line again without the point and compare.' } },
    ],
    end: 'Always look at the residuals for a pattern, and at the x values for a point with too much say.',
  },

  'stat-multiple': {
    title: 'What “holding the others fixed” really does',
    goal: 'Four bikes, no noise, and we know the true rule. A single-variable slope still gets it wrong. You will find out exactly why.',
    steps: [
      { say: `Four bikes whose range follows an exact rule: **10 km per battery unit, less 5 km per weight unit**.

| Battery | Weight | Range |
|---|---|---|
| 1 | 1 | 5 |
| 2 | 1 | 15 |
| 3 | 2 | 20 |
| 4 | 2 | 30 |`,
        ask: { q: 'Compare the first two bikes, which weigh the same. How much range does one battery unit add?', answer: 10, unit: 'km', calc: () => BIKES[1].range - BIKES[0].range, hint: '15 − 5.', why: 'The true 10. “Holding weight fixed” means comparing bikes of equal weight, or having the maths do so.' } },
      { say: R`Now ignore weight, and fit range on battery alone. $S_{xy} = 40$ and $S_{xx} = 5$.`,
        ask: { q: 'What slope do you get?', answer: 8, calc: () => line(BIKES.map(b => [b.battery, b.range])).slope, hint: '40 ÷ 5.', why: 'Only 8, with no noise in the data at all. So more data would not fix it.' } },
      { say: 'Where did 2 km go? In this data, bikes with a bigger battery are also heavier: weight goes up by 0.4 for each battery unit.',
        ask: { q: 'How much range does that extra weight cost, per battery unit?', answer: 2, unit: 'km', calc: () => 5 * line(BIKES.map(b => [b.battery, b.weight])).slope, hint: '0.4 weight units at 5 km each.', why: '10 − 2 = 8. The lone slope mixes the battery’s own effect with the weight that comes along with it. Put weight in the model and the battery gets its 10 back.' } },
      { say: 'Next, a warning about adding variables. Add a column of random numbers as a predictor.',
        ask: { q: 'What happens to R²?', options: ['It goes up a little, or stays the same', 'It goes down, because the column is useless', 'It falls to 0'], answer: 0, why: 'Least squares could always give the new column a slope of 0 and lose nothing. It will use any accidental match to do slightly better. So R² can never go down, and can’t warn you.' } },
      { say: R`Adjusted R² charges for each predictor: $1 - (1 - R^2)\frac{n-1}{n-k-1}$. With 11 bikes and 2 predictors, R² is 0.80.`,
        ask: { q: 'What is the adjusted R²?', answer: 0.75, tol: 0.002, calc: () => adjusted(0.8, 11, 2), hint: '1 − 0.20 × 10 ÷ 8.', why: '0.75: a small charge for using two predictors on only 11 bikes.' } },
      { say: 'A third predictor lifts R² to 0.81.',
        ask: { q: 'What is the adjusted R² now?', answer: 0.729, tol: 0.002, calc: () => adjusted(0.81, 11, 3), hint: '1 − 0.19 × 10 ÷ 7.', why: 'It went **down**, from 0.75 to 0.729. The third predictor did not explain enough to pay for the degree of freedom it used.' } },
    ],
    end: 'A slope in a multiple regression compares like with like. Leave out something that matters and is linked, and its effect hides inside another slope.',
  },
}
