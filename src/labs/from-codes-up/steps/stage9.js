// Stage 7: Storage. How can data survive crashes and be found fast? On the stage 6 disk: rows packed into
// blocks and a scan whose cost is blocks read; a sorted index that finds the one block to read; a B+ tree
// for when the index itself is on disk; then a crash halfway through a transfer, a write-ahead log, and
// recovery. The gate crashes a transfer at every possible point and the money always adds up.

const STAGE = 'Stage 7 · Storage'

const T = (n, k) => `(d => { const r = scanFor(d, "t", ${k}); return [r, d.reads] })(sampleTable(${n}))`
const IX = (n, k) => `(d => { const ix = buildIndex(d, "t"); d.reads = 0; return [indexFind(d, ix, ${k}), d.reads] })(sampleTable(${n}))`
const TR = (n, fan, k) => `(d => { const t = buildTree(buildIndex(d, "t"), ${fan}); d.reads = 0; return [treeFind(d, t, ${k}), d.reads] })(sampleTable(${n}))`
const MOVE = '[["a", 70], ["b", 80]]'
const START = '{ data: { a: 100, b: 50 }, log: [] }'

export const stage9 = [
  {
    id: 'fcu-7-1-records', stage: STAGE, num: '7.1', minutes: 30,
    title: 'Rows in blocks, and the cost of a scan',
    makes: 'A table stored on the disk, and a scan that counts the blocks it reads',
    walk: [
      {"say": "**On your machine.** Your Stage 4 machine has 256 words of memory, and a program with its screen already fills most of them. A table of a thousand rows can never fit, so data lives on the disk of stage 6 and only the block that is needed is brought into memory, through a system call your OS answers. Everything in this stage is about choosing which blocks to read.", "ask": {"kind": "number", "prompt": "A block is 4 words. How many blocks would fill all 256 words of your machine's memory, with no room left for a program?", "answer": 64, "hint": "256 ÷ 4.", "why": "64 blocks, and that is with nothing else in memory: a real table must stay on the disk."}},
      {"say": "A **table** is a list of **rows**; here every row is two numbers, a **key** (which row: an account number, say) and a **value**. Rows are stored one after another in a file on the disk of stage 6, so a block of 4 numbers holds 2 rows.", "ask": {"kind": "number", "prompt": "How many blocks does a table of 10 rows take?", "answer": 5, "hint": "2 rows per block.", "why": "10 ÷ 2 = 5 blocks."}},
      {"say": "A real disk is slow: reading one block takes as long as hundreds of thousands of instructions. So a storage engine's cost is counted in **blocks read**. The simplest way to find a row is a **table scan**: read the blocks in order until the key turns up.", "ask": {"kind": "number", "prompt": "Keys 1 to 10 are stored in order. How many blocks does a scan read to find key 7?", "answer": 4, "hint": "Block 0 has keys 1 and 2, block 1 has 3 and 4, …", "why": "Key 7 is in block 3 (keys 7 and 8), the fourth block read."}},
      {"say": "A key that isn't there is the worst case.", "ask": {"kind": "number", "prompt": "How many blocks does a scan read looking for key 99, which isn't in the table?", "answer": 5, "hint": "It can't stop early.", "why": "All 5: it can only be sure the key is missing after reading every block. Like linear search, twice the rows means twice the reads."}},
      {"say": "Below you store a table in blocks and scan it, counting reads."},
    ],
    board: [
      `A **table** is a list of **rows**, each row a few **fields**. Here every row is two numbers, a **key** (which row this is: an account number, a student number) and a **value**. Rows are stored one after another in a file on the stage 6 disk, so a block of 4 numbers holds 2 rows.

A real disk is slow: reading one block takes as long as hundreds of thousands of instructions, so a storage engine's cost is counted in **blocks read**, not instructions. \`readBlock\` counts every read in \`disk.reads\`.`,
      `The simplest way to find a row is a **table scan**: read the file's blocks in order and look at each row until the key turns up. Like linear search (5.2), its cost grows in step with the table: twice the rows, twice the reads.`,
    ],
    play: { widget: 'tableScan', say: 'A table of rows on the disk. Pick a key and step through the scan, block by block. The chart shows the worst case as the table grows.' },
    predict: { q: 'A table of 10 rows with keys 1 to 10, two rows to a block. How many blocks does a scan read to find key 7? And to learn that key 99 isn\'t there?', a: 'Key 7 is in the fourth block (rows 7 and 8): 4 reads. Key 99 means reading every block: 5 reads.' },
    pieces: [
      {
        note: 'Every storage lesson uses these. sampleTable makes a disk with one table "t" whose keys are 1 to n in order; the value of key k is k × 10.',
        code: `// readBlock(disk, k): one block, counted. On a real disk this
// is the slow part, so reads are the cost.
function readBlock(disk, k) {
  disk.reads = (disk.reads ?? 0) + 1
  return disk.blocks[k]
}

// storeRows(disk, name, rows): rows of [key, value] as a file:
// 2 rows (4 numbers) to a block.
function storeRows(disk, name, rows) {
  return writeFile(disk, name, rows.flat())
}

// sampleTable(n): a disk holding table "t": keys 1 to n, in
// order, each with the value key × 10. No reads counted yet.
function sampleTable(n) {
  const disk = makeDisk(Math.ceil(n / 2) + 2)
  const rows = Array.from({ length: n }, (_, i) => [i + 1, i * 10 + 10])
  storeRows(disk, 't', rows)
  disk.reads = 0
  return disk
}`,
      },
    ],
    flow: { id: 'scanFor', after: 0, say: 'Step through a scan: block by block, row by row.' },
    turn: {
      know: 'A block holds `[key, value, key, value]`, so its rows start at positions 0 and 2. A block at the end of the file may hold only one row. Read blocks only with readBlock, so they are counted.',
      task: 'Write the table scan.',
      needs: [
        'In **codes.js**, write `scanFor(disk, name, key)`.',
        'Go through the file\'s blocks (`disk.dir[name]`) in order, reading each with readBlock.',
        'In each block, look at the rows at 0 and 2: return the value of the row whose key matches.',
        'Return null if no row matches.',
      ],
      hint: '`for (const k of disk.dir[name]) { const b = readBlock(disk, k); for (let i = 0; i < b.length; i += 2) { if (b[i] === key) return b[i + 1] } }` then `return null`.',
      solution: `// scanFor(disk, name, key): read the table block by block
// until the row with this key turns up.
function scanFor(disk, name, key) {
  for (const k of disk.dir[name]) {
    const b = readBlock(disk, k)
    for (let i = 0; i < b.length; i += 2) {
      if (b[i] === key) return b[i + 1] // the row's value
    }
  }
  return null
}`,
    },
    checks: [
      { call: T(10, 7), expect: [70, 4], message: 'Key 7 is in the fourth block.' },
      { call: T(10, 99), expect: [null, 5], message: 'A missing key costs every block.' },
      { call: T(9, 9), expect: [90, 5], message: 'The last block holds one row.' },
      { call: T(1000, 1000), expect: [10000, 500], message: '1000 rows: 500 reads for the last.' },
    ],
    tryIt: ['sampleTable(6).blocks', '(d => [scanFor(d, "t", 3), d.reads])(sampleTable(6))'],
    quiz: [
      { q: 'Why count blocks read rather than instructions?', options: ['A disk read takes as long as a huge number of instructions, so reads dominate', 'Instructions are free', 'It is easier', 'Blocks are bigger'], answer: 0, why: 'Storage engines are designed around reading as few blocks as possible.' },
      { q: 'How does a scan\'s cost grow?', options: ['In step with the table: twice the rows, twice the reads', 'It stays the same', 'Like log n', 'Like n²'], answer: 0, why: 'It is linear search (5.2), a block at a time.' },
      { q: 'Why is a missing key the worst case?', options: ['Only after reading every block is it certain the key isn\'t there', 'Missing keys are slow to compare', 'It isn\'t', 'The disk has to search'], answer: 0, why: 'Any unread block might have held it.' },
    ],
    limit: 'A million rows would mean half a million reads for one lookup. The rows are in key order: that is the same gift binary search used.',
  },

  {
    id: 'fcu-7-2-index', stage: STAGE, num: '7.2', minutes: 35,
    title: 'An index: find the block without reading the others',
    makes: 'A sorted index of first keys, searched by halving, then one block read',
    walk: [
      {"say": "The rows are stored in key order, so each block covers a range of keys. Write down only each block's **first key** and its block number: `[[1, b0], [3, b1], [5, b2], …]`. That much smaller list is an **index**.", "ask": {"kind": "choice", "prompt": "Which block holds key 6?", "options": ["b2, the last block whose first key is 6 or less", "b3", "b1"], "answer": "b2, the last block whose first key is 6 or less", "hint": "b2 starts at 5, and the next block starts at 7.", "why": "b2 covers keys 5 and 6, since the next block starts at 7."}},
      {"say": "The index is sorted, so the right block is found by halving, as in binary search, without reading any data block. Then one read fetches it.", "ask": {"kind": "number", "prompt": "With the index in memory, how many disk reads does a lookup in a 1000-row table take?", "answer": 1, "hint": "The index search reads no data blocks.", "why": "One: the block the index points at. However big the table, once the index is built."}},
      {"say": "Building the index reads every block once, but only once. The book comparison fits now that the mechanism is built: the index at the back of a book is a sorted list of words with page numbers. Below you build the index and look keys up through it."},
    ],
    board: [
      `The rows are stored in key order, so each block covers a range of keys: block 0 has keys 1 and 2, block 1 has 3 and 4, and so on. Write down only each block's **first key** and the block's number, and you have a much smaller list, an **index**: \`[[1, b0], [3, b1], [5, b2], …]\`.

The row with key 777 is in the last block whose first key is ≤ 777. The index is sorted, so that block is found by **halving**, as in binary search (5.2), without reading any data block. Then one read fetches it. The book analogy fits now that the mechanism is built: an index at the back of a book is a sorted list of words with page numbers.`,
      `Building the index reads every block once, but only once. After that every lookup costs one data read, however big the table. Here the index sits in memory; in 7.3 it moves onto the disk too.`,
    ],
    play: { widget: 'indexFind', say: 'The index beside the table. Step through a lookup: the range of index entries halves until one block is left, and only that block is read.' },
    predict: { q: 'A table of 1000 rows, so 500 blocks and 500 index entries. How many data blocks does an index lookup read? Roughly how many index entries does it look at?', a: 'One data block. About log₂ 500 ≈ 9 index entries, each halving the range.' },
    pieces: [
      {
        note: 'buildIndex reads each block once to note its first key. It relies on the rows being in key order.',
        code: `// buildIndex(disk, name): [firstKey, block] for each block of
// the file, in order. Rows must be stored sorted by key.
function buildIndex(disk, name) {
  return disk.dir[name].map(k => [readBlock(disk, k)[0], k])
}`,
      },
    ],
    flow: { id: 'indexFind', after: 0, say: 'Step through the index lookup: halve the entries, then read one block.' },
    turn: {
      know: 'Halving as in binarySearch: `lo = 0, hi = last`; while lo ≤ hi, look at `mid`. If `index[mid][0] <= key`, mid is a candidate (`found = mid`) and anything better is to its right (`lo = mid + 1`); otherwise go left (`hi = mid - 1`). If no candidate, the key is below the first key: return null without reading.',
      task: 'Write the index lookup.',
      needs: [
        'In **codes.js**, write `indexFind(disk, index, key)`.',
        'Find the last entry whose first key is ≤ key by halving. None: return null.',
        'Read that entry\'s block with readBlock, and return the value of the row with the key, or null.',
      ],
      hint: 'After the loop: `if (found < 0) return null`; `const b = readBlock(disk, index[found][1])`; then search b\'s rows at 0 and 2.',
      solution: `// indexFind(disk, index, key): halve the index to the one
// block that could hold key, then read just that block.
function indexFind(disk, index, key) {
  let lo = 0
  let hi = index.length - 1
  let found = -1 // the best entry so far
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (index[mid][0] <= key) {
      found = mid // could be it; a later one might be closer
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  if (found < 0) return null // smaller than every key
  const b = readBlock(disk, index[found][1])
  for (let i = 0; i < b.length; i += 2) {
    if (b[i] === key) return b[i + 1]
  }
  return null
}`,
    },
    checks: [
      { call: IX(1000, 777), expect: [7770, 1], message: 'One read for key 777.' },
      { call: IX(1000, 1), expect: [10, 1], message: 'The first key.' },
      { call: IX(1000, 0), expect: [null, 0], message: 'Below every key: no read at all.' },
      { call: IX(1000, 5000), expect: [null, 1], message: 'Past the end: the last block is read and the key isn\'t there.' },
      { call: IX(9, 9), expect: [90, 1], message: 'A one-row last block.' },
    ],
    tryIt: ['buildIndex(sampleTable(10), "t")', '(d => { const ix = buildIndex(d, "t"); d.reads = 0; return [indexFind(d, ix, 6), d.reads] })(sampleTable(10))'],
    quiz: [
      { q: 'Why does the index only need each block\'s first key?', options: ['Rows are in key order, so a block holds every key from its first up to the next block\'s first', 'To save time building it', 'Other keys are secret', 'It doesn\'t'], answer: 0, why: 'The key\'s block is the last one starting at or below it.' },
      { q: 'What does a lookup cost with the index?', options: ['One data block read, plus about log n index looks', 'n reads', 'Nothing', 'Two reads always'], answer: 0, why: 'The halving happens in the index, not on the data blocks.' },
      { q: 'What does the index cost?', options: ['Building it reads every block once, and it must be updated when rows change', 'Nothing', 'Every lookup reads it all', 'It makes scans slower'], answer: 0, why: 'Indexes speed up reads and cost extra work on writes.' },
    ],
    limit: 'For a billion rows the index itself is hundreds of millions of entries: too big for memory, so it lives on the disk, and halving across it would read a block per look.',
  },

  {
    id: 'fcu-7-3-btree', stage: STAGE, num: '7.3', minutes: 40,
    title: 'A B+ tree: an index of the index',
    makes: 'A tree of small nodes, each one block, so a lookup reads one node per level',
    walk: [
      {"say": "The index for a huge table is itself huge, so it goes on the disk too, a few entries per block. Each of those blocks is a **leaf node**. A table of 1000 rows has 500 data blocks, so 500 index entries, and here a node holds 16 entries.", "ask": {"kind": "number", "prompt": "How many leaf nodes are needed for 500 entries, 16 per node?", "answer": 32, "hint": "500 ÷ 16, rounded up.", "why": "31.25, rounded up to 32 leaves."}},
      {"say": "32 leaves are too many to search, so index the leaves the same way: each leaf's first key and where it is. Those entries fill **inner nodes**, 16 per node; repeat until one node, the **root**, is left. That is a **B+ tree**.", "ask": {"kind": "number", "prompt": "How many inner nodes sit above the 32 leaves?", "answer": 2, "hint": "32 ÷ 16.", "why": "2, and one root above those two."}},
      {"say": "A lookup starts at the root and goes down one node per level, then reads the data block.", "ask": {"kind": "number", "prompt": "How many disk reads does a lookup take: root, inner, leaf, then data?", "answer": 4, "hint": "Count the levels and the data block.", "why": "4 reads, against up to 500 for a scan. Each level divides by the **fan-out**, 16 here. Real databases fit hundreds of entries per node: a billion rows need only 4 or 5 levels."}},
      {"say": "Below you build the tree level by level and look keys up from the root, counting reads."},
    ],
    board: [
      `Put the index on the disk, a few entries per block. Each of those blocks is a **leaf node**. Now there are too many leaves to search, so build an index of the leaves: for each leaf, its first key and where it is. Those entries fill **inner nodes**, a few per block; index them the same way, until one node, the **root**, is left. That is a **B+ tree**.

A lookup starts at the root: within the node (one block, already read), pick the last entry whose key is ≤ the key wanted, and go down to the node it points at. Every level reads one node. At the leaf, the entry names the data block.`,
      `The number of entries per node is the **fan-out**. With fan-out f, each level divides the entries by f, so the levels are log_f of the blocks. Real databases fit hundreds of entries in a node: a billion rows need only 4 or 5 levels, and the top levels stay in memory.`,
    ],
    play: { widget: 'btree', say: 'A B+ tree over a small table. Step through a lookup: one node read per level, then the data block. Change the fan-out and watch the tree get shallower.' },
    predict: { q: 'A 1000-row table: 500 data blocks, so 500 index entries. With fan-out 16, how many leaves, how many levels above them, and how many reads for one lookup?', a: '500 / 16 → 32 leaves; 32 / 16 → 2 inner nodes; 2 → 1 root. Three node reads (root, inner, leaf) plus the data block: 4 reads, against 500 for a scan.' },
    pieces: [
      {
        note: 'A node is `{ leaf, keys, kids }`: for a leaf, kids are data block numbers; for an inner node, kids are nodes. buildTree goes up one level at a time until one node is left. pick is the within-node choice.',
        code: `// buildTree(index, fan): leaves of fan entries from the index,
// then levels of nodes over them until one node: the root.
function buildTree(index, fan) {
  const chunk = list => {
    const out = []
    for (let i = 0; i < list.length; i += fan) {
      out.push(list.slice(i, i + fan))
    }
    return out
  }
  let level = chunk(index).map(part => ({
    leaf: true, keys: part.map(e => e[0]), kids: part.map(e => e[1]),
  }))
  while (level.length > 1) {
    level = chunk(level).map(part => ({
      leaf: false, keys: part.map(n => n.keys[0]), kids: part,
    }))
  }
  return level[0]
}

// readNode(disk, node): a node is one block: count the read.
function readNode(disk, node) {
  disk.reads = (disk.reads ?? 0) + 1
  return node
}

// pick(keys, key): the last position whose key is <= key, or -1.
function pick(keys, key) {
  let at = -1
  keys.forEach((k, i) => { if (k <= key) at = i })
  return at
}`,
      },
    ],
    flow: { id: 'treeFind', after: 0, say: 'Step down the tree: one node per level, then the data block.' },
    turn: {
      know: 'Start with `node = root`. Read each node with readNode. While it isn\'t a leaf, `pick` its keys and go to `node.kids[i]`. At the leaf, pick again: `node.kids[i]` is the data block. If pick gives −1 at any level, the key is smaller than everything: return null.',
      task: 'Write the tree lookup.',
      needs: [
        'In **codes.js**, write `treeFind(disk, root, key)`.',
        'Go down from the root, reading each node with readNode and choosing the child with pick.',
        'At the leaf, read the data block with readBlock and return the row\'s value, or null.',
      ],
      hint: '`let node = readNode(disk, root)`; `while (!node.leaf) { const i = pick(node.keys, key); if (i < 0) return null; node = readNode(disk, node.kids[i]) }`; then pick in the leaf and read the block.',
      solution: `// treeFind(disk, root, key): down the tree, one node read per
// level, then the one data block.
function treeFind(disk, root, key) {
  let node = readNode(disk, root)
  while (!node.leaf) {
    const i = pick(node.keys, key)
    if (i < 0) return null // smaller than every key
    node = readNode(disk, node.kids[i])
  }
  const i = pick(node.keys, key)
  if (i < 0) return null
  const b = readBlock(disk, node.kids[i]) // the data block
  for (let j = 0; j < b.length; j += 2) {
    if (b[j] === key) return b[j + 1]
  }
  return null
}`,
    },
    checks: [
      { call: TR(1000, 16, 777), expect: [7770, 4], message: 'Fan-out 16: root, inner, leaf, data.' },
      { call: TR(1000, 4, 777), expect: [7770, 6], message: 'Fan-out 4: a deeper tree, still 6 reads.' },
      { call: TR(1000, 4, 1000), expect: [10000, 6], message: 'The last key, 10000, is found, still in 6 block reads.' },
      { call: TR(1000, 16, 0), expect: [null, 1], message: 'Below every key: stopped at the root.' },
      { call: TR(4, 4, 3), expect: [30, 2], message: 'A tiny table: the root is the only leaf.' },
    ],
    tryIt: ['buildTree(buildIndex(sampleTable(8), "t"), 2)', '(d => { const t = buildTree(buildIndex(d, "t"), 100); d.reads = 0; return [treeFind(d, t, 99999), d.reads] })(sampleTable(100000))'],
    quiz: [
      { q: 'What does each level of the tree cost in a lookup?', options: ['One node read', 'One read per entry', 'Nothing', 'Two reads'], answer: 0, why: 'A node is one block; the choice within it is made in memory.' },
      { q: 'Why do real B+ trees have a fan-out of hundreds?', options: ['A disk block holds hundreds of entries, and a wider node means fewer levels', 'Tradition', 'To use more memory', 'It makes inserts faster'], answer: 0, why: 'log base 500 of a billion is about 3.3: four reads.' },
      { q: 'How does the tree relate to the 7.2 index?', options: ['Its leaves are the index split into blocks; the levels above index the leaves', 'It replaces the data', 'It is a different idea entirely', 'It is a hash table'], answer: 0, why: 'An index of the index, repeated until one node is left.' },
    ],
    limit: 'Data can now be found in a few reads. But changing it means several writes, and the power can fail between any two of them.',
  },

  {
    id: 'fcu-7-4-crash', stage: STAGE, num: '7.4', minutes: 30,
    title: 'Half a transfer: what a crash leaves behind',
    makes: 'A crash tester that tries every point a crash could happen',
    walk: [
      {"say": "Move 30 from account a (100) to account b (50). That is two writes: a becomes 70, then b becomes 80. The disk does one write at a time, and the power can fail between any two.", "ask": {"kind": "number", "prompt": "The power fails after the first write only. What is the total of a and b?", "answer": 120, "hint": "a is 70, b is still 50.", "why": "70 + 50 = 120: 30 has vanished."}},
      {"say": "Try the other order: b first, then a.", "ask": {"kind": "number", "prompt": "The power fails after the first write only. What is the total now?", "answer": 180, "hint": "b is 80, a is still 100.", "why": "100 + 80 = 180: 30 has appeared from nothing. Neither order is safe."}},
      {"say": "Don't argue about which crash points are dangerous: try them all. A group of writes that must happen all together or not at all is a **transaction**, and being all-or-nothing is **atomicity**, the A in the ACID that databases promise. Below you crash a transfer after every possible number of writes and measure the totals."},
    ],
    board: [
      `Move 30 from account a (100) to account b (50). That is two writes: a becomes 70, then b becomes 80. The total, 150, is the same before and after. But the disk does one write at a time. If the power fails **between** the two writes, a is 70 and b is still 50: 30 has vanished. Swap the order and a crash makes 30 out of nothing.

A crash can happen after 0, 1 or 2 of the writes. Don't argue about which ones are dangerous: **try them all**. \`applyUntil\` does the first n writes and stops, as a crash would.`,
      `A group of writes that must happen all together or not at all is a **transaction**. Being all-or-nothing is called **atomicity**, the A in the ACID that databases promise.`,
    ],
    play: { widget: 'crash', say: 'The transfer as two writes. Move the crash point and watch the balances and the total. The row underneath is every crash point at once.' },
    predict: { q: 'Writes: a = 70, then b = 80, from a 100 and b 50. What is the total after a crash after 0, 1 and 2 writes?', a: '150 (nothing written), 120 (a lowered, b not yet raised), 150 (both written). Only the middle point loses money.' },
    pieces: [
      {
        note: 'Data is an object of balances. A write is `[account, newBalance]`. applyUntil copies the data first, so the original is unchanged.',
        code: `// applyUntil(data, writes, crashAt): the first crashAt writes
// done, then the power fails.
function applyUntil(data, writes, crashAt) {
  const out = { ...data }
  writes.slice(0, crashAt).forEach(([key, value]) => {
    out[key] = value
  })
  return out
}

// total(data): all the balances added up.
function total(data) {
  return Object.values(data).reduce((s, v) => s + v, 0)
}`,
      },
    ],
    flow: { id: 'crashTotals', after: 0, say: 'Step through the crash tester: every crash point, the data it leaves, and its total.' },
    turn: {
      know: 'With n writes there are n + 1 crash points: after 0, 1, …, n writes. `Array.from({ length: n + 1 }, (_, c) => ...)` makes one entry for each.',
      task: 'Write the crash tester.',
      needs: [
        'In **codes.js**, write `crashTotals(data, writes)`.',
        'For every crash point from 0 to `writes.length`, apply that many writes with applyUntil.',
        'Return the list of totals.',
      ],
      hint: '`return Array.from({ length: writes.length + 1 }, (_, c) => total(applyUntil(data, writes, c)))`.',
      solution: `// crashTotals(data, writes): the total left by a crash at
// every possible point, from before the first write to after
// the last.
function crashTotals(data, writes) {
  const points = writes.length + 1
  return Array.from({ length: points }, (_, c) => {
    return total(applyUntil(data, writes, c))
  })
}`,
    },
    checks: [
      { call: `crashTotals({ a: 100, b: 50 }, ${MOVE})`, expect: [150, 120, 150], message: 'A crash in the middle loses 30.' },
      { call: 'crashTotals({ a: 100, b: 50 }, [["b", 80], ["a", 70]])', expect: [150, 180, 150], message: 'The other order makes 30 from nothing.' },
      { call: 'crashTotals({ a: 1, b: 2, c: 3 }, [["a", 0], ["b", 0], ["c", 6]])', expect: [6, 5, 3, 6], message: 'Three writes, four crash points.' },
    ],
    tryIt: [`applyUntil({ a: 100, b: 50 }, ${MOVE}, 1)`, 'crashTotals({ x: 5 }, [])'],
    quiz: [
      { q: 'Why test every crash point instead of thinking about which are risky?', options: ['There are few, and trying them all can\'t miss one', 'Thinking is slow', 'Crashes only happen at the end', 'It is required by law'], answer: 0, why: 'n writes give only n + 1 points: checking all of them is cheap and certain.' },
      { q: 'What is atomicity?', options: ['A transaction\'s writes happen all together or not at all', 'Writes are small', 'Data is split into atoms', 'Only one program writes'], answer: 0, why: 'It is the A in ACID, the promise every database makes about transactions.' },
      { q: 'Does writing b first fix the problem?', options: ['No: a crash between then creates 30 instead of losing it', 'Yes', 'Only for b', 'Only if b is smaller'], answer: 0, why: 'Any order of two separate writes has a bad middle.' },
    ],
    limit: 'Some crash points always leave half a transfer, in any order. The fix is to write down what you are about to do, in a place that survives, before doing it.',
  },

  {
    id: 'fcu-7-5-wal', stage: STAGE, num: '7.5', minutes: 40,
    title: 'A write-ahead log, and recovery',
    makes: 'A log of intended writes with a commit record, and recovery that replays only committed transactions',
    walk: [
      {"say": "The fix is an order of work. Before touching the data, **append** each intended write to a **log**. When all of them are in the log, append a **commit** record. Only then change the data. This is **write-ahead logging**.", "ask": {"kind": "choice", "prompt": "A crash happens before the commit record is written. What state is the data in?", "options": ["Untouched: data writes only start after the commit", "Half changed", "Fully changed"], "answer": "Untouched: data writes only start after the commit", "hint": "When do data writes begin?", "why": "No data was touched, so the transaction simply didn't happen."}},
      {"say": "Now a crash after the commit record, with only some of the data writes done.", "ask": {"kind": "choice", "prompt": "How can the database finish the job after restarting?", "options": ["Replay every logged write of that transaction from the log", "It can't", "Undo everything"], "answer": "Replay every logged write of that transaction from the log", "hint": "What does the log hold once the commit is in it?", "why": "The log holds every intended write, so **recovery** replays them all."}},
      {"say": "Some of those writes had already happened before the crash.", "ask": {"kind": "choice", "prompt": "Is it a problem to replay a write that already happened?", "options": ["No: it sets the same value again", "Yes: the value doubles"], "answer": "No: it sets the same value again", "hint": "The log records \"set a to 70\", not \"take 30 from a\".", "why": "Setting a to 70 twice leaves 70. Every database and modern file system recovers this way on start-up."}},
      {"say": "So the log is written first and the data second, and recovery replays only committed transactions. Below you write the logged steps of a transaction and the recovery that runs after a restart."},
    ],
    board: [
      `Before touching the data, **append** each intended write to a **log**: \`["set", id, key, value]\`. When all of them are in the log, append \`["commit", id]\`. Only then change the data. This order is the whole trick, and it is called **write-ahead logging**.

Now look at a crash anywhere. Before the commit record: the data hasn't been touched (data writes come after the commit), so the transaction simply didn't happen. After the commit: the log holds every write, so they can all be done again.`,
      `After a restart, **recovery** reads the log: it finds which ids have a commit record, then replays every \`set\` of those ids, in log order, onto the data. Replaying a write that already happened does no harm, because it sets the same value again. Every database, and every modern file system, does this on start-up.`,
    ],
    play: { widget: 'wal', say: 'The transfer as five steps: three log appends, then two data writes. Pick a crash point, then step through recovery record by record.' },
    predict: { q: 'The steps: log set a=70, log set b=80, log commit, data a=70, data b=80. A crash after step 4: what do log and data hold, and what does recovery give?', a: 'The log holds all three records; the data has a = 70, b = 50 (total 120). The transfer is committed, so recovery replays both sets: a = 70, b = 80, total 150.' },
    pieces: [
      {
        note: 'A state is `{ data, log }`. A step is either a log append `{ log: record }` or a data write `{ data: [key, value] }`. runSteps does the first crashAt steps, then the power fails.',
        code: `// loggedSteps(writes, id): the transaction as steps: log every
// write, log the commit, and only then write the data.
function loggedSteps(writes, id) {
  return [
    ...writes.map(([key, value]) => ({ log: ['set', id, key, value] })),
    { log: ['commit', id] },
    ...writes.map(write => ({ data: write })),
  ]
}

// runSteps(state, steps, crashAt): the first crashAt steps.
function runSteps(state, steps, crashAt) {
  const data = { ...state.data }
  const log = [...state.log]
  for (const step of steps.slice(0, crashAt)) {
    if (step.log) log.push(step.log)
    else data[step.data[0]] = step.data[1]
  }
  return { data, log }
}`,
      },
    ],
    flow: { id: 'recover', after: 0, say: 'Step through recovery: find the committed ids, then replay their writes in log order.' },
    turn: {
      know: 'A Set holds each value once: `new Set(list)`, `.has(x)`. First pass over the log: collect the id of every `commit` record. Second pass: for every `set` record whose id is committed, set `data[key] = value`.',
      task: 'Write recovery.',
      needs: [
        'In **codes.js**, write `recover(state)`.',
        'Collect the ids that have a commit record in `state.log`.',
        'Copy the data, then replay every committed `set` record in log order.',
        'Return `{ data, log }` (the log unchanged).',
      ],
      hint: '`const done = new Set(state.log.filter(r => r[0] === "commit").map(r => r[1]))`; `const data = { ...state.data }`; then loop over the log.',
      solution: `// recover(state): after a crash, redo every write of every
// committed transaction, in log order. Uncommitted ones never
// touched the data, so they are simply ignored.
function recover(state) {
  const committed = new Set()
  for (const r of state.log) {
    if (r[0] === 'commit') committed.add(r[1])
  }
  const data = { ...state.data }
  for (const r of state.log) {
    if (r[0] === 'set' && committed.has(r[1])) data[r[2]] = r[3]
  }
  return { data, log: state.log }
}`,
    },
    checks: [
      { call: `recover(runSteps(${START}, loggedSteps(${MOVE}, 1), 2)).data`, expect: { a: 100, b: 50 }, message: 'Not committed: as if it never happened.' },
      { call: `recover(runSteps(${START}, loggedSteps(${MOVE}, 1), 4)).data`, expect: { a: 70, b: 80 }, message: 'Committed: finished by recovery.' },
      { call: `recover(runSteps(${START}, loggedSteps(${MOVE}, 1), 3)).data`, expect: { a: 70, b: 80 }, message: 'Committed, no data written yet: recovery does it all.' },
      { call: `(s => JSON.stringify(recover(recover(s))) === JSON.stringify(recover(s)))(runSteps(${START}, loggedSteps(${MOVE}, 1), 4))`, expect: true, message: 'Recovering twice gives the same: a crash during recovery is safe too.' },
    ],
    tryIt: [`loggedSteps(${MOVE}, 1)`, `runSteps(${START}, loggedSteps(${MOVE}, 1), 4)`],
    quiz: [
      { q: 'Why must every log record be written before any data write?', options: ['Then a crash before the commit leaves the data untouched, and after it the log holds everything needed to finish', 'Logs are faster', 'To save space', 'It doesn\'t matter'], answer: 0, why: 'That ordering is what makes every crash point recoverable.' },
      { q: 'What does recovery do with a transaction that has no commit record?', options: ['Ignores it: it never touched the data', 'Undoes its data writes', 'Finishes it', 'Deletes the log'], answer: 0, why: 'Its data writes would have come after the commit.' },
      { q: 'Why is it safe to replay a write that already happened?', options: ['It sets the same value again', 'It is skipped', 'Writes add', 'It isn\'t'], answer: 0, why: 'Setting a = 70 twice leaves a = 70: replaying is idempotent.' },
    ],
    limit: 'The pieces are all here. The gate puts the claim to the test: crash at every point of every step, recover, and count the money.',
  },

  {
    id: 'fcu-7-6-gate', stage: STAGE, num: '7.6', minutes: 35,
    title: 'Gate: a transfer that survives every crash',
    makes: 'A crash test over a logged transfer: the total is right at every crash point',
    walk: [
      {"say": "Now prove it: build a transfer as logged steps, crash it at every possible point, recover each time, and look at the result.", "ask": {"kind": "choice", "prompt": "What two things must hold after every crash and recovery?", "options": ["The total is unchanged, and the balances are all before or all after, never a mix", "Only that the total is unchanged", "That the transfer always happened"], "answer": "The total is unchanged, and the balances are all before or all after, never a mix", "hint": "A transfer might not have happened, but it must never half happen.", "why": "Either the transfer happened or it didn't. A correct total with mixed balances would still be wrong for each account."}},
      {"say": "Then two transfers, one after the other, crashed at every point of both. This is the guarantee a bank's database makes, built from a disk that writes one block at a time and a power supply that can fail at any moment. Below you write the crash test and pass it."},
    ],
    board: [
      `Build a transfer as logged steps, then crash it at every possible point, recover each time, and look at the result. Two things must hold at every point: the total is unchanged, and the balances are either all before or all after, never a mix.

Then run two transfers one after the other, with the second's steps appended to the first's: still every crash point, still the same total. This is the guarantee a bank's database makes, built from a disk that can only write one block at a time and a power supply that can fail at any moment.`,
    ],
    play: { widget: 'walGate', say: 'Two transfers as logged steps. Every crash point, recovered: the table shows each one\'s balances and total. Try the unlogged version for comparison.' },
    predict: { q: 'One logged transfer has 5 steps, so 6 crash points. After recovery, which balances can appear?', a: 'Only two: a 100, b 50 (crash before the commit record) or a 70, b 80 (at or after it). The total is 150 every time.' },
    pieces: [
      {
        note: 'transferSteps builds the two writes from the current balances, then logs them.',
        code: `// transferSteps(data, from, to, amount, id): a transfer as
// logged steps.
function transferSteps(data, from, to, amount, id) {
  const writes = [[from, data[from] - amount], [to, data[to] + amount]]
  return loggedSteps(writes, id)
}`,
      },
    ],
    flow: { id: 'crashTest', after: 0, say: 'Step through the gate: crash, recover, count, for every point.' },
    turn: {
      know: 'Like crashTotals, but with runSteps from a starting state and recover before counting. Report each point\'s recovered data, so both claims can be checked.',
      task: 'Write the crash test.',
      needs: [
        'In **codes.js**, write `crashTest(state, steps)`.',
        'For every crash point from 0 to `steps.length`: run that many steps with runSteps, then recover.',
        'Return the list of recovered data objects.',
      ],
      hint: '`return Array.from({ length: steps.length + 1 }, (_, c) => recover(runSteps(state, steps, c)).data)`.',
      solution: `// crashTest(state, steps): crash at every point, recover, and
// report the data each recovery leaves.
function crashTest(state, steps) {
  const points = steps.length + 1
  return Array.from({ length: points }, (_, c) => {
    return recover(runSteps(state, steps, c)).data
  })
}`,
    },
    checks: [
      { call: `crashTest(${START}, transferSteps({ a: 100, b: 50 }, "a", "b", 30, 1)).map(total)`, expect: [150, 150, 150, 150, 150, 150], message: 'Every crash point: 150.' },
      { call: `[...new Set(crashTest(${START}, transferSteps({ a: 100, b: 50 }, "a", "b", 30, 1)).map(d => d.a + "/" + d.b))]`, expect: ['100/50', '70/80'], message: 'All before, or all after.' },
      { call: `(s => crashTest(${START}, [...s, ...transferSteps({ a: 70, b: 80 }, "b", "a", 5, 2)]).map(total))(transferSteps({ a: 100, b: 50 }, "a", "b", 30, 1))`, expect: Array(11).fill(150), message: 'Two transfers, 11 crash points: 150 each.' },
      { call: `crashTest(${START}, [{ data: ["a", 70] }, { data: ["b", 80] }]).map(total)`, expect: [150, 120, 150], message: 'Without the log, the middle still loses money: the log is what saves it.' },
    ],
    tryIt: [`crashTest(${START}, transferSteps({ a: 100, b: 50 }, "a", "b", 30, 1))`, 'transferSteps({ a: 100, b: 50 }, "a", "b", 30, 1)'],
    quiz: [
      { q: 'At which crash point does the transfer "happen"?', options: ['When the commit record reaches the log', 'At the first data write', 'At the last data write', 'At recovery'], answer: 0, why: 'Before it, recovery ignores the transaction; from it on, recovery finishes it.' },
      { q: 'Why does the unlogged version still fail the test?', options: ['Its data writes are separate, with nothing to finish them after a crash', 'It has fewer steps', 'recover is broken', 'It doesn\'t fail'], answer: 0, why: 'recover has no log records to replay.' },
      { q: 'What did this stage build from a disk that writes one block at a time?', options: ['Fast lookups (an index and a B+ tree) and all-or-nothing transactions (a log and recovery)', 'A faster disk', 'A file system', 'A network'], answer: 0, why: 'The two halves of a database engine.' },
    ],
    limit: 'One machine can now keep data safe and find it fast. But one machine can fail completely, and a message to another machine can be lost on the way. How do machines talk?',
  },
]
