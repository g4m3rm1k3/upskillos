// "Why it works" for module 2: the rules of chance and the four curves, worked out by the learner.
// The format is described at the top of describeWhys.js.
import { DISTRIBUTIONS } from '../bench/distributions.js'
import { afterFlag, arrangements, avg, expected, choose, dice, normalBelow, squares, total } from '../whyMaths.js'

const R = String.raw
const EIGHT = [2, 4, 4, 4, 5, 5, 7, 9]
const DIE = [15, 7, 9, 11, 6, 12]

export const probabilityWhys = {
  'stat-prob-rules': {
    title: 'Why “or” subtracts and “and” multiplies',
    goal: 'Both rules come from counting squares on one small board. Then you will use them on a bet that fooled gamblers for years.',
    steps: [
      { say: 'Two dice can land in 6 × 6 = 36 ways, one square each. Turn on **first die is 6** and **second die is 6**, and look for the square that belongs to both.', see: 'dice',
        ask: { q: 'How many squares have at least one six?', answer: 11, calc: () => dice((a, b) => a === 6 || b === 6), hint: 'Count the coloured squares, each one once.', why: '6 squares in the row plus 6 in the column is 12, but the corner (6, 6) was counted twice. So 6 + 6 − 1 = 11.' } },
      { say: R`Dividing every count by 36 turns that into the rule: $P(A \text{ or } B) = P(A) + P(B) - P(A \text{ and } B)$.`,
        ask: { q: 'When can you leave out the last term?', options: ['When A and B can never happen together', 'When A and B are independent', 'When A and B are equally likely'], answer: 0, why: 'With no shared squares, nothing was counted twice. Independent events **do** share squares: “first is 6” and “second is 6” are independent, and they share the corner.' } },
      { say: 'Now “and”. Keep only the squares where the first die is 6. That is one row: 1/6 of the board.',
        ask: { q: 'What fraction of the squares **in that row** also have a six on the second die?', options: ['1/6', '1/36', '1/2'], answer: 0, why: R`One square of the six. So “both” is 1/6 **of** 1/6 of the board, and “a share of a share” is a multiplication: $\frac16 \times \frac16 = \frac1{36}$.` } },
      { say: 'Multiplying the two plain chances worked because the second die ignores the first. Try a pair that is linked: A is “first die is 6”, with chance 1/6. B is “the total is 12”, with chance 1/36.',
        ask: { q: 'How many of the 36 squares are in both A and B?', answer: 1, calc: () => dice((a, b) => a === 6 && a + b === 12), hint: 'A total of 12 needs two sixes.', why: R`One square, so the chance of both is 1/36. Multiplying would have said $\frac16 \times \frac1{36} = \frac1{216}$, which is far too small. Inside the first-is-6 row, a total of 12 has chance 1/6, not 1/36: knowing A changed B.` } },
      { say: 'A famous bet: **throw one die 4 times, and win if you see at least one six.** Counting the ways to win is messy, so count the one way to lose: no six, four times in a row.',
        ask: { q: 'What is the chance of no six in 4 throws?', answer: 0.482, tol: 0.002, calc: () => (5 / 6) ** 4, hint: 'Each throw misses with chance 5/6, and the throws are independent: 5/6 × 5/6 × 5/6 × 5/6.', why: '625/1296 = 0.482. So you win with chance 1 − 0.482 = 0.518: slightly better than even.' } },
      { say: 'Many people argue: “1/6 per throw, 4 throws, so 4/6.”',
        ask: { q: 'Which fact shows that adding must be wrong?', options: ['Six throws would then give 6/6, a guaranteed six', 'The die has no memory', '4/6 is more than one half'], answer: 0, why: 'You can throw six times and see no six at all. Adding counts the games with two sixes twice, those with three sixes three times, and so on: it is the corner square again.' } },
    ],
    end: '“Or” adds and takes away what was counted twice. “And” takes a share of a share. “At least one” is easiest as 1 minus none.',
  },

  'stat-conditional': {
    title: 'Bayes’ theorem is two piles of parts',
    goal: 'You will find the answer by counting parts, then watch the famous formula fall out of the same numbers.',
    steps: [
      { say: 'A lot has **1,000 parts** and **2%** are defective. A camera flags **90%** of the defective parts, and wrongly flags **10%** of the good ones.',
        ask: { q: 'How many defective parts get flagged?', answer: 18, calc: () => 1000 * 0.02 * 0.9, hint: 'First find how many are defective: 2% of 1,000. Then take 90% of those.', why: '20 parts are defective, and 90% of 20 is 18.' } },
      { say: 'The other 980 parts are good.',
        ask: { q: 'How many good parts get flagged by mistake?', answer: 98, calc: () => 1000 * 0.98 * 0.1, hint: '10% of 980.', why: 'Far more than 18. The false-alarm rate is small, but it applies to a very large pile.' } },
      { say: 'Someone hands you a part from the flagged bin. The bin is all you need to think about now: “**given** it was flagged” means the other 884 parts no longer count.',
        ask: { q: 'What is the chance that it is really defective?', answer: 0.155, tol: 0.002, calc: () => afterFlag(0.02, 0.9, 0.1), hint: 'The bin holds 18 defective and 98 good parts.', why: R`$18 \div (18 + 98) = 18 \div 116 = 0.155$. A “90% camera”, and about 5 in 6 of its flags are wrong.` } },
      { say: R`Divide the top and bottom of $\frac{18}{116}$ by the 1,000 parts: $\frac{0.018}{0.116}$. The bottom is $P(\text{flagged})$.`,
        ask: { q: 'Where does the 0.018 on top come from?', options: ['0.90 × 0.02: caught, times how common defects are', '0.90 × 0.10: caught, times false alarms', '0.02 × 0.10: defects, times false alarms'], answer: 0, why: R`So the fraction reads $\frac{P(\text{flagged} \mid \text{defective}) \times P(\text{defective})}{P(\text{flagged})}$. That is Bayes’ theorem. You used it before you saw it.` } },
      { say: 'Keep the same camera, and change how common defects are.', see: 'flags',
        ask: { q: 'At what percentage of defective parts is a flag right exactly half the time?', answer: 10, unit: '%', calc: () => [...Array(50)].map((_, i) => i + 1).sort((a, b) => Math.abs(afterFlag(a / 100, 0.9, 0.1) - 0.5) - Math.abs(afterFlag(b / 100, 0.9, 0.1) - 0.5))[0], hint: 'Move the slider until the two piles are the same size.', why: 'With 100 defective and 900 good parts, the camera flags 90 of each. The camera did not change at all: how common defects are decides what its flag is worth.' } },
      { say: 'Back to 2%. Put the 116 flagged parts through a **second, independent** check with the same rates. It flags 90% of the 18 (16.2 on average) and 10% of the 98 (9.8).',
        ask: { q: 'What is the chance that a part flagged twice is defective?', answer: 0.623, tol: 0.005, calc: () => afterFlag(afterFlag(0.02, 0.9, 0.1), 0.9, 0.1), hint: '16.2 ÷ (16.2 + 9.8).', why: 'From 2%, to 16%, to 62%. Each piece of evidence updates the last answer. This only works if the second check makes its own mistakes: a copy of the same camera would be fooled by the same parts.' } },
    ],
    end: 'When a “given that” question looks hard, imagine 1,000 parts, sort them into piles, and look only at the pile you were given.',
  },

  'stat-counting': {
    title: 'Why choosing divides by k!',
    goal: 'The formula for “n choose k” looks like magic. It is really: list too many, then divide by how many times you listed each one.',
    steps: [
      { say: 'Four people: **A, B, C, D**. You fill three different jobs, one after the other.',
        ask: { q: 'In how many ways can you fill the three jobs?', answer: 24, calc: () => arrangements(['A', 'B', 'C', 'D'], 3).length, hint: '4 people for the first job, then 3 are left, then 2.', why: '4 × 3 × 2 = 24. You multiply because **each** first pick leaves 3 second picks, and each of those leaves 2.' } },
      { say: 'Now you only need a team of three, with no separate jobs. Sort the 24 lists into teams.', see: 'teams',
        ask: { q: 'How many times was each team listed?', answer: 6, calc: () => arrangements(['A', 'B', 'C', 'D'], 3).filter(o => [...o].sort().join('') === 'ABC').length, hint: 'Press “Sort into teams” and count one row.', why: 'Three people can be put in order in 3 × 2 × 1 = 6 ways, so every team appears 3! = 6 times.' } },
      { say: 'So the 24 lists are really 24 ÷ 6 = 4 teams. The same idea works for a sample of **3 parts from 20**: count the orders, then divide by 3!.',
        ask: { q: 'How many different samples of 3 are there?', answer: 1140, calc: () => choose(20, 3), hint: '20 × 19 × 18 = 6,840. Then divide by 6.', why: '6,840 ÷ 6 = 1,140.' } },
      { say: R`The textbook writes $\frac{20!}{3!\,17!}$. Those numbers are enormous, yet the answer is the same.`,
        ask: { q: 'What does the 17! do?', options: [R`It cancels the end of 20!, leaving 20 × 19 × 18`, 'It counts the orders of the 3 chosen parts', 'It removes the samples with repeated parts'], answer: 0, why: R`$20! = 20 \times 19 \times 18 \times 17!$. Dividing by 17! is just a short way to write “stop after three picks”.` } },
      { say: 'Choosing 3 parts to test is also choosing 17 parts to leave behind.',
        ask: { q: 'So how many ways are there to choose 17 from 20?', answer: 1140, calc: () => choose(20, 17), hint: 'Every choice of 3 leaves exactly one group of 17.', why: 'The same 1,140: each sample is paired with its leftovers. That is why 3! and 17! sit side by side in the formula and can be swapped.' } },
      { say: R`One loose end: 0!. There is exactly **one** way to choose all 3 of 3 things, and the formula says $\frac{3!}{3!\,0!}$.`,
        ask: { q: 'What must 0! be for the formula to give 1?', answer: 1, calc: () => 6 / (6 * choose(3, 3)), hint: '6 ÷ (6 × 0!) has to equal 1.', why: 'It also makes sense by itself: there is one way to put nothing in order, which is to do nothing.' } },
    ],
    end: 'Count with order, then divide by the number of orders each choice was counted in. You never have to remember the formula if you remember that.',
  },

  'stat-random-vars': {
    title: 'Where the binomial and Poisson formulas come from',
    goal: 'Each piece of the binomial formula has a job. You will build it from single parts, then slice time thinner and thinner to get the Poisson.',
    steps: [
      { say: 'Each part is defective with chance **0.1**, independently. You check three, and they come out **good, good, bad**.',
        ask: { q: 'What is the chance of exactly that sequence?', answer: 0.081, tol: 0.0005, calc: () => 0.9 * 0.9 * 0.1, hint: 'Independent, so multiply: 0.9 × 0.9 × 0.1.', why: R`0.081. In the formula this is $p^k(1-p)^{n-k}$: one factor of 0.1 for each bad part and one of 0.9 for each good part.` } },
      { say: 'But “one bad part” does not say which one. Look at all eight sequences and pick out those with exactly one bad part.', see: 'sequences',
        ask: { q: 'What is the chance of exactly one bad part in three?', answer: 0.243, tol: 0.001, calc: () => 3 * 0.081, hint: 'Three sequences have one bad part, and each has chance 0.081.', why: R`3 × 0.081 = 0.243. The 3 is $\binom31$: which one of the three places is bad. So the formula is **how many sequences × the chance of each one**.` } },
      { say: 'All the sequences with one bad part had the same chance, even though the bad part sat in different places.',
        ask: { q: 'Why?', options: ['They multiply the same numbers in a different order', 'All eight sequences are equally likely', 'The chance of a bad part is the same as a good one'], answer: 0, why: '0.1 × 0.9 × 0.9 = 0.9 × 0.1 × 0.9. Without this, one multiplication could not stand in for all of them. The eight sequences are **not** equally likely: all good has chance 0.729.' } },
      { say: 'Now the mean. Score each part 1 if bad and 0 if good. One part scores 1 × 0.1 + 0 × 0.9 = 0.1 on average.',
        ask: { q: 'In a sample of 50 such parts, how many bad ones do you expect on average?', answer: 5, calc: () => 50 * expected([[1, 0.1], [0, 0.9]]), hint: '50 parts, each worth 0.1 on average.', why: R`50 × 0.1 = 5. The number of bad parts is the sum of the scores, and averages add up. That is why the mean is $np$.` } },
      { say: 'Scratches on a panel are different: there is no fixed number of tries. So make some. Cut the panel into n small squares, each scratched with chance 2/n, so that the average is always 2 scratches. Slice it finer and finer.', see: 'slices',
        ask: { q: 'What does the chance of **no scratch at all** settle at?', answer: 0.135, tol: 0.003, calc: () => (1 - 2 / 100000) ** 100000, hint: 'Move the slider all the way to the right and read the chance.', why: R`0.135, which is $e^{-2}$. The number $e$ is what appears whenever something is cut into endlessly many small chances: $(1 - \frac{\lambda}{n})^n$ settles at $e^{-\lambda}$. That is the $e^{-\lambda}$ in the Poisson formula.` } },
      { say: 'So the Poisson is a binomial with a huge n and a tiny p.',
        ask: { q: 'Which count would the Poisson suit best?', options: ['Breakdowns in a month', 'Bad parts in a sample of 3', 'Heads in 10 coin flips'], answer: 0, why: 'A breakdown could come at any of a huge number of moments, each very unlikely. The other two have a small, fixed number of tries, which is the binomial.' } },
    ],
    end: 'Binomial: how many sequences, times the chance of each. Poisson: the same thing with endlessly many tiny chances.',
  },

  'stat-normal': {
    title: 'Why one curve is enough for every bell shape',
    goal: 'Bottles in millilitres and shafts in thousandths of a millimetre share one table. You will see what the z-score does to make that true.',
    steps: [
      { say: 'Eight values: **2, 4, 4, 4, 5, 5, 7, 9**. Treat them as the whole population. Their mean is 5 and their standard deviation is 2.',
        ask: { q: 'What is the z-score of 9?', answer: 2, calc: () => (9 - avg(EIGHT)) / Math.sqrt(squares(EIGHT) / 8), hint: '(9 − 5) ÷ 2.', why: '9 is 4 above the mean, and that is two standard deviations of 2.' } },
      { say: 'Do that to all eight: −1.5, −0.5, −0.5, −0.5, 0, 0, 1, 2.',
        ask: { q: 'What is the mean of the eight z-scores?', answer: 0, calc: () => avg(EIGHT.map(x => (x - 5) / 2)), hint: 'Add them: the negatives make −3 and the positives make 3.', why: 'Subtracting the mean always moves the centre to 0, because the distances from a mean cancel.' } },
      { say: 'Now their spread. The squared z-scores are 2.25, 0.25, 0.25, 0.25, 0, 0, 1, 4.',
        ask: { q: 'What is their average? (It is the variance, since the mean is 0.)', answer: 1, calc: () => avg(EIGHT.map(x => ((x - 5) / 2) ** 2)), hint: 'They add up to 8, and there are 8 of them.', why: 'Variance 1, so standard deviation 1. Dividing by the standard deviation always does this. **Every** set of z-scores has mean 0 and standard deviation 1, whatever the units were.' } },
      { say: 'Sliding and stretching a curve carries its area along. Change the mean and the standard deviation, and watch the shaded share.', see: 'stretch',
        ask: { q: 'What happens to the share above the line while z stays at 1.5?', options: ['It stays the same', 'It grows when the curve gets wider', 'It shrinks when the mean goes up'], answer: 0, why: 'The curve gets twice as wide and half as tall, so each strip keeps its area. Only z decides the share. That is why one table, or one `norm.cdf`, is enough.' } },
      { say: 'Bottles are filled to 500 ml with standard deviation 4 ml. The share of a bell curve below z = 1.5 is 0.933.',
        ask: { q: 'What share of bottles hold **more** than 506 ml?', answer: 0.067, tol: 0.001, calc: () => 1 - normalBelow((506 - 500) / 4), hint: 'First check that z is 1.5. Then you want the part that is not below.', why: '(506 − 500) ÷ 4 = 1.5, and 1 − 0.933 = 0.067. About 1 bottle in 15.' } },
      { say: 'Going backwards: 95% of the curve lies below z = 1.645. You want only 5% of bottles above a warning line.',
        ask: { q: 'At how many ml should the line be?', answer: 506.58, tol: 0.02, unit: 'ml', calc: () => 500 + 4 * 1.645, hint: 'Undo the z-score: multiply by the standard deviation, then add the mean.', why: R`$500 + 1.645 \times 4 = 506.58$. The z-score subtracts then divides, so undoing it multiplies then adds: $x = \mu + z\sigma$.` } },
    ],
    end: 'A z-score takes away the centre and the units. What is left is “how many standard deviations”, and that is all a bell curve cares about.',
  },

  'stat-t-chi-f': {
    title: 'Why t has fat tails, and what chi-square and F should be',
    goal: 'These curves look unrelated. Each one answers “how big would this number be if nothing were going on?”, and you can work that out.',
    steps: [
      { say: R`Four parts have a mean that is **1** away from the target. If you knew the true standard deviation, $\sigma = 2$, you would divide by $\sigma/\sqrt n = 2/2 = 1$ and get z = 1. But you only have the sample’s own $s$, and in a small sample it can easily come out too small.`,
        ask: { q: 'Suppose s comes out as 1. What is t?', answer: 2, calc: () => 1 / (1 / Math.sqrt(4)), hint: 't = 1 ÷ (s ÷ √4).', why: '1 ÷ 0.5 = 2: twice as far out, and the parts are no further from the target. An unlucky s makes an ordinary result look extreme.' } },
      { say: 'So t lands far out more often than z does. See how much more often.', see: 'tails',
        ask: { q: 'With 4 degrees of freedom, what percentage of t values land beyond ±1.96?', answer: 12.2, tol: 0.15, unit: '%', calc: () => 200 * DISTRIBUTIONS.t.make({ df: 4 }).cdf(-1.96), hint: 'Set the slider to 4 and read the percentage.', why: 'For z it is 5%. Using 1.96 with five parts would give more than twice the false alarms you wanted, so the cutoff has to move out, to 2.78.' } },
      { say: 'Move the slider to the right, towards many degrees of freedom.',
        ask: { q: 'Why does t turn into z?', options: ['With more data, s is hardly ever far from σ', 'With more data, the sample mean gets bigger', 'With more data, the parts become normal'], answer: 0, why: 'The fat tails came only from s being unreliable. With 100 parts, s is close to σ almost every time, and t and z nearly agree.' } },
      { say: 'What are degrees of freedom? Five distances from their own mean must add up to 0. Four of them are **−2, 1, 3, −1**.',
        ask: { q: 'What is the fifth?', answer: -1, calc: () => -total([-2, 1, 3, -1]), hint: 'The four add up to 1. What brings the total to 0?', why: 'It had no choice. Five distances, but only 4 are free: df = n − 1 counts how many pieces of information about the spread you really have.' } },
      { say: R`**Chi-square** adds up squared z-scores. A z-score has mean 0 and variance 1, so $z^2$ is 1 on average.`,
        ask: { q: 'So what is the average of a chi-square with 5 degrees of freedom?', answer: 5, calc: () => DISTRIBUTIONS.chi2.make({ k: 5 }).mean, hint: 'It is 5 independent squared z-scores added up, and each is worth 1 on average.', why: 'The average of a chi-square is always its df. That gives you a quick check: a value near df is ordinary, and one several times df is not.' } },
      { say: 'A die thrown 60 times should show each face about 10 times. It showed **15, 7, 9, 11, 6, 12**.',
        ask: { q: R`Work out $\chi^2 = \sum \frac{(O-E)^2}{E}$.`, answer: 5.6, tol: 0.01, calc: () => total(DIE.map(o => (o - 10) ** 2 / 10)), hint: 'The differences are 5, −3, −1, 1, −4, 2. Square them, add them, divide by 10.', why: '56 ÷ 10 = 5.6. The six counts must add up to 60, so df is 5, and 5.6 is close to 5. This is just what a fair die does.' } },
      { say: '**F** divides one sample variance by another. Two machines have standard deviations 0.006 and 0.003.',
        ask: { q: 'What is F, with the larger one on top?', answer: 4, calc: () => (0.006 / 0.003) ** 2, hint: 'Square the standard deviations first, or square their ratio.', why: 'Twice the standard deviation is four times the variance. If the machines were equally steady, F would be somewhere around 1, so the question is how often luck alone reaches 4. With few parts, quite often.' } },
    ],
    end: 'If nothing is going on: t is near 0, chi-square is near its df, and F is near 1. Every test from here on asks how far from that your number is.',
  },
}
