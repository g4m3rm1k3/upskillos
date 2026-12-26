// What the learner reads before writing each exercise, in lesson order. See components/exercise/ExerciseGuide.jsx.
export const guides = [
  {
    need: [
      { say: 'A matrix here is a list of rows, so one position picks out a whole row.', js: 'M[0]      // the first row\nM[0][2]   // its third number', python: 'M[0]      # the first row\nM[0][2]   # its third number', matlab: 'M(1, :)   % the first row: MATLAB counts from 1, and : means every column\nM(1, 3)   % its third number' },
      { say: 'Exchanging two things can’t be done one at a time, because the first write destroys a value you still need. Write both in one line.', js: '[x, y] = [y, x]', python: 'x, y = y, x', matlab: 'v([1 2]) = v([2 1])   % the right side is read before anything is written' },
      { say: '`N` is a copy, so the matrix you were given stays as it was. Change `N`.' },
    ],
    hints: ['Which two places in `N` have to change, and what should each hold afterwards?', 'Use the one-line exchange above, with the two rows of `N` in place of x and y.'],
    why: 'The right-hand side is worked out in full before either row is written, so neither is lost. In terms of equations, a swap only changes the order they are written in, so the solutions stay the same. The determinant changes sign, which lesson 6 has to keep count of.',
  },
  {
    need: [
      { say: 'Every number in one row is multiplied by the same `k`; the other rows are left alone.' },
      { say: 'To do the same thing to every number in a row:', js: '[5, 6, 7].map(x => x + 1)   // [6, 7, 8], a new array', python: '[x + 1 for x in [5, 6, 7]]   # [6, 7, 8], a new list', matlab: '[5 6 7] + 1   % [6 7 8]: arithmetic works on the whole row' },
      { say: 'That makes a new row. It has to be put back into the matrix to have any effect.' },
    ],
    hints: ['What should happen to each number `x` of the row? Swap that into the example above.', 'Store the new row back in place of the old one: row `r` of `N`.'],
    why: 'Multiplying both sides of an equation by the same number, other than 0, doesn’t change its solutions: 2x = 6 and x = 3 say the same thing. That is why this is allowed. With k = 0 the equation would become 0 = 0 and its information would be lost.',
  },
  {
    need: [
      { say: 'Each new number in the target row is the old one plus `k` times the number in the same column of the source row. For rows 1 2 3 and 4 5 6 with k = −4, the 4 becomes 4 + (−4)(1) = 0.' },
      { say: 'Two rows have to be read side by side, column by column.', js: '// map also gives the position\n[10, 20].map((x, c) => x - other[c])', python: '[a[c] - other[c] for c in range(len(a))]', matlab: '% rows of the same length are combined in one go\na - other' },
      { say: 'Only the target row changes. The source row is read, not written.' },
    ],
    hints: ['Write the new value for a single column `c` first, using the target’s number, `k`, and the source’s number.', 'Now do that for every column, and store the result as the target row of `N`.'],
    why: 'If two equations are both true, adding a multiple of one to the other gives another true one, and it can be undone by subtracting the same multiple. So the solutions don’t change. By choosing `k` well you can make a chosen number come out as 0, and that is the whole of elimination.',
  },
  {
    need: [
      { say: 'Elimination makes every number below a pivot 0. The loops are written for you: they choose the column, find the row with the largest number in it, and visit each row below.' },
      { say: 'The largest goes on top because every other row is divided by it. Dividing by something close to 0 makes rounding errors huge; dividing by exactly 0 is impossible.' },
      { say: 'Worked example: pivot 4, and a 2 below it. Adding f × 4 to the 2 has to give 0. So 2 + 4f = 0, which means f = −2/4 = −0.5.' },
    ],
    hints: ['Blank A is lesson 1 again, this time on two rows of `A` itself: the pivot row and the row found by the search.', 'Blank B: in the worked example, which number was on top of the fraction and which was underneath? Write the same with their places in the matrix.', 'Don’t forget the minus sign: the two parts have to cancel.'],
    why: 'The factor is the solution of `below + factor × pivot = 0`. The whole row is changed by the same factor, so the equation stays true while its first number becomes 0. Later columns don’t undo the earlier zeros, because the rows being added already have 0 there. What is left is a staircase: the last equation has the fewest unknowns, so it can be solved first.',
  },
  {
    need: [
      { say: 'The matrix is already a staircase. This part works from the bottom row up. It makes each pivot 1, then clears the numbers above it.' },
      { say: 'Any number except 0, multiplied by one over itself, gives 1. A pivot of 5 is scaled by 1/5.' },
      { say: 'To clear a number above, use the row-add idea again: number + factor × pivot = 0. By then the pivot has already been scaled.' },
    ],
    hints: ['Blank A: which number has to become 1, and what do you multiply it by?', 'Blank B: solve “number above + factor × pivot = 0” when the pivot is 1. There is nothing left to divide by.'],
    why: 'After scaling, the pivot is exactly 1, so the factor is just the number above with its sign changed. Going upwards means the rows below are already finished, with a single 1 each, so using them doesn’t bring anything back. At the end each row says “one unknown = a number”. For the first check, 4x + 2y = 10 and 5y = 15 become x = 1 and y = 3.',
  },
  {
    need: [
      { say: 'For a staircase matrix the determinant is the pivots on the diagonal multiplied together. Adding rows didn’t change it, but each swap turned its sign round.' },
      { say: 'So the sign depends only on whether the number of swaps is even or odd. A power of −1 does that: (−1)² = 1, (−1)³ = −1.', js: 'Math.pow(2, 3)   // 8', python: '2 ** 3   # 8', matlab: '2^3   % 8' },
      { say: 'To multiply many numbers together, start with one value and multiply it by each in turn.', js: 'let p = 1\nfor (const x of [2, 3, 4]) p *= x   // 24', python: 'p = 1\nfor x in [2, 3, 4]: p *= x   # 24', matlab: 'p = 1;\nfor x = [2 3 4]\n  p = p * x;   % 24\nend' },
    ],
    hints: ['Blank A: start with 1 if the number of swaps is even and −1 if it is odd.', 'Blank B: inside the loop, `i` is both the row and the column of a diagonal number.'],
    why: 'Every step of the elimination has a known effect on the determinant, so the easy one at the end tells you the hard one at the start. For [[3, 8], [4, 6]]: one swap puts 4 on top; the other pivot is 8 − 0.75 × 6 = 3.5; so it is −1 × 4 × 3.5 = −14, the same as 3 × 6 − 8 × 4. If a column has no pivot the determinant is 0: the rows don’t give enough information for a single solution.',
  },
  {
    need: [
      { say: 'The inverse undoes the matrix: multiplying the two gives the identity, which has 1s on the diagonal and 0s elsewhere. If row steps turn A into the identity, the same steps turn the identity into the inverse. So write them side by side and do both at once.' },
      { say: 'Row `i` of the identity has a 1 in column `i` and 0 elsewhere.', js: '// build a list from positions, choosing by a test\nArray.from({ length: 4 }, (_, j) => (j > 1 ? 9 : 5))   // [5, 5, 9, 9]', python: '# build a list from positions, choosing by a test\n[9 if j > 1 else 5 for j in range(4)]   # [5, 5, 9, 9]', matlab: '% ready-made matrices\nzeros(2)   % 2 by 2, all 0\nones(2)    % 2 by 2, all 1; the identity is made with eye' },
      { say: 'Joining rows and cutting them:', js: '[...[1, 2], ...[3]]    // [1, 2, 3]\n[7, 8, 9].slice(1)      // [8, 9], from position 1 on', python: '[1, 2] + [3]      # [1, 2, 3]\n[7, 8, 9][1:]     # [8, 9], from position 1 on', matlab: 'v = [7 8 9];\nv(2:end)   % [8 9], from place 2 on' },
    ],
    hints: ['Blank A puts the identity to the right of the matrix. In JavaScript and Python it is made one row at a time; in MATLAB it is one matrix of size n.', 'Blank B: each row now has 2n numbers. Where does the right-hand half start?', 'In JavaScript both blanks sit inside a function with braces, so each needs `return`.'],
    why: 'Each row step is the same as multiplying on the left by a small matrix. All the steps together multiply A into the identity, so together they are the inverse, and applied to the identity they write themselves down on the right. If some column has no pivot, A can’t be turned into the identity, and there is no inverse: that is when the function gives back nothing.',
  },
  {
    need: [
      { say: 'The length of a vector comes from Pythagoras: square each part, add, take the square root. For 3 and 4: √(9 + 16) = 5.' },
      { say: 'Adding up a list:', js: '// s is the total so far, starting at 0\n[2, 3, 4].reduce((s, x) => s + x, 0)   // 9\nMath.sqrt(49)   // 7', python: 'sum(x + 1 for x in [2, 3])   # 7\nsqrt(49)   # 7.0', matlab: 'sum([2 3 4])   % 9\nsqrt(49)       % 7. There is also a ready-made length function, norm.' },
      { say: 'Dividing every part by the same number changes the length and keeps the direction.' },
    ],
    hints: ['Blank A: add up the squares, not the numbers themselves, then take the root.', 'Blank B: divide every part by the length. It is the “same thing to every number” step from lesson 2.'],
    why: 'Dividing each part by the length divides the length by itself, which leaves 1: for 3 and 4, 0.6² + 0.8² = 0.36 + 0.64 = 1. The proportions between the parts stay the same, so the direction does too. A zero vector has length 0 and points nowhere, so there is nothing to divide by.',
  },
  {
    need: [
      { say: 'Two directions are at right angles when their dot product is 0. The dot product multiplies matching parts and adds: (1, 2) · (3, 4) = 3 + 8 = 11.', js: '// reduce also gives the position\n[1, 2].reduce((s, x, k) => s + x * other[k], 0)', python: 'sum(a[k] * b[k] for k in range(len(a)))', matlab: 'dot(a, b)' },
      { say: 'If `q` has length 1, then `u · q` is how far `u` goes in the direction of `q`. Taking that much of `q` away leaves only the part of `u` at right angles to it.' },
      { say: 'What is left can have any length, so the last step scales it to length 1, as in lesson 8, and adds it to the finished set.', js: 'const done = []\ndone.push([1, 0])   // done is now [[1, 0]]', python: 'done = []\ndone.append([1, 0])   # done is now [[1, 0]]', matlab: 'W(:, 2) = [5; 6];   % fills column 2 of W' },
    ],
    hints: ['The dot product here is between `u`, the vector being worked on, and finished direction number `i`. In MATLAB that step is already written.', 'To finish: divide `u` by its length, which the line above has worked out, and store it as the next finished direction.'],
    why: 'After taking away the part along `q`, the new dot product is `u · q − (u · q)(q · q)`, and `q · q` is 1, so it is 0: a right angle. Doing that for every earlier direction leaves something at right angles to all of them. For (3, 4) and (1, 2): the first becomes (0.6, 0.8); the second has 2.2 of it taken away, leaving (−0.32, 0.24), which scales to (−0.8, 0.6). If nothing is left, the vector was a mix of the earlier ones and adds no new direction.',
  },
]
