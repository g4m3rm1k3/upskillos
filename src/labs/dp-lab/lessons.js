// The lessons of the DP Workstation: what each one teaches, its starting code and its answer.
// The checks are in checks.js and the help beside the editor in guides.js.

export const LESSONS_DATA = [
  {
    id: 0,
    title: "Climbing Stairs",
    shortTitle: "Stairs",
    colorKey: "green",
    tag: "Introducing the Table",
    concept: [
      {
        head: "The recurrence",
        body: `Each step to the top can be reached from one step back
or two steps back — so the number of ways to reach
step i is the sum of the ways to reach the two steps
before it:

  dp[1] = 1
  dp[2] = 2
  dp[i] = dp[i-1] + dp[i-2]   for i >= 3

This is exactly the Fibonacci recurrence, just with
different base cases.`,
      },
      {
        head: "Tabulation vs. memoization",
        body: `The table-fill viz on the Demo tab animates the
BOTTOM-UP (tabulation) version — filling dp[1], dp[2],
dp[3]... in order. That's a genuinely different shape
from top-down MEMOIZED recursion, which builds a call
tree instead of a table (fib(5) calls fib(4) and fib(3),
which each call further down before anything returns).

Both give the identical answer. See the "Memoization"
and "Tabulation" concept-library entries for the full
side-by-side contrast on this exact problem.`,
      },
    ],
    pseudoLines: [
      { code: "FUNCTION climbStairs(n):", note: "Count the distinct ways to reach step n, moving 1 or 2 steps at a time" },
      { code: "  dp[1] ← 1", note: "Only one way to reach step 1: a single 1-step move" },
      { code: "  dp[2] ← 2", note: "Two ways to reach step 2: two 1-steps, or one 2-step" },
      { code: "  FOR i FROM 3 TO n:", note: null },
      { code: "    dp[i] ← dp[i-1] + dp[i-2]", note: "Arriving at step i means your LAST move was either a 1-step (from i-1) or a 2-step (from i-2) — sum both ways" },
      { code: "", note: null },
      { code: "  RETURN dp[n]", note: null },
    ],
    starterCode: `function climbStairs(n) {
  if (n === 1) return 1;
  const dp = new Array(n + 1).fill(0);
  dp[1] = 1;
  dp[2] = 2;
  for (let i = 3; i <= n; i++) {
    // YOUR CODE ↓
    // Fill dp[i] using the two previous steps
    ___
  }
  return dp[n];
}`,
    blanks: ["___"],
    solutions: ["    dp[i] = dp[i - 1] + dp[i - 2];"],
    hasTrace: true,
    kind: "dp1d",
    realWorldNote: "This exact recurrence shape — dp[i] built from a fixed window of previous cells — is the skeleton behind counting tilings, counting valid parenthesizations, and any 'in how many ways' question over a linear sequence.",
  },

  {
    id: 1,
    title: "House Robber",
    shortTitle: "Robber",
    colorKey: "blue",
    tag: "First Decision",
    concept: [
      {
        head: "The recurrence",
        body: `A thief can't rob two adjacent houses. dp[i] is the
most money collectible from houses 0..i:

  dp[0] = nums[0]
  dp[1] = max(nums[0], nums[1])
  dp[i] = max(dp[i-1], dp[i-2] + nums[i])
           skip house i     rob house i

Every cell now makes a real DECISION — skip or take —
not just a fixed sum of the previous two cells.`,
      },
      {
        head: "Why dp[i-2], not dp[i-1], when taking",
        body: `If you rob house i, you CANNOT also have robbed
house i-1 (adjacent). So robbing house i means your
running total is nums[i] PLUS whatever was optimal
using houses 0..i-2 — dp[i-2], skipping i-1 entirely.`,
      },
    ],
    pseudoLines: [
      { code: "FUNCTION houseRobber(nums):", note: "Max money collectible with no two adjacent houses robbed" },
      { code: "  dp[0] ← nums[0]", note: "Only one house available" },
      { code: "  dp[1] ← max(nums[0], nums[1])", note: "Rob whichever of the first two pays more" },
      { code: "  FOR i FROM 2 TO n-1:", note: null },
      { code: "    skip ← dp[i-1]", note: "Don't rob house i — keep the best total through i-1" },
      { code: "    take ← dp[i-2] + nums[i]", note: "Rob house i — add it to the best total through i-2 (i-1 must be skipped)" },
      { code: "    dp[i] ← max(skip, take)", note: null },
      { code: "", note: null },
      { code: "  RETURN dp[n-1]", note: null },
    ],
    starterCode: `function houseRobber(nums) {
  const n = nums.length;
  if (n === 1) return nums[0];
  const dp = new Array(n).fill(0);
  dp[0] = nums[0];
  dp[1] = Math.max(nums[0], nums[1]);
  for (let i = 2; i < n; i++) {
    // YOUR CODE ↓
    // dp[i] is the better of: skip house i, or rob it (using dp[i-2])
    ___
  }
  return dp[n - 1];
}`,
    blanks: ["___"],
    solutions: ["    dp[i] = Math.max(dp[i - 1], dp[i - 2] + nums[i]);"],
    hasTrace: true,
    kind: "dp1d",
    realWorldNote: "This 'skip or take, using i-2 when taking' shape shows up anywhere adjacent items conflict — non-overlapping interval scheduling, and the classic interview framing of choosing non-adjacent array elements to maximize a sum.",
  },

  {
    id: 2,
    title: "Coin Change",
    shortTitle: "Coins",
    colorKey: "amber",
    tag: "Variable Dependencies",
    concept: [
      {
        head: "The recurrence",
        body: `dp[a] = fewest coins to make amount a exactly:

  dp[0] = 0
  dp[a] = 1 + min over every coin c <= a of dp[a-c]

Unlike Stairs/Robber, the number of cells feeding dp[a]
is NOT fixed at 2 — it's a loop over every coin
denomination, so a coin set with 6 denominations
means up to 6 dependency cells per dp[a].`,
      },
      {
        head: "\"Unreachable\" is a real, distinct state",
        body: `If NO coin combination can make amount a, dp[a] stays
at its "infinity" sentinel — visually distinct in the
table from a cell that just hasn't been computed yet.
The final answer converts that sentinel to -1.`,
      },
    ],
    pseudoLines: [
      { code: "FUNCTION coinChange(coins, amount):", note: "Fewest coins summing exactly to amount, or -1 if impossible" },
      { code: "  dp[0] ← 0", note: "Zero coins needed to make amount 0" },
      { code: "  FOR a FROM 1 TO amount:", note: null },
      { code: "    FOR EACH coin c IN coins:", note: "Try every denomination, not just a fixed lookback" },
      { code: "      IF c <= a AND dp[a-c] is reachable:", note: null },
      { code: "        dp[a] ← min(dp[a], dp[a-c] + 1)", note: "Using coin c costs 1 more coin than however dp[a-c] was reached" },
      { code: "", note: null },
      { code: "  RETURN dp[amount], or -1 if still unreachable", note: null },
    ],
    starterCode: `function coinChange(coins, amount) {
  const INF = Infinity;
  const dp = new Array(amount + 1).fill(INF);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c <= a && dp[a - c] !== INF) {
        // YOUR CODE ↓
        // Take coin c if it improves dp[a]
        ___
      }
    }
  }
  return dp[amount] === INF ? -1 : dp[amount];
}`,
    blanks: ["___"],
    solutions: ["        dp[a] = Math.min(dp[a], dp[a - c] + 1);"],
    hasTrace: true,
    kind: "dp1d",
    realWorldNote: "A loop-over-dependencies recurrence like this is the same shape behind unbounded knapsack, making change with limited coin counts, and word-break-style 'can this be assembled from parts' problems.",
  },

  {
    id: 3,
    title: "Longest Common Subsequence",
    shortTitle: "LCS",
    colorKey: "purple",
    tag: "First Grid",
    concept: [
      {
        head: "The recurrence",
        body: `dp[i][j] = length of the LCS of s1[0..i) and s2[0..j):

  dp[0][j] = dp[i][0] = 0          (empty string shares nothing)
  if s1[i-1] === s2[j-1]:
    dp[i][j] = dp[i-1][j-1] + 1      (characters match — extend the diagonal)
  else:
    dp[i][j] = max(dp[i-1][j], dp[i][j-1])   (no match — best of dropping either character)

This is the simplest possible 2D DP: no decision to
weigh when characters match, just a diagonal extend.`,
      },
      {
        head: "Reading the table",
        body: `Rows are indexed by s1, columns by s2. Every cell
depends only on its LEFT, ABOVE, or DIAGONAL-UP-LEFT
neighbor — never anything below or to the right — which
is exactly why filling row by row, left to right, is a
valid order: every dependency is already filled in.`,
      },
    ],
    pseudoLines: [
      { code: "FUNCTION lcs(s1, s2):", note: "Length of the longest sequence of characters common to both strings, in order (not necessarily contiguous)" },
      { code: "  dp[0][*] ← 0,  dp[*][0] ← 0", note: "An empty string shares 0 characters with anything" },
      { code: "  FOR i FROM 1 TO len(s1):", note: null },
      { code: "    FOR j FROM 1 TO len(s2):", note: null },
      { code: "      IF s1[i-1] == s2[j-1]:", note: null },
      { code: "        dp[i][j] ← dp[i-1][j-1] + 1", note: "Matching characters extend whatever LCS existed one row and one column back" },
      { code: "      ELSE:", note: null },
      { code: "        dp[i][j] ← max(dp[i-1][j], dp[i][j-1])", note: "No match — the best LCS either drops s1's character or drops s2's character" },
      { code: "", note: null },
      { code: "  RETURN dp[m][n]", note: null },
    ],
    starterCode: `function lcs(s1, s2) {
  const m = s1.length, n = s2.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let j = 0; j <= n; j++) dp[0][j] = 0;
  for (let i = 0; i <= m; i++) dp[i][0] = 0;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        // YOUR CODE ↓
        // Characters match — extend the diagonal
        ___
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp[m][n];
}`,
    blanks: ["___"],
    solutions: ["        dp[i][j] = dp[i - 1][j - 1] + 1;"],
    hasTrace: true,
    kind: "dp2d",
    realWorldNote: "LCS is the algorithm underneath `diff` (comparing file versions) and DNA sequence alignment — both are really 'find the longest common subsequence' in disguise.",
  },

  {
    id: 4,
    title: "0/1 Knapsack",
    shortTitle: "Knapsack",
    colorKey: "red",
    tag: "Grid + Decision",
    concept: [
      {
        head: "The recurrence",
        body: `dp[i][w] = best value using items 1..i with capacity w:

  dp[0][w] = 0                          (no items, no value)
  if weight[i] > w:
    dp[i][w] = dp[i-1][w]                 (item i can't fit — forced skip)
  else:
    dp[i][w] = max(dp[i-1][w], dp[i-1][w-weight[i]] + value[i])
                  skip item i               take item i

Combines LCS's 2D grid with House Robber's skip/take
decision — the two prior lessons' ideas, composed.`,
      },
      {
        head: "Why dp[i-1], not dp[i], when taking",
        body: `Each item can be used AT MOST ONCE (0/1, not
unbounded). Taking item i must reference dp[i-1] (items
1..i-1 only) — referencing dp[i] here would let item i
be counted twice.`,
      },
    ],
    pseudoLines: [
      { code: "FUNCTION knapsack(values, weights, capacity):", note: "Max value obtainable, each item usable at most once" },
      { code: "  dp[0][*] ← 0", note: "Zero items available → zero value at any capacity" },
      { code: "  FOR i FROM 1 TO n:", note: null },
      { code: "    FOR w FROM 0 TO capacity:", note: null },
      { code: "      IF weight[i] > w:", note: null },
      { code: "        dp[i][w] ← dp[i-1][w]", note: "Item i literally doesn't fit — forced to skip it" },
      { code: "      ELSE:", note: null },
      { code: "        dp[i][w] ← max(dp[i-1][w], dp[i-1][w-weight[i]] + value[i])", note: "Compare skipping item i against taking it (using the remaining capacity from the PREVIOUS item row, so item i is never double-counted)" },
      { code: "", note: null },
      { code: "  RETURN dp[n][capacity]", note: null },
    ],
    starterCode: `function knapsack(values, weights, capacity) {
  const n = values.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(capacity + 1).fill(0));
  for (let w = 0; w <= capacity; w++) dp[0][w] = 0;
  for (let i = 1; i <= n; i++) {
    const wt = weights[i - 1], val = values[i - 1];
    for (let w = 0; w <= capacity; w++) {
      if (wt > w) {
        dp[i][w] = dp[i - 1][w];
      } else {
        // YOUR CODE ↓
        // Choose the better of: skip item i, or take it
        ___
      }
    }
  }
  return dp[n][capacity];
}`,
    blanks: ["___"],
    solutions: ["        dp[i][w] = Math.max(dp[i - 1][w], dp[i - 1][w - wt] + val);"],
    hasTrace: true,
    kind: "dp2d",
    realWorldNote: "0/1 Knapsack is the canonical model for any 'pick a subset under a budget to maximize value' problem — capital budgeting, cargo loading, and resource allocation all reduce to exactly this recurrence.",
  },

  {
    id: 5,
    title: "Edit Distance",
    shortTitle: "Edit Dist.",
    colorKey: "green",
    tag: "Hardest Transition",
    concept: [
      {
        head: "The recurrence",
        body: `dp[i][j] = fewest edits to turn s1[0..i) into s2[0..j):

  dp[0][j] = j,  dp[i][0] = i     (all inserts or all deletes)
  if s1[i-1] === s2[j-1]:
    dp[i][j] = dp[i-1][j-1]          (characters already match — no edit needed)
  else:
    dp[i][j] = 1 + min(dp[i-1][j-1], dp[i-1][j], dp[i][j-1])
                     replace          delete        insert

Three-way min instead of LCS's two-way max — the most
complex transition in this lab, reusing LCS's match
check and Knapsack's "pick the best of several sources"
idea together.`,
      },
      {
        head: "What each of the three sources means",
        body: `dp[i-1][j-1] + 1 → REPLACE s1[i-1] with s2[j-1]
dp[i-1][j] + 1     → DELETE s1[i-1]
dp[i][j-1] + 1      → INSERT s2[j-1]

Each corresponds to one concrete single-character edit
operation — the recurrence is really just "try all
three edits, keep whichever leaves the fewest remaining."`,
      },
    ],
    pseudoLines: [
      { code: "FUNCTION editDistance(s1, s2):", note: "Fewest single-character insert/delete/replace edits to turn s1 into s2" },
      { code: "  dp[0][j] ← j,  dp[i][0] ← i", note: "Converting to/from the empty string costs one edit per character" },
      { code: "  FOR i FROM 1 TO len(s1):", note: null },
      { code: "    FOR j FROM 1 TO len(s2):", note: null },
      { code: "      IF s1[i-1] == s2[j-1]:", note: null },
      { code: "        dp[i][j] ← dp[i-1][j-1]", note: "Characters already match — no edit needed here" },
      { code: "      ELSE:", note: null },
      { code: "        dp[i][j] ← 1 + min(dp[i-1][j-1], dp[i-1][j], dp[i][j-1])", note: "Try replace, delete, and insert — take whichever leaves the fewest total edits, plus 1 for this edit" },
      { code: "", note: null },
      { code: "  RETURN dp[m][n]", note: null },
    ],
    starterCode: `function editDistance(s1, s2) {
  const m = s1.length, n = s2.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        // YOUR CODE ↓
        // No match — take 1 + the best of replace/delete/insert
        ___
      }
    }
  }
  return dp[m][n];
}`,
    blanks: ["___"],
    solutions: ["        dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);"],
    hasTrace: true,
    kind: "dp2d",
    realWorldNote: "Edit distance (Levenshtein distance) powers spell-checkers, fuzzy search, and DNA-mutation-distance calculations — anywhere 'how different are these two sequences' needs a precise number.",
  },
];

