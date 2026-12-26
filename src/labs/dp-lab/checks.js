// What each exercise is checked on, in both languages: [arguments, expected, note].
// `tests[i]` checks lesson i's JavaScript and `pythonChecks[i]` its Python.
import { check, show } from '../../components/exercise/runExercise.js'

const CASES = [
  ['climbStairs', 'climb_stairs', [[[1], 1], [[2], 2], [[3], 3], [[5], 8], [[10], 89]]],
  ['houseRobber', 'house_robber', [[[[5]], 5, 'one house'], [[[1, 2, 3, 1]], 4], [[[2, 7, 9, 3, 1]], 12], [[[8, 1, 1, 9]], 17, 'two skipped in a row']]],
  ['coinChange', 'coin_change', [[[[1, 2, 5], 11], 3], [[[1, 3, 4], 6], 2, 'taking the biggest coin first would use 3'], [[[2], 3], -1, 'cannot be made'], [[[1], 0], 0]]],
  ['lcs', 'lcs', [[['abcde', 'ace'], 3], [['abc', 'abc'], 3], [['abc', 'def'], 0], [['aa', 'a'], 1, 'one a can match only once']]],
  ['knapsack', 'knapsack', [[[[60, 100, 120], [1, 2, 3], 5], 220], [[[10], [5], 3], 0, 'too heavy'], [[[10], [1], 5], 10, 'each item only once'], [[[6, 5, 5], [4, 3, 3], 6], 10, 'the most valuable item is not in the best set']]],
  ['editDistance', 'edit_distance', [[['horse', 'ros'], 3], [['abc', 'abc'], 0], [['cat', 'cut'], 1, 'one replaced'], [['cat', 'cart'], 1, 'one inserted'], [['cart', 'cat'], 1, 'one deleted'], [['', 'ab'], 2]]],
]

const label = (name, args, want, note) => `${name}(${args.map(show).join(', ')}) → ${want}${note ? `, ${note}` : ''}`

export const tests = CASES.map(([name, , rows]) => fn => ({
  checks: rows.map(([args, want, note]) => check(label(name, args, want, note), fn(...args), want)),
}))

// The arguments are numbers, strings and lists, which JSON and Python write the same way.
export const pythonChecks = CASES.map(([, name, rows]) => rows.map(([args, want, note]) =>
  `check(${JSON.stringify(label(name, args, want, note))}, ${name}(${args.map(a => JSON.stringify(a)).join(', ')}), ${want})`).join('\n'))
