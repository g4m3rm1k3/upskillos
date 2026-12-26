// The lessons of the Linked Lists lab: what each one teaches, its starting code and its answer.
// The checks are in checks.js and the help beside the editor in guides.js.

export const LESSONS = [
  {
    id: 0,
    title: "Nodes & Pointers",
    shortTitle: "Nodes",
    color: "var(--app-chart-green)",
    osHook: "task_struct / kernel memory",
    concept: [
      {
        head: "What a linked list actually is",
        body: `A linked list is NOT a contiguous block of memory.
It is a chain of independently allocated objects,
each holding a value and a pointer to the next.

In C (which is what the Linux kernel is written in):

  struct Node {
    int value;
    struct Node *next;  // pointer = memory address
  };

"Pointer" means: a variable that holds a memory
address. node->next = 0x7f3a2c10 means "the next
node lives at address 0x7f3a2c10".

The list has no fixed location in memory. Nodes
can be anywhere on the heap — scattered randomly.`,
      },
      {
        head: "OS: every process is a node",
        body: `The Linux kernel represents every process as a
task_struct — a large C struct (~700 fields).

Inside task_struct:
  struct list_head {
    struct list_head *next;
    struct list_head *prev;
  } tasks;

Every running process is a node in a circular
doubly-linked list. Its fixed starting point is
init_task, the kernel's own first task.

Run this in a terminal:
  cat /proc/1/status      # init's task_struct
  ls /proc/               # all PIDs = all nodes

Anything that must look at every process visits
them one after another: an O(n) walk, the same as
your listLength below.`,
      },
      {
        head: "Why not just use an array?",
        body: `For processes: new processes are created and
destroyed constantly. With an array, creating
a process would require O(n) shifting.

With a linked list, fork() = allocate one
task_struct + two pointer writes = O(1).

The trade-off:
  Array:       O(1) access by index, O(n) insert/delete
  Linked list: O(n) access by index, O(1) insert/delete
                                     (if you have the pointer)

This is the fundamental data structure choice
behind how Linux keeps track of its processes.`,
      },
    ],
    pseudo: `// A node is just a struct with two fields:
STRUCT Node:
  value   ← the data (int, string, anything)
  next    ← pointer to next Node (or null)

// Create a node:
FUNCTION makeNode(value):
  node ← allocate new Node on heap
  node.value ← value
  node.next  ← null
  RETURN node   // return the pointer (address)

// Traverse a list:
FUNCTION printAll(head):
  cur ← head
  WHILE cur ≠ null:
    PRINT cur.value
    cur ← cur.next   // follow the pointer`,
    starterCode: `// In JavaScript, objects act as nodes.
// { value: 5, next: null } is a node.

function makeNode(value) {
  // YOUR CODE ↓  a node holding this value, linked to nothing yet
  ___
}

function listLength(head) {
  let count = 0;
  // YOUR CODE ↓  walk the list, counting each node
  ___
  return count;
}`,
    blanks: ["___", "___"],
    solutions: [
      `  return { value, next: null };`,
      `  let cur = head;\n  while (cur !== null) { count++; cur = cur.next; }`,
    ],
    multi: true,
  },

  {
    id: 1,
    title: "Prepend & Append",
    shortTitle: "Insert",
    color: "var(--app-chart-blue)",
    osHook: "fork() / process creation",
    concept: [
      {
        head: "Prepend is O(1) — no traversal",
        body: `Adding to the front of a linked list:
  1. Allocate new node
  2. new.next = head
  3. head = new

Three operations. Constant time regardless of
list length. This is the O(1) insert that arrays
cannot do.

This is why doubly-linked lists with a head
pointer are used for anything that requires
frequent prepending — like a job queue where
high-priority jobs jump to the front.`,
      },
      {
        head: "OS: fork() is a list insert",
        body: `When you run a command in the terminal, the
shell calls fork(). The kernel:

  1. Allocates a new task_struct (O(1) from slab allocator)
  2. Copies the parent's task_struct
  3. Inserts it into the process list:
       list_add_tail_rcu(&p->tasks, &init_task.tasks)
       // ^ an O(1) linked-list insert

The code is in kernel/fork.c. The real list is
doubly linked, so a few more links are set, but it
is the same idea: point the new node at its
neighbour, whatever the length of the list.

On a busy server doing 1000 fork()s/second,
O(1) insert matters enormously.`,
      },
      {
        head: "Append is O(n) without a tail pointer",
        body: `Adding to the end requires walking to the tail.
Every step must follow next pointers — O(n).

The fix: keep a tail pointer alongside head.
  list.head = first node
  list.tail = last node

Then append becomes:
  tail.next = newNode
  tail = newNode
  // O(1) — no traversal

This is the standard optimization. Python's
collections.deque and most production linked
list implementations maintain both head and tail.

Without tail pointer: append O(n).
With tail pointer:    append O(1).`,
      },
    ],
    pseudo: `FUNCTION prepend(head, value):
  newNode ← makeNode(value)
  newNode.next ← head    // point at old head
  head ← newNode         // update head pointer
  RETURN head            // O(1) — constant time

FUNCTION append(head, value):
  newNode ← makeNode(value)
  IF head = null:
    RETURN newNode       // empty list

  cur ← head
  WHILE cur.next ≠ null: // walk to tail — O(n)
    cur ← cur.next

  cur.next ← newNode     // attach at end
  RETURN head`,
    starterCode: `function prepend(head, value) {
  // YOUR CODE ↓
  // Put a new node in front, and return the new head
  ___
}

function append(head, value) {
  const newNode = { value, next: null };
  if (head === null) return newNode;

  // YOUR CODE ↓
  // Hook newNode onto the last node, and return the head
  ___
}`,
    blanks: ["___", "___"],
    solutions: [
      `  const newNode = { value, next: null };\n  newNode.next = head;\n  return newNode;`,
      `  let cur = head;\n  while (cur.next !== null) cur = cur.next;\n  cur.next = newNode;\n  return head;`,
    ],
    multi: true,
    hasTrace: true,
    traceType: "prepend",
  },

  {
    id: 2,
    title: "Delete a Node",
    shortTitle: "Delete",
    color: "var(--app-chart-orange)",
    osHook: "process exit / task removal",
    concept: [
      {
        head: "O(1) delete — if you have the prev pointer",
        body: `Deleting a node takes a single pointer write:
  prev.next = target.next

The target node is now unreachable — no code
can get to it by following pointers from head.
The garbage collector (or free()) will reclaim it.

No shifting. No moving data. One link changed.
This is the fundamental advantage over arrays.

The catch: you need the previous node's pointer.
Finding it by value requires O(n) traversal first.
A doubly-linked list stores prev pointers in each
node, making deletion O(1) if you have ANY pointer
into the list.`,
      },
      {
        head: "OS: process exit and list_del()",
        body: `When a process calls exit(), the kernel calls
do_exit() in kernel/exit.c, which eventually
calls list_del() to remove the task_struct:

  static inline void __list_del(
    struct list_head *prev,
    struct list_head *next)
  {
    next->prev = prev;   // rewire backward
    prev->next = next;   // rewire forward
  }

Exactly two pointer writes. The process is gone
from the scheduler's view in O(1) — even if there
are millions of other processes running.

The freed task_struct memory returns to the kernel's
slab allocator — a free-list of reusable structs.`,
      },
      {
        head: "Edge cases that bite everyone",
        body: `1. Deleting the head node:
   head = head.next  (no prev node to update)

2. Deleting the tail node:
   prev.next = null

3. Deleting from a single-node list:
   head = null

4. Deleting a node not in the list:
   walk reaches null without finding target
   → do nothing (or throw, depending on API)

Real implementations handle all four. Many
interview candidates only handle the middle case
and fail on edge cases. Check yours below.`,
      },
    ],
    pseudo: `FUNCTION delete(head, target_value):
  IF head = null: RETURN null

  // Edge case: target is the head node
  IF head.value = target_value:
    RETURN head.next    // new head

  // General case: find prev such that prev.next.value = target
  prev ← head
  WHILE prev.next ≠ null:
    IF prev.next.value = target_value:
      prev.next ← prev.next.next  // skip target
      RETURN head
    prev ← prev.next

  RETURN head   // not found, list unchanged`,
    starterCode: `function deleteNode(head, targetValue) {
  if (head === null) return null;

  // YOUR CODE A ↓
  // The head itself may be the target
  ___A___

  // YOUR CODE B ↓
  // Otherwise find the node before the target and link past the target
  // Return the head, whether or not the target was there
  ___B___
}`,
    blanks: ["___A___", "___B___"],
    solutions: [
      `  if (head.value === targetValue) return head.next;`,
      `  let prev = head;\n  while (prev.next !== null) {\n    if (prev.next.value === targetValue) {\n      prev.next = prev.next.next;\n      return head;\n    }\n    prev = prev.next;\n  }\n  return head;`,
    ],
    multi: true,
    hasTrace: true,
    traceType: "delete",
  },

  {
    id: 3,
    title: "Reverse a List",
    shortTitle: "Reverse",
    color: "var(--app-chart-purple)",
    osHook: "VMA list / memory maps",
    concept: [
      {
        head: "Three-pointer technique",
        body: `Reversing a linked list is a classic problem
because it forces you to manage pointer state
carefully. You cannot lose a node mid-operation.

Three pointers: prev, cur, next
  prev = null  (will become the new tail's next)
  cur  = head  (current node being processed)
  next = null  (saved before we overwrite cur.next)

Each iteration:
  1. Save next = cur.next        (don't lose it!)
  2. cur.next = prev             (flip the arrow)
  3. prev = cur                  (advance prev)
  4. cur  = next                 (advance cur)

When cur reaches null, prev is the new head.
O(n) time, O(1) space — no extra memory needed.`,
      },
      {
        head: "OS: /proc/self/maps, a list that was replaced",
        body: `Every process has a list of Virtual Memory Areas
(VMAs) — contiguous ranges of virtual addresses
with the same permissions (read, write, execute).

Until 2022 the kernel linked them in a list:
  struct vm_area_struct {
    unsigned long vm_start;  // start address
    unsigned long vm_end;    // end address
    struct vm_area_struct *vm_next;
    ...
  };

Finding the area that holds an address by walking
a list is O(n), so the kernel also kept a tree.
Linux 6.1 dropped the list and keeps one tree.
A list is only the right choice when you mostly
add, remove or visit everything.

Try: cat /proc/self/maps
Each line is one of these areas.`,
      },
      {
        head: "Recursive vs iterative",
        body: `Recursive reversal is elegant but dangerous:

  function reverse(node, prev=null) {
    if (!node) return prev;
    const next = node.next;
    node.next = prev;
    return reverse(next, node);  // tail call
  }

Problem: each recursive call adds a stack frame.
For a list of 10,000 nodes → 10,000 stack frames.
The stack has a fixed size, so a long enough list
overflows it. In a browser that is often somewhere
around 10,000 calls.

The iterative version uses O(1) stack space.
This is why production code prefers iteration
for list operations on potentially long lists.
The kernel's linked list operations are all
iterative for exactly this reason.`,
      },
    ],
    pseudo: `FUNCTION reverse(head):
  prev ← null
  cur  ← head

  WHILE cur ≠ null:
    next    ← cur.next    // 1. save next (CRITICAL)
    cur.next ← prev       // 2. flip arrow backward
    prev    ← cur         // 3. advance prev
    cur     ← next        // 4. advance cur

  // cur is null, prev is the new head
  RETURN prev`,
    starterCode: `function reverseList(head) {
  let prev = null;
  let cur  = head;

  while (cur !== null) {
    // YOUR CODE ↓
    // Step 1: save cur.next before you overwrite it
    // Step 2: flip cur.next to point backward (to prev)
    // Step 3: advance prev to cur
    // Step 4: advance cur to saved next
    // All four steps, in order.
    ___
  }

  return prev; // prev is now the new head
}`,
    blanks: ["___"],
    solutions: [
      `    const next = cur.next;\n    cur.next = prev;\n    prev = cur;\n    cur = next;`,
    ],
    hasTrace: true,
    traceType: "reverse",
  },

  {
    id: 4,
    title: "Detect a Cycle",
    shortTitle: "Cycle",
    color: "var(--app-chart-teal)",
    osHook: "Deadlock detection",
    concept: [
      {
        head: "Floyd's cycle detection algorithm",
        body: `Two pointers: slow (moves 1 step) and fast (2 steps).

If there is NO cycle: fast reaches null. Done.
If there IS a cycle: fast laps slow. They meet.

Why do they always meet inside the cycle?
Once both pointers are in the cycle:
  - Each iteration, fast gains 1 step on slow
  - The "distance" between them decreases by 1
  - Eventually distance = 0 → they are equal

Time:  O(n) — fast pointer covers the list once
Space: O(1) — only two pointer variables

Compare to the naive approach:
  Store every visited node in a hash set.
  O(n) time but O(n) space — uses memory
  proportional to list length.

Floyd's is the gold standard: O(n) time, O(1) space.`,
      },
      {
        head: "OS: deadlock detection",
        body: `A deadlock occurs when processes wait for each
other in a cycle:
  Process A waits for resource held by B
  Process B waits for resource held by C
  Process C waits for resource held by A

The kernel models this as a wait-for graph:
nodes are processes, edges are "waits for".
A deadlock = a cycle in this graph.

Debug builds of the Linux kernel include lockdep.
It records which locks are taken while others are
held, as a graph, and searches it for a cycle when
a new pair appears. A graph can branch, so it uses
a graph search, not Floyd's two pointers, which
need one link per node.

Database engines (MySQL, PostgreSQL) run deadlock
detection on their transaction wait-for graphs
using similar cycle-detection algorithms.`,
      },
      {
        head: "Finding where the cycle starts",
        body: `Floyd's tells you IF there's a cycle.
To find WHERE it starts (cycle entry point):

After slow == fast (meeting point inside cycle):
  Reset slow to head.
  Move both slow and fast ONE step at a time.
  They meet at the cycle start.

Mathematical proof:
  Let F = steps from head to cycle start
  Let C = cycle length
  Let H = steps from cycle start to meeting point
  
  slow traveled: F + H
  fast traveled: F + H + n*C  (lapped slow n times)
  fast = 2 × slow:
    F + H + n*C = 2(F + H)
    n*C = F + H
    F = n*C - H
  
  Resetting slow to head and advancing both 1 step:
  After F more steps, slow is at cycle start.
  Fast is also at cycle start (it did n full cycles
  minus H steps, then F = n*C-H more steps).`,
      },
    ],
    pseudo: `FUNCTION hasCycle(head):
  slow ← head
  fast ← head

  WHILE fast ≠ null AND fast.next ≠ null:
    slow ← slow.next          // 1 step
    fast ← fast.next.next     // 2 steps

    IF slow = fast:
      RETURN true             // pointers met — cycle!

  RETURN false                // fast hit null — no cycle

// O(n) time, O(1) space`,
    starterCode: `function hasCycle(head) {
  let slow = head;
  let fast = head;

  // YOUR CODE ↓
  // Return true if the list loops back on itself, false if it ends
  ___
}`,
    blanks: ["___"],
    solutions: [
      `  while (fast !== null && fast.next !== null) {\n    slow = slow.next;\n    fast = fast.next.next;\n    if (slow === fast) return true;\n  }\n  return false;`,
    ],
    hasTrace: true,
    traceType: "cycle",
  },
];

