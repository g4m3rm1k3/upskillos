// What each exercise is checked on. `tests[i]` checks lesson i's JavaScript; `pythonChecks[i]` its
// Python, for the lessons that have a Python version. See components/exercise/runExercise.js.
import { check, listValues, show } from '../../components/exercise/runExercise.js'

const list = values => values.reduceRight((next, val) => ({ val, next }), null)
const vals = head => listValues(head, 'val')

const grow = (node, val) => {
  if (!node) return { val, left: null, right: null }
  const side = val < node.val ? 'left' : 'right'
  return { ...node, [side]: grow(node[side], val) }
}
const tree = values => values.reduce(grow, null)
const inOrder = node => (node ? [...inOrder(node.left), node.val, ...inOrder(node.right)] : [])

/** One check per [arguments, expected], each on its own copy of the array. */
const calls = (name, arr, rows) => fn => {
  const checks = rows.map(([args, want]) => check(`${name}(${[arr, ...args].map(show).join(', ')}) → ${show(want)}`, fn([...arr], ...args), want))
  return { checks }
}
const unchanged = (arr, act) => {
  const copy = [...arr]
  act(copy)
  return check('The array you were given is unchanged', copy, arr)
}

export const tests = [
  calls('arrayGet', [10, 20, 30, 40, 50], [[[0], 10], [[2], 30], [[4], 50], [[-1], null], [[5], null], [[10], null]]),

  fn => {
    const { checks } = calls('arrayInsert', [1, 2, 3, 4, 5], [
      [[0, 99], [99, 1, 2, 3, 4, 5]], [[2, 99], [1, 2, 99, 3, 4, 5]], [[5, 99], [1, 2, 3, 4, 5, 99]],
    ])(fn)
    return { checks: [...checks, unchanged([1, 2, 3], a => fn(a, 1, 9))] }
  },

  fn => {
    const { checks } = calls('arrayDelete', [10, 20, 30, 40, 50], [
      [[0], [20, 30, 40, 50]], [[2], [10, 20, 40, 50]], [[4], [10, 20, 30, 40]],
    ])(fn)
    return { checks: [...checks, unchanged([1, 2, 3], a => fn(a, 1))] }
  },

  calls('linearSearch', [5, 3, 8, 1, 9, 2, 7], [[[8], 2], [[5], 0], [[7], 6], [[99], -1]]),

  calls('binarySearch', [1, 3, 5, 7, 9, 11, 13, 15, 17, 19], [[[7], 3], [[1], 0], [[19], 9], [[4], -1], [[99], -1]]),

  fn => ({ checks: [
    check('traverse(1 → 2 → 3 → 4 → 5) → [1, 2, 3, 4, 5]', fn(list([1, 2, 3, 4, 5])), [1, 2, 3, 4, 5]),
    check('traverse(99) → [99], a list of one node', fn(list([99])), [99]),
    check('traverse(null) → [], an empty list', fn(null), []),
  ] }),

  fn => {
    const old = list([2, 3, 4])
    const made = fn(old, 1)
    return { checks: [
      check('insertAtHead(2 → 3 → 4, 1) → 1 → 2 → 3 → 4', vals(made), [1, 2, 3, 4]),
      check('The old nodes are kept, not copied', made?.next === old, true),
      check('insertAtHead(null, 42) → 42, in an empty list', vals(fn(null, 42)), [42]),
    ] }
  },

  fn => {
    const run = val => vals(fn(list([1, 2, 3, 4, 5]), val))
    return { checks: [
      check('deleteFirst(1 → 2 → 3 → 4 → 5, 3) → 1 → 2 → 4 → 5', run(3), [1, 2, 4, 5]),
      check('Delete 1, the head → 2 → 3 → 4 → 5', run(1), [2, 3, 4, 5]),
      check('Delete 5, the last node → 1 → 2 → 3 → 4', run(5), [1, 2, 3, 4]),
      check('Delete 99, which is not there → unchanged', run(99), [1, 2, 3, 4, 5]),
    ] }
  },

  fn => {
    const t = tree([10, 5, 15, 2, 7, 12, 20])
    return { checks: [
      check('bstSearch(tree, 7) → true', fn(t, 7), true),
      check('bstSearch(tree, 12) → true, on the right side', fn(t, 12), true),
      check('bstSearch(tree, 10) → true, the root', fn(t, 10), true),
      check('bstSearch(tree, 99) → false', fn(t, 99), false),
      check('bstSearch(null, 5) → false, an empty tree', fn(null, 5), false),
    ] }
  },

  fn => {
    const seven = fn(tree([10, 5, 15]), 7)
    const twelve = fn(tree([10, 5, 15]), 12)
    return { checks: [
      check('Insert 7 into 10, 5, 15: read in order → [5, 7, 10, 15]', inOrder(seven), [5, 7, 10, 15]),
      check('7 sits to the right of 5', seven?.left?.right?.val, 7),
      check('Insert 12: it sits to the left of 15', twelve?.right?.left?.val, 12),
      check('bstInsert(null, 42) → one node with no children', fn(null, 42), { val: 42, left: null, right: null }),
    ] }
  },

  fn => ({ checks: [
    check('Tree of 10, 5, 15, 2, 7, 12, 20 → [2, 5, 7, 10, 12, 15, 20]', fn(tree([10, 5, 15, 2, 7, 12, 20])), [2, 5, 7, 10, 12, 15, 20]),
    check('Tree of 5, 3, 7, 1, 4, 6, 8 → [1, 3, 4, 5, 6, 7, 8]', fn(tree([5, 3, 7, 1, 4, 6, 8])), [1, 3, 4, 5, 6, 7, 8]),
    check('inOrder(null) → [], an empty tree', fn(null), []),
  ] }),
]

const py = (name, arr, rows, after = '') => `${rows.map(([args, want]) =>
  `check('${name}(${arr}, ${args}) → ${want}', ${name}(${arr}, ${args}), ${want})`).join('\n')}\n${after}`
const pyUnchanged = call => `a = [1, 2, 3]\n${call}\ncheck('The list you were given is unchanged', a, [1, 2, 3])`

export const pythonChecks = [
  py('array_get', '[10, 20, 30, 40, 50]', [['0', '10'], ['2', '30'], ['4', '50'], ['-1', 'None'], ['5', 'None'], ['10', 'None']]),
  py('array_insert', '[1, 2, 3, 4, 5]', [['0, 99', '[99, 1, 2, 3, 4, 5]'], ['2, 99', '[1, 2, 99, 3, 4, 5]'], ['5, 99', '[1, 2, 3, 4, 5, 99]']], pyUnchanged('array_insert(a, 1, 9)')),
  py('array_delete', '[10, 20, 30, 40, 50]', [['0', '[20, 30, 40, 50]'], ['2', '[10, 20, 40, 50]'], ['4', '[10, 20, 30, 40]']], pyUnchanged('array_delete(a, 1)')),
  py('linear_search', '[5, 3, 8, 1, 9, 2, 7]', [['8', '2'], ['5', '0'], ['7', '6'], ['99', '-1']]),
  py('binary_search', '[1, 3, 5, 7, 9, 11, 13, 15, 17, 19]', [['7', '3'], ['1', '0'], ['19', '9'], ['4', '-1'], ['99', '-1']]),
]
