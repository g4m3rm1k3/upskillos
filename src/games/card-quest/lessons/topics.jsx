// The topics, their lessons, and the dice predictions.

export const DICE_PREDICTIONS = [
  {
    id: "sum2",
    label: "Sum = 2",
    shortLabel: "=2",
    check: (a, b) => a + b === 2,
    prob: "1/36",
    probNum: 1 / 36,
    profCorrect:
      "Snake eyes! The only way to roll a 2 is (1,1). You spotted the rarest sum correctly.",
    profWrong:
      "Sum of 2 requires BOTH dice to show 1. Only 1 way out of 36 possible outcomes — P = 1/36 ≈ 2.8%. Very rare!",
    breakdown: [
      "Ways to get sum 2: only (1,1) → 1 way",
      "Total outcomes: 6×6 = 36",
      "P(sum=2) = 1/36 ≈ 2.78%",
    ],
    formula: "P(sum=2) = 1/36 ≈ 2.8%  [rarest sum]",
  },
  {
    id: "sum7",
    label: "Sum = 7",
    shortLabel: "=7",
    check: (a, b) => a + b === 7,
    prob: "6/36 = 1/6",
    probNum: 6 / 36,
    profCorrect:
      "7 is the most probable sum! Six pairs reach it: (1,6),(2,5),(3,4),(4,3),(5,2),(6,1). You're thinking statistically!",
    profWrong:
      "Sum 7 is the MOST likely total — but probability still means it won't always hit. Six combinations give 7: P = 6/36 = 1/6 ≈ 16.7%.",
    breakdown: [
      "(1,6),(2,5),(3,4),(4,3),(5,2),(6,1) → 6 ways",
      "Total: 36 outcomes",
      "P(sum=7) = 6/36 = 1/6 ≈ 16.7%",
    ],
    formula: "P(sum=7) = 6/36 = 1/6 ≈ 16.7%  [MOST likely sum]",
  },
  {
    id: "sum12",
    label: "Sum = 12",
    shortLabel: "=12",
    check: (a, b) => a + b === 12,
    prob: "1/36",
    probNum: 1 / 36,
    profCorrect:
      "Boxcars! Like sum=2, rolling 12 requires (6,6) — one way out of 36. Equally rare as snake eyes.",
    profWrong:
      "Sum 12 needs both dice to show 6: only (6,6) works. P = 1/36 ≈ 2.8% — symmetric with sum=2 around the center (7).",
    breakdown: [
      "Ways to get sum 12: only (6,6) → 1 way",
      "Total: 36",
      "P(sum=12) = 1/36 ≈ 2.78%",
    ],
    formula: "P(sum=12) = 1/36 ≈ 2.8%  [equally rare as sum=2]",
  },
  {
    id: "doubles",
    label: "Doubles",
    shortLabel: "Dbl",
    check: (a, b) => a === b,
    prob: "6/36 = 1/6",
    probNum: 6 / 36,
    profCorrect:
      "Doubles! There are exactly 6 doubles: (1,1),(2,2),(3,3),(4,4),(5,5),(6,6). Same probability as rolling a 7!",
    profWrong:
      "Doubles = (1,1),(2,2),(3,3),(4,4),(5,5),(6,6) → 6 out of 36. P(doubles) = 1/6, same as P(sum=7). A beautiful coincidence!",
    breakdown: [
      "Doubles: (1,1),(2,2),(3,3),(4,4),(5,5),(6,6)",
      "6 outcomes out of 36",
      "P(doubles) = 6/36 = 1/6 — same as P(sum=7)!",
    ],
    formula: "P(doubles) = 6/36 = 1/6 ≈ 16.7%",
  },
  {
    id: "sumGt8",
    label: "Sum > 8",
    shortLabel: ">8",
    check: (a, b) => a + b > 8,
    prob: "10/36",
    probNum: 10 / 36,
    profCorrect:
      "Sum > 8 means sums 9,10,11,12: 4+3+2+1 = 10 ways out of 36. Just under 28%!",
    profWrong:
      "Sums 9,10,11,12 each contribute: 4+3+2+1 = 10 ways. P = 10/36 ≈ 27.8% — a bit less than 1/3.",
    breakdown: [
      "Sum 9: (3,6),(4,5),(5,4),(6,3) → 4",
      "Sum 10: (4,6),(5,5),(6,4) → 3",
      "Sum 11: (5,6),(6,5) → 2",
      "Sum 12: (6,6) → 1",
      "Total: 4+3+2+1 = 10 out of 36",
    ],
    formula: "P(sum>8) = 10/36 ≈ 27.8%",
  },
  {
    id: "sumLt6",
    label: "Sum < 6",
    shortLabel: "<6",
    check: (a, b) => a + b < 6,
    prob: "10/36",
    probNum: 10 / 36,
    profCorrect:
      "By symmetry, P(sum<6) = P(sum>8) = 10/36! The distribution is perfectly symmetric around 7.",
    profWrong:
      "Sums 2,3,4,5: 1+2+3+4 = 10 ways. Also 10/36 — exactly symmetric with sum>8, because 7 is the center of the distribution!",
    breakdown: [
      "Sum 2:1, Sum 3:2, Sum 4:3, Sum 5:4",
      "1+2+3+4 = 10 out of 36",
      "Symmetric with P(sum>8) — centered on 7!",
    ],
    formula: "P(sum<6) = 10/36 ≈ 27.8%  [symmetric with sum>8]",
  },
  {
    id: "even",
    label: "Sum Even",
    shortLabel: "Even",
    check: (a, b) => (a + b) % 2 === 0,
    prob: "18/36 = 1/2",
    probNum: 0.5,
    profCorrect:
      "Even sums come from both-odd or both-even dice: 3×3 + 3×3 = 18 out of 36 = exactly 50%!",
    profWrong:
      "Even sum = both dice same parity. Both even: 3×3=9. Both odd: 3×3=9. Total: 18/36 = 50% — exactly half of all rolls!",
    breakdown: [
      "Both even {2,4,6}×{2,4,6} = 9 outcomes",
      "Both odd {1,3,5}×{1,3,5} = 9 outcomes",
      "Total: 9+9 = 18/36 = 50%",
    ],
    formula: "P(even sum) = 18/36 = 1/2 = 50%",
  },
  {
    id: "odd",
    label: "Sum Odd",
    shortLabel: "Odd",
    check: (a, b) => (a + b) % 2 === 1,
    prob: "18/36 = 1/2",
    probNum: 0.5,
    profCorrect:
      "Odd sum needs one even, one odd die: 3×3 + 3×3 = 18/36 = 50%. Even and odd sums are equally likely!",
    profWrong:
      "Odd sum = one even + one odd. Odd×Even: 9 outcomes. Even×Odd: 9 outcomes. 18/36 = 50%. Identical probability to even sums!",
    breakdown: [
      "Odd die × Even die = 3×3 = 9",
      "Even die × Odd die = 3×3 = 9",
      "Total: 18/36 = 50%",
    ],
    formula: "P(odd sum) = 18/36 = 1/2 = 50%",
  },
  {
    id: "at_least_one_6",
    label: "≥ One 6",
    shortLabel: "≥1 six",
    check: (a, b) => a === 6 || b === 6,
    prob: "11/36",
    probNum: 11 / 36,
    profCorrect:
      "Nice use of the complement rule! P(≥1 six) = 1 - P(no 6s) = 1 - (5/6)² = 1 - 25/36 = 11/36 ≈ 30.6%.",
    profWrong:
      "Use the complement: P(≥1 six) = 1 - P(no 6 on either die) = 1 - (5/6)(5/6) = 1 - 25/36 = 11/36 ≈ 30.6%.",
    breakdown: [
      "P(no 6 on one die) = 5/6",
      "P(no 6 on either) = (5/6)² = 25/36",
      "P(at least one 6) = 1 - 25/36 = 11/36",
    ],
    formula: "P(≥1 six) = 1-(5/6)² = 11/36 ≈ 30.6%  [complement rule]",
  },
  {
    id: "prime",
    label: "Sum Prime",
    shortLabel: "Prime",
    check: (a, b) => [2, 3, 5, 7, 11].includes(a + b),
    prob: "15/36",
    probNum: 15 / 36,
    profCorrect:
      "Prime sums (2,3,5,7,11) — count the ways: 1+2+4+6+2 = 15. P = 15/36 ≈ 41.7%. Primes are surprisingly common!",
    profWrong:
      "Prime sums: 2(1 way),3(2),5(4),7(6),11(2) — total 15 ways. P = 15/36 ≈ 41.7%. More than a third of all rolls!",
    breakdown: [
      "Sum 2 (prime):1, Sum 3 (prime):2",
      "Sum 5 (prime):4, Sum 7 (prime):6",
      "Sum 11 (prime):2",
      "Total: 1+2+4+6+2 = 15 out of 36",
    ],
    formula: "P(prime sum) = 15/36 ≈ 41.7%",
  },
  {
    id: "sum_gte_7",
    label: "Sum ≥ 7",
    shortLabel: "≥7",
    check: (a, b) => a + b >= 7,
    prob: "21/36",
    probNum: 21 / 36,
    profCorrect:
      "Sums 7–12: 6+5+4+3+2+1 = 21 out of 36 ≈ 58.3%. More than half — because 7 (the peak) is included!",
    profWrong:
      "Sums 7 through 12: 6+5+4+3+2+1 = 21 out of 36 ≈ 58.3%. Since the mode (7) is included, this is slightly above 50%.",
    breakdown: [
      "7:6, 8:5, 9:4, 10:3, 11:2, 12:1",
      "6+5+4+3+2+1 = 21 out of 36",
      "≈ 58.3% — more than half!",
    ],
    formula: "P(sum≥7) = 21/36 ≈ 58.3%",
  },
  {
    id: "different",
    label: "Dice Differ",
    shortLabel: "Diff",
    check: (a, b) => a !== b,
    prob: "30/36 = 5/6",
    probNum: 5 / 6,
    profCorrect:
      "Non-doubles! Complement of doubles: 1 - 6/36 = 30/36 = 5/6 ≈ 83.3%. Most of the time the dice differ.",
    profWrong:
      "P(differ) = 1 - P(doubles) = 1 - 6/36 = 30/36 = 5/6 ≈ 83.3%. The complement rule turns a hard count into a trivial subtraction.",
    breakdown: [
      "Total: 36, Doubles: 6",
      "P(differ) = 1 - 6/36 = 30/36 = 5/6",
      "Complement rule makes this instant!",
    ],
    formula: "P(differ) = 1-P(doubles) = 5/6 ≈ 83.3%",
  },
];

