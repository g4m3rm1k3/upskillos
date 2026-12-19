import numberLineUrl from '../diagrams/calc-number-line.svg?url';
import realNumberTypesUrl from '../diagrams/calc-real-number-types.svg?url';
import intervalNotationUrl from '../diagrams/calc-interval-notation.svg?url';
export default {
  id: 'ch0-real-numbers',
  slug: 'real-numbers',
  chapter: 0,
  order: 0,
  title: 'Real Numbers & the Number Line',
  subtitle: 'The universe calculus lives in',
  tags: ['real numbers', 'number line', 'integers', 'rationals', 'irrationals', 'inequalities', 'absolute value', 'intervals'],

  hook: {
    question: 'Can you ever write down the exact length of the diagonal of a unit square?',
    realWorldContext:
      'A square with side length 1 has a diagonal of length √2 ≈ 1.41421356… — but that decimal never terminates or repeats. ' +
      'The ancient Greeks discovered this and were horrified. Their entire philosophy of mathematics was built on the idea that ' +
      'all lengths could be expressed as fractions (ratios of whole numbers). ' +
      'They called numbers that couldn\'t be expressed as fractions "irrational" — literally meaning "without ratio." ' +
      'One legend says the mathematician Hippasus was drowned at sea for revealing this discovery. ' +
      'Today we know the irrational numbers are everywhere on the number line — in fact, in a precise sense, there are ' +
      'infinitely more irrational numbers than rational ones. Calculus lives in this complete, gapless world of real numbers.',
    previewVisualizationId: 'NumberLine',
    previewVisualizationProps: { showSets: true },
  },

  intuition: {
    blocks: [
      {
        type: 'prose',
        paragraphs: [
      'Imagine a perfectly straight ruler stretching infinitely in both directions. Every single point on that ruler corresponds to exactly one real number, and every real number corresponds to exactly one point. No gaps, no overlaps. This is the **real number line**, and it is the stage on which all of calculus plays out.',
      'The real numbers are built up in layers — like Russian nesting dolls, each family of numbers fitting inside the next.',
        ],
      },
      { type: 'image', src: numberLineUrl, alt: 'The real number line showing subsets and interval notation', caption: 'Every real number has a unique position; subsets nest as ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ.' },
      {
        type: 'prose',
        paragraphs: [
      '**Natural numbers ℕ = {1, 2, 3, 4, …}** — the counting numbers. These are the numbers you used first as a child. Note: some books include 0, some don\'t. For calculus, it rarely matters.',
      '**Integers ℤ = {…, −3, −2, −1, 0, 1, 2, 3, …}** — extend the naturals by including zero and negatives. The ℤ comes from the German word "Zahlen" meaning "numbers." You can add and subtract freely within ℤ.',
      '**Rational numbers ℚ = {p/q : p, q ∈ ℤ, q ≠ 0}** — all fractions. These include 1/2, −3/7, 5 (which equals 5/1), and 0.333… (which equals 1/3). The key test: a decimal is rational if and only if it terminates (like 0.25 = 1/4) or eventually repeats in a cycle (like 0.142857142857… = 1/7). The ℚ comes from "quotient."',
        ],
      },
      { type: 'image', src: realNumberTypesUrl, alt: 'Nested boxes: counting numbers inside whole numbers inside rationals inside the reals, with the irrationals in a box of their own', caption: 'The number system nests: every natural number is an integer, every integer is rational, and rationals plus irrationals fill the real line completely.' },
      {
        type: 'prose',
        paragraphs: [
      '**Irrational numbers** — the rest. Numbers like √2, √3, π, e, and ∛5 whose decimal expansions never terminate and never settle into a repeating pattern. Between any two rational numbers there is an irrational, and between any two irrationals there is a rational — they interleave everywhere, infinitely densely.',
      '**Real numbers ℝ = ℚ ∪ irrationals** — everything. The real line has no "holes." This is the key property that separates ℝ from ℚ and makes calculus possible: every infinite decimal that seems like it "should" converge to something actually does converge to a real number.',
      'Why does this matter for calculus? Because limits, derivatives, and integrals all depend on the idea of numbers getting arbitrarily close together. If the number line had holes (like ℚ does), limits might "fall through" those holes and fail to exist. The completeness of ℝ is what prevents this.',
        ],
      },
      { type: 'image', src: intervalNotationUrl, alt: 'Table showing five interval types with number line diagrams and inequality equivalents', caption: 'Interval notation is shorthand for inequalities — brackets include endpoints, parentheses exclude them, and infinity always uses parentheses.' },
    ],
    callouts: [
      {
        type: 'prior-knowledge',
        title: 'You Already Know These Numbers',
        body: 'You count with natural numbers (1, 2, 3…), use negative numbers for temperatures and debts, use fractions for recipes and measurements, and use decimals for money. Real numbers are simply ALL of these — plus the "weird" ones like √2 and π — unified on a single, gapless number line.',
      },
      {
        type: 'intuition',
        title: 'The nesting hierarchy',
        body: 'ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ — each set is a proper subset of the next. Integers include naturals, rationals include integers, reals include everything.',
      },
      {
        type: 'tip',
        title: 'How to test if a decimal is rational',
        body: 'Terminating: 0.75 = 3/4. Repeating: 0.̄3 = 1/3. Neither (irrational): 0.10100100010000… (no pattern). If you cannot write it as p/q for integers p, q, it is irrational.',
      },
      {
        type: 'misconception',
        title: '√2 is NOT "approximately 1.414"',
        body: '√2 is an exact number — it is the precise length of the diagonal of a unit square. Writing 1.414 is an approximation. The real number √2 has infinitely many non-repeating decimals, but it is just as "real" as the number 3.',
      },
    ],
    visualizationId: 'NumberLine',
    visualizationProps: { showSets: true },
  },

  math: {
    prose: [
      'We describe subsets of the real line using **interval notation**. An interval is a connected set of real numbers — no gaps. There are four types, distinguished by whether the endpoints are included.',

      '**Open interval (a, b)** = {x ∈ ℝ : a < x < b}. Endpoints NOT included. Draw with open circles on the number line. Think of "open" as "the door is open — the endpoints escaped."',

      '**Closed interval [a, b]** = {x ∈ ℝ : a ≤ x ≤ b}. Both endpoints included. Draw with filled circles. Think of "closed" as "the door is shut — the endpoints are trapped inside."',

      '**Half-open intervals**: [a, b) includes a but not b; (a, b] includes b but not a.',

      '**Infinite intervals**: (a, ∞) means all x > a; (−∞, b] means all x ≤ b; (−∞, ∞) = ℝ. We always use parentheses next to ∞ because infinity is not a number — you can never "include" it.',

      'The **absolute value** |x| captures the idea of distance. It strips away the sign, keeping only the magnitude. This is why |x| ≥ 0 always. The absolute value satisfies the crucial **triangle inequality** |a + b| ≤ |a| + |b|, which you will use constantly in epsilon-delta proofs.',

      'Solving an absolute value inequality requires careful case analysis because the absolute value function behaves differently for positive and negative inputs:',
      '• |A| < c (for c > 0) means −c < A < c (a single interval)',
      '• |A| > c (for c > 0) means A > c OR A < −c (two separate rays)',
      '• |A| = c means A = c or A = −c (two solutions)',
    ],
    callouts: [
      {
        type: 'definition',
        title: 'Absolute Value',
        body: '|x| = \\begin{cases} x & \\text{if } x \\geq 0 \\\\ -x & \\text{if } x < 0 \\end{cases}',
      },
      {
        type: 'definition',
        title: 'Distance on the Number Line',
        body: '\\text{Distance between } a \\text{ and } b = |a - b| = |b - a|',
      },
      {
        type: 'theorem',
        title: 'Absolute Value as a Distance',
        body: '|x - c| < r \\iff x \\in (c - r,\\; c + r) \\\\ \\text{(all points within distance } r \\text{ of } c \\text{)}',
      },
    ],
    visualizationId: 'NumberLine',
    visualizationProps: { showIntervals: true },
  },

  rigor: {
    prose: [
      'The property that distinguishes ℝ from ℚ is called the **Completeness Axiom** (also called the Least Upper Bound Property). It is not a theorem — it is an axiom, a foundational assumption we take as the definition of the real numbers.',

      'First, some vocabulary: a set S is **bounded above** if there exists some number M with x ≤ M for all x ∈ S. We call M an **upper bound**. The **supremum** (least upper bound, written sup S) is the smallest upper bound — the tightest ceiling.',

      'For example, S = {x : x² < 2} = (−√2, √2). The number 5 is an upper bound. So is 2. So is 1.5. But the smallest upper bound is √2 itself. Is √2 in ℚ? No. So if we were working in ℚ, this set would have no supremum in ℚ — the "tightest ceiling" falls through a hole.',

      'The Completeness Axiom says this never happens in ℝ: every non-empty set bounded above has a supremum that is itself a real number.',

      'This is the engine behind the Intermediate Value Theorem, the Extreme Value Theorem, and ultimately the existence of definite integrals. Without completeness, the derivative might not equal zero at a local maximum (because the maximum might fall through a hole). Every major theorem in calculus depends on this axiom.',

      'A consequence: every **Cauchy sequence** (a sequence where terms get arbitrarily close to each other) converges to a real number. In ℚ, the sequence 1, 1.4, 1.41, 1.414, 1.4142, … is Cauchy but has no rational limit. In ℝ, it converges to √2.',
    ],
    callouts: [
      {
        type: 'theorem',
        title: 'Completeness Axiom (Least Upper Bound Property)',
        body: '\\text{Every non-empty subset } S \\subset \\mathbb{R} \\text{ that is bounded above} \\\\ \\text{has a supremum } \\sup S \\in \\mathbb{R}.',
      },
      {
        type: 'definition',
        title: 'Supremum and Infimum',
        body: '\\sup S = \\text{least upper bound of } S \\\\ \\inf S = \\text{greatest lower bound of } S \\\\ \\text{(infimum requires: }S\\text{ bounded below)}',
      },
      {
        type: 'tip',
        title: 'sup vs max',
        body: 'sup S always exists (in ℝ, if S is bounded above). max S exists only if the supremum is actually achieved by some element of S. Example: sup(0,1) = 1 but max(0,1) does not exist (1 ∉ (0,1)).',
      },
    ],
    visualizationId: null,
  },

  examples: [
    {
      id: 'ex-interval-notation',
      title: 'Writing Sets in Interval Notation',
      problem: 'Write the solution set of -3 < x \\leq 5 in interval notation, then describe it in words and draw it.',
      steps: [
        { expression: '-3 < x \\leq 5', annotation: 'Read the inequality carefully: x is STRICTLY greater than −3 (open left endpoint) and LESS THAN OR EQUAL TO 5 (closed right endpoint).', hints: ['Examine the inequality symbols: < indicates an open endpoint, <= indicates a closed endpoint.', 'The left side uses < so the interval starts just above -3, the right side uses <= so it includes 5.'] },
        { expression: '(-3,\\; 5]', annotation: 'Parenthesis at −3: not included. Bracket at 5: included. Always write left endpoint first.', hints: ['Use parentheses ( ) for open endpoints and brackets [ ] for closed endpoints.', 'Write the interval with the smaller number first, followed by the larger number.'] },
        { expression: '\\text{In words: all real numbers greater than } -3 \\text{ and at most } 5.', annotation: '', hints: ['Describe the interval verbally: greater than the left endpoint, less than or equal to the right endpoint.', 'Include that it\'s all real numbers in that range.'] },
        { expression: '\\text{On a number line: open circle at } -3, \\text{ filled circle at } 5, \\text{ shaded between.}', annotation: '', hints: ['For number line representation: open circle for excluded points, filled circle for included points.', 'Shade the region between the endpoints to show the interval.'] },
      ],
      conclusion: 'The interval (−3, 5] has length 5 − (−3) = 8. It contains infinitely many real numbers, including irrationals like √5 ≈ 2.236.',
    },
    {
      id: 'ex-absolute-value-equation',
      title: 'Solving an Absolute Value Equation',
      problem: 'Solve |2x - 3| = 7. Interpret geometrically.',
      steps: [
        { expression: '|2x - 3| = 7', annotation: '|A| = 7 means A = 7 or A = −7. There are always at most two solutions.', hints: ['|A| = k means the expression A equals k or -k.', 'Absolute value equations have at most two solutions, one for each case.'] },
        { expression: '\\textbf{Case 1:}\\quad 2x - 3 = 7', annotation: '', hints: ['For the positive case, set the inside equal to 7.', 'Remove the absolute value by considering the expression without it first.'] },
        { expression: '2x = 7 + 3 = 10', annotation: 'Add 3 to both sides.', hints: ['Add 3 to both sides to isolate the term with x.', 'Keep the equation balanced by doing the same to both sides.'] },
        { expression: 'x = 5', annotation: 'Divide both sides by 2.', hints: ['Divide both sides by the coefficient of x, which is 2.', 'This isolates x and gives the positive solution.'] },
        { expression: '\\textbf{Case 2:}\\quad 2x - 3 = -7', annotation: '', hints: ['For the negative case, set the inside equal to -7.', 'Consider the other possibility for the absolute value.'] },
        { expression: '2x = -7 + 3 = -4', annotation: 'Add 3 to both sides.', hints: ['Add 3 to both sides again.', 'Combine the constants on the right side.'] },
        { expression: 'x = -2', annotation: 'Divide both sides by 2.', hints: ['Divide by 2 to solve for x.', 'The solution for the second case.'] },
        { expression: '\\textbf{Check Case 1:}\\quad |2(5)-3| = |10-3| = |7| = 7\\;\\checkmark', annotation: '', hints: ['Substitute x = 5 back into the original equation.', 'Verify that the absolute value equals 7.'] },
        { expression: '\\textbf{Check Case 2:}\\quad |2(-2)-3| = |-4-3| = |-7| = 7\\;\\checkmark', annotation: '', hints: ['Check the second solution x = -2.', 'Ensure both solutions satisfy the original equation.'] },
      ],
      conclusion: 'Two solutions: x = 5 and x = −2. Geometrically: |2x−3| = 7 means the distance from the point (2x−3) to 0 is 7, i.e., 2x−3 is 7 units from the origin on the number line.',
    },
    {
      id: 'ex-absolute-value-inequality',
      title: 'Absolute Value Inequality — "Less Than" Case',
      problem: 'Solve |x - 4| < 3 and express the solution as an interval. Interpret as a distance.',
      steps: [
        { expression: '|x - 4| < 3', annotation: 'Geometric reading: the distance from x to 4 is less than 3. So x is within 3 units of 4.', hints: ['|A| < c means points within distance c of the center.', 'Here, center is 4, distance less than 3.'] },
        { expression: '-3 < x - 4 < 3', annotation: 'Algebraic rule: |A| < c (c > 0) becomes −c < A < c.', hints: ['Rewrite as a compound inequality: -c < A < c.', 'Substitute c = 3 and A = x - 4.'] },
        { expression: '-3 + 4 < x < 3 + 4', annotation: 'Add 4 to all three parts of the compound inequality.', hints: ['Add the center value (4) to all parts of the inequality.', 'This shifts the inequality to solve for x.'] },
        { expression: '1 < x < 7', annotation: 'Simplify.', hints: ['Combine like terms: -3+4=1, 3+4=7.', 'The solution is between 1 and 7, exclusive.'] },
        { expression: 'x \\in (1,\\; 7)', annotation: 'Interval notation. Both endpoints open.', hints: ['Use parentheses for open endpoints since < and no equals.', 'Write as (lower, upper).'] },
        { expression: '\\text{Check endpoints: } |1 - 4| = 3 \\not< 3, \\quad |7-4| = 3 \\not< 3', annotation: 'Confirms 1 and 7 are correctly excluded.', hints: ['Verify that endpoints do not satisfy: |1-4|=3 not <3.', 'Check that interior points do satisfy.'] },
        { expression: '\\text{Check interior: } |4 - 4| = 0 < 3\\;\\checkmark', annotation: 'The center x = 4 satisfies the inequality.', hints: ['Test the center point: distance 0 < 3.', 'Center should always satisfy for |A| < c.'] },
      ],
      conclusion: 'Solution: (1, 7). Geometrically, this is all points on the number line within distance 3 of x = 4. Center 4, radius 3 → interval (4−3, 4+3) = (1, 7).',
    },
    {
      id: 'ex-abs-inequality-greater',
      title: 'Absolute Value Inequality — "Greater Than" Case',
      problem: 'Solve |3x + 1| \\geq 4 and write the solution as a union of intervals.',
      steps: [
        { expression: '|3x + 1| \\geq 4', annotation: '|A| ≥ c means A ≥ c OR A ≤ −c. This gives two separate pieces, not a single interval.', hints: ['For |A| ≥ c, split into A ≥ c or A ≤ -c.', 'This results in two separate intervals, not one continuous one.'] },
        { expression: '\\textbf{Case 1:}\\quad 3x + 1 \\geq 4', annotation: '', hints: ['First case: set the expression ≥ 4.', 'Solve 3x + 1 ≥ 4.'] },
        { expression: '3x \\geq 4 - 1 = 3', annotation: 'Subtract 1 from both sides.', hints: ['Subtract 1 from both sides to isolate the x term.', '4 - 1 = 3.'] },
        { expression: 'x \\geq 1', annotation: 'Divide by 3 (positive — direction unchanged).', hints: ['Divide both sides by 3.', 'Since 3 > 0, inequality direction remains ≥.'] },
        { expression: '\\textbf{Case 2:}\\quad 3x + 1 \\leq -4', annotation: '', hints: ['Second case: set the expression ≤ -4.', 'Solve 3x + 1 ≤ -4.'] },
        { expression: '3x \\leq -4 - 1 = -5', annotation: 'Subtract 1.', hints: ['Subtract 1 from both sides.', '-4 - 1 = -5.'] },
        { expression: 'x \\leq -\\tfrac{5}{3}', annotation: 'Divide by 3.', hints: ['Divide both sides by 3.', 'Result is x ≤ -5/3.'] },
        { expression: 'x \\in \\left(-\\infty,\\, -\\tfrac{5}{3}\\right] \\cup [1, +\\infty)', annotation: 'Combine both cases with the union symbol ∪. Both endpoints are closed (≥ and ≤).', hints: ['Use union ∪ to combine the two intervals.', 'Brackets [ ] for closed endpoints (≥ and ≤).'] },
      ],
      conclusion: 'The solution is two rays pointing outward: everything far enough from the "center" of the expression. Notice this is the complement of the open interval (−5/3, 1), which would be the solution to |3x+1| < 4.',
    },
    {
      id: 'ex-nested-absolute',
      title: 'Inequality Involving Absolute Value and Fractions',
      problem: 'Solve \\dfrac{|x+2|}{3} \\leq 1.',
      steps: [
        { expression: '\\frac{|x+2|}{3} \\leq 1', annotation: 'Isolate the absolute value expression first.', hints: ['Multiply both sides by 3 to eliminate the denominator.', 'Since 3 > 0, the inequality direction stays the same.'] },
        { expression: '|x+2| \\leq 3', annotation: 'Multiply both sides by 3 (positive, so direction unchanged).', hints: ['After multiplying, you have |x+2| ≤ 3.', 'Now solve the absolute value inequality.'] },
        { expression: '-3 \\leq x+2 \\leq 3', annotation: 'Apply the rule: |A| ≤ c becomes −c ≤ A ≤ c.', hints: ['For |A| ≤ c, the solution is -c ≤ A ≤ c.', 'Here c = 3, A = x+2.'] },
        { expression: '-3 - 2 \\leq x \\leq 3 - 2', annotation: 'Subtract 2 from all three parts.', hints: ['Subtract 2 from each part of the compound inequality.', 'This isolates x in the middle.'] },
        { expression: '-5 \\leq x \\leq 1', annotation: 'Simplify.', hints: ['-3 - 2 = -5, 3 - 2 = 1.', 'The solution is -5 ≤ x ≤ 1.'] },
        { expression: 'x \\in [-5,\\, 1]', annotation: 'Both endpoints included (≤).', hints: ['Use brackets [ ] since both endpoints are included.', 'Write as [-5, 1].'] },
      ],
      conclusion: 'Solution: [−5, 1]. Rule: always isolate the absolute value before applying the case analysis.',
    },
    {
      id: 'ex-find-supremum',
      title: 'Finding a Supremum',
      problem: 'Let S = \\left\\{\\dfrac{n}{n+1} : n \\in \\mathbb{N}\\right\\} = \\left\\{\\tfrac{1}{2}, \\tfrac{2}{3}, \\tfrac{3}{4}, \\tfrac{4}{5}, \\ldots\\right\\}. Find \\sup S.',
      steps: [
        { expression: 'a_n = \\frac{n}{n+1} = 1 - \\frac{1}{n+1}', annotation: 'Rewrite by dividing: n/(n+1) = (n+1−1)/(n+1) = 1 − 1/(n+1). This form is easier to analyze.', hints: ['Rewrite n/(n+1) as 1 - 1/(n+1).', 'This shows the sequence approaches 1.'] },
        { expression: '\\text{As } n \\to \\infty: \\quad \\frac{1}{n+1} \\to 0 \\implies a_n \\to 1', annotation: 'The terms get closer and closer to 1.', hints: ['As n increases, 1/(n+1) goes to 0.', 'So a_n approaches 1 from below.'] },
        { expression: 'a_n < 1 \\text{ for all } n \\in \\mathbb{N}', annotation: 'Since 1/(n+1) > 0 for all finite n, we always have a_n = 1 − (positive) < 1. So 1 is an upper bound.', hints: ['1/(n+1) is always positive, so a_n < 1.', '1 is an upper bound for the set.'] },
        { expression: '\\text{Is there a smaller upper bound? Suppose } M < 1.', annotation: 'We want to show 1 is the LEAST upper bound.', hints: ['To prove 1 is the supremum, check if any smaller M works.', 'Assume M < 1 and see if it\'s an upper bound.'] },
        { expression: '\\text{Need } n \\text{ s.t. } \\frac{n}{n+1} > M \\iff \\frac{1}{n+1} < 1-M \\iff n+1 > \\frac{1}{1-M}', annotation: 'Solve for which n makes a_n exceed M.', hints: ['Solve n/(n+1) > M for n.', 'Find the condition for a_n > M.'] },
        { expression: '\\text{By the Archimedean property, such } n \\text{ exists.}', annotation: 'We can always find a large enough natural number. So M is NOT an upper bound.', hints: ['The Archimedean property guarantees such n exists.', 'Therefore M is not an upper bound.'] },
        { expression: '\\therefore \\sup S = 1', annotation: 'No smaller upper bound works, so 1 is the supremum. Note: 1 ∉ S, so max S does not exist.', hints: ['1 is the least upper bound, the supremum.', 'Since 1 is not in S, max S does not exist.'] },
      ],
      conclusion: 'sup S = 1, but max S is undefined because 1 is never actually achieved. This is a clean example of why sup and max are different concepts.',
    },
  ],

  challenges: [
    {
      id: 'ch0-c1',
      difficulty: 'easy',
      problem: 'Solve |5 - 2x| \\leq 3 and express the solution set as an interval.',
      hint: 'Rewrite as −3 ≤ 5 − 2x ≤ 3. When you divide by −2, the inequality signs flip. Be careful!',
      walkthrough: [
        { expression: '|5 - 2x| \\leq 3', annotation: '', hints: ['|A| ≤ c means -c ≤ A ≤ c.', 'Apply the absolute value inequality rule for ≤.'] },
        { expression: '-3 \\leq 5 - 2x \\leq 3', annotation: '|A| ≤ c becomes −c ≤ A ≤ c.', hints: ['Substitute A = 5 - 2x and c = 3.', 'Write the compound inequality -3 ≤ 5 - 2x ≤ 3.'] },
        { expression: '-3 - 5 \\leq -2x \\leq 3 - 5', annotation: 'Subtract 5 from all three parts.', hints: ['Subtract 5 from all three parts of the inequality.', 'This isolates the term with x.'] },
        { expression: '-8 \\leq -2x \\leq -2', annotation: 'Simplify.', hints: ['Combine constants: -3 - 5 = -8, 3 - 5 = -2.', 'The inequality is -8 ≤ -2x ≤ -2.'] },
        { expression: '\\frac{-8}{-2} \\geq x \\geq \\frac{-2}{-2}', annotation: 'Divide all parts by −2. FLIP both inequalities (dividing by negative).', hints: ['Divide all parts by -2.', 'Since dividing by negative, flip the inequality directions.'] },
        { expression: '4 \\geq x \\geq 1', annotation: 'Simplify.', hints: ['Simplify the fractions: -8/-2 = 4, -2/-2 = 1.', 'The inequality is 4 ≥ x ≥ 1.'] },
        { expression: '1 \\leq x \\leq 4 \\implies x \\in [1, 4]', annotation: 'Rewrite in standard left-to-right order.', hints: ['Rewrite as 1 ≤ x ≤ 4.', 'The solution is the closed interval [1, 4].'] },
      ],
      answer: '[1, 4]',
    },
    {
      id: 'ch0-c2',
      difficulty: 'medium',
      problem: 'Prove the triangle inequality: |a + b| \\leq |a| + |b| for all a, b \\in \\mathbb{R}.',
      hint: 'Square both sides. Since both sides are non-negative, |a+b| ≤ |a|+|b| is equivalent to |a+b|² ≤ (|a|+|b|)². Use the fact that any number is ≤ its absolute value.',
      walkthrough: [
        { expression: '\\text{Since both sides are} \\geq 0:\\;\\; |a+b| \\leq |a|+|b| \\iff |a+b|^2 \\leq (|a|+|b|)^2', annotation: 'Squaring is valid here because both sides are non-negative.', hints: ['Square both sides since they are non-negative.', 'This turns the inequality into |a+b|^2 ≤ (|a|+|b|)^2.'] },
        { expression: '|a+b|^2 = (a+b)^2 = a^2 + 2ab + b^2', annotation: 'Expand left side.', hints: ['Expand (a+b)^2.', 'Result is a^2 + 2ab + b^2.'] },
        { expression: '(|a|+|b|)^2 = a^2 + 2|a||b| + b^2', annotation: 'Expand right side (|a|² = a², |b|² = b²).', hints: ['Expand (|a|+|b|)^2.', 'Since |a|^2 = a^2, result is a^2 + 2|a||b| + b^2.'] },
        { expression: '\\text{Need to show: } a^2 + 2ab + b^2 \\leq a^2 + 2|a||b| + b^2', annotation: '', hints: ['Subtract a^2 + b^2 from both sides.', 'Need to show 2ab ≤ 2|a||b|.'] },
        { expression: '\\iff 2ab \\leq 2|a||b| \\iff ab \\leq |ab|', annotation: 'Simplify (cancel a² + b² from both sides, divide by 2).', hints: ['Divide both sides by 2.', 'This simplifies to ab ≤ |ab|.'] },
        { expression: '\\text{Key fact: for any real number } c, \\;\\; c \\leq |c|.', annotation: 'If c ≥ 0: c = |c|, so c ≤ |c|. If c < 0: c < 0 ≤ |c|, so c ≤ |c|. Both cases verified.', hints: ['Recall that c ≤ |c| for any real c.', 'This holds because |c| is the absolute value.'] },
        { expression: '\\therefore\\; ab \\leq |ab| \\;\\checkmark \\implies |a+b|^2 \\leq (|a|+|b|)^2 \\implies |a+b| \\leq |a|+|b| \\;\\blacksquare', annotation: '', hints: ['Since ab ≤ |ab|, the inequality holds.', 'Taking square roots gives the triangle inequality.'] },
      ],
      answer: 'Proved: |a + b| ≤ |a| + |b|',
    },
    {
      id: 'ch0-c3',
      difficulty: 'hard',
      problem: 'Solve the compound inequality |x - 1| + |x + 1| = 4.',
      hint: 'The expression |x−1| + |x+1| represents the sum of distances from x to 1 and from x to −1. Split into three cases based on the critical points x = −1 and x = 1.',
      walkthrough: [
        { expression: '\\text{Critical points: } x = 1 \\text{ and } x = -1.', annotation: 'These are where the expressions inside the absolute values change sign. They divide the number line into three regions.', hints: ['Find where x-1 = 0 and x+1 = 0.', 'Critical points divide the number line into regions for absolute values.'] },
        { expression: '\\textbf{Case 1: } x < -1', annotation: 'Here x−1 < 0 and x+1 < 0.', hints: ['For x < -1, both x-1 and x+1 are negative.', 'Absolute values become negative of the expressions.'] },
        { expression: '|x-1| + |x+1| = -(x-1) + -(x+1) = -x+1-x-1 = -2x', annotation: 'Remove absolute values using the sign of each expression in this region.', hints: ['|x-1| = -(x-1) since x-1 < 0.', '|x+1| = -(x+1) since x+1 < 0.'] },
        { expression: '-2x = 4 \\implies x = -2', annotation: 'Solve. Check: −2 < −1 ✓. So x = −2 is a solution.', hints: ['Solve -2x = 4.', 'Check that x = -2 satisfies the region.'] },
        { expression: '\\textbf{Case 2: } -1 \\leq x \\leq 1', annotation: 'Here x−1 ≤ 0 and x+1 ≥ 0.', hints: ['For -1 ≤ x ≤ 1, x-1 ≤ 0 and x+1 ≥ 0.', 'Absolute values: |x-1| = -(x-1), |x+1| = x+1.'] },
        { expression: '|x-1| + |x+1| = -(x-1) + (x+1) = -x+1+x+1 = 2', annotation: 'The sum simplifies to the constant 2.', hints: ['Simplify -(x-1) + (x+1).', 'Result is 2, constant in this region.'] },
        { expression: '2 = 4\\;?\\quad \\text{Never true.}', annotation: 'No solutions in [−1, 1].', hints: ['2 = 4 is false.', 'No solutions in this interval.'] },
        { expression: '\\textbf{Case 3: } x > 1', annotation: 'Here x−1 > 0 and x+1 > 0.', hints: ['For x > 1, both x-1 and x+1 are positive.', 'Absolute values are the expressions themselves.'] },
        { expression: '|x-1|+|x+1| = (x-1)+(x+1) = 2x', annotation: '', hints: ['|x-1| = x-1, |x+1| = x+1.', 'Sum is 2x.'] },
        { expression: '2x = 4 \\implies x = 2', annotation: 'Check: 2 > 1 ✓. So x = 2 is a solution.', hints: ['Solve 2x = 4.', 'Check that x = 2 is in the region.'] },
        { expression: '\\text{Solution set: } \\{-2, 2\\}', annotation: '', hints: ['Combine solutions from cases 1 and 3.', 'The set is {-2, 2}.'] },
      ],
      answer: 'x = −2 and x = 2',
    },
  ],

  crossRefs: [
    { lessonSlug: 'functions', label: 'Next: Functions', context: 'Functions map real numbers to real numbers — they are the main objects of calculus.' },
  ],

  checkpoints: ['read-intuition', 'read-math', 'read-rigor', 'completed-example-1', 'completed-example-2', 'completed-example-3', 'solved-challenge'],
  quiz: [
    {
      id: 'q1',
      type: 'choice',
      text: 'Which property of the real numbers makes calculus possible — and which feature of the rationals ℚ makes ℚ insufficient for calculus?',
      options: [
        'ℝ is uncountable while ℚ is countable — calculus requires uncountably many numbers to define limits',
        'ℝ satisfies the Completeness Axiom: every non-empty set bounded above has a supremum in ℝ; ℚ has "holes" where suprema would fall (e.g., sup{x ∈ ℚ : x² < 2} = √2 ∉ ℚ), so limits can "fall through" gaps',
        'ℝ includes irrational numbers; ℚ does not — and calculus requires irrational inputs to compute derivatives',
      ],
      correct: 1,
    },
    {
      id: 'q2',
      type: 'choice',
      text: 'Which of the following decimals is rational, and why?',
      options: [
        '0.10100100010000… — this is rational because it has a visible pattern in how the 1s appear',
        '0.142857142857… — this is rational because the block "142857" repeats indefinitely; repeating decimals are always equal to a fraction (here 1/7)',
        'π = 3.14159265… — this is rational because it begins with a familiar decimal approximation 3.14',
      ],
      correct: 1,
    },
    {
      id: 'q3',
      type: 'choice',
      text: 'The set S = {n/(n+1) : n ∈ ℕ} = {1/2, 2/3, 3/4, …} has sup S = 1 but no maximum. What is the difference between a supremum and a maximum?',
      options: [
        'There is no difference — supremum and maximum always refer to the same number',
        'The supremum is the least upper bound, which may or may not be an element of S; the maximum is the largest element actually in S. Here every term is less than 1, so 1 ∉ S and max S does not exist, even though 1 is the tightest ceiling',
        'The supremum is only defined for infinite sets, while the maximum is the largest finite value in the set',
      ],
      correct: 1,
    },
    {
      id: 'q4',
      type: 'choice',
      text: 'The inequality |x − 4| < 3 is read geometrically as "x is within distance 3 of 4." What interval does this describe?',
      options: [
        '(1, 7) — since |x − 4| < 3 means −3 < x − 4 < 3, adding 4 gives 1 < x < 7, an open interval with center 4 and radius 3',
        '[1, 7] — since we can include the endpoints where the distance equals exactly 3',
        '(4 − 3, 4) ∪ (4, 4 + 3) — the solution excludes x = 4 itself because |4 − 4| = 0 which is not less than 3',
      ],
      correct: 0,
    },
  ],
}
