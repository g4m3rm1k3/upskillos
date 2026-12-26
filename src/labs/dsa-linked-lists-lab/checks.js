// What each exercise is checked on: `tests[i]` for lesson i's JavaScript, `pythonChecks[i]` for its Python.
// See components/exercise/runExercise.js.
import { check, listValues } from '../../components/exercise/runExercise.js'

/** A linked list of these values. With `loopTo`, its last node points back at that position. */
function list(values, loopTo = -1) {
  const nodes = values.map(value => ({ value, next: null }))
  nodes.forEach((node, i) => { node.next = nodes[i + 1] ?? null })
  if (loopTo >= 0) nodes.at(-1).next = nodes[loopTo]
  return nodes[0] ?? null
}

export const tests = [
  (_, { makeNode, listLength }) => {
    const [a, b] = [makeNode(42), makeNode(7)]
    return { checks: [
      check('makeNode(42).value → 42', a?.value, 42),
      check('makeNode(42).next → null', a?.next, null),
      check('Each call makes a new node', a !== b, true),
      check('listLength(1 → 2 → 3) → 3', listLength(list([1, 2, 3])), 3),
      check('listLength(9) → 1, one node', listLength(list([9])), 1),
      check('listLength(null) → 0, an empty list', listLength(null), 0),
    ] }
  },

  (_, { prepend, append }) => ({ checks: [
    check('prepend(2 → 3, 1) → 1 → 2 → 3', listValues(prepend(list([2, 3]), 1)), [1, 2, 3]),
    check('prepend(null, 5) → 5, into an empty list', listValues(prepend(null, 5)), [5]),
    check('append(1 → 2, 3) → 1 → 2 → 3', listValues(append(list([1, 2]), 3)), [1, 2, 3]),
    check('append(1, 2) → 1 → 2, onto a single node', listValues(append(list([1]), 2)), [1, 2]),
    check('append(null, 5) → 5, into an empty list', listValues(append(null, 5)), [5]),
  ] }),

  fn => {
    const run = target => listValues(fn(list([1, 2, 3, 4, 5]), target))
    return { checks: [
      check('Delete 3, in the middle → 1 → 2 → 4 → 5', run(3), [1, 2, 4, 5]),
      check('Delete 1, the head → 2 → 3 → 4 → 5', run(1), [2, 3, 4, 5]),
      check('Delete 5, the last node → 1 → 2 → 3 → 4', run(5), [1, 2, 3, 4]),
      check('Delete 9, which is not there → unchanged', run(9), [1, 2, 3, 4, 5]),
      check('Delete the only node → null, an empty list', fn(list([1]), 1), null),
    ] }
  },

  fn => ({ checks: [
    check('Reverse 1 → 2 → 3 → 4 → 5 → 5 → 4 → 3 → 2 → 1', listValues(fn(list([1, 2, 3, 4, 5]))), [5, 4, 3, 2, 1]),
    check('Reverse 1 → 2 → 2 → 1', listValues(fn(list([1, 2]))), [2, 1]),
    check('Reverse a single node → the same node', listValues(fn(list([1]))), [1]),
    check('Reverse null → null, an empty list', fn(null), null),
  ] }),

  fn => ({ checks: [
    check('1 → 2 → 3 → 4 → 5 → back to 2: true', fn(list([1, 2, 3, 4, 5], 1)), true),
    check('1 → 2 → 3 → 4 → back to 1: true', fn(list([1, 2, 3, 4], 0)), true),
    check('A node that points at itself: true', fn(list([1], 0)), true),
    check('1 → 2 → 3 → 4 → 5 → null: false', fn(list([1, 2, 3, 4, 5])), false),
    check('1 → 2 → null: false', fn(list([1, 2])), false),
    check('A single node: false', fn(list([1])), false),
    check('null, an empty list: false', fn(null), false),
  ] }),
]

/** Lesson 1 writes the Node class; the later lessons are given it, so each can be done on its own. */
export const nodeClass = `class Node:
    def __init__(self, value):
        self.value = value
        self.next = None
`

const tools = `
def linked(values, loop_to=-1):
    nodes = [Node(v) for v in values]
    for a, b in zip(nodes, nodes[1:]): a.next = b
    if loop_to >= 0: nodes[-1].next = nodes[loop_to]
    return nodes[0] if nodes else None
def values(head):
    found = []
    while head is not None and len(found) < 30:
        found.append(head.value)
        head = head.next
    return found
`

export const pythonChecks = [
  `n = Node(42)
check('Node(42).value → 42', n.value, 42)
check('Node(42).next → None', n.next, None)
${tools}
check('list_length(1 → 2 → 3) → 3', list_length(linked([1, 2, 3])), 3)
check('list_length(9) → 1, one node', list_length(linked([9])), 1)
check('list_length(None) → 0, an empty list', list_length(None), 0)`,

  `${tools}
check('prepend(2 → 3, 1) → 1 → 2 → 3', values(prepend(linked([2, 3]), 1)), [1, 2, 3])
check('prepend(None, 5) → 5, into an empty list', values(prepend(None, 5)), [5])
check('append(1 → 2, 3) → 1 → 2 → 3', values(append(linked([1, 2]), 3)), [1, 2, 3])
check('append(1, 2) → 1 → 2, onto a single node', values(append(linked([1]), 2)), [1, 2])
check('append(None, 5) → 5, into an empty list', values(append(None, 5)), [5])`,

  `${tools}
for target, want, label in [(3, [1, 2, 4, 5], 'Delete 3, in the middle'), (1, [2, 3, 4, 5], 'Delete 1, the head'), (5, [1, 2, 3, 4], 'Delete 5, the last node'), (9, [1, 2, 3, 4, 5], 'Delete 9, which is not there')]:
    check(f'{label} → {want}', values(delete_node(linked([1, 2, 3, 4, 5]), target)), want)
check('Delete the only node → None, an empty list', delete_node(linked([1]), 1), None)`,

  `${tools}
for start in ([1, 2, 3, 4, 5], [1, 2], [1]):
    check(f'Reverse {start} → {start[::-1]}', values(reverse_list(linked(start))), start[::-1])
check('Reverse None → None, an empty list', reverse_list(None), None)`,

  `${tools}
check('1 → 2 → 3 → 4 → 5 → back to 2: True', has_cycle(linked([1, 2, 3, 4, 5], 1)), True)
check('1 → 2 → 3 → 4 → back to 1: True', has_cycle(linked([1, 2, 3, 4], 0)), True)
check('A node that points at itself: True', has_cycle(linked([1], 0)), True)
check('1 → 2 → 3 → 4 → 5 → None: False', has_cycle(linked([1, 2, 3, 4, 5])), False)
check('1 → 2 → None: False', has_cycle(linked([1, 2])), False)
check('A single node: False', has_cycle(linked([1])), False)
check('None, an empty list: False', has_cycle(None), False)`,
]
