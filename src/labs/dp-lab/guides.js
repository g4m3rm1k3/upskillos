// What the learner reads before writing each exercise, in lesson order. See components/exercise/ExerciseGuide.jsx.
export const guides = [
  {
    need: [
      { say: 'A table keeps the answer to every smaller problem. Here `dp[i]` is the number of ways to reach step `i`, and the loop fills the table from left to right, so everything before `i` is ready when you need it.' },
      { say: 'Work out step 3 by hand. The ways are 1+1+1, 1+2 and 2+1. Two of them end with a 1-step, so they came from step 2; one ends with a 2-step, so it came from step 1. Every way belongs to exactly one of those groups.' },
      { say: 'A place in the table is read and written like any other position.', js: 'price[4] = price[3] * 2', python: 'price[4] = price[3] * 2' },
    ],
    hints: [
      'What are the only two steps you could have been standing on just before step `i`?',
      'How many ways are there to reach each of those? Both numbers are already in the table.',
      'The two groups share no ways, so nothing is counted twice if you combine them by adding.',
    ],
    why: 'The last move onto step `i` was a 1-step from `i - 1` or a 2-step from `i - 2`, and never both, so the ways split into two groups whose sizes are already known. Adding gives the total. Without the table, the same small answers would be worked out again and again; with it, each is worked out once, so it takes n steps.',
  },
  {
    need: [
      { say: '`dp[i]` is the most money you can take from houses 0 to `i`. It doesn’t say whether house `i` itself was robbed, only what the best total is.' },
      { say: 'At each house there are two choices. Work out what each one is worth, then keep the better.', js: 'Math.max(12, 9)   // 12', python: 'max(12, 9)   # 12' },
      { say: 'Example: 2, 7, 9. At the house with 9, skipping leaves the best of the first two, 7. Robbing gives 9, plus the best from the houses before its neighbour, 2: that is 11.' },
    ],
    hints: [
      'If you skip house `i`, what is the best total you can have? It is already in the table.',
      'If you rob house `i`, its neighbour `i - 1` is ruled out. Which place in the table gives the best total without it?',
      'One line: the larger of the skip total and the rob total.',
    ],
    why: 'Any plan for houses 0 to `i` either leaves house `i` out or takes it. The best plan without it is `dp[i - 1]`. The best plan with it can’t use `i - 1`, so it adds `nums[i]` to the best for the houses up to `i - 2`. There are no other plans, so the larger of the two is the best. In 8, 1, 1, 9 the best is 17, skipping two houses in a row: “every other house” would miss that, and this doesn’t.',
  },
  {
    need: [
      { say: '`dp[a]` is the fewest coins that make the amount `a`. It starts at infinity, meaning “no way found yet”.' },
      { say: 'The inner loop tries each coin as the last coin added. If the last coin is worth `c`, the coins before it made `a - c`.' },
      { say: 'To keep the smallest value seen in a loop, compare each new one with the best so far.',
        js: 'let best = Infinity\nfor (const t of [9, 4, 7]) best = Math.min(best, t)   // 4', python: 'best = float("inf")\nfor t in [9, 4, 7]: best = min(best, t)   # 4' },
    ],
    hints: [
      'If `a - c` can be made with 2 coins, how many coins does it take to make `a` by adding one coin `c`?',
      'That is one candidate. An earlier coin in the loop may have found something better, so don’t simply overwrite `dp[a]`.',
      'One line: the new `dp[a]` is the smaller of the old `dp[a]` and the candidate.',
    ],
    why: 'Some coin is the last one in the best way to make `a`, and the inner loop tries them all, so the best is among the candidates. Each candidate uses the fewest coins for the rest, which is already in the table. Trying every coin matters: with coins 1, 3 and 4, taking the biggest first makes 6 as 4 + 1 + 1, while 3 + 3 is better.',
  },
  {
    need: [
      { say: 'A common subsequence is a set of letters found in both words in the same order, with gaps allowed: `ace` is in `abcde`.' },
      { say: '`dp[i][j]` is the best length using only the first `i` letters of one word and the first `j` of the other. Row 0 and column 0 are for no letters at all, so letter number `i` is at position `i - 1`.' },
      { say: 'A grid is a list of rows: the first position picks the row, the second the column.', js: 'grid[2][5]       // row 2, column 5\ngrid[2 - 1][5]   // the same column, one row up', python: 'grid[2][5]       # row 2, column 5\ngrid[2 - 1][5]   # the same column, one row up' },
    ],
    hints: [
      'The two letters match, so pair them up. How much longer does that make the subsequence?',
      'Both letters are used now. So what is left to work with: how many letters of the first word, and how many of the second?',
      'That smaller problem is one row up and one column left.',
    ],
    why: 'Pairing the two equal letters adds 1 and uses both up, so what is left is the first `i - 1` letters against the first `j - 1`: the place diagonally up and to the left. Taking the place directly above instead would leave the second letter free to be matched again: `aa` and `a` would give 2, though there is only one `a` to match.',
  },
  {
    need: [
      { say: '`dp[i][w]` is the best value using only the first `i` items when the bag holds `w`. The row above, `dp[i - 1]`, is the same without item `i`.' },
      { say: 'Taking an item uses up its weight, so the rest of the bag holds less. A bag of 5 with an item of 3 has 2 left for the other items.' },
      { say: 'In this branch the item does fit, so there are two choices, as with the houses: leave it or take it. `wt` and `val` are its weight and value.' },
    ],
    hints: [
      'Leave it: the best is whatever the earlier items could do with the same bag.',
      'Take it: you gain `val`, and the earlier items have to fit in what is left. How much is left?',
      'Both numbers come from the row above. One line: the larger of the two.',
    ],
    why: 'Every way of packing either leaves item `i` out or includes it. Both cases look at the row above, where item `i` isn’t available, and that is what stops an item being used twice; reading from the present row would allow item `i` again. The most valuable item isn’t always in the best set: with 6 in weight 4, and two items worth 5 in weight 3, a bag of 6 does best with the two fives.',
  },
  {
    need: [
      { say: '`dp[i][j]` is the fewest changes that turn the first `i` letters of one word into the first `j` of the other. This branch is for when the two letters differ, so one change is needed here.' },
      { say: 'There are three kinds of change, and each leaves a smaller problem. Replace: both letters are dealt with. Delete: one letter of the first word is gone. Insert: one letter of the second word has been supplied.' },
      { say: 'The smallest of several values:', js: 'Math.min(4, 2, 7)   // 2', python: 'min(4, 2, 7)   # 2' },
    ],
    hints: [
      'Replace deals with a letter from each word, so which place in the table is what’s left? It is the one the matching case uses.',
      'Delete deals with a letter of the first word only, so `i` goes down and `j` stays. Insert is the other way round.',
      'Take the smallest of the three, and add the one change you just made.',
    ],
    why: 'The last letters have to be dealt with somehow, and replace, delete and insert are the only ways. Each costs 1 and leaves a problem already solved in the table, so the best is 1 plus the smallest of the three. For `horse` to `ros` the answer is 3: replace h with r, delete the second r, delete e.',
  },
]
