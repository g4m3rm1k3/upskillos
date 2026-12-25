---
series: cs-foundations
level: 4
title: How Data Structures Work in Memory
lang: javascript
---

# How Data Structures Work in Memory

Every data structure is a decision about how to lay out data in memory. That layout determines what operations are fast (O(1)), what operations are slow (O(n)), and what operations are impossible without a full rebuild. The decision between an array and a linked list, between an object and a Map, between a stack and a queue — these are not abstract choices. They are choices about memory layout, and each layout has precise performance consequences.

The goal of this lesson is not to teach how to use data structures — you have done that. The goal is to show what each structure looks like in memory, why that layout produces the performance characteristics it does, and how to choose the right structure for a given problem based on its memory model rather than on habit or intuition.

## Arrays: contiguous memory

An array stores its elements in a contiguous block of memory — one element immediately after the next, with no gaps.

```text
Array: [10, 20, 30, 40, 50]

Memory (each cell is 8 bytes for a 64-bit number):
  Address 1000: 10
  Address 1008: 20
  Address 1016: 30
  Address 1024: 40
  Address 1032: 50

Access element at index i: address = base_address + (i * element_size)
  arr[0] → 1000 + (0 × 8) = 1000 → value: 10    (one calculation, one memory access)
  arr[3] → 1000 + (3 × 8) = 1024 → value: 40    (one calculation, one memory access)

This is O(1) random access. The same formula works for any index.
The CPU does not search — it calculates.
```

```text
Why contiguous memory matters for iteration speed:

  CPU caches work by loading a "cache line" (64 bytes) from RAM in one operation.
  When you access arr[0], the CPU loads arr[0] through arr[7] into cache simultaneously.
  Accessing arr[1] through arr[7] hits the cache — no RAM access needed.

  An array of 1000 elements processed left to right: ~125 cache misses (1000/8).
  A linked list of 1000 elements: potentially 1000 cache misses (each node may be
  at a different RAM address, loaded separately).

  This is why "use arrays for iteration" is not just style — it is physics.
```

```javascript
// Array operations and their costs:
const arr = [1, 2, 3, 4, 5]

arr[2]          // O(1): calculate address, load value
arr.push(6)     // O(1) amortised: append to end (may occasionally resize)
arr.pop()       // O(1): remove from end
arr.unshift(0)  // O(n): must shift ALL existing elements one position right to make room
arr.shift()     // O(n): must shift ALL remaining elements one position left
arr.indexOf(3)  // O(n): must scan from index 0 until found
```

**CS lens:** When an array runs out of pre-allocated space and `push` is called, the runtime allocates a new, larger array (typically 1.5× or 2× the current size), copies all elements, then discards the old array. This is O(n) for a single operation, but happens infrequently enough that the **amortised** cost of push is O(1). Amortised analysis asks: across many operations, what is the average cost per operation? Even though a single resize costs O(n), the operations between resizes are O(1), and the average across all operations is O(1). This is the formal justification for calling `push` O(1).

```check
Why is `arr[5000]` as fast as `arr[0]`?
- [x] The address is the start plus 5000 times the element size: one calculation, no walking :: Contiguous memory makes indexing O(1).
- [ ] The engine caches every index :: No cache is needed; the address arithmetic is the trick.
- [ ] It isn't: it takes 5000 steps :: That is how a linked list behaves, not an array.
```

```check
What does `arr.unshift(x)` (insert at the front) cost on an array of n elements?
- [ ] O(1), like `push` :: `push` writes past the end; the front is occupied.
- [x] O(n): every element moves one place to make room :: Contiguous storage means insertion at the front shifts everything.
- [ ] O(log n) :: There is nothing to halve; every element has to move.
```

## Linked lists: nodes with pointers

A linked list stores elements in nodes scattered across the heap. Each node holds a value and a pointer (a memory address) to the next node.

```text
Linked list: 10 → 20 → 30 → 40 → null

Memory (nodes scattered throughout heap):
  Node at address 2100: { value: 10, next: 3500 }
  Node at address 3500: { value: 20, next: 1200 }
  Node at address 1200: { value: 30, next: 4100 }
  Node at address 4100: { value: 40, next: null }

Access element at index 2:
  Start at head (address 2100) — value: 10, next: 3500
  Follow next → address 3500  — value: 20, next: 1200
  Follow next → address 1200  — value: 30  ← index 2
  Three pointer dereferences (three memory accesses). Must start from the beginning.

This is O(n) random access. There is no formula — only traversal.

But prepend (insert at front):
  Create new node { value: 5, next: 2100 }
  head = new node
  One allocation, one pointer update. O(1).
```

