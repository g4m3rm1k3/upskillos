// "Why it works" for module 1: where each formula comes from, worked out by the learner in small steps.
// A step: { say, see?: a picture from playgrounds/why.jsx, ask } and the next one opens once it is answered.
// ask is { q, options, answer, why } or { q, answer, tol?, unit?, calc, hint, why }; calc works the answer
// out again in JavaScript (whys.test.js), so a number typed here can't be wrong.
import { avg, correlation, distances, everySample, flagged, powerSum, squares, total } from '../whyMaths.js'

const R = String.raw

export const describeWhys = {
  'stat-data-tables': {
    title: 'Why the average of a yes/no column is a percentage',
    goal: 'Averages are for numbers, yet programmers average True and False all the time. Here is why that works.',
    steps: [
      { say: 'Five parts are inspected: pass, fail, pass, pass, fail. Write **1** for a pass and **0** for a fail:\n\n1, 0, 1, 1, 0',
        ask: { q: 'Add them up. What do you get?', answer: 3, calc: () => total([1, 0, 1, 1, 0]), hint: '1 + 0 + 1 + 1 + 0.', why: 'It is also the number of passes. That is no accident: every pass adds 1 and every fail adds nothing, so **adding up ones and zeros counts the ones**.' } },
      { say: 'The mean is that total divided by how many values there are.',
        ask: { q: 'What is the mean of 1, 0, 1, 1, 0?', answer: 0.6, calc: () => avg([1, 0, 1, 1, 0]), hint: 'The total is 3 and there are 5 values.', why: R`3 passes out of 5 parts is 0.6, or 60%. So the mean of a column of ones and zeros **is** the share of ones: $\frac{\text{number of ones}}{n}$.` } },
      { say: 'Click parts to change them between pass and fail, and watch the mean.', see: 'zeroOne',
        ask: { q: 'There are 8 parts. How much does the mean go up each time one more part passes?', answer: 0.125, tol: 0.001, calc: () => 1 / 8, hint: 'One more pass adds 1 to the total. Then the total is divided by 8.', why: 'One part out of 8 is 1 ÷ 8 = 0.125. With 1,000 parts, one part would move it by only 0.001: each value has less say when there are more of them.' } },
      { say: 'Python counts **True as 1 and False as 0**. And `df[\'range_km\'] > 50` gives True or False for every bike.',
        ask: { q: 'So what does `(df[\'range_km\'] > 50).mean()` tell you?', options: ['The share of bikes that go further than 50 km', 'The average range of the bikes that go further than 50 km', 'How many bikes go further than 50 km'], answer: 0, why: 'It averages ones and zeros, so it is a share. `.sum()` would give the count. For the average range of those bikes you would first keep only their rows: `df[df[\'range_km\'] > 50][\'range_km\'].mean()`.' } },
    ],
    end: 'You can now turn any yes/no question about a table into a percentage: ask it, then take `.mean()`. Proportions, later in the lab, are nothing more than this mean.',
  },

  'stat-center': {
    title: 'Why the mean balances, and what each “middle” is best at',
    goal: 'The mean is called a balance point. You will see why it has to be, and find out what the median wins at instead.',
    steps: [
      { say: 'Three values: **2, 3, 10**.',
        ask: { q: 'What is their mean?', answer: 5, calc: () => avg([2, 3, 10]), hint: '(2 + 3 + 10) ÷ 3.', why: '15 ÷ 3 = 5. Notice that no value is 5: the mean does not have to be one of the values.' } },
      { say: 'Now measure how far each value is from 5, keeping the sign: 2 − 5 = −3, 3 − 5 = −2, 10 − 5 = 5.',
        ask: { q: 'Add those three distances. What is the total?', answer: 0, calc: () => powerSum([2, 3, 10], 1), hint: '−3 − 2 + 5.', why: 'The two values below pull exactly as hard as the one above. That is what “balance point” means: the signed distances cancel.' } },
      { say: R`Is that luck? Call the total of the values $T$. Subtracting the mean from each of $n$ values takes away $\bar x$ a total of $n$ times, so the distances add up to $T - n\bar x$.`,
        ask: { q: R`But $\bar x$ is $T \div n$. So what is $n\bar x$?`, options: [R`$T$, so the distances always add up to 0`, R`$T \div n$, so it depends on the data`, R`$n$, so it depends on how many values there are`], answer: 0, why: R`$n \times \frac{T}{n} = T$, and $T - T = 0$. It works for any numbers at all. Dividing by $n$ is exactly what makes the balance happen.` } },
      { say: 'Now suppose you must guess **one number** for all three values, and you pay for each miss **squared**. Move the guess and find the cheapest one.', see: 'guess', seeProps: { cost: 'squared' },
        ask: { q: 'Which guess makes the squared total smallest?', answer: 5, calc: () => [...Array(121)].map((_, i) => i / 10).sort((a, b) => squares([2, 3, 10], a) - squares([2, 3, 10], b))[0], hint: 'Watch the curve: move the guess to its lowest point.', why: 'It is the mean. The smallest total is 9 + 4 + 25 = 38.' } },
      { say: R`Here is why no guess can beat it. Moving the guess away from the mean by $d$ always adds exactly $n d^2$ to the total, because the signed distances cancel and leave nothing else behind:

$$\sum (x_i - \text{guess})^2 = 38 + 3d^2$$`,
        ask: { q: 'Guess 7, which is 2 away from the mean. What is the squared total?', answer: 50, calc: () => squares([2, 3, 10], 7), hint: '38 + 3 × 2².', why: R`38 + 12 = 50. Check it directly: $(2-7)^2 + (3-7)^2 + (10-7)^2 = 25 + 16 + 9 = 50$. Since $3d^2$ is never negative, 38 is the least it can be.` } },
      { say: 'Now pay for the plain distance, not its square. Find the cheapest guess again.', see: 'guess', seeProps: { cost: 'plain' },
        ask: { q: 'Which guess is cheapest now?', answer: 3, calc: () => [...Array(121)].map((_, i) => i / 10).sort((a, b) => distances([2, 3, 10], a) - distances([2, 3, 10], b))[0], hint: 'The lowest point of this curve is at one of the values.', why: 'It is the **median**. From 3, a step to the right gets you 1 closer to one value but 1 further from two. A step to the left does the same the other way round. With as many values on each side, no step helps.' } },
      { say: 'Replace the 10 by **100**.',
        ask: { q: 'What are the mean and median now?', options: ['Mean 35, median 3', 'Mean 35, median 35', 'Mean 5, median 3'], answer: 0, why: 'The mean must keep the distances balanced, so it has to run after the far value: 105 ÷ 3 = 35. The median only counts how many values are on each side, and that did not change.' } },
    ],
    end: 'The mean is the number with the smallest squared misses. The median is the number with the smallest plain misses. Regression, later on, is the first idea again, with a line in place of a number.',
  },

  'stat-spread': {
    title: 'Why divide by n − 1',
    goal: 'The most asked question in statistics. You will settle it by listing every sample there is, then find the reason.',
    steps: [
      { say: 'Take a tiny population, so that we can know the truth: **2, 4, 6**. Its mean is 4.',
        ask: { q: 'Its true variance is the average squared distance from 4. What is it?', answer: 2.67, tol: 0.01, calc: () => squares([2, 4, 6]) / 3, hint: '(4 + 0 + 4) ÷ 3.', why: '8 ÷ 3 = 2.67. We have the whole population, so dividing by n is right here. Remember 2.67: it is the number a sample should find.' } },
      { say: 'Now pretend you can only see **two** values, drawn at random (the first goes back before the second is drawn). Say you got 2 and 4. Their mean is 3.',
        ask: { q: 'Divide the squared distances from 3 by n = 2. What variance do you get?', answer: 1, calc: () => everySample([2, 4, 6]).find(s => s.values.join() === '2,4').overN, hint: '(1 + 1) ÷ 2.', why: '1, much less than the true 2.67. One sample can be unlucky, so let us look at all of them.' } },
      { say: 'There are only 9 possible samples of two. Deal them all.', see: 'everySample',
        ask: { q: 'Averaged over all 9 samples, what does dividing by n give?', answer: 1.33, tol: 0.01, calc: () => avg(everySample([2, 4, 6]).map(s => s.overN)), hint: 'Press “Deal all nine” and read the average at the foot of the ÷ n column.', why: '1.33, exactly half of the true 2.67. This is not bad luck: we used every sample there is. Dividing by n is too small **on average**. Dividing by n − 1 gives 2.67, exactly right.' } },
      { say: 'Why too small? The distances were measured from the sample’s **own** mean, not from the true mean 4.',
        ask: { q: 'You saw in the last lesson that a set of values has the smallest squared total around its own mean. So measuring from the sample’s mean gives a total that is…', options: ['never more than the total around the true mean', 'sometimes more, sometimes less', 'always the same as around the true mean'], answer: 0, why: 'The sample’s mean sits in the middle of its own sample, wherever that landed. No other centre, the true one included, can give a smaller total. So the squares come out too small, never too big.' } },
      { say: R`How much too small? Moving the centre from $\bar x$ to the true mean $\mu$ adds $n(\bar x - \mu)^2$. So

$$\underbrace{\sum (x_i - \mu)^2}_{\text{averages } n\sigma^2} = \sum (x_i - \bar x)^2 + \underbrace{n(\bar x - \mu)^2}_{\text{averages } \sigma^2}$$

The left side is $n$ squared distances, each averaging $\sigma^2$. The last part averages $\sigma^2$, whatever $n$ is. You can check it on the nine samples above.`,
        ask: { q: R`So what does $\sum (x_i - \bar x)^2$ average?`, options: [R`$n\sigma^2 - \sigma^2 = (n-1)\sigma^2$`, R`$n\sigma^2$`, R`$\sigma^2 \div n$`], answer: 0, why: R`Exactly one $\sigma^2$ goes missing: the price of using the sample's own mean. There are $n - 1$ lots of $\sigma^2$ in the total, so dividing by $n - 1$ gives $\sigma^2$.` } },
      { say: 'There is a second way to see it. The distances from the mean always add up to 0. So once you know all but one, the last one is forced.',
        ask: { q: 'Three values. Two of their distances from the mean are −3 and 1. What is the third?', answer: 2, calc: () => 0 - (-3 + 1), hint: 'All three must add up to 0.', why: 'It had to be 2. Three distances, but only **two** free ones. That is what “n − 1 degrees of freedom” means: how many are free to be anything.' } },
    ],
    end: 'Dividing by n − 1 is not a rule of thumb. It repairs, exactly, the damage done by measuring from the sample’s own mean. `ddof=1` in Python is that repair.',
  },

  'stat-boxplot': {
    title: 'Where a quartile sits, and why the fence is at 1.5',
    goal: 'Two numbers in this lesson look made up: (n − 1) × 0.25 and 1.5. Neither is.',
    steps: [
      { say: 'Line up 5 sorted values at positions 0, 1, 2, 3, 4. To walk from the first to the last takes **4 steps**, not 5: one fewer than there are values.',
        ask: { q: 'Q1 is a quarter of the way along that walk. At which position is it?', answer: 1, calc: () => 4 * 0.25, hint: 'A quarter of 4 steps.', why: 'Position 1, the second value. That is where (n − 1) × 0.25 comes from: n − 1 steps, and a quarter of them.' } },
      { say: 'Now 6 values: **10, 20, 40, 50, 60, 80**. The walk has 5 steps, and a quarter of 5 is 1.25: a quarter of the way from position 1 (the 20) to position 2 (the 40).',
        ask: { q: 'What is Q1?', answer: 25, calc: () => 20 + 0.25 * (40 - 20), hint: 'Start at 20 and go a quarter of the way to 40.', why: '20 + 0.25 × 20 = 25. This is all that “linear interpolation” means: go part of the way between two neighbours.' } },
      { say: 'Q3 is at position 3.75: 50 + 0.75 × 10 = 57.5. The box is 57.5 − 25 = 32.5 wide.',
        ask: { q: 'A typing slip turns the 80 into 800. What happens to the box?', options: ['Nothing: Q1 and Q3 use only the 20, 40, 50 and 60', 'It gets about ten times wider', 'Q3 moves and Q1 stays'], answer: 0, why: 'The quartiles only ask which values sit a quarter and three quarters of the way along. How far away the end value is makes no difference. The mean and the standard deviation would both jump.' } },
      { say: 'Tukey put the fences 1.5 box-widths beyond the box. Try other numbers on perfectly ordinary, bell-shaped data, with no outliers in it at all.', see: 'fences',
        ask: { q: 'With 1.5, about how many of 1,000 ordinary values are flagged?', answer: 7, tol: 1, calc: () => 1000 * flagged(1.5), hint: 'Set the slider to 1.5 and read the number per 1,000.', why: 'About 7 in 1,000. At 1 it would be 43, too many false alarms. At 2 it would be fewer than 1, so real oddities would slip through. 1.5 sits in between. Tukey is said to have put it this way: 1 is too small and 2 is too large.' } },
      { say: 'So even healthy data has points beyond the fences.',
        ask: { q: 'You measure 10,000 ordinary parts and about 70 fall outside the fences. What does that show?', options: ['Nothing unusual: about 7 in every 1,000 is what ordinary data gives', '70 parts are defective', 'The measurements must be wrong'], answer: 0, why: '7 in 1,000 is 70 in 10,000. With a lot of data, points beyond the fences are expected. Look at them; don’t delete them.' } },
    ],
    end: 'Quartiles are places on a walk, so far-off values can’t drag them. The 1.5 is a chosen trade between false alarms and missed oddities.',
  },

  'stat-histograms': {
    title: 'Why area, not height',
    goal: 'A histogram bar’s height is only honest when all bins are the same width. Here is what it really shows.',
    steps: [
      { say: '40 delivery trips. 20 were between 0 and 10 km. The other 20 were between 10 and 50 km. As plain counts, the two bars are equally tall.',
        ask: { q: 'The second bin is 40 km wide. How many trips is that for each km?', answer: 0.5, calc: () => 20 / 40, hint: '20 trips spread over 40 km.', why: 'Half a trip per km, against 20 ÷ 10 = 2 per km in the first bin. Short trips are packed four times as tightly, and equal bars hide it.' } },
      { say: 'Switch between the two ways of drawing the bars.', see: 'bins',
        ask: { q: 'What stays honest when the bins have different widths?', options: ['Making each bar’s area show its count', 'Making each bar’s height show its count', 'Making all the bars equally tall'], answer: 0, why: 'The eye reads the amount of ink, which is the area. So height must be count ÷ width: then width × height gives the count back.' } },
      { say: R`Go one step further and divide by the number of values as well:

$$\text{height} = \frac{\text{count}}{n \times \text{width}}$$

This is called **density**. For the first bar: 20 ÷ (40 × 10) = 0.05.`,
        ask: { q: 'What is the density of the second bar?', answer: 0.0125, tol: 0.0004, calc: () => 20 / (40 * 40), hint: '20 ÷ (40 × 40).', why: '0.0125. On its own that number means little. Its area does the work: 0.0125 × 40 = 0.5, half of all trips.' } },
      { say: 'The areas are 0.05 × 10 = 0.5 and 0.0125 × 40 = 0.5.',
        ask: { q: 'What do all the areas in a density histogram add up to, for any data?', answer: 1, calc: () => 0.05 * 10 + 0.0125 * 40, hint: 'Each area is the share of values in that bin. Together the bins hold all of them.', why: 'Each area is one bin’s share, and the shares make 1: everything. This is the bridge to module 2, where the bars become a smooth curve and **area under the curve is probability**.' } },
      { say: 'Now Sturges’ rule. The ideal bell shape made of whole numbers comes from Pascal’s triangle: 3 bins hold 1, 2, 1 (4 values), 4 bins hold 1, 3, 3, 1 (8 values), 5 bins hold 1, 4, 6, 4, 1 (16 values).',
        ask: { q: 'Each new bin doubles the number of values. How many values suit 6 bins?', answer: 32, calc: () => 2 ** 5, hint: 'Double 16.', why: R`32, the size of the e-bike fleet. So $k$ bins suit $2^{k-1}$ values. Turned round, $n$ values suit $k = 1 + \log_2 n$ bins: $\log_2$ just counts the doublings.` } },
    ],
    end: 'Read a histogram by area. Sturges’ rule says: one more bin each time the data doubles.',
  },

  'stat-shape': {
    title: 'Why cubing finds the tail',
    goal: 'Skewness needs a number that knows left from right. You will find out why the first two tries fail and the third works.',
    steps: [
      { say: 'Five values with a long right tail. Their distances from the mean are **−2, −1, −1, 0, 4**.',
        ask: { q: 'First try: add the distances. What do you get?', answer: 0, calc: () => powerSum([-2, -1, -1, 0, 4], 1), hint: '−2 − 1 − 1 + 0 + 4.', why: 'Always 0, for any data, because the mean is the balance point. This can’t tell a tail from no tail.' } },
      { say: 'Second try: square them first. 4 + 1 + 1 + 0 + 16 = 22.',
        ask: { q: 'Flip the data so the tail is on the left: 2, 1, 1, 0, −4. What do the squares add up to?', answer: 22, calc: () => powerSum([2, 1, 1, 0, -4], 2), hint: 'A minus sign disappears when you square.', why: '22 again. Squares measure how spread out the data is, but they can’t see which side the tail is on.' } },
      { say: 'Third try: cube them. A cube keeps its sign: (−2)³ = −8, but 4³ = 64.',
        ask: { q: 'What do the cubes of −2, −1, −1, 0, 4 add up to?', answer: 54, calc: () => powerSum([-2, -1, -1, 0, 4], 3), hint: '−8 − 1 − 1 + 0 + 64.', why: '54, clearly positive. The one far value gives 64, and the four near ones together only −10. Cubing makes far values count enormously, **and** keeps their side.' } },
      { say: 'Change the power and flip the data.', see: 'powers',
        ask: { q: 'With power 3, what does flipping the data do to the total?', options: ['It turns 54 into −54', 'It stays 54', 'It becomes 0'], answer: 0, why: 'Positive means a tail on the right, negative a tail on the left, and near 0 means the two sides match. That is the whole idea of skewness.' } },
      { say: R`One thing is left: 54 is in cubed units, so measuring in metres instead of km would make it a billion times bigger. Divide the average cube by the standard deviation cubed, and the units cancel. Here the average cube is 54 ÷ 5 = 10.8, and the standard deviation (dividing by n) is $\sqrt{22 \div 5} = 2.098$.`,
        ask: { q: R`What is $10.8 \div 2.098^3$?`, answer: 1.17, tol: 0.02, calc: () => (54 / 5) / Math.sqrt(22 / 5) ** 3, hint: '2.098 × 2.098 × 2.098 is about 9.23.', why: 'About 1.17: strongly right-skewed. pandas’ `.skew()` also corrects for small samples, much like n − 1, so for these five values it says 1.74. With hundreds of values the two agree.' } },
    ],
    end: 'Power 1 always gives 0, power 2 gives spread, power 3 gives the side of the tail. Each power answers a different question.',
  },

  'stat-scatter': {
    title: 'Where r comes from, and why it can’t pass 1',
    goal: 'You will build the correlation from nothing, then prove that no data in the world can give 1.2.',
    steps: [
      { say: 'Three points: (1, 2), (2, 4), (3, 9). The mean of x is 2 and the mean of y is 5. The distances from the means are −1, 0, 1 for x and −3, −1, 4 for y.',
        ask: { q: 'Multiply each point’s two distances and add up the three results. What do you get?', answer: 7, calc: () => total([[-1, -3], [0, -1], [1, 4]].map(([a, b]) => a * b)), hint: '(−1)(−3) + (0)(−1) + (1)(4).', why: '3 + 0 + 4 = 7. Both ends gave a plus: low with low, and high with high.' } },
      { say: 'Each product is the area of a rectangle from the centre to the point. Same side in both directions: plus. Opposite sides: minus. Drag the points.', see: 'products',
        ask: { q: 'You want a **negative** total. Where should most points be?', options: ['Top left and bottom right', 'Top right and bottom left', 'All near the centre'], answer: 0, why: 'There, one distance is positive and the other negative, so the product is negative: when x is high, y is low.' } },
      { say: 'The total has a problem: it depends on the units. Measure y in grams instead of kilograms and every y distance is 1,000 times bigger, so the total is too. Dividing by the size of the x distances and the size of the y distances cancels that:\n\n$$r = \\frac{\\text{total of the products}}{\\sqrt{\\text{squared x distances}}\\;\\sqrt{\\text{squared y distances}}}$$\n\nThe squared x distances add up to 2 and the squared y distances to 26.',
        ask: { q: R`What is $r = 7 \div \sqrt{2 \times 26}$?`, answer: 0.97, tol: 0.01, calc: () => correlation([[1, 2], [2, 4], [3, 9]]), hint: '√52 is about 7.21.', why: '0.97. Grams or kilograms, it is now the same: the 1,000 is on the top and on the bottom.' } },
      { say: R`Why can it never pass 1? Divide each x distance by $\sqrt{2}$ and call it $u$. Divide each y distance by $\sqrt{26}$ and call it $v$. Now the $u^2$ add up to 1, the $v^2$ add up to 1, and $r$ is just the total of $u \times v$.

Squares are never negative, so $\sum (u - v)^2 \ge 0$. Multiply it out:

$$\underbrace{\sum u^2}_{1} + \underbrace{\sum v^2}_{1} - 2\underbrace{\sum uv}_{r} \ge 0$$`,
        ask: { q: R`So $2 - 2r \ge 0$. What is the largest $r$ can be?`, answer: 1, calc: () => 2 / 2, hint: '2r can be at most 2.', why: 'At most 1. The same steps with u + v show it is at least −1. That is a proof: it covers every data set there could ever be.' } },
      { say: R`When is it exactly 1? Only when $\sum (u - v)^2$ is exactly 0.`,
        ask: { q: 'What does that say about the points?', options: ['u = v for every point, so they all lie on one straight, rising line', 'The points are all the same', 'x and y have the same units'], answer: 0, why: 'A sum of squares is 0 only if each one is 0. So every y distance is the same multiple of its x distance, and that is a straight line. It also shows what r does **not** see: a perfect curve gives less than 1.' } },
    ],
    end: 'r is a total of products with the units taken out. It measures closeness to a straight line, and nothing else.',
  },

  'stat-charts': {
    title: 'How big a lie a cut axis tells',
    goal: 'A bar chart that does not start at 0 exaggerates. You can work out by exactly how much.',
    steps: [
      { say: 'Line A made 50 parts an hour and line B made 54. Bars starting at 0 are 50 and 54 units long.',
        ask: { q: 'How many times as long is B’s bar?', answer: 1.08, tol: 0.005, calc: () => 54 / 50, hint: '54 ÷ 50.', why: '1.08 times: B is 8% better, and it looks 8% better. The picture and the numbers agree.' } },
      { say: 'Now start the axis at 48. Only the part of each bar above 48 is drawn: 2 units for A and 6 for B.',
        ask: { q: 'How many times as long does B’s bar look now?', answer: 3, calc: () => (54 - 48) / (50 - 48), hint: '6 ÷ 2.', why: '3 times as long, from the same numbers. Cutting off the same amount from both bars takes a far bigger share of the shorter one.' } },
      { say: R`In general, starting the axis at $c$ makes the bars look like $(54 - c)$ and $(50 - c)$. Move the start.`, see: 'cut',
        ask: { q: 'Where would the axis have to start for B to look exactly twice as long as A?', answer: 46, calc: () => 2 * 50 - 54, hint: 'You need 54 − c to be twice 50 − c. Try it on the slider.', why: 'At 46 the bars are 4 and 8. With this formula you can check any chart in the news: read the two numbers and where the axis starts.' } },
      { say: 'Line charts often start somewhere other than 0, and that can be fine.',
        ask: { q: 'Why is it different for a line chart?', options: ['A bar says its value with its length; a line says it with its position and slope', 'Line charts are always more accurate', 'Readers never look at the axis of a line chart'], answer: 0, why: 'Cutting a bar changes its length, which is the message. A point on a line keeps its place against the axis. Still, a very narrow axis can make a calm line look wild, so label it clearly.' } },
    ],
    end: 'The exaggeration is (b − c) ÷ (a − c), and it grows without limit as the start of the axis comes up to the shorter bar.',
  },

  'stat-sampling': {
    title: 'Why more data can’t cure a biased sample',
    goal: 'A sample’s error has two parts. Only one of them shrinks.',
    steps: [
      { say: 'Weigh 25 parts and average them. Each part differs from the true mean by luck, typically by 10 g. In a total of 25, the lucky and unlucky parts partly cancel. The rule is that **variances add**: 25 parts, each with variance 10² = 100, give the total a variance of 2,500.',
        ask: { q: 'So by how much is the total typically off? (Take the square root.)', answer: 50, calc: () => Math.sqrt(25 * 100), hint: '√2500.', why: '50 g, not 250 g. If all the errors went the same way they would reach 250. Because they partly cancel, the total grows only with √25 = 5, not with 25.' } },
      { say: 'The mean is the total divided by 25.',
        ask: { q: 'By how much is the mean typically off?', answer: 2, calc: () => Math.sqrt(25 * 100) / 25, hint: '50 ÷ 25.', why: R`2 g. That is $10 \div \sqrt{25}$. In general, luck leaves the mean off by about $\sigma \div \sqrt{n}$.` } },
      { say: 'You want to halve that error.',
        ask: { q: 'How many parts do you need to weigh to get from 2 g down to 1 g?', answer: 100, calc: () => (10 / 1) ** 2, hint: 'You need 10 ÷ √n = 1.', why: '√100 = 10, so 100 parts: **four times** as many for half the error. That is why precision gets expensive.' } },
      { say: 'Now the scale itself reads 2 g too heavy, on every part. Raise the number of parts.', see: 'biasLuck',
        ask: { q: 'With 10,000 parts, about how far off is the mean?', answer: 2, tol: 0.05, calc: () => Math.sqrt(2 ** 2 + (10 / 100) ** 2), hint: 'Luck is down to 10 ÷ 100 = 0.1 g. What is left?', why: 'Still 2 g. Luck cancels because it goes both ways. The scale’s error goes the same way every time, so there is nothing to cancel it.' } },
      { say: 'A survey of e-bike riders is sent only to members of a racing club. The first 200 answers suggest that riders average 60 km a day.',
        ask: { q: 'The team wants to send it to 20,000 members to be sure. What will that do?', options: ['Give a very precise answer to the wrong question', 'Remove the bias, because the sample is large', 'Nothing at all'], answer: 0, why: 'Luck shrinks, and the lean towards racers stays. A small random sample of all riders beats a huge sample of the wrong people.' } },
    ],
    end: 'Error = luck + bias. Luck shrinks like 1 ÷ √n. Bias does not shrink at all, so fix how you choose before you choose more.',
  },
}
