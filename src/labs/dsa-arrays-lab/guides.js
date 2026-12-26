// What the learner reads before writing each exercise (`need`), nudges that stop short of the answer
// (`hints`) and the reason the answer works (`why`). In lesson order. Examples in `need` show the tool
// on a different job, never the answer itself.
export const guides = [
  {
    need: [
      { say: 'Positions start at 0, so a list of 5 values has positions 0 to 4. The last position is always the length minus 1.',
        js: 'const days = ["Mon", "Tue", "Wed"]\ndays.length   // 3\ndays[2]       // "Wed", the last one', python: 'days = ["Mon", "Tue", "Wed"]\nlen(days)     # 3\ndays[2]       # "Wed", the last one' },
      { say: 'Two tests can be joined with “or”: the whole thing is true when either side is.',
        js: 'if (age < 0 || age > 120) return null', python: 'if age < 0 or age > 120: return None' },
      { say: '`return` ends the function straight away, so nothing after it runs. That is why a check at the top can protect the line below it.' },
    ],
    hints: [
      'Which two kinds of position don’t exist? One is below the first position, the other is past the last.',
      'The length itself is not a valid position: with 5 values, position 5 is already too far. So “too far” means greater than or equal to the length.',
      'Write two lines. The first returns the “nothing here” value for a bad position; the second returns the value at the position.',
    ],
    why: 'The first line turns away every position that doesn’t exist, so the second can only run on one that does. `>=` matters: with `>`, position 5 of 5 would slip through. In Python this check does more than prevent an error, because `arr[-1]` there quietly means “the last value”. The lookup itself takes one step whatever the length, because the address is calculated, not searched for.',
  },
  {
    need: [
      { say: 'To make room at a position, everything from there on moves one place right. Copying `a[j]` into `a[j + 1]` moves one value; a loop moves them all.' },
      { say: 'The direction matters. Try it with 1, 2, 3 moving right from the left: 1 lands on 2, then that 1 lands on 3, and you have 1, 1, 1. The 2 and 3 were overwritten before they were moved. Starting from the right end, each value moves into a place that has already been emptied.' },
      { say: 'A loop can count down.',
        js: 'for (let j = 5; j >= 2; j--) console.log(j)   // 5 4 3 2', python: 'for j in range(5, 1, -1): print(j)   # 5 4 3 2: it stops before 1' },
      { say: 'There has to be a free place at the end for the last value to move into.',
        js: '// JavaScript arrays grow when you write just past the end:\nconst t = [7, 8]\nt[2] = 9      // [7, 8, 9]', python: '# A Python list doesn’t grow that way, so the starting code\n# adds one empty place:   a = arr[:] + [None]' },
    ],
    hints: [
      'In blank A, `j` is the position of the value being moved. Which value has to move first, and which moves last?',
      'The first to move is the last value of the original list. The last to move is the one at position `i`, so the loop still runs when `j` equals `i`.',
      'Blank B is one assignment: position `i` is free now.',
    ],
    why: 'Working from the right, every value is copied into a place whose old value has already been moved, so nothing is lost. When the loop ends, position `i` still holds a value that has been copied to `i + 1`, so it is safe to write over. Inserting at 0 moves all n values and inserting at the end moves none; that is why the cost is O(n).',
  },
  {
    need: [
      { say: 'Deleting closes a gap: each value after the gap moves one place left. This time the loop runs forwards, because the place to the left has just been freed.' },
      { say: 'Reading `a[j + 1]` needs a value to be there, so `j` must stop one short of the last position.',
        js: 'const a = [4, 5, 6]\nfor (let j = 0; j < a.length - 1; j++)\n  console.log(a[j], a[j + 1])   // 4 5, then 5 6', python: 'a = [4, 5, 6]\nfor j in range(0, len(a) - 1):\n    print(a[j], a[j + 1])   # 4 5, then 5 6' },
      { say: '`pop()` removes the last value.', js: 'const b = [1, 2, 3]\nb.pop()   // b is now [1, 2]', python: 'b = [1, 2, 3]\nb.pop()   # b is now [1, 2]' },
    ],
    hints: [
      'Start the loop at the position being deleted. What should be written there?',
      'Delete 30 from 10, 20, 30, 40, 50 by hand. After the shift you have 10, 20, 40, 50, 50: the last value is there twice.',
      'So two things are needed: the loop that copies each right-hand neighbour one place left, then one call that drops the extra copy at the end.',
    ],
    why: 'Each step overwrites a value that is no longer needed: first the deleted one, then values that have already been copied left. The final value ends up in two places, and `pop()` removes the second. Without the `- 1` in the loop, the last step would read past the end. Deleting the first value moves all the others, so the cost is O(n).',
  },
  {
    need: [
      { say: 'A loop can visit every position from first to last.',
        js: 'for (let i = 0; i < arr.length; i++) { /* arr[i] */ }', python: 'for i in range(len(arr)):\n    ...   # arr[i]' },
      { say: '`return` inside a loop leaves the whole function, not only the loop, so the search stops as soon as it succeeds.' },
      { say: '-1 is the usual way to say “not found”. It is never a real position, so the caller can’t confuse the two.' },
    ],
    hints: [
      'Inside the loop, compare the value with the target. What should be returned when they match: the value, or where it is?',
      'Where should `return -1` go? If it is inside the loop as an `else`, the search gives up after the first value.',
    ],
    why: 'After looking at position i without returning, you know the target isn’t in positions 0 to i. So when the loop finishes, it isn’t anywhere, and only then is -1 the truth: that is why the last line sits after the loop. Nothing here needs the values to be in order, and the price is that a missing value costs a look at all n.',
  },
  {
    need: [
      { say: '`lo` and `hi` mark the first and last position the target could still be at. Everything outside them has been ruled out.' },
      { say: 'The middle is halfway from `lo` to `hi`: start at `lo` and go half the distance between them. A position must be a whole number, so round down.',
        js: 'Math.floor(7 / 2)   // 3', python: '7 // 2   # 3: // divides and rounds down' },
      { say: 'The list is sorted. If the middle value is too small, so is everything to its left; if it is too big, so is everything to its right.' },
    ],
    hints: [
      'Blank A: with lo = 4 and hi = 8 the distance is 4, half of it is 2, and the middle is position 6. Write that as a formula.',
      'Blank B runs when the middle value is too small. Which end has to move? The middle itself has been checked, so it can be left out too.',
      'Blank C is the mirror image: move the other end to just before the middle.',
    ],
    why: 'Every pass either finds the target or throws away the middle and one whole side. Moving to `mid + 1` or `mid - 1`, never to `mid`, makes the range smaller every time; with `lo = mid` a range of two would never shrink and the loop would never end. When `lo` passes `hi` nothing is left, so the target isn’t there. Halving 1,000 gets to 1 in about 10 steps. The formula `lo + (hi - lo) / 2` gives the same middle as `(lo + hi) / 2`; in languages with 32-bit whole numbers it also avoids a sum too big to store.',
  },
  {
    need: [
      { say: 'A node is an object with a value and a link to the next node. The last node’s link is `null`.',
        js: 'const last = { val: 20, next: null }\nconst first = { val: 10, next: last }\nfirst.next.val   // 20' },
      { say: 'You only hold the first node, the head. To move along, a variable is changed to point at the next node. The nodes themselves stay where they are.' },
      { say: 'An empty list is just `null`: there is no first node.' },
    ],
    hints: [
      'Blank A: which node do you already have when the function starts?',
      'Blank B asks “is there a node here?”. What does `current` hold once you have walked past the last one?',
      'Blank C: the node you are on knows where the next one is.',
    ],
    why: '`current` points at each node in turn, and following `next` from the last node gives `null`, which is what ends the loop. The test is on `current`, not `current.next`: testing `current.next` would stop one node early and would fail on an empty list. There is no formula for the address of the 4th node, so reaching it means following every link before it.',
  },
  {
    need: [
      { say: 'Objects can be written in one line. When a variable has the same name as the field, the name alone is enough.',
        js: 'const city = "Leeds"\nconst place = { city, open: true }   // { city: "Leeds", open: true }' },
      { say: 'A list is reached only through its first node. If the function returns a different node, that node is the new start of the list.' },
      { say: 'The order of steps matters: until the new node points at the old head, the rest of the list isn’t attached to it.' },
    ],
    hints: [
      'Blank A: a node has two fields, `val` and `next`. It isn’t linked to anything yet, so what does `next` start as?',
      'Blank B: after the new node, which node should come next?',
    ],
    why: 'The new node goes in front and points at the node that used to be first, which still points at everything after it. No other node changes, so it takes the same few steps for 3 nodes or 3 million. It also works on an empty list with no special case: the old head is `null`, which is exactly what the only node’s `next` should be.',
  },
  {
    need: [
      { say: 'A node is removed by making the node before it point past it. Nothing is moved and nothing is erased: once no link leads to a node, it is no longer in the list.' },
      { say: 'Links can be followed two at a time.',
        js: 'const c = { val: 3, next: null }\nconst b = { val: 2, next: c }\nconst a = { val: 1, next: b }\na.next.next === c   // true' },
      { say: 'The first node has no node before it, so it needs its own rule. Whatever is returned is the new start of the list.' },
    ],
    hints: [
      'Blank A: the head is the one to remove. Which node is first after that?',
      'Blank B: `current` is the node just before the target, so the target is `current.next`. Which node should `current` point at instead?',
    ],
    why: 'The loop looks one node ahead: it tests `current.next.val`, so when it finds the target it is still standing on the node before it, the only one whose link has to change. `current.next.next` is the node after the target, or `null` when the target was last, and both are right. The change itself is one step; finding the place is what costs O(n).',
  },
  {
    need: [
      { say: 'In a binary search tree, everything in a node’s left branch is smaller than the node and everything in its right branch is larger. So one comparison tells you which branch to ignore.' },
      { say: 'A function can call itself on a smaller piece and return that call’s answer.',
        js: '// how many nodes are in a linked list?\nfunction size(node) {\n  if (node === null) return 0      // nothing left: stop\n  return 1 + size(node.next)       // a smaller list\n}' },
      { say: 'A missing branch is `null`. That is where the calls stop, so it has to be tested before anything reads `node.val`.' },
    ],
    hints: [
      'Blank A: you followed a branch and there was no node there. What is `node` then?',
      'Blank B: the same question, “is the target in here?”, asked of a smaller tree. Which tree?',
      'Blank C is blank B with the other branch. Both need the target passed along.',
    ],
    why: 'A branch is itself a search tree, so the same function can answer for it, and that answer is the answer for the whole tree. The `return` in front of each call matters: without it the result found below would be thrown away. Each call goes down one level, so the cost is the height of the tree: about 20 levels for a million values if the tree is balanced, but a million if it was built from sorted values and is one long line.',
  },
  {
    need: [
      { say: 'Follow the same path a search would take. The empty place where the search gives up is where the value belongs.' },
      { say: 'A tree node has a value and two branches, and a new one has nothing below it, so both are `null`.' },
      { say: 'The function returns the top node of the tree it was given, whether or not it changed. So a branch can be replaced by what the call returns.',
        js: '// the same shape, adding to the end of a linked list\nfunction addLast(node, val) {\n  if (node === null) return { val, next: null }\n  node.next = addLast(node.next, val)\n  return node\n}' },
    ],
    hints: [
      'Blank A: make the new node. Three fields: the value and two empty branches.',
      'Blanks B and C: insert into that branch, and keep whatever comes back as the branch.',
    ],
    why: 'On the way down each call hands the job to one branch. At the empty place, `null` comes in and a new node goes back, and `node.left = …` hooks it on. Everywhere else the call returns the node it was given, so the assignment puts back what was already there. That is what lets one line handle both cases. An equal value takes neither branch, so nothing is added twice.',
  },
  {
    need: [
      { say: 'Everything in the left branch is smaller than the node and everything in the right branch is larger. So the sorted order is: the left branch, the node, the right branch.' },
      { say: 'Arrays are shared, not copied, when they are passed to a function. All the calls can add to the same one.',
        js: 'function addTwo(list) { list.push(2) }\nconst nums = [1]\naddTwo(nums)\nnums   // [1, 2]' },
      { say: '`result = []` in the first line means “use an empty array if none is given”. Only the first call should rely on that; the others must pass theirs on.' },
    ],
    hints: [
      'Blank A is the same stopping test as in the search: is there a node here at all?',
      'Blank B: call the function itself on the left branch. What second value has to go with it so that everything lands in one array?',
      'Blank C is blank B for the other branch.',
    ],
    why: 'By the time a node adds its own value, its whole left branch has already been added, and nothing from the right branch has. That is true at every node, so the array comes out sorted without any sorting. If `result` weren’t passed on, each call would start a new array and its values would be lost. Every node is visited once, so it takes O(n).',
  },
]