// ── PYTHON STARTERS ───────────────────────────────────────────────────────────
export const PY_STARTERS = [
  `class Node:
    def __init__(self, value):
        # YOUR CODE ↓  set self.value and self.next
        ___

def list_length(head):
    count = 0
    # YOUR CODE ↓  walk the list
    ___
    return count`,

  `# Node(value) from lesson 1 is ready to use here.
def prepend(head, value):
    # YOUR CODE ↓  create node, point at head, return new head
    ___

def append(head, value):
    new_node = Node(value)
    if head is None: return new_node
    # YOUR CODE ↓  walk to tail, attach
    ___`,

  `# Node(value) from lesson 1 is ready to use here.
def delete_node(head, target_value):
    if head is None: return None
    # YOUR CODE A ↓  handle deleting the head
    ___A___
    # YOUR CODE B ↓  walk with prev pointer, rewire
    ___B___`,

  `# Node(value) from lesson 1 is ready to use here.
def reverse_list(head):
    prev = None
    cur  = head
    while cur is not None:
        # YOUR CODE ↓  four steps: save next, flip, advance prev, advance cur
        ___
    return prev`,

  `# Node(value) from lesson 1 is ready to use here.
def has_cycle(head):
    slow = head
    fast = head
    # YOUR CODE ↓  True if the list loops back on itself, False if it ends
    ___`,
];

export const PY_BLANKS = [
  ["___", "___"],
  ["___", "___"],
  ["___A___", "___B___"],
  ["___"],
  ["___"],
];

export const PY_SOLUTIONS = [
  [
    "        self.value = value\n        self.next = None",
    "    cur = head\n    while cur is not None:\n        count += 1\n        cur = cur.next",
  ],
  [
    "    new_node = Node(value)\n    new_node.next = head\n    return new_node",
    "    cur = head\n    while cur.next is not None: cur = cur.next\n    cur.next = new_node\n    return head",
  ],
  [
    "    if head.value == target_value: return head.next",
    "    prev = head\n    while prev.next is not None:\n        if prev.next.value == target_value:\n            prev.next = prev.next.next\n            return head\n        prev = prev.next\n    return head",
  ],
  [
    "        nxt = cur.next\n        cur.next = prev\n        prev = cur\n        cur = nxt",
  ],
  [
    "    while fast is not None and fast.next is not None:\n        slow = slow.next\n        fast = fast.next.next\n        if slow is fast: return True\n    return False",
  ],
];
