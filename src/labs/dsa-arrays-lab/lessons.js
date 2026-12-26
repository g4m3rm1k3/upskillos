// The lessons of the Arrays & Memory lab: what each one teaches, its starting code and its answer.
// The checks are in checks.js and the help beside the editor in guides.js.

// Each lesson has annotated pseudocode (array of {code, note} objects)
export const LESSONS_DATA = [
  {
    id: 0, title: "Memory Layout", shortTitle: "Memory",
    colorKey: "green", osHook: "Virtual Address Space",
    concept: [
      { head: "What an array actually is", body: `An array is a contiguous block of memory.
Every element sits at a fixed, calculated address:

  address(i) = base_address + i × element_size

This is why array access is O(1) — the CPU
computes the address directly, no searching.

For a 32-bit integer array at base 0x7fff1000:
  a[0] → 0x7fff1000
  a[1] → 0x7fff1004  (+4 bytes)
  a[2] → 0x7fff1008  (+8 bytes)` },
      { head: "Virtual memory", body: `When you declare an array, the OS allocates
virtual memory pages (4096 bytes each) and maps
them to physical RAM.

Your process sees addresses like 0x7fff1000.
The CPU's MMU translates these to physical RAM.

malloc() asks the OS for pages via brk() or mmap().` },
      { head: "Cache lines", body: `The CPU fetches 64-byte cache lines. Arrays are
cache-friendly: sequential access loads one cache
line covering 16 int elements at once.

Linked lists are cache-hostile: each node is at a
random address → cache miss every step.
This is why arrays beat linked lists for iteration
even when Big-O looks the same.` },
    ],
    pseudoLines: [
      { code: "FUNCTION get(arr, i):", note: "Define a function that takes an array and an index" },
      { code: "  IF i < 0 OR i >= arr.length:", note: "Bounds check: negative index or past the end are invalid" },
      { code: "    RETURN null", note: "Return null (not a crash) — safe bounds guard" },
      { code: "  address ← base + i × sizeof(element)", note: "Math: jump to position i in memory. No loop needed!" },
      { code: "  RETURN memory[address]", note: "Fetch the value at that address — one CPU instruction" },
      { code: "", note: null },
      { code: "// Complexity: O(1) — always, regardless of array size", note: "O(1) means constant time: the same one formula whether n=10 or n=1,000,000,000" },
    ],
    starterCode: `function arrayGet(arr, i) {
  // YOUR CODE ↓  null for a position that doesn't exist, otherwise the value there
  ___
}`,
    blanks: ["___"],
    solutions: [`  if (i < 0 || i >= arr.length) return null;\n  return arr[i];`],
    complexity: { active: ["1"], label: "O(1) — one formula, no loop" },
    osNote: "RAM itself works like a giant array: the memory controller works out where a byte is from its address, so reaching it takes about 100 ns wherever it is. Bytes already in the cache are much quicker, which is why the order you visit an array in still matters.",
  },
  {
    id: 1, title: "Insert & Shift", shortTitle: "Insert",
    colorKey: "blue", osHook: "Buffer Management",
    concept: [
      { head: "Why insert is O(n)", body: `Arrays store elements contiguously. Inserting
at index i requires shifting every element from
i to end one position right to make room.

Worst case: insert at index 0 → shift ALL n elements.
Best case:  insert at end    → no shifting needed.
Average:    shift n/2 elements → O(n).` },
      { head: "OS: keyboard buffer", body: `Your keyboard input is managed by the kernel
using a circular buffer (a fixed-size array).

If keys arrive faster than a program reads them,
they wait in this buffer. When it is full, new
ones are dropped.

A circular buffer only ever adds at one end and
removes at the other, so nothing is shifted: O(1).` },
      { head: "Amortized O(1) appending", body: `When an array fills up, the engine makes a bigger
one (by a fixed factor, such as 1.5 or 2 times)
and copies everything across.

- Most appends: there is room, O(1) each
- Now and then: a resize, an O(n) copy

Total cost for n appends: O(n)
Amortized per append: O(1)

This is why arr.push() is "effectively O(1)"
even though occasionally it copies everything.` },
    ],
    pseudoLines: [
      { code: "FUNCTION insert(arr, i, val):", note: "Insert val at position i, shifting everything else right" },
      { code: "  // Make space: shift elements right from the end", note: null },
      { code: "  FOR j FROM arr.length - 1 DOWN TO i:", note: "Start from the LAST element and work backwards — if we went forward we'd overwrite values before copying them" },
      { code: "    arr[j + 1] ← arr[j]", note: "Copy each element one slot to the right, making a gap" },
      { code: "", note: null },
      { code: "  arr[i] ← val", note: "Now that the gap exists at index i, write the new value" },
      { code: "  arr.length ← arr.length + 1", note: "The array is now one element longer" },
      { code: "", note: null },
      { code: "// Complexity: O(n) — must shift up to n elements", note: "Worst case: inserting at index 0 shifts ALL n elements. Average: n/2." },
    ],
    starterCode: `function arrayInsert(arr, i, val) {
  const a = [...arr]; // clone — never mutate input

  // YOUR CODE A ↓
  // Move everything from position i on, one place right
  ___A___

  // YOUR CODE B ↓
  // Write val into position i
  ___B___

  return a;
}`,
    blanks: ["___A___", "___B___"],
    solutions: [
      `  for (let j = a.length - 1; j >= i; j--) a[j + 1] = a[j];`,
      `  a[i] = val;`,
    ],
    multi: true, hasTrace: true, traceType: "insert",
    complexity: { active: ["n"], label: "O(n) — may shift all n elements" },
    osNote: "Because shifting is O(n), an operating system avoids it. Key presses go into a ring buffer and network packets into a linked list, so adding one is O(1) however many are waiting.",
  },
  {
    id: 2, title: "Delete & Compact", shortTitle: "Delete",
    colorKey: "amber", osHook: "Memory Compaction",
    concept: [
      { head: "Deletion is also O(n)", body: `Deleting from index i requires shifting every
element from i+1 onward one position left.

Without this shift you'd have a "hole" — an
invalid element in the middle. The array
would no longer be contiguous.` },
      { head: "OS: memory fragmentation", body: `When the OS frees memory, it leaves holes in the
heap — allocated blocks surrounded by free space
too small to reuse.

Some GC languages (Java, Go) run a compaction
phase: copy live objects to one end, slide them
together — exactly the array delete shift,
applied to the entire heap.` },
      { head: "Lazy deletion", body: `Instead of shifting on every delete, some
systems mark the slot as "deleted" with a
tombstone value and only compact periodically.

Many hash tables use this.
It turns O(n) delete into O(1) amortized,
at the cost of wasted space and slower search.` },
    ],
    pseudoLines: [
      { code: "FUNCTION delete(arr, i):", note: "Remove the element at index i, compacting the gap" },
      { code: "  // Compact: shift elements left to fill the gap", note: null },
      { code: "  FOR j FROM i TO arr.length - 2:", note: "Go FORWARD from i — opposite direction from insert, because we're filling left not making space right" },
      { code: "    arr[j] ← arr[j + 1]", note: "Copy the next element over the current, closing the gap" },
      { code: "", note: null },
      { code: "  arr.length ← arr.length - 1", note: "Shrink the logical size — the physical memory doesn't change" },
      { code: "  RETURN arr", note: null },
      { code: "", note: null },
      { code: "// Complexity: O(n) — must shift up to n elements", note: "Worst case: deleting index 0 shifts ALL n-1 elements left." },
    ],
    starterCode: `function arrayDelete(arr, i) {
  const a = [...arr];

  // YOUR CODE ↓
  // Move everything after position i one place left, then drop the last value
  ___

  return a;
}`,
    blanks: ["___"],
    solutions: [`  for (let j = i; j < a.length - 1; j++) a[j] = a[j + 1];\n  a.pop();`],
    hasTrace: true, traceType: "delete",
    complexity: { active: ["n"], label: "O(n) — may shift all n elements" },
    osNote: "When a process exits, the kernel removes its task_struct from the process list. Linux uses a doubly-linked list here — O(1) delete with no shifting. That's why: right tool for the job.",
  },
  {
    id: 3, title: "Linear Search", shortTitle: "Linear",
    colorKey: "purple", osHook: "File System Lookup",
    concept: [
      { head: "O(n) — scan every element", body: `Linear search checks each element in order
until it finds the target or exhausts the array.

Best case:  target is at index 0      → O(1)
Worst case: target at end or absent   → O(n)
Average:    target at random position → O(n)

No assumptions about ordering. Works on any array.
The only search option for unsorted data.` },
      { head: "OS: directory lookup", body: `Early filesystems (FAT12, FAT16) stored directory
entries as a flat array. Finding a file required
scanning every entry — O(n) linear search.

With 1000 files, finding one file meant reading
1000 directory entries from disk.

Modern filesystems (ext4, NTFS, APFS) use B-trees
for directories — O(log n) lookup.` },
      { head: "When linear search wins", body: `Despite O(n), linear search beats binary search
for small arrays (n < ~20) because:

1. No sort requirement
2. CPU branch prediction favors sequential access
3. Entire small array fits in L1 cache (32KB)
4. No overhead of computing midpoints

Real implementations often use linear for small
arrays and binary/hash for larger.` },
    ],
    pseudoLines: [
      { code: "FUNCTION linearSearch(arr, target):", note: "Find the first index where arr[i] equals target" },
      { code: "  FOR i FROM 0 TO arr.length - 1:", note: "Visit every element, left to right, in order" },
      { code: "    IF arr[i] = target:", note: "Check if this is the one we're looking for" },
      { code: "      RETURN i", note: "Found it! Return the index immediately — no need to keep looking" },
      { code: "", note: null },
      { code: "  RETURN -1", note: "We checked every element and never found it. Return -1 as the 'not found' sentinel." },
      { code: "", note: null },
      { code: "// Complexity: O(n) worst/average, O(1) best", note: "Best case: target is the first element. Worst: it's last or absent." },
    ],
    starterCode: `function linearSearch(arr, target) {
  // YOUR CODE ↓
  // Return the position of target, or -1 if it isn't there
  ___
}`,
    blanks: ["___"],
    solutions: [`  for (let i = 0; i < arr.length; i++) {\n    if (arr[i] === target) return i;\n  }\n  return -1;`],
    complexity: { active: ["n"], label: "O(n) — checks up to every element" },
    osNote: "Early FAT filesystem: finding a file scanned every directory entry — O(n). Modern ext4 keeps large directories in a tree sorted by a hash of the name, so a lookup is O(log n). Same problem, better data structure.",
  },
  {
    id: 4, title: "Binary Search", shortTitle: "Binary",
    colorKey: "green", osHook: "OS Kernel Symbol Tables",
    concept: [
      { head: "O(log n) — halve the search space", body: `Binary search requires a SORTED array.
Each step eliminates half the remaining elements:

  n=1000: 10 steps maximum (log₂ 1000 ≈ 10)
  n=1M:   20 steps maximum
  n=1B:   30 steps maximum

Compare linear search on 1 billion elements:
  worst case 1,000,000,000 comparisons vs 30.

Requirement: array must be sorted.
Payoff: absurdly fast for large datasets.` },
      { head: "OS: kernel symbol tables", body: `The Linux kernel maintains a sorted symbol table
(/proc/kallsyms) mapping function names to
memory addresses. ~100,000 symbols.

When a kernel panic prints a stack trace, it
must resolve each return address to a function
name — binary searching the symbol table.

That takes about 17 comparisons for each address,
instead of up to 100,000.` },
      { head: "The off-by-one trap", body: `Binary search has a famous bug: integer overflow
in the midpoint calculation.

WRONG:   mid = (lo + hi) / 2
  → lo + hi can overflow 32-bit int

CORRECT: mid = lo + (hi - lo) / 2
  → always stays within range

This bug existed in Java's Arrays.binarySearch()
for nearly a decade before Joshua Bloch caught it.` },
    ],
    pseudoLines: [
      { code: "FUNCTION binarySearch(arr, target):", note: "Search a SORTED array for target in O(log n) time" },
      { code: "  lo ← 0", note: "lo tracks the left boundary of our search range" },
      { code: "  hi ← arr.length - 1", note: "hi tracks the right boundary of our search range" },
      { code: "", note: null },
      { code: "  WHILE lo ≤ hi:", note: "Keep searching while the range is non-empty (lo past hi means exhausted)" },
      { code: "    mid ← lo + (hi - lo) / 2", note: "Safe midpoint formula — avoids integer overflow. (lo + hi)/2 can overflow in 32-bit!" },
      { code: "", note: null },
      { code: "    IF arr[mid] = target:", note: "Check the middle element first" },
      { code: "      RETURN mid", note: "Found it exactly at the midpoint" },
      { code: "", note: null },
      { code: "    IF arr[mid] < target:", note: "Middle is too small — target must be in the RIGHT half" },
      { code: "      lo ← mid + 1", note: "Shrink search range: throw away left half including mid" },
      { code: "", note: null },
      { code: "    ELSE:", note: "Middle is too large — target must be in the LEFT half" },
      { code: "      hi ← mid - 1", note: "Shrink search range: throw away right half including mid" },
      { code: "", note: null },
      { code: "  RETURN -1", note: "Loop ended without finding target — it's not in the array" },
      { code: "", note: null },
      { code: "// Complexity: O(log n)", note: "Each iteration halves the search space. After log₂(n) steps the range is empty." },
    ],
    starterCode: `function binarySearch(arr, target) {
  let lo = 0;
  let hi = arr.length - 1;

  while (lo <= hi) {
    // YOUR CODE A ↓  compute mid safely (no integer overflow)
    const mid = ___A___;

    if (arr[mid] === target) return mid;

    // YOUR CODE B/C ↓  narrow the search range
    if (arr[mid] < target) {
      ___B___   // target is in right half
    } else {
      ___C___   // target is in left half
    }
  }
  return -1;
}`,
    blanks: ["___A___", "___B___", "___C___"],
    solutions: [
      `lo + Math.floor((hi - lo) / 2)`,
      `lo = mid + 1;`,
      `hi = mid - 1;`,
    ],
    multi: true, hasTrace: true, traceType: "binarySearch",
    complexity: { active: ["1", "log n"], label: "O(log n) — halves search space each step" },
    osNote: "The Linux kernel's /proc/kallsyms: ~100k sorted symbol entries. Turning an address in a stack trace into a function name is a binary search: about 17 comparisons instead of up to 100,000.",
  },

  // ────────────────────────────────────────────────────────────────────────
  //  CHAPTER 2: LINKED LISTS
  // ────────────────────────────────────────────────────────────────────────
  {
    id: 5, title: "Linked List: Traversal", shortTitle: "LL: Scan",
    colorKey: "purple", osHook: "Kernel Task List",
    concept: [
      { head: "What is a linked list?", body: `A linked list is a chain of nodes. Each node stores:
  1. A value   (data)
  2. A pointer (next) → the next node in the chain

  { val: 10, next: → }
              ↓
  { val: 20, next: → }
              ↓
  { val: 30, next: null }   ← end of list

Unlike arrays, nodes are scattered in memory —
not contiguous. No formula like address = base + i×4.
To reach node[2], you MUST walk through node[0] and node[1].` },
      { head: "Trade-offs vs arrays", body: `Arrays:
  ✓ O(1) access by index     (formula)
  ✗ O(n) insert/delete       (shifting)
  ✗ Fixed size or expensive resize

Linked lists:
  ✗ O(n) access by index     (must traverse)
  ✓ O(1) insert at head      (just repoint!)
  ✓ O(1) delete (with ref)   (just bypass!)
  ✓ Dynamic size — grow cheaply

No data structure wins everything. Pick based on
your most frequent operation.` },
      { head: "Traversal pattern", body: `The standard traversal idiom appears in every
language and framework. Memorize this shape:

  current = head
  while current != null:
      process(current.val)
      current = current.next

You'll see this exact pattern in:
  - React's reconciler (linked list of fibers)
  - Linux's list of all processes (task_struct)
  - Every linked-list-based data structure ever` },
    ],
    pseudoLines: [
      { code: "FUNCTION traverse(head):", note: "head is the first node. null means the list is empty." },
      { code: "  current ← head", note: "Start our 'cursor' at the first node" },
      { code: "  result ← []", note: "We'll collect values here to return them" },
      { code: "", note: null },
      { code: "  WHILE current ≠ null:", note: "Keep going until we fall off the end (null means no more nodes)" },
      { code: "    result.push(current.val)", note: "Process this node — here we collect the value" },
      { code: "    current ← current.next", note: "CRITICAL: advance the cursor to the next node. Forgetting this = infinite loop!" },
      { code: "", note: null },
      { code: "  RETURN result", note: "All values collected in order" },
      { code: "", note: null },
      { code: "// Complexity: O(n) — must visit every node", note: "No shortcut exists: to reach the last node you must walk through all previous ones" },
    ],
    starterCode: `function traverse(head) {
  const result = [];
  let current = ___A___;   // start at the first node

  while (___B___) {        // keep going while there IS a node
    result.push(current.val);
    current = ___C___;     // advance to next node
  }
  return result;
}`,
    blanks: ["___A___", "___B___", "___C___"],
    solutions: ["head", "current !== null", "current.next"],
    hasTrace: true, traceType: "listTraverse",
    complexity: { active: ["n"], label: "O(n) — no index formula, must walk" },
    osNote: "Linux kernel: task_struct forms a doubly-linked list of all processes. Anything that has to look at every process walks it node by node. Finding one process by its number doesn't: the kernel keeps a separate index for that, because walking the list would be O(n).",
  },
  {
    id: 6, title: "Linked List: Insert", shortTitle: "LL: Insert",
    colorKey: "blue", osHook: "Network Packet Queue",
    concept: [
      { head: "Insert at head — O(1)!", body: `This is why linked lists exist. Insert at the
front in constant time, regardless of list size.

  new_node = { val: X, next: null }
  new_node.next = head     ← point to old head
  head = new_node          ← new node IS the head

Three operations. No matter if the list has 1
or 1 million nodes — always 3 operations.

Compare: array insert at index 0 shifts ALL n elements.` },
      { head: "Insert at tail — O(n)", body: `Inserting at the end requires finding the last node:

  current = head
  while current.next != null:
      current = current.next
  current.next = new_node

This is O(n). To fix it: keep a tail pointer.
Many implementations store both head AND tail,
giving O(1) insert at both ends.` },
      { head: "OS: network packet queues", body: `The Linux network stack uses linked lists for
packet queues (sk_buff_head). When a packet
arrives, it's inserted at the tail of the queue:

  skb_queue_tail(&sk->sk_receive_queue, skb)

This is O(1) because the socket keeps a tail ptr.

When your program calls recv(), it dequeues from
the head — also O(1). Classic producer/consumer.` },
    ],
    pseudoLines: [
      { code: "FUNCTION insertAtHead(head, val):", note: "Returns the NEW head (the inserted node)" },
      { code: "  newNode ← { val: val, next: null }", note: "Allocate a new node on the heap with the given value" },
      { code: "  newNode.next ← head", note: "Point the new node's next at the current head — this 'chains' it in front" },
      { code: "  RETURN newNode", note: "The new node IS the new head of the list. O(1) total — no loop!" },
      { code: "", note: null },
      { code: "// Complexity: O(1) — no traversal, just pointer rewiring", note: "Always exactly 3 operations regardless of list length. This is the key advantage of linked lists." },
    ],
    starterCode: `function insertAtHead(head, val) {
  // Step 1: create a new node object
  const newNode = ___A___;

  // Step 2: point it at the current head
  newNode.next = ___B___;

  // Step 3: return the new node (it's the new head!)
  return newNode;
}`,
    blanks: ["___A___", "___B___"],
    solutions: ["{ val, next: null }", "head"],
    hasTrace: true, traceType: "listInsertHead",
    complexity: { active: ["1"], label: "O(1) — three pointer ops, no loop" },
    osNote: "OS network stack: sk_buff_head uses a tail ptr so both enqueue (insert tail) and dequeue (remove head) are O(1). Without it, queuing would require O(n) traversal per packet — unusable at Gbps speeds.",
  },
  {
    id: 7, title: "Linked List: Delete", shortTitle: "LL: Delete",
    colorKey: "amber", osHook: "Process Scheduler",
    concept: [
      { head: "Delete by bypassing the node", body: `To delete a node, we make the PREVIOUS node's
.next skip over it:

  Before:  prev → target → next
  After:   prev → next          (target is bypassed)

  prev.next = target.next

The target node is now unreachable — garbage
collected in JS/Python, or freed manually in C.

Special case: deleting the head.
  head = head.next   (no prev node to update)` },
      { head: "Why we need the previous node", body: `With a singly-linked list (nodes only point forward),
to delete a node you MUST have a reference to
the node BEFORE it — so you can rewire the .next.

This is why DOUBLY-linked lists (each node has
both .next and .prev) allow O(1) delete given
ANY node reference — no traversal needed.

Linux's list_head is doubly-linked for this reason:
the scheduler can remove a process in O(1).` },
      { head: "O(n) vs O(1) delete", body: `  Singly linked + delete by VALUE:   O(n)
    (must traverse to find prev)

  Doubly linked + delete by REFERENCE: O(1)
    (node has its own .prev pointer)

  Hash map + doubly linked list:  O(1) both!
    (This pair is how an LRU cache is built)` },
    ],
    pseudoLines: [
      { code: "FUNCTION deleteFirst(head, val):", note: "Remove the first node whose val matches. Returns the (possibly new) head." },
      { code: "  IF head = null: RETURN null", note: "Empty list — nothing to delete" },
      { code: "  IF head.val = val:", note: "Special case: the node to delete IS the head" },
      { code: "    RETURN head.next", note: "New head is the second node. The old head is now unreachable → GC'd." },
      { code: "", note: null },
      { code: "  current ← head", note: "We'll use current as 'the previous node'" },
      { code: "  WHILE current.next ≠ null:", note: "Walk the list. We check current.NEXT (not current) so we always have the previous." },
      { code: "    IF current.next.val = val:", note: "Found the target — current is the node just before it" },
      { code: "      current.next ← current.next.next", note: "THE KEY OPERATION: bypass the target. current now points past it." },
      { code: "      RETURN head", note: "Head didn't change, so return original head" },
      { code: "    current ← current.next", note: "Keep walking" },
      { code: "  RETURN head", note: "val not found — list unchanged" },
      { code: "", note: null },
      { code: "// Complexity: O(n) — must find the node by scanning", note: "To get O(1) delete, we'd need a doubly-linked list AND a direct reference to the node." },
    ],
    starterCode: `function deleteFirst(head, val) {
  if (!head) return null;

  // Special case: head is the target
  if (head.val === val) return ___A___;

  let current = head;
  while (current.next !== null) {
    if (current.next.val === val) {
      // Bypass the target node
      current.next = ___B___;
      return head;
    }
    current = current.next;
  }
  return head; // not found
}`,
    blanks: ["___A___", "___B___"],
    solutions: ["head.next", "current.next.next"],
    hasTrace: true, traceType: "listDelete",
    complexity: { active: ["n"], label: "O(n) — scan to find target's predecessor" },
    osNote: "Linux scheduler: when a process exits, do_exit() calls list_del() on the doubly-linked task list. Because .prev is available, this is O(1) — no scan. This is why the kernel uses doubly-linked lists everywhere.",
  },

  // ────────────────────────────────────────────────────────────────────────
  //  CHAPTER 3: BINARY SEARCH TREES
  // ────────────────────────────────────────────────────────────────────────
  {
    id: 8, title: "BST: Search", shortTitle: "BST: Search",
    colorKey: "green", osHook: "Filesystem Directories",
    concept: [
      { head: "The BST invariant", body: `A Binary Search Tree enforces one rule at every node:

  left subtree values < node.val < right subtree values

        10
       /  \\
      5    15
     / \\   / \\
    2   7 12  20

  Is 7 in this tree? Check 10: 7 < 10, go left.
  Check 5: 7 > 5, go right. Check 7: found!

This eliminates half the remaining tree at each step.` },
      { head: "O(log n) — same as binary search", body: `BST search is binary search applied to a tree.
Each comparison eliminates one half.

  Balanced BST with n nodes: height ≈ log₂n
  → At most log₂n comparisons to find any value

  n = 1,000,000 nodes → ≤ 20 comparisons

DANGER: unbalanced BST degenerates to O(n):
  insert [1,2,3,4,5] in order →
  1 → 2 → 3 → 4 → 5  (a linked list!)

Self-balancing trees (AVL, Red-Black) fix this.` },
      { head: "BSTs in real systems", body: `C++ std::map / std::set → Red-Black Tree (BST)
Java TreeMap / TreeSet   → Red-Black Tree
Linux's process scheduler → Red-Black Tree
  (tasks sorted by time already used)

ext4 filesystem directory htree → B-Tree variant
Database indexes → B+ Tree (BST generalized to N children)

The BST concept underlies nearly all sorted,
searchable data structures in systems software.` },
    ],
    pseudoLines: [
      { code: "FUNCTION bstSearch(node, target):", note: "Recursive search. node starts as the root." },
      { code: "  IF node = null:", note: "We've walked off the tree — target is not here" },
      { code: "    RETURN false", note: "Not found" },
      { code: "", note: null },
      { code: "  IF node.val = target:", note: "Check current node before deciding direction" },
      { code: "    RETURN true", note: "Found it! Return immediately — no need to search further." },
      { code: "", note: null },
      { code: "  IF target < node.val:", note: "Target is smaller → it can ONLY be in the left subtree (BST invariant)" },
      { code: "    RETURN bstSearch(node.left, target)", note: "Recurse into left child — eliminates entire right subtree" },
      { code: "  ELSE:", note: "Target is larger → must be in the right subtree" },
      { code: "    RETURN bstSearch(node.right, target)", note: "Recurse into right child — eliminates entire left subtree" },
      { code: "", note: null },
      { code: "// Complexity: O(log n) balanced, O(n) worst case (degenerate tree)", note: "With a balanced tree: height is log₂n, so we make at most log₂n decisions." },
    ],
    starterCode: `function bstSearch(node, target) {
  // Base case: fallen off the tree
  if (___A___) return false;

  // Found it
  if (node.val === target) return true;

  // BST property: go left or right
  if (target < node.val) {
    return ___B___;   // search left subtree
  } else {
    return ___C___;   // search right subtree
  }
}`,
    blanks: ["___A___", "___B___", "___C___"],
    solutions: ["node === null", "bstSearch(node.left, target)", "bstSearch(node.right, target)"],
    hasTrace: true, traceType: "bstSearch",
    complexity: { active: ["log n"], label: "O(log n) balanced — O(n) worst case" },
    osNote: "Linux's scheduler keeps the tasks that are ready to run in a red-black tree, a search tree that rebalances itself. With 1,000 tasks waiting, putting one back in its place takes about 10 comparisons.",
  },
  {
    id: 9, title: "BST: Insert", shortTitle: "BST: Insert",
    colorKey: "blue", osHook: "Database Indexing",
    concept: [
      { head: "Insert maintains the BST invariant", body: `To insert, find where the new value WOULD be
found during a search — then place it there.

  Insert 6 into:     10
                    /  \\
                   5    15
                    \\
                     7
  Search path: 6 < 10 → left. 6 > 5 → right.
  6 < 7 → left. 7.left is null → insert here!

        10
       /  \\
      5    15
       \\
        7
       /
      6   ← inserted` },
      { head: "Recursive structure", body: `BST insert is elegantly recursive:

  insert(null, val)   → return new node
  insert(node, val)   → if val < node.val:
                            node.left = insert(node.left, val)
                         else:
                            node.right = insert(node.right, val)
                         return node

Each recursive call handles one level of the tree.
The base case creates the new node at the right spot.` },
      { head: "When BST becomes unbalanced", body: `Inserting sorted data kills BST performance:

  insert 1, 2, 3, 4, 5 →
  1
   \\
    2
     \\
      3  ← a right-leaning linked list!
       \\
        4

Height = n instead of log n.
Search degenerates from O(log n) to O(n).

Fix: AVL Trees (height-balanced) or Red-Black Trees
rotate nodes after insert to maintain O(log n) height.` },
    ],
    pseudoLines: [
      { code: "FUNCTION bstInsert(node, val):", note: "Returns the root of the (updated) subtree" },
      { code: "  IF node = null:", note: "We've found the right empty spot — create the new node here" },
      { code: "    RETURN {val: val, left: null, right: null}", note: "This new node IS the leaf that fits in the gap" },
      { code: "", note: null },
      { code: "  IF val < node.val:", note: "New value is smaller → it belongs in the left subtree" },
      { code: "    node.left ← bstInsert(node.left, val)", note: "Recursively insert into left child; update the reference" },
      { code: "  ELSE IF val > node.val:", note: "New value is larger → it belongs in the right subtree" },
      { code: "    node.right ← bstInsert(node.right, val)", note: "Recursively insert into right child; update the reference" },
      { code: "  // (if val = node.val, ignore — no duplicates)", note: "BSTs typically don't store duplicate keys" },
      { code: "  RETURN node", note: "Return the (possibly updated) current node back up the call stack" },
      { code: "", note: null },
      { code: "// Complexity: O(log n) balanced, O(n) worst case", note: "Same reasoning as bstSearch: we follow one path from root to the insertion leaf." },
    ],
    starterCode: `function bstInsert(node, val) {
  // Base case: empty spot found — create node here
  if (node === null) {
    return ___A___;
  }

  if (val < node.val) {
    // Insert into left subtree, update reference
    node.left = ___B___;
  } else if (val > node.val) {
    // Insert into right subtree, update reference
    node.right = ___C___;
  }
  // Return this node (possibly with updated children)
  return node;
}`,
    blanks: ["___A___", "___B___", "___C___"],
    solutions: ["{ val, left: null, right: null }", "bstInsert(node.left, val)", "bstInsert(node.right, val)"],
    complexity: { active: ["log n"], label: "O(log n) balanced — O(n) worst case" },
    osNote: "Database B-Tree index: every INSERT triggers a tree insert to update the index. PostgreSQL and MySQL maintain sorted B+ tree indexes so that SELECT with ORDER BY or WHERE on indexed columns is O(log n) instead of O(n) full scan.",
  },
  {
    id: 10, title: "Tree: In-order Traversal", shortTitle: "In-order",
    colorKey: "purple", osHook: "Sorted Output",
    concept: [
      { head: "Three traversal orders", body: `Trees can be traversed in 3 DFS orderings:

  In-order:    left → ROOT → right
  Pre-order:   ROOT → left → right
  Post-order:  left → right → ROOT

For a BST, IN-ORDER always gives sorted output.
This is not a coincidence — it's the BST invariant
applied recursively at every level.

        10
       /  \\
      5    15
     / \\
    2   7

  In-order: 2, 5, 7, 10, 15  ← sorted!` },
      { head: "Recursive structure", body: `In-order is beautifully recursive:

  inOrder(node):
      inOrder(node.left)   // get all smaller values
      visit(node.val)      // then this node
      inOrder(node.right)  // then all larger values

The call stack does the work — it's implicit
"remembering" of where to return after recursion.

Stack depth = tree height = O(log n) for balanced.` },
      { head: "Real-world uses", body: `In-order traversal on a BST:
  → Sorted output without extra sorting
  → BST-to-sorted-array conversion: O(n)

Pre-order: serialize a tree (root first → rebuild from it)
Post-order: delete a tree (children before parents),
           expression tree evaluation (operands before ops)

grep's regex engine, compiler AST evaluation,
and filesystem directory listing all use tree traversal.` },
    ],
    pseudoLines: [
      { code: "FUNCTION inOrder(node, result):", note: "Collect all values in sorted order into result array" },
      { code: "  IF node = null: RETURN", note: "Base case: empty subtree — nothing to do" },
      { code: "", note: null },
      { code: "  inOrder(node.left, result)", note: "FIRST: recurse into left subtree — gets all values SMALLER than node.val" },
      { code: "  result.push(node.val)", note: "SECOND: add this node's value — it's larger than everything in left subtree" },
      { code: "  inOrder(node.right, result)", note: "THIRD: recurse into right subtree — gets all values LARGER than node.val" },
      { code: "", note: null },
      { code: "// Result is always sorted for a BST", note: "At every node: left < node < right. Applying this recursively means left subtree values all come before, right subtree values all come after." },
      { code: "// Complexity: O(n) — visits every node exactly once", note: "Each node is visited exactly once. No node is skipped or revisited." },
    ],
    starterCode: `function inOrder(node, result = []) {
  // Base case: empty node
  if (___A___) return result;

  // 1. Traverse left subtree (smaller values)
  ___B___;

  // 2. Visit this node
  result.push(node.val);

  // 3. Traverse right subtree (larger values)
  ___C___;

  return result;
}`,
    blanks: ["___A___", "___B___", "___C___"],
    solutions: ["node === null", "inOrder(node.left, result)", "inOrder(node.right, result)"],
    complexity: { active: ["n"], label: "O(n) — every node visited exactly once" },
    osNote: "SQL SELECT with ORDER BY on an indexed column: the database engine performs an in-order traversal of the B+ tree index — output is already sorted, no extra sort step needed. That's why indexed ORDER BY is O(n), not O(n log n).",
  },
];