// ── PYTHON STARTER / SOLUTION / HARNESS ARRAYS (parallel to LESSONS_DATA) ──
export const PY_STARTERS = [
  `def climb_stairs(n):
    if n == 1:
        return 1
    dp = [0] * (n + 1)
    dp[1] = 1
    dp[2] = 2
    for i in range(3, n + 1):
        # YOUR CODE HERE
        ___
    return dp[n]`,
  `def house_robber(nums):
    n = len(nums)
    if n == 1:
        return nums[0]
    dp = [0] * n
    dp[0] = nums[0]
    dp[1] = max(nums[0], nums[1])
    for i in range(2, n):
        # YOUR CODE HERE
        ___
    return dp[n - 1]`,
  `def coin_change(coins, amount):
    INF = float('inf')
    dp = [INF] * (amount + 1)
    dp[0] = 0
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] != INF:
                # YOUR CODE HERE
                ___
    if dp[amount] == INF:
        return -1
    return dp[amount]`,
  `def lcs(s1, s2):
    m, n = len(s1), len(s2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for j in range(n + 1):
        dp[0][j] = 0
    for i in range(m + 1):
        dp[i][0] = 0
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if s1[i - 1] == s2[j - 1]:
                # YOUR CODE HERE
                ___
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]`,
  `def knapsack(values, weights, capacity):
    n = len(values)
    dp = [[0] * (capacity + 1) for _ in range(n + 1)]
    for w in range(capacity + 1):
        dp[0][w] = 0
    for i in range(1, n + 1):
        wt, val = weights[i - 1], values[i - 1]
        for w in range(capacity + 1):
            if wt > w:
                dp[i][w] = dp[i - 1][w]
            else:
                # YOUR CODE HERE
                ___
    return dp[n][capacity]`,
  `def edit_distance(s1, s2):
    m, n = len(s1), len(s2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for j in range(n + 1):
        dp[0][j] = j
    for i in range(m + 1):
        dp[i][0] = i
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if s1[i - 1] == s2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                # YOUR CODE HERE
                ___
    return dp[m][n]`,
];

export const PY_BLANKS = [["___"], ["___"], ["___"], ["___"], ["___"], ["___"]];

export const PY_SOLUTIONS = [
  ["        dp[i] = dp[i - 1] + dp[i - 2]"],
  ["        dp[i] = max(dp[i - 1], dp[i - 2] + nums[i])"],
  ["                dp[a] = min(dp[a], dp[a - c] + 1)"],
  ["                dp[i][j] = dp[i - 1][j - 1] + 1"],
  ["                dp[i][w] = max(dp[i - 1][w], dp[i - 1][w - wt] + val)"],
  ["                dp[i][j] = 1 + min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1])"],
];