export const TOPICS = [
  {
    id: "counting",
    name: "Counting & Basics",
    icon: "#",
    color: "#3b82f6",
    level: 1,
  },
  {
    id: "probability",
    name: "Probability",
    icon: "⚄",
    color: "#8b5cf6",
    level: 2,
  },
  {
    id: "permutations",
    name: "Permutations",
    icon: "↻",
    color: "#ec4899",
    level: 3,
  },
  {
    id: "combinations",
    name: "Combinations",
    icon: "C",
    color: "#f59e0b",
    level: 4,
  },
  {
    id: "statistics",
    name: "Statistics",
    icon: "σ",
    color: "#10b981",
    level: 5,
  },
  {
    id: "expected_value",
    name: "Expected Value",
    icon: "E",
    color: "#06b6d4",
    level: 6,
  },
  {
    id: "linear_algebra",
    name: "Linear Algebra",
    icon: "[]",
    color: "#f97316",
    level: 7,
  },
  {
    id: "bayes",
    name: "Bayes' Theorem",
    icon: "B",
    color: "#a855f7",
    level: 8,
  },
];

export const LESSONS = {
  counting: [
    {
      id: "c1",
      title: "Counting Outcomes",
      intro:
        "When we roll a single die, there are exactly 6 possible outcomes. Counting the size of a sample space is the foundation of all probability.",
      question: "How many total outcomes when rolling ONE six-sided die?",
      choices: ["3", "6", "12", "36"],
      answer: 1,
      explain:
        "A standard die has 6 faces → 6 possible outcomes. This set of all outcomes is called the sample space.",
      formula: "Sample space = 6 (one outcome per face)",
    },
    {
      id: "c2",
      title: "Multiplication Principle",
      intro:
        "When two events happen independently, MULTIPLY their counts. Two dice: 6 × 6 = 36 total combinations. This is the Fundamental Counting Principle.",
      question: "How many outcomes when rolling TWO dice?",
      choices: ["6", "12", "24", "36"],
      answer: 3,
      explain:
        "6 outcomes on die 1 × 6 outcomes on die 2 = 36 total outcome pairs. (1,1),(1,2),...,(6,6).",
      formula: "Total = 6 × 6 = 36",
    },
    {
      id: "c3",
      title: "Counting Cards",
      intro:
        "A standard deck: 4 suits × 13 values = 52 cards. Understanding structure lets us count any subset precisely and instantly.",
      question: "How many HEART cards in a 52-card deck?",
      choices: ["4", "12", "13", "26"],
      answer: 2,
      explain:
        "52 cards ÷ 4 suits = 13 per suit: A♥,2♥,...,K♥. Every value appears exactly once in each suit.",
      formula: "Cards per suit = 52 ÷ 4 = 13",
    },
  ],
  probability: [
    {
      id: "p1",
      title: "Basic Probability",
      intro:
        "Probability = favorable outcomes ÷ total outcomes. Always between 0 (impossible) and 1 (certain). This ratio is the core of all probability.",
      question: "P(rolling exactly 6) on one die?",
      choices: ["1/3", "1/4", "1/5", "1/6"],
      answer: 3,
      explain:
        "1 favorable outcome (the 6) ÷ 6 total outcomes = 1/6 ≈ 16.7%. Simple ratio!",
      formula: "P(event) = favorable / total = 1/6",
    },
    {
      id: "p2",
      title: "Most Likely Sum",
      intro:
        "With two dice, sums near 7 are most likely because more pairs produce them. Understanding WHY requires systematic counting.",
      question: "Which sum is most probable with two dice?",
      choices: ["2", "6", "7", "12"],
      answer: 2,
      explain:
        "Sum 7 has 6 ways: (1,6),(2,5),(3,4),(4,3),(5,2),(6,1). More than any other! P(7) = 6/36 = 1/6.",
      formula: "P(sum=7) = 6/36 = 1/6 — most likely of all 11 possible sums",
    },
    {
      id: "p3",
      title: "Complement Rule",
      intro:
        "P(NOT A) = 1 − P(A). Often easier to calculate what you DON'T want. Especially powerful when 'at least one' events get complex.",
      question: "P(NOT rolling a 1) on one die?",
      choices: ["1/6", "3/6", "4/6", "5/6"],
      answer: 3,
      explain:
        "P(not 1) = 1 − 1/6 = 5/6. The complement rule avoids listing {2,3,4,5,6} individually.",
      formula: "P(not A) = 1 − P(A) = 1 − 1/6 = 5/6",
    },
    {
      id: "p4",
      title: "Independent Events",
      intro:
        "Two events are independent if knowing one gives no info about the other. Each die roll is independent — the dice have no memory!",
      question: "P(rolling 6 on BOTH dice)?",
      choices: ["1/6", "2/6", "1/36", "2/36"],
      answer: 2,
      explain:
        "P(6 on die 1) × P(6 on die 2) = 1/6 × 1/6 = 1/36. Multiply probabilities for independent events.",
      formula: "P(A and B) = P(A)×P(B) = 1/6×1/6 = 1/36",
    },
  ],
  permutations: [
    {
      id: "perm1",
      title: "What Are Permutations?",
      intro:
        "A permutation is an ORDERED arrangement. Order matters: A-K-Q and Q-K-A are different permutations. Passwords, rankings, sequences all use permutations.",
      question: "Cards A,K,Q — how many ordered arrangements of all 3?",
      choices: ["3", "4", "6", "9"],
      answer: 2,
      explain: "AKQ,AQK,KAQ,KQA,QAK,QKA = 6. Formula: 3! = 3×2×1 = 6.",
      formula: "n! = 3! = 3×2×1 = 6",
    },
    {
      id: "perm2",
      title: "Partial Permutations",
      intro:
        "P(n,r) = n!/(n−r)! counts ordered selections of r items from n. Think: awarding gold, silver, bronze from 10 athletes.",
      question: "From 5 cards, ordered selections of 3?",
      choices: ["10", "20", "60", "120"],
      answer: 2,
      explain:
        "P(5,3) = 5!/(5−3)! = 120/2 = 60. A-K-Q counts separately from Q-K-A.",
      formula: "P(5,3) = 5!/(5-3)! = 120/2 = 60",
    },
    {
      id: "perm3",
      title: "Perms vs Combos Preview",
      intro:
        "Each combination of r items generates r! permutations. The formulas differ only by that r! factor. This insight connects both concepts.",
      question: "Picking 2 from {A,B,C}: permutations vs combinations?",
      choices: ["6 perms, 3 combos", "3 perms, 6 combos", "6 each", "3 each"],
      answer: 0,
      explain:
        "Perms: AB,BA,AC,CA,BC,CB = 6. Combos: {AB},{AC},{BC} = 3. Ratio = 2! = 2.",
      formula: "P(3,2)/C(3,2) = 6/3 = r! = 2! = 2",
    },
  ],
  combinations: [
    {
      id: "com1",
      title: "What Are Combinations?",
      intro:
        "Combinations count selections where ORDER DOESN'T MATTER. A poker hand {A,K,Q,J,10} is identical regardless of how you hold the cards.",
      question: "2-card hands from {A,K,Q}?",
      choices: ["3", "4", "6", "9"],
      answer: 0,
      explain:
        "Just {AK},{AQ},{KQ} = 3. No ordering: AK and KA are the same hand.",
      formula: "C(3,2) = 3!/(2!·1!) = 3",
    },
    {
      id: "com2",
      title: "The Combination Formula",
      intro:
        "C(n,r) = n!/(r!×(n−r)!). The r! divides out all orderings, leaving only unique selections. Read it as 'n choose r'.",
      question: "5-card hands from 52 cards?",
      choices: ["2,598,960", "1,000,000", "52,520", "260,000"],
      answer: 0,
      explain:
        "C(52,5) = 52!/(5!·47!) = 2,598,960. Nearly 2.6 million unique hands!",
      formula: "C(52,5) = 52!/(5!·47!) = 2,598,960",
    },
    {
      id: "com3",
      title: "Combinations in Practice",
      intro:
        "Multi-stage selections: multiply C() values. Want exactly 2 aces in a 5-card hand? Choose which 2 aces × choose 3 remaining cards.",
      question: "Exactly 2 aces (from 4) + 3 non-aces (from 48)?",
      choices: ["288", "17,296", "103,776", "6"],
      answer: 2,
      explain: "C(4,2) × C(48,3) = 6 × 17,296 = 103,776 hands.",
      formula: "C(4,2)×C(48,3) = 6×17,296 = 103,776",
    },
  ],
  statistics: [
    {
      id: "s1",
      title: "Mean (Average)",
      intro:
        "Mean = sum/count. The 'balancing point' of your data. Sensitive to outliers — one extreme value can pull it far from the bulk of data.",
      question: "Rolls: 3,5,2,6,4 — mean?",
      choices: ["3.5", "4", "4.5", "5"],
      answer: 1,
      explain: "(3+5+2+6+4)/5 = 20/5 = 4.",
      formula: "Mean = Σx/n = (3+5+2+6+4)/5 = 20/5 = 4",
    },
    {
      id: "s2",
      title: "Median & Mode",
      intro:
        "Median = middle value when sorted. Mode = most frequent. These are resistant to outliers. A billionaire joining a room raises the mean salary enormously but barely moves the median.",
      question: "Data {2,3,3,5,7} — median?",
      choices: ["2", "3", "4", "5"],
      answer: 1,
      explain:
        "Sorted: 2,3,3,5,7 — middle value = 3. Mode = 3 (appears twice). Mean = 4. Three different measures!",
      formula: "Median = middle of sorted data = 3",
    },
    {
      id: "s3",
      title: "Variance & Std Dev",
      intro:
        "Variance = average squared deviation from mean. Std dev = √variance (back in original units). Low variance = tight cluster. High variance = wide spread.",
      question: "Higher variance: A={4,4,4,4,4} or B={1,2,4,6,7}?",
      choices: ["Dataset A", "Dataset B", "Equal", "Cannot tell"],
      answer: 1,
      explain:
        "Var(A)=0 (all identical!). Var(B): mean=4, deviations² sum = 9+4+0+4+9=26, Var=5.2. B is far more spread.",
      formula: "Var = Σ(x-μ)²/n → Var(A)=0, Var(B)=5.2",
    },
  ],
  expected_value: [
    {
      id: "ev1",
      title: "Expected Value",
      intro:
        "E(X) = Σ[outcome × probability]. Average gain over many trials. Casinos survive because every game has negative EV for players — guaranteed by math.",
      question: "Win $6 if you roll a 6, lose $1 otherwise. E(winnings)?",
      choices: ["−$0.83", "$0", "$0.17", "$1"],
      answer: 1,
      explain:
        "E = 6×(1/6) + (−1)×(5/6) = 1 − 5/6 = 1/6 ≈ 0. This is a perfectly fair game!",
      formula: "E(X) = 6·(1/6) + (−1)·(5/6) = 1/6 ≈ 0",
    },
    {
      id: "ev2",
      title: "EV for Decisions",
      intro:
        "Rational decision: choose the highest expected value option. This is the foundation of economics, finance, and AI decision-making.",
      question: "A: guaranteed $5. B: 50% → $12, 50% → $0. Higher EV?",
      choices: ["A ($5 EV)", "B ($6 EV)", "Equal EV", "Can't say"],
      answer: 1,
      explain:
        "E(A)=$5. E(B)=0.5×12+0.5×0=$6. Option B has $1 more EV despite being riskier!",
      formula: "E(B) = 0.5×12 + 0.5×0 = $6 > $5 = E(A)",
    },
  ],
  linear_algebra: [
    {
      id: "la1",
      title: "Vectors",
      intro:
        "A vector = ordered list of numbers. [3,2] means 'move 3 right, 2 up'. Vectors encode positions, forces, velocities — and in ML, entire data points.",
      question: "[3,2] + [1,−1] = ?",
      choices: ["[2,1]", "[4,1]", "[3,−1]", "[4,3]"],
      answer: 1,
      explain: "Add component-by-component: [3+1, 2+(−1)] = [4,1].",
      formula: "[a,b]+[c,d] = [a+c, b+d]",
    },
    {
      id: "la2",
      title: "Matrix × Vector",
      intro:
        "A matrix transforms a vector: rotating, scaling, shearing it. This is how 3D graphics render, how neural nets process input, how Google PageRank works.",
      question: "[[2,0],[0,3]] × [4,5] = ?",
      choices: ["[8,15]", "[6,8]", "[8,5]", "[4,15]"],
      answer: 0,
      explain:
        "Row1: 2×4+0×5=8. Row2: 0×4+3×5=15. Result: [8,15]. Scales x by 2, y by 3!",
      formula: "[[a,b],[c,d]]·[x,y] = [ax+by, cx+dy]",
    },
    {
      id: "la3",
      title: "Dot Product",
      intro:
        "[a,b]·[c,d] = ac+bd → scalar. Measures alignment. Zero means perpendicular. Powers cosine similarity in search engines and recommendation systems.",
      question: "[3,4]·[2,1] = ?",
      choices: ["5", "10", "14", "11"],
      answer: 1,
      explain:
        "3×2 + 4×1 = 6+4 = 10. If this were 0, the vectors would be perpendicular.",
      formula: "[a,b]·[c,d] = a·c + b·d = 6+4 = 10",
    },
  ],
  bayes: [
    {
      id: "b1",
      title: "Conditional Probability",
      intro:
        "P(A|B) = 'probability of A given B'. New information changes probabilities! This is how doctors update diagnoses, how AI updates beliefs.",
      question: "P(rolling a 6 | you rolled even)?",
      choices: ["1/6", "1/3", "1/4", "1/2"],
      answer: 1,
      explain:
        "Given even, only {2,4,6} possible — 3 outcomes. P(6|even) = 1/3. The condition reduced the sample space!",
      formula: "P(A|B) = P(A∩B)/P(B) = (1/6)/(3/6) = 1/3",
    },
    {
      id: "b2",
      title: "Bayes' Theorem",
      intro:
        "P(A|B) = P(B|A)·P(A)/P(B). Lets you 'flip' conditional probabilities. Backbone of spam filters, medical tests, self-driving cars, and AI.",
      question:
        "Rare disease: 1% prevalence. Test: 90% accurate. You test positive. P(have it)?",
      choices: ["90%", "~8.3%", "1%", "50%"],
      answer: 1,
      explain:
        "P(disease|+) = (0.9×0.01)/(0.9×0.01+0.1×0.99) ≈ 0.009/0.108 ≈ 8.3%. Low base rate dominates!",
      formula: "P(H|E) = P(E|H)·P(H)/P(E) ≈ 0.009/0.108 ≈ 8.3%",
    },
  ],
};