```javascript
// When to use a linked list over an array:
// — You prepend frequently (O(1) vs O(n) for arrays)
// — You insert/delete at arbitrary positions after finding the node
//   (insert: O(1) once position is found; finding: O(n))
// — You do NOT need random access by index (that is O(n) for linked lists)

// In JavaScript, arrays are typically faster than linked lists for everything —
// the pointer-chasing overhead and cache-miss cost of linked lists outweighs
// their theoretical advantages except in specific use cases.
```

## Hash tables: O(1) lookup by key

A hash table (the underlying structure of JavaScript's `Map` and plain objects) provides O(1) average-case lookup, insertion, and deletion by key. This is not magic — it is a specific memory layout combined with a mathematical trick.

```text
Hash table with 8 buckets:

  To store ('alice', 30):
    hash('alice') → 2743891 → 2743891 % 8 = 3    (bucket index = 3)
    Store in bucket 3: [('alice', 30)]

  To store ('bob', 25):
    hash('bob') → 5891234 → 5891234 % 8 = 2
    Store in bucket 2: [('bob', 25)]

  To look up 'alice':
    hash('alice') → same calculation → bucket 3
    Check bucket 3 → found ('alice', 30) → return 30

  One hash calculation, one array access. O(1).

  COLLISION: two keys hash to the same bucket.
    hash('eve') → 6 % 8 = 3 (same as 'alice')
    Bucket 3: [('alice', 30), ('eve', 28)]   — both stored in bucket 3
    Lookup 'eve': go to bucket 3, scan the list for key === 'eve'. O(k) where k = bucket size.
    If collisions are rare (good hash function, low load factor), k is usually 1.
    Average case: O(1). Worst case (all keys collide): O(n).
```

```text
Hash function requirements:
  1. DETERMINISTIC: same input always produces same output.
     hash('alice') must always return the same number.
  2. FAST: the hash calculation must be cheap (typically O(key length)).
  3. UNIFORM: outputs should be evenly distributed across buckets.
     A bad hash function that maps everything to bucket 0 degrades to O(n) lookup.

Load factor: (number of entries) / (number of buckets).
  When load factor exceeds ~0.75, the hash table is rehashed:
  more buckets are allocated, all entries are re-inserted. O(n) but rare.
  Amortised insertion: O(1).
```

**CS lens:** The hash table is the data structure that makes dictionaries, sets, and database indexes fast. The O(1) average case is only achievable because the hash function maps keys to positions, turning a search problem into a direct-address lookup. The "average" qualifier matters: adversarial inputs (keys that all hash to the same bucket) can degrade a hash table to O(n). This is the basis of "hash flooding" denial-of-service attacks against web servers — sending carefully chosen keys that all collide, forcing O(n) lookups. Modern runtimes use randomised hash seeds to prevent this.

**SE lens:** Choosing between an array and an object/Map should be driven by the access pattern: if you need to look things up by a unique key, use a Map. If you need to iterate in order or access by position, use an array. Putting 10,000 items in an array and repeatedly calling `array.find(item => item.id === id)` is a design error — it performs O(n) scan every time. Indexing by id into a Map is O(1). The difference is not micro-optimisation at this scale; it is the difference between a responsive system and a slow one.

**Common mistakes:**
- Using object keys when you need ordered iteration — JavaScript objects do not guarantee insertion order for all keys (numeric keys are sorted first). Use a `Map` when insertion order matters.
- Ignoring hash collisions in custom hash functions — a hash function that maps all similar keys to the same bucket (e.g. using only the first character of the string) will produce poor performance.

**Debug tip:** When a Map or object lookup returns `undefined` unexpectedly, check whether the key is the exact same type and value used at insertion time. `map.set(1, 'value')` and `map.get('1')` are different keys — one is a number, one is a string. The hash function treats them differently.

## Challenge: choose_the_structure

A task queue adds at the back and removes from the front. With an array, removing from the front (`shift`) moves every other element: O(n). A linked list does both in O(1), because it only rewires pointers.

Write `createQueue()` returning an object with `enqueue(value)`, `dequeue()` (returns the front value, or `undefined` if empty), `peek()` and a `size` property. Store it as a linked list: nodes `{ value, next }`, with the queue's `head` (front node) and `tail` (back node) as properties, both `null` when empty. No arrays.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`enqueue`: make a node; if the queue is empty it becomes both `head` and `tail`, otherwise `tail.next = node` and then `tail = node`.
---
`dequeue`: remember `head.value`, move `head` to `head.next`; if `head` became `null`, set `tail` to `null` too.
---
Keep `size` up to date in both methods.
```

```challenge javascript
function createQueue() {
  const items = []
  return {
    enqueue(value) { items.push(value) },
    dequeue() { return items.shift() },
    peek() { return items[0] },
    get size() { return items.length },
  }
}
```

```test
const q = createQueue(); q.enqueue('a'); q.enqueue('b'); q.enqueue('c')
assert q.size === 3 && q.peek() === 'a' && q.head.value === 'a' && q.head.next.value === 'b' && q.tail.value === 'c'
assert q.dequeue() === 'a' && q.dequeue() === 'b' && q.size === 1 && q.head === q.tail
assert q.dequeue() === 'c' && q.dequeue() === undefined && q.head === null && q.tail === null && q.size === 0
q.enqueue(1); q.enqueue(2)
assert q.head.value === 1 && q.tail.next === null && q.dequeue() === 1 && q.peek() === 2
```

```solution
function createQueue() {
  return {
    head: null,
    tail: null,
    size: 0,
    enqueue(value) {
      const node = { value, next: null }
      if (this.tail) this.tail.next = node
      else this.head = node
      this.tail = node
      this.size++
    },
    dequeue() {
      if (!this.head) return undefined
      const { value } = this.head
      this.head = this.head.next
      if (!this.head) this.tail = null
      this.size--
      return value
    },
    peek() {
      return this.head ? this.head.value : undefined
    },
  }
}
```

## Challenge: hash_table_chaining

Build the structure behind `Map`. `createHashTable(size = 8)` keeps an array of `size` **buckets**, each an array of `[key, value]` pairs. A key goes in bucket `hash(key) % size`, using the `hash` function given. Two keys can land in the same bucket (a **collision**): keep both in that bucket's array and tell them apart by comparing keys.

Return `{ buckets, set(key, value), get(key), has(key), delete(key) }`. `set` on an existing key replaces its value; `get` of a missing key returns `undefined`; `delete` returns `true` if it removed something.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Every method starts the same way: `const bucket = buckets[hash(key) % size]`.
---
Then search that bucket with `bucket.findIndex(([k]) => k === key)`.
---
`set`: found → replace `bucket[i][1]`, else `push([key, value])`. `delete`: found → `bucket.splice(i, 1)`.
```

```challenge javascript
function hash(key) {
  let total = 0
  for (const ch of key) total += ch.charCodeAt(0)
  return total
}

function createHashTable(size = 8) {
  const buckets = Array.from({ length: size }, () => [])
  return {
    buckets,
    set(key, value) {},
    get(key) {},
    has(key) { return false },
    delete(key) { return false },
  }
}
```

```test
const t = createHashTable(); t.set('ab', 1); t.set('ba', 2); t.set('cat', 3)
assert t.get('ab') === 1 && t.get('ba') === 2 && t.get('cat') === 3 && t.get('dog') === undefined
assert t.buckets[hash('ab') % 8].length === 2 && t.buckets.length === 8
t.set('ab', 10)
assert t.get('ab') === 10 && t.buckets[hash('ab') % 8].length === 2 && t.has('ba') && !t.has('ac')
assert t.delete('ab') === true && t.delete('ab') === false && t.get('ba') === 2 && !t.has('ab')
assert createHashTable(3).buckets.length === 3
```

```solution
function hash(key) {
  let total = 0
  for (const ch of key) total += ch.charCodeAt(0)
  return total
}

function createHashTable(size = 8) {
  const buckets = Array.from({ length: size }, () => [])
  const bucketFor = (key) => buckets[hash(key) % size]
  const find = (bucket, key) => bucket.findIndex(([k]) => k === key)
  return {
    buckets,
    set(key, value) {
      const bucket = bucketFor(key)
      const i = find(bucket, key)
      if (i >= 0) bucket[i][1] = value
      else bucket.push([key, value])
    },
    get(key) {
      const bucket = bucketFor(key)
      const i = find(bucket, key)
      return i >= 0 ? bucket[i][1] : undefined
    },
    has(key) {
      return find(bucketFor(key), key) >= 0
    },
    delete(key) {
      const bucket = bucketFor(key)
      const i = find(bucket, key)
      if (i < 0) return false
      bucket.splice(i, 1)
      return true
    },
  }
}
```
