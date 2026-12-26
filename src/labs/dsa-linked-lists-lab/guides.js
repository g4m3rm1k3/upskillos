// What the learner reads before writing each exercise, in lesson order. See components/exercise/ExerciseGuide.jsx.
export const guides = [
  {
    need: [
      { say: 'A node holds two things: a value, and a link to the next node. The last node links to nothing.',
        js: '// an object with two fields\nconst seat = { row: "B", taken: false }\nseat.row   // "B"', python: '# __init__ runs when an object is made; self is that object\nclass Seat:\n    def __init__(self, row):\n        self.row = row\n        self.taken = False\nSeat("B").row   # "B"' },
      { say: '“Nothing” has its own value, used for the last link and for an empty list.', js: 'null', python: 'None   # test for it with:  is None,  is not None' },
      { say: 'A variable such as `cur` can point at one node and then be changed to point at the next. The list itself doesn’t change.',
        js: 'let cur = first\ncur = cur.next   // now the second node', python: 'cur = first\ncur = cur.next   # now the second node' },
    ],
    hints: [
      'First blank: a new node isn’t linked to anything yet. What should its `next` be?',
      'Second blank: start `cur` at the head. While there is a node, do two things: count it, then move on.',
      'If your loop never ends, look at the step that moves `cur` along. If it counts one too few, look at the test: it should ask about `cur`, not `cur.next`.',
    ],
    why: '`cur` stands on each node once and the count goes up once for each, so the count is the length. After the last node, `cur` becomes “nothing” and the loop ends. An empty list starts there, so the loop never runs and the answer is 0 with no special case.',
  },
  {
    need: [
      { say: 'A list is known by its first node, the head. Both functions return the head of the changed list.' },
      { say: 'Adding at the front changes which node is first. Adding at the end doesn’t.' },
      { say: 'To stop on the last node, rather than walk past it, test the link ahead of you.',
        js: '// stands on the last carriage of a train\nlet c = engine\nwhile (c.behind !== null) c = c.behind', python: '# stands on the last carriage of a train\nc = engine\nwhile c.behind is not None: c = c.behind' },
    ],
    hints: [
      'prepend: make a node, point it at the present head, and return it. Why must it point at the head before you return it?',
      'append: you need to change the `next` of the last node. How do you know a node is the last one?',
      'append, after the walk: hook the new node on, then return the head you were given.',
    ],
    why: 'Prepending changes one link, on the new node, so it costs the same for any length. The new node is returned because it is first now. Appending has to change the last node’s link, and the only way there is to follow every link. The loop tests `cur.next`, so it stops while `cur` is still a real node; testing `cur` would carry on until there was nothing left to hook onto. Keeping a second variable for the last node would make appending as quick as prepending.',
  },
  {
    need: [
      { say: 'A node leaves the list when the node before it links past it. So you need to be standing on the node before.' },
      { say: 'Two links in a row reach two nodes ahead: `a.next.next` is the node after the next one, or nothing if the next one is last.' },
      { say: 'The head has no node before it, so it is handled first, on its own.' },
    ],
    hints: [
      'Blank A: if the head holds the target, which node should the caller now treat as first?',
      'Blank B: start `prev` at the head, and while there is a next node, look at that next node’s value.',
      'On a match, link `prev` past the match and return the head. No match: move `prev` along one. After the loop the target wasn’t there, so return the head.',
    ],
    why: '`prev` is always the node before the one being tested, so when the test succeeds you hold the only link that has to change. Deleting the last node needs nothing extra: the node after it is “nothing”, which is the right new ending. The change is a single step; the walk to find it makes this O(n).',
  },
  {
    need: [
      { say: 'Reversing doesn’t move any node. It turns each link round, so that every node points at the one that used to be before it.' },
      { say: 'Writing over a variable loses its old value. If you will need it, copy it to another variable first.',
        js: '// swap two cups with a spare\nconst spare = a\na = b\nb = spare', python: '# swap two cups with a spare\nspare = a\na = b\nb = spare' },
      { say: 'Three positions are in play: `prev`, the last node already turned round; `cur`, the node being worked on; and the rest of the list, which only `cur.next` leads to.' },
    ],
    hints: [
      'The moment you change `cur.next`, you lose the way to the rest of the list. What must you do before that?',
      'Then turn the link round: `cur` should point at the node behind it.',
      'Last, move both markers forward one. `prev` first: if `cur` moved first, where would `prev` get its value from?',
    ],
    why: 'At the start of every pass, everything up to `prev` is already reversed and everything from `cur` on is untouched. The four steps keep that true and move one node across. When `cur` reaches the end, everything is on the reversed side, and `prev` is its first node, so `prev` is returned, not `head`. The first node’s link becomes “nothing” because `prev` starts that way, which gives the new list its end.',
  },
  {
    need: [
      { say: 'In a list with a loop, following links never reaches the end, so “walk until there is nothing” would run for ever.' },
      { say: 'Send two markers round, one moving one node at a time and the other two. On a loop, the quicker one catches up.' },
      { say: 'Comparing nodes asks whether they are the same node, not whether they hold equal values.',
        js: 'const a = { value: 1 }, b = { value: 1 }\na === b   // false: two nodes that look alike\na === a   // true', python: 'a, b = Node(1), Node(1)\na is b   # False: two nodes that look alike\na is a   # True' },
      { say: 'Reading `.next` of nothing is an error. “And” stops at its first false part, so test the nearer node first.' },
    ],
    hints: [
      'The quick marker takes two steps at a time. Which two things must not be “nothing” for that to be safe?',
      'Inside the loop: move both, then compare. If you compare before moving, they are equal at once, because both start at the head.',
      'If the loop ends by itself, the quick marker found the end of the list. What does that tell you?',
    ],
    why: 'With no loop, the quick marker reaches the end and the answer is false. With one, both markers end up going round it, and each step closes the gap between them by exactly one node, so the quick one can’t jump over the slow one: the gap goes 3, 2, 1, 0. That takes at most one lap, so the cost is O(n) time and just two variables, whatever the length.',
  },
]