// Python starters
export const PY_STARTERS = [
  `def array_get(arr, i):
    # YOUR CODE ↓  bounds check, then return arr[i]
    ___`,
  `def array_insert(arr, i, val):
    a = arr[:] + [None]   # a copy, with one empty place at the end
    # YOUR CODE A ↓  shift right, from the last value down to i
    ___A___
    # YOUR CODE B ↓  write val at index i
    ___B___
    return a`,
  `def array_delete(arr, i):
    a = arr[:]
    # YOUR CODE ↓  shift left from i, then shrink
    ___
    return a`,
  `def linear_search(arr, target):
    # YOUR CODE ↓
    ___`,
  `def binary_search(arr, target):
    lo, hi = 0, len(arr) - 1
    while lo <= hi:
        # YOUR CODE A ↓  safe midpoint
        mid = ___A___
        if arr[mid] == target: return mid
        # YOUR CODE B/C ↓  narrow range
        if arr[mid] < target:
            ___B___
        else:
            ___C___
    return -1`,
];

export const PY_BLANKS = [
  ["___"],
  ["___A___", "___B___"],
  ["___"],
  ["___"],
  ["___A___", "___B___", "___C___"],
];

export const PY_SOLUTIONS = [
  ["    if i < 0 or i >= len(arr): return None\n    return arr[i]"],
  [
    "    for j in range(len(a) - 2, i - 1, -1):\n        a[j + 1] = a[j]",
    "    a[i] = val",
  ],
  ["    for j in range(i, len(a)-1):\n        a[j] = a[j+1]\n    a.pop()"],
  ["    for i in range(len(arr)):\n        if arr[i] == target: return i\n    return -1"],
  ["    lo + (hi - lo) // 2", "        lo = mid + 1", "        hi = mid - 1"],
];
