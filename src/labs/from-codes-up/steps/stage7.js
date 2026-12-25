// Stage 5: Speed. Why are some solutions vastly faster than others? Cost is counted, never guessed: first
// as instructions on the learner's own machine, then as the basic operations an algorithm does (looks,
// comparisons), counted by the code itself. Searching, sorting, hash tables, and memory that frees itself;
// the gate is finding and removing the n² part of a slow program.

const STAGE = 'Stage 5 · Speed'

export const stage7 = [
  {
    id: 'fcu-5-1-measure', stage: STAGE, num: '5.1', minutes: 30,
    title: 'Measuring the cost of a program',
    makes: 'A measurement of how a compiled program\'s instruction count grows with its input',
    walk: [
      {"say": "\"Fast\" means nothing until it's measured. On your machine the measure is exact: every instruction takes the same clock ticks, so the number of instructions run **is** the time.", "ask": {"kind": "choice", "prompt": "Why count instructions instead of timing with a stopwatch?", "options": ["The count is the same every run; a stopwatch changes with whatever else the computer is doing", "Stopwatches can't measure programs"], "answer": "The count is the same every run; a stopwatch changes with whatever else the computer is doing", "hint": "Would two runs of the same program give the same stopwatch time?", "why": "The instruction count depends only on the program and its input, so it can be compared fairly."}},
      {"say": "One number at one size says little. What matters is **how the cost grows**. The trick: double n and divide the new cost by the old one.", "ask": {"kind": "number", "prompt": "A program costs 20 at n = 1, 40 at n = 2 and 80 at n = 4. What is each ratio?", "answer": 2, "hint": "40 ÷ 20, and 80 ÷ 40.", "why": "Both are 2: doubling n doubles the cost. That is **linear** growth."}},
      {"say": "Another program costs 16 at n = 4, 64 at n = 8 and 256 at n = 16.", "ask": {"kind": "number", "prompt": "What is each doubling ratio?", "answer": 4, "hint": "64 ÷ 16.", "why": "4: doubling n quadruples the cost. It grows with n × n: **quadratic**. At n = 1000 that is a million; at n = 1,000,000 a million million."}},
      {"say": "A ratio close to 1 means the cost barely grows, like a cost that goes with the number of digits of n: **logarithmic**. Measured ratios are rarely exact. The sum 1 + … + n compiled from Tally gives 1.97, 1.98, 1.99.", "ask": {"kind": "choice", "prompt": "Why are those ratios slightly under 2?", "options": ["A few instructions before and after the loop don't grow, and matter less as n grows", "The measurement is wrong", "The machine speeds up"], "answer": "A few instructions before and after the loop don't grow, and matter less as n grows", "hint": "Which part of the cost doesn't depend on n?", "why": "The setup and the HALT cost the same at every n, so they pull the ratio below 2, less and less as the loop dominates."}},
      {"say": "Below you measure a compiled program at several sizes and compute its doubling ratios."},
    ],
    board: [
      `"Fast" means nothing until it's measured. On your machine the measure is exact: \`runCpu2\` already counts every instruction run. Each one takes the same clock ticks, so the count **is** the time, in units of one instruction.

Measure a program at several sizes of input: 1 + 2 + ... + n, compiled from Tally, at n = 16, 32, 64, 128. One number at one size says little. **How the count grows** as n grows says what will happen at sizes you never tried.`,
      `The trick for seeing growth: double n and divide the new cost by the old. If the ratio is about **2**, the cost grows in step with n: **linear**. About **4**: it grows with n × n, **quadratic**, and doubling the input quadruples the wait. Close to **1**: it barely grows, like a cost that goes with the number of digits of n, **logarithmic**.

Ratios slightly under 2 are normal: the few instructions before and after the loop don't grow, and they matter less and less as n grows.`,
    ],
    play: { widget: 'cost', say: 'Instruction counts for the compiled sum at each n, measured on your machine and plotted. Step through the sizes to see each point added, and the ratio each time n doubles.' },
    predict: { q: 'The loop body for the sum compiles to a fixed number of instructions. If n = 10 costs 137 instructions, about what will n = 20 cost?', a: 'About twice: the loop runs twice as often, and the few instructions outside it stay the same. It costs 267, a ratio of about 1.95: each round of the loop is 13 instructions, plus 7 that run once.' },
    pieces: [
      {
        note: 'A program as a template, with n put into it. runText2 (3.8) assembles and runs on the second machine and gives back its state, with steps.',
        code: `// sumSource(n): Tally adding 1 + 2 + ... + n.
function sumSource(n) {
  return \`n = \${n} out = 0 while n { out = out + n n = n - 1 }\`
}

// stepsFor(n): instructions the machine runs for it.
function stepsFor(n) {
  return runText2(compile(sumSource(n)), 100000).steps
}

// measure(sizes, cost): the cost at each size, as rows.
function measure(sizes, cost) {
  return sizes.map(n => ({ n, cost: cost(n) }))
}`,
      },
    ],
    flow: { id: 'measure', after: 0, say: 'Step through measuring: each size compiled, run, counted.' },
    turn: {
      know: '`Math.round(x * 100) / 100` rounds to two decimal places. rows[i] is `{ n, cost }`; the sizes double from row to row.',
      task: 'Write the doubling test.',
      needs: [
        'In **codes.js**, write `ratios(rows)`.',
        'For each row after the first, give its cost divided by the previous row\'s cost, rounded to 2 decimals.',
      ],
      hint: '`rows.slice(1).map((row, i) => Math.round(row.cost / rows[i].cost * 100) / 100)`: inside, rows[i] is the row before.',
      solution: `// ratios(rows): each cost divided by the one before. About 2
// when the cost grows with n, 4 with n × n, near 1 with
// the digits of n.
function ratios(rows) {
  return rows.slice(1).map((row, i) => {
    return Math.round((row.cost / rows[i].cost) * 100) / 100
  })
}`,
    },
    checks: [
      { call: 'stepsFor(10)', expect: 137, message: 'The sum to 10 runs 137 instructions.' },
      { call: 'measure([1, 2], stepsFor)', expect: [{ n: 1, cost: 20 }, { n: 2, cost: 33 }], message: 'Rows of size and cost.' },
      { call: 'ratios([{ n: 1, cost: 10 }, { n: 2, cost: 20 }, { n: 4, cost: 80 }])', expect: [2, 4], message: 'Doubling, then quadrupling.' },
      { call: 'ratios(measure([16, 32, 64, 128], stepsFor))', expect: [1.97, 1.98, 1.99], message: 'Linear: the ratio climbs towards 2.' },
      { call: 'ratios(measure([4, 8, 16], n => n * n))', expect: [4, 4], message: 'n × n doubles to four times.' },
    ],
    tryIt: ['measure([1, 10, 100], stepsFor)', 'ratios(measure([2, 4, 8, 16], n => Math.log2(n)))', 'runText2(compile(sumSource(5)), 1000).steps'],
    quiz: [
      { q: 'Why can the instruction count stand for time here?', options: ['Every instruction takes the same number of clock ticks', 'Instructions are free', 'The machine is fast', 'It can\'t'], answer: 0, why: 'Time = instructions × ticks per instruction, and the second factor is fixed.' },
      { q: 'A cost\'s ratio is 4 each time n doubles. How does it grow?', options: ['With n × n: quadratic', 'Linearly', 'Not at all', 'Logarithmically'], answer: 0, why: '(2n)² = 4n². Doubling the input quadruples the cost.' },
      { q: 'Why are the sum\'s ratios a little under 2?', options: ['The instructions outside the loop don\'t grow, so they dilute the doubling', 'Measurement error', 'The machine speeds up', 'Wrapping'], answer: 0, why: 'cost = 13n + 7: the fixed 7 matters less as n grows, so the ratio approaches 2.' },
    ],
    limit: 'Instructions on this machine are exact but slow to collect. Most of the time you count the operation that matters instead: how many items an algorithm **looks at**. Finding one item in a list is the first case where the way you do it changes everything.',
  },

  {
    id: 'fcu-5-2-search', stage: STAGE, num: '5.2', minutes: 35,
    title: 'Searching: every item, or half each time',
    makes: 'Linear and binary search, each counting the items it looks at',
    walk: [
      {"say": "To find a number in a list, look at each item until you find it: **linear search**.", "ask": {"kind": "number", "prompt": "In the worst case, how many looks does linear search need in a list of 1024?", "answer": 1024, "hint": "The target might be last, or missing.", "why": "1024: every item. The cost grows with n."}},
      {"say": "If the list is **sorted**, there is a better way. Look at the middle. If the target is bigger, it can only be in the right half; if smaller, the left half. One look throws away half the list. Then do it again on the half that's left.", "ask": {"kind": "number", "prompt": "How many halvings take 1024 down to 1?", "answer": 10, "hint": "1024, 512, 256, …", "why": "1024 → 512 → 256 → 128 → 64 → 32 → 16 → 8 → 4 → 2 → 1: 10 halvings. Plus a final look, about 11 looks instead of 1024."}},
      {"say": "That is **binary search**: about log₂ n looks.", "ask": {"kind": "number", "prompt": "About how many looks does binary search need in a sorted list of a million?", "answer": 20, "hint": "2²⁰ is about a million.", "why": "About 20, against a million for linear search."}},
      {"say": "Binary search is far faster, but it leans on one thing about the list.", "ask": {"kind": "choice", "prompt": "Why can't binary search work on an unsorted list?", "options": ["Comparing with the middle tells you nothing about which half the target is in", "It would be too slow", "It can"], "answer": "Comparing with the middle tells you nothing about which half the target is in", "hint": "Without order, could a bigger number be on the left?", "why": "Throwing half away only works if everything bigger is on one side. So the list must be sorted first, and sorting costs something too: the next lesson."}},
      {"say": "Below you write both searches, each counting its looks in an object the caller reads afterwards: measuring an algorithm without a stopwatch."},
    ],
    board: [
      `To find a number in a list, look at each item until you find it: **linear search**. In a list of a million, a million looks in the worst case. The cost grows with n.

If the list is **sorted**, there is a better way. Look at the middle. If the target is bigger, it can only be in the right half; smaller, the left half. Either way half the list is gone after **one** look. Then again, on the half left. A million halves to 1 in about 20 steps: **binary search** costs about log₂ n looks.`,
      `Each search counts its looks in an object, \`count\`, which the caller makes and reads afterwards. Counting in the code is how you measure an algorithm without a stopwatch: the count doesn't depend on how busy the computer is.

The catch: binary search needs the list sorted. Sorting costs something too, which is the next lesson.`,
    ],
    play: { widget: 'search', say: 'A sorted list of 32 numbers. Pick a target and step through both searches: linear looks at each item, binary halves the range each time. The chart counts looks for lists up to 1024 long.' },
    predict: { q: 'In a sorted list of 1024 items, how many looks does each search need in the worst case?', a: 'Linear: 1024, every item. Binary: 1024 halves to 512, 256, ..., 1 in 10 steps, so about 11 looks at most.' },
    pieces: [
      {
        note: '`count.looks = count.looks + 1` changes the object the caller passed in, so the caller can read the total after.',
        code: `// linearSearch(list, target, count): each item in turn.
// count.looks counts the items looked at.
function linearSearch(list, target, count) {
  for (let i = 0; i < list.length; i = i + 1) {
    count.looks = count.looks + 1
    if (list[i] === target) return i
  }
  return -1
}

// looksFor(search, list, target): run a search on a fresh
// counter and give how many looks it took.
function looksFor(search, list, target) {
  const count = { looks: 0 }
  search(list, target, count)
  return count.looks
}

// evens(n): the sorted list 0, 2, 4, ..., 2(n - 1).
function evens(n) {
  return Array.from({ length: n }, (_, i) => i * 2)
}`,
      },
    ],
    flow: { id: 'binarySearch', after: 0, say: 'Step through binary search on a sorted list: the range lo..hi halves at each look.' },
    turn: {
      know: '`Math.floor((lo + hi) / 2)` is the middle position of lo..hi. When lo passes hi, the range is empty: the target isn\'t there.',
      task: 'Write binary search.',
      needs: [
        'In **codes.js**, write `binarySearch(list, target, count)`, giving the target\'s position or -1.',
        'Keep a range lo..hi, at first the whole list. While it isn\'t empty: look at the middle (add 1 to count.looks).',
        'Found: return mid. Middle smaller than the target: lo = mid + 1. Bigger: hi = mid − 1.',
      ],
      hint: '`let lo = 0; let hi = list.length - 1; while (lo <= hi) { const mid = ...; count.looks = count.looks + 1; ... }` and `return -1` after the loop.',
      solution: `// binarySearch(list, target, count): a sorted list, halved
// at each look. About log2(n) looks.
function binarySearch(list, target, count) {
  let lo = 0
  let hi = list.length - 1
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2)
    count.looks = count.looks + 1
    if (list[mid] === target) return mid
    if (list[mid] < target) lo = mid + 1 // only the right half
    else hi = mid - 1 // only the left half
  }
  return -1
}`,
    },
    checks: [
      { call: 'binarySearch([1, 3, 5, 7, 9, 11], 7, { looks: 0 })', expect: 3, message: 'Found at position 3.' },
      { call: 'binarySearch([1, 3, 5, 7, 9, 11], 4, { looks: 0 })', expect: -1, message: '4 is not in the list: return -1 once the range is empty.' },
      { call: 'binarySearch([], 4, { looks: 0 })', expect: -1, message: 'An empty list.' },
      { call: 'looksFor(binarySearch, evens(1024), 2046)', expect: 11, message: 'The last of 1024: 11 looks.' },
      { call: 'looksFor(linearSearch, evens(1024), 2046)', expect: 1024, message: 'Linear: every item.' },
      { call: 'looksFor(binarySearch, evens(1000000), 1)', expect: 20, message: 'A million items, not there: 20 looks.' },
    ],
    tryIt: ['looksFor(binarySearch, evens(16), 30)', '[1, 2, 4, 8, 16].map(k => looksFor(binarySearch, evens(k * 64), -1))', 'binarySearch([5, 1, 9, 3], 9, { looks: 0 })'],
    quiz: [
      { q: 'Why does binary search need a sorted list?', options: ['It throws away a half because everything there is too small or too big; that is only true when sorted', 'To be fair', 'It doesn\'t', 'For speed'], answer: 0, why: 'In an unsorted list the target could be in the half it discards. Try binarySearch on [5, 1, 9, 3].' },
      { q: 'A list grows from 1000 to 1,000,000. How do the worst-case looks change?', options: ['Linear: 1000 times more; binary: about 10 more', 'Both 1000 times', 'Both 10 more', 'Neither changes'], answer: 0, why: 'n grows by 1000; log₂ n grows by log₂ 1000, about 10.' },
      { q: 'Why count looks instead of timing with a clock?', options: ['The count is the same every run, whatever else the computer is doing', 'Clocks are not allowed', 'It is quicker', 'Looks are slow'], answer: 0, why: 'A stopwatch measures the computer\'s mood too. A count measures the algorithm.' },
    ],
    limit: 'Binary search needs sorted data. Sorting a list one obvious way compares every pair: n² again. Is there a way to sort that grows more like n?',
  },

  {
    id: 'fcu-5-3-sort', stage: STAGE, num: '5.3', minutes: 45,
    title: 'Sorting: n² or n log n',
    makes: 'Insertion sort and merge sort, with their comparisons counted and compared',
    walk: [
      {"say": "**Insertion sort** is how many people sort cards: take each item and slide it left past every bigger one. A list in reverse order is the worst case: item k slides past all k items before it.", "ask": {"kind": "number", "prompt": "Reverse-sorting a list of 64 this way: 0 + 1 + 2 + … + 63 comparisons. How many is that?", "answer": 2016, "hint": "64 × 63 ÷ 2.", "why": "64 × 63 ÷ 2 = 2016, about n² ÷ 2. Double the list and the work goes up four times."}},
      {"say": "**Merge sort** does it differently. Split the list in half, sort each half (the same function on a smaller list), then **merge**: two sorted lists become one by repeatedly taking the smaller of their two front items.", "ask": {"kind": "choice", "prompt": "Merge [1, 4, 9] and [2, 3, 10]. What comes out?", "options": ["[1, 2, 3, 4, 9, 10]", "[1, 4, 9, 2, 3, 10]", "[1, 2, 4, 3, 9, 10]"], "answer": "[1, 2, 3, 4, 9, 10]", "hint": "Compare 1 and 2, take 1; compare 4 and 2, take 2; …", "why": "Each step takes the smaller front item, so the result is sorted, with at most one comparison per item placed."}},
      {"say": "How many levels of halving does merge sort have?", "ask": {"kind": "number", "prompt": "A list of 1024 is halved again and again until the pieces are 1 long. How many levels is that?", "answer": 10, "hint": "Same as binary search's halvings.", "why": "log₂ 1024 = 10 levels."}},
      {"say": "At each level, all n items are merged once.", "ask": {"kind": "number", "prompt": "So about how many comparisons does merge sort need for 1024 items (n × levels)?", "answer": 10240, "hint": "1024 × 10.", "why": "About 10,000, against insertion sort's half a million for the same list. That is **n log n** against **n²**."}},
      {"say": "Merge sort is recursive, like evaluate in 4.3: it sorts nothing itself until the pieces are 1 long, and all the work happens in the merges on the way back up. Below you write merge, merge sort and insertion sort, and count their comparisons."},
    ],
    board: [
      `**Insertion sort** is how many people sort cards: take each item and slide it left past every bigger one. A list in reverse order is the worst case: item k slides past all k before it, so about n²/2 comparisons. Double the list, four times the work.

**Merge sort** splits the list in half, sorts each half (the same function, on a smaller list), and then **merges**: two sorted lists become one by repeatedly taking the smaller of their two front items. Merging costs at most one comparison per item placed.`,
      `Why is merge sort faster? Halving a list of n reaches lists of 1 after log₂ n levels. At each level all n items are merged once. So the cost is about **n × log₂ n**. For 1024 items that's about 10,000 comparisons against insertion sort's 500,000.

Merge sort is recursive like evaluate (4.3): it doesn't sort anything itself until the lists are 1 long; all the work happens in the merges on the way back up.`,
    ],
    play: { widget: 'sort', say: 'Twelve bars, sorted two ways. Step through insertion sort sliding each bar into place, then merge sort merging halves. The chart counts comparisons for lists up to 256 long.' },
    predict: { q: 'Merge [1, 4, 9] with [2, 3, 10]. Which item is taken at each step, and how many comparisons?', a: '1 (1 vs 2), 2 (4 vs 2), 3 (4 vs 3), 4 (4 vs 10), 9 (9 vs 10): five comparisons. Then [1, 4, 9] is used up, and 10 is copied without comparing.' },
    pieces: [
      {
        note: 'Both sorts work on copies and count in `count.compares`. mergeSort calls merge, which you write next.',
        code: `// insertionSort(list, count): slide each item left past
// every bigger one. Works on a copy.
function insertionSort(list, count) {
  const a = [...list]
  for (let i = 1; i < a.length; i = i + 1) {
    let j = i
    while (j > 0) {
      count.compares = count.compares + 1
      if (a[j - 1] <= a[j]) break // in place
      const t = a[j - 1] // swap with the bigger one on the left
      a[j - 1] = a[j]
      a[j] = t
      j = j - 1
    }
  }
  return a
}

// mergeSort(list, count): sort each half, then merge them.
function mergeSort(list, count) {
  if (list.length <= 1) return list // already sorted
  const mid = Math.floor(list.length / 2)
  const left = mergeSort(list.slice(0, mid), count)
  const right = mergeSort(list.slice(mid), count)
  return merge(left, right, count)
}

// comparesFor(sort, list): comparisons a sort makes.
function comparesFor(sort, list) {
  const count = { compares: 0 }
  sort(list, count)
  return count.compares
}

// reversed(n): n, n - 1, ..., 1: insertion sort's worst case.
function reversed(n) {
  return Array.from({ length: n }, (_, i) => n - i)
}`,
      },
    ],
    flow: { id: 'merge', after: 0, say: 'Step through `merge`, the part you write next: the smaller front item is taken each time.' },
    turn: {
      know: '`[...out, ...a.slice(i)]` joins lists. When one list runs out, everything left in the other is already sorted and bigger, so it goes on the end without comparing.',
      task: 'Write merge: two sorted lists into one sorted list.',
      needs: [
        'In **codes.js**, write `merge(a, b, count)`.',
        'Keep a position in each list. While both have items: compare the two front items (add 1 to count.compares) and push the smaller (a\'s on a tie).',
        'Then return what you pushed, followed by whatever is left of a and of b.',
      ],
      hint: '`while (i < a.length && j < b.length) { count.compares = count.compares + 1; if (a[i] <= b[j]) { out.push(a[i]); i = i + 1 } else { ... } }`.',
      solution: `// merge(a, b, count): two sorted lists into one, taking the
// smaller front item each time.
function merge(a, b, count) {
  const out = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    count.compares = count.compares + 1
    if (a[i] <= b[j]) {
      out.push(a[i])
      i = i + 1
    } else {
      out.push(b[j])
      j = j + 1
    }
  }
  return [...out, ...a.slice(i), ...b.slice(j)] // the rest
}`,
    },
    checks: [
      { call: 'merge([1, 4, 9], [2, 3, 10], { compares: 0 })', expect: [1, 2, 3, 4, 9, 10], message: 'Two sorted lists into one.' },
      { call: 'comparesFor((l, c) => merge(l, [2, 3, 10], c), [1, 4, 9])', expect: 5, message: 'Five comparisons, then 10 is copied.' },
      { call: 'mergeSort([5, 2, 8, 1, 9, 3, 7], { compares: 0 })', expect: [1, 2, 3, 5, 7, 8, 9], message: 'mergeSort should return the same numbers in increasing order.' },
      { call: 'comparesFor(insertionSort, reversed(64))', expect: 2016, message: 'Insertion sort, worst case: 64 × 63 / 2.' },
      { call: 'comparesFor(mergeSort, reversed(64))', expect: 192, message: 'Merge sort on the same list: 192.' },
      { call: 'comparesFor(mergeSort, reversed(1024)) < 1024 * 10', expect: true, message: 'Under n × log₂ n for 1024 items.' },
    ],
    tryIt: ['[16, 32, 64, 128].map(n => comparesFor(insertionSort, reversed(n)))', '[16, 32, 64, 128].map(n => comparesFor(mergeSort, reversed(n)))', 'merge([], [1, 2], { compares: 0 })'],
    quiz: [
      { q: 'Why is insertion sort about n²/2 comparisons on a reversed list?', options: ['Item k slides past all k items before it: 1 + 2 + ... + (n − 1)', 'It compares every item twice', 'It is recursive', 'It isn\'t'], answer: 0, why: '1 + 2 + ... + (n − 1) = n(n − 1)/2. For 64 that\'s 2016.' },
      { q: 'Where does merge sort\'s log₂ n come from?', options: ['Halving n until lists are 1 long takes log₂ n levels, and each level merges all n items', 'Binary search inside', 'It sorts log n items', 'Chance'], answer: 0, why: 'n items per level × log₂ n levels.' },
      { q: 'Why can merge copy the rest without comparing?', options: ['The other list is used up, and what remains is sorted and no smaller than anything already taken', 'To save time only', 'It is a bug', 'The rest is empty'], answer: 0, why: 'Everything taken so far was smaller than the remaining front item, which is the smallest of the rest.' },
    ],
    limit: 'Sorting and binary search find things in log₂ n looks. Can you find a value in a **constant** number of looks, however much data there is? You can, if you compute where it lives instead of searching for it.',
  },

  {
    id: 'fcu-5-4-hash', stage: STAGE, num: '5.4', minutes: 40,
    title: 'Hash tables: compute where it is',
    makes: 'A hash table with buckets, and a count of how few looks a lookup takes',
    walk: [
      {"say": "Even binary search takes 20 looks in a million. Memory is fast at one thing: going straight to word k (2.6). So what if you could **compute** where a key belongs?", "ask": {"kind": "choice", "prompt": "To jump straight to a key's place, what do you need?", "options": ["A way to turn the key into a number", "A sorted list", "A bigger memory"], "answer": "A way to turn the key into a number", "hint": "Memory is reached by number.", "why": "Turn the key into a number and go to that place. That is a **hash function**."}},
      {"say": "Our hash: start at 0, and for each character multiply by 31 and add the character's code, keeping the remainder after dividing by the table size.", "ask": {"kind": "choice", "prompt": "Why multiply by 31 before adding each character?", "options": ["So the order matters: \"ab\" and \"ba\" land in different places", "To make the number bigger", "No reason"], "answer": "So the order matters: \"ab\" and \"ba\" land in different places", "hint": "Without the multiply, the hash would just add the codes.", "why": "Plain adding gives \"ab\" and \"ba\" the same sum. Multiplying first weights each character by its position."}},
      {"say": "The table is a list of **buckets**. Put stores the key in bucket hash(key); get computes the same hash and looks only there. Two keys can land in the same bucket, a **collision**, so each bucket is a short list.", "ask": {"kind": "number", "prompt": "1000 keys spread evenly over 2003 buckets. About how many keys does a bucket hold?", "answer": 0.5, "hint": "1000 ÷ 2003.", "why": "About half a key per bucket, so a lookup takes one or two looks, however many keys there are, as long as the table grows with the data."}},
      {"say": "The table size matters: with a size like 1024 (a power of two) the remainder keeps only the low bits of the mix, and keys pile up. A prime size like 2003 spreads them evenly. This is how JavaScript objects, Python dictionaries and database indexes find things. Below you write the hash, put and get, and measure the looks."},
    ],
    board: [
      `Memory is fast at one thing: going straight to word k (lesson 2.6). So turn the **key** into a number and go there. A **hash function** mixes a key's characters into a number from 0 to size − 1: start at 0, and for each character multiply by 31 and add its code, keeping the remainder. Multiplying first makes the order count, so "ab" and "ba" land in different places.

The table is a list of **buckets**. Put stores the key and value in bucket hash(key); get computes the same hash and looks only in that bucket.`,
      `Two keys can land in the same bucket: a **collision**. Each bucket is a short list, and get looks through it. With n keys spread over size buckets, a bucket holds about n / size of them. Keep the table about as big as the data, and a lookup takes **a handful of looks, however big n gets**. One detail matters: with a size like 1024 (a power of two) the remainder keeps only the low bits of the mix, and keys pile up; a **prime** size like 2003 spreads them evenly. Measure it in the try-it calls. This is how JavaScript objects, Python dictionaries and database indexes find things.`,
    ],
    play: { widget: 'hash', say: 'Eight buckets. Add words and see where each lands, and which collide. Step through a lookup: the hash computed character by character, then the one bucket searched.' },
    predict: { q: 'With 8 buckets, what is hash("ab")? ("a" is 97, "b" is 98.)', a: 'Start at 0. "a": (0 × 31 + 97) mod 8 = 97 mod 8 = 1. "b": (1 × 31 + 98) mod 8 = 129 mod 8 = 1. Bucket 1.' },
    pieces: [
      {
        note: '`ch.charCodeAt(0)` is a character\'s number (its code, lesson 0.6 in spirit: letters as numbers). `%` keeps the remainder, so the hash stays below size at every step.',
        code: `// hash(key, size): a bucket number from 0 to size - 1.
function hash(key, size) {
  let h = 0
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % size
  return h
}

// makeTable(size): size empty buckets.
function makeTable(size) {
  return Array.from({ length: size }, () => [])
}

// put(table, key, value): into the key's bucket; a key put
// again has its value replaced.
function put(table, key, value) {
  const bucket = table[hash(key, table.length)]
  const old = bucket.find(entry => entry.key === key)
  if (old) old.value = value
  else bucket.push({ key, value })
}`,
      },
    ],
    flow: { id: 'hashGet', after: 0, say: 'Step through `get`: compute the bucket, then search only that one.' },
    turn: {
      know: 'A bucket is a list of `{ key, value }` entries. Count each entry looked at in `count.looks`. A key that isn\'t there gives `undefined`.',
      task: 'Write the lookup.',
      needs: [
        'In **codes.js**, write `get(table, key, count)`.',
        'Find the key\'s bucket with `hash(key, table.length)`.',
        'Look through that bucket only, counting each entry; return the value when the key matches, or undefined.',
      ],
      hint: '`for (const entry of table[hash(key, table.length)]) { count.looks = count.looks + 1; if (entry.key === key) return entry.value }` then `return undefined`.',
      solution: `// get(table, key, count): the value for key, looking only in
// the one bucket its hash names.
function get(table, key, count) {
  const bucket = table[hash(key, table.length)]
  for (const entry of bucket) {
    count.looks = count.looks + 1
    if (entry.key === key) return entry.value
  }
  return undefined
}`,
    },
    checks: [
      { call: 'hash("ab", 8)', expect: 1, message: '97 mod 8, then 129 mod 8.' },
      { call: '[hash("ab", 100), hash("ba", 100)]', expect: [5, 35], message: 'Order matters.' },
      { call: '(t => { put(t, "cat", 1); put(t, "dog", 2); put(t, "cat", 3); return [get(t, "cat", { looks: 0 }), get(t, "dog", { looks: 0 }), get(t, "eel", { looks: 0 }) ?? "missing"] })(makeTable(8))', expect: [3, 2, 'missing'], message: 'Put, replace, get, and a missing key.' },
      { call: '(t => { for (let k = 0; k < 1000; k++) put(t, "w" + k, k); const c = { looks: 0 }; get(t, "w999", c); return c.looks })(makeTable(2003))', expect: 2, message: '1000 keys in 2003 buckets: two looks.' },
      { call: '(t => { for (let k = 0; k < 1000; k++) put(t, "w" + k, k); const c = { looks: 0 }; for (let k = 0; k < 1000; k++) get(t, "w" + k, c); return c.looks < 1500 })(makeTable(2003))', expect: true, message: 'All 1000 keys found in under 1.5 looks each on average.' },
    ],
    tryIt: ['hash("hello", 16)', '(t => { ["ant", "bee", "cat", "dog", "eel"].forEach((w, i) => put(t, w, i)); return t })(makeTable(4))', '(t => { for (let k = 0; k < 1000; k++) put(t, "w" + k, k); return Math.max(...t.map(b => b.length)) })(makeTable(64))'],
    quiz: [
      { q: 'Why can a hash table find a key in a few looks however big it gets?', options: ['It computes the bucket from the key and only searches that bucket, which stays short if the table grows with the data', 'It is sorted', 'It uses binary search', 'It can\'t'], answer: 0, why: 'n keys over about n buckets is about one key per bucket.' },
      { q: 'What is a collision?', options: ['Two different keys hashing to the same bucket', 'A key put twice', 'A full table', 'An error'], answer: 0, why: 'Buckets are lists so collisions just make one bucket a little longer.' },
      { q: 'Why multiply by 31 before adding each character?', options: ['So the same letters in a different order give a different number', 'To make it bigger', '31 is required', 'Speed'], answer: 0, why: 'Plain adding gives "ab" and "ba" the same sum. Multiplying weights each position differently.' },
    ],
    limit: 'Every table, list and tree so far was made and kept. A long-running program makes and drops things all the time. Who gives the memory back, and how do you know something is no longer used?',
  },

  {
    id: 'fcu-5-5-gc', stage: STAGE, num: '5.5', minutes: 40,
    title: 'Memory that cleans itself: mark and sweep',
    makes: 'A garbage collector that finds unreachable cells and frees them',
    walk: [
      {"say": "A program's data is a web of **cells** that point at each other: a list cell at the next one, an object at its fields. The program reaches cells only through its **roots**: its variables and its stack.", "ask": {"kind": "choice", "prompt": "A cell that no chain of pointers from any root reaches. Can the program ever use it again?", "options": ["No: it's garbage, and its memory can be reused", "Yes, if it searches memory"], "answer": "No: it's garbage, and its memory can be reused", "hint": "How does a program get to any cell?", "why": "Every use starts from a root and follows pointers. Unreachable means unusable: **garbage**."}},
      {"say": "**Mark and sweep** finds garbage in two passes. **Mark**: start at each root and follow every pointer, marking each cell reached. **Sweep**: free every unmarked cell. Cells: 0 points at 1; 1 points at nothing; 2 points at nothing. The root is cell 0.", "ask": {"kind": "number", "prompt": "Which cell is freed?", "answer": 2, "hint": "Mark from 0: which cells are reached?", "why": "0 and 1 are marked; nothing reaches 2, so it is freed."}},
      {"say": "A simpler idea: count how many pointers point at each cell, and free it when the count reaches 0.", "ask": {"kind": "choice", "prompt": "Cells 3 and 4 point at each other, and nothing else reaches them. What does counting do?", "options": ["Never frees them: each keeps the other's count at 1", "Frees both"], "answer": "Never frees them: each keeps the other's count at 1", "hint": "What is each one's count?", "why": "Each is pointed at once, by the other, so neither count reaches 0. Mark and sweep frees the pair, because marking starts from the roots, not from the cells."}},
      {"say": "Marking must not go round a loop for ever: a cell already marked isn't followed again. JavaScript, Python and Java collect garbage this way, which is why you never free memory by hand in them. Below you write mark and collect."},
    ],
    board: [
      `A program's data is a web of **cells** that point at each other: a list cell points at the next, an object at its fields. The program can only reach cells through its **roots**: its variables and its stack (3.10). A cell that no chain of pointers from a root reaches can never be used again. It's **garbage**, and its memory can be reused.

**Mark and sweep** finds it in two passes. **Mark**: start at each root and follow every pointer, marking each cell reached (a cell already marked isn't followed again, so loops are fine). **Sweep**: go through every cell; the unmarked ones are freed.`,
      `Why not just count how many pointers point at each cell, and free it at 0? Because two cells pointing at each other keep each other's count at 1 forever, even when nothing else can reach them. Mark and sweep frees such a **cycle**, because marking starts from the roots, not from the cells.

JavaScript, Python and Java all collect garbage this way (with many refinements), which is why you never free memory by hand in them.`,
    ],
    play: { widget: 'gc', say: 'A small heap: cells, their pointers, and the roots. Step through marking from the roots, then the sweep. Cut a pointer or a root and collect again: watch a whole chain, and a cycle, become garbage.' },
    predict: { q: 'Roots: [0]. Cell 0 → 1, 1 → 2, 3 → 4, 4 → 3. Which cells are freed?', a: 'Marking from 0 reaches 0, 1 and 2. Cells 3 and 4 point at each other, so a pointer count would keep them, but no root reaches them: they are freed.' },
    pieces: [
      {
        note: 'A heap is `{ cells, roots }`: each cell `{ value, refs }`, where refs lists the cells it points at. `todo.pop()` takes the last item of a list: the list is a stack of cells still to visit.',
        code: `// mark(heap): which cells can be reached from the roots.
// Follow pointers from each root, keeping a stack of cells
// still to visit; a marked cell is never visited twice.
function mark(heap) {
  const marked = heap.cells.map(() => false)
  const todo = [...heap.roots]
  while (todo.length > 0) {
    const k = todo.pop()
    if (marked[k]) continue // already reached
    marked[k] = true
    for (const r of heap.cells[k].refs) todo.push(r)
  }
  return marked
}`,
      },
    ],
    flow: { id: 'mark', after: 0, say: 'Step through `mark`: the stack of cells to visit, and each cell marked once.' },
    turn: {
      know: 'A freed cell becomes `null` in the cells list, so its slot can be used again. The positions of the freed cells are the **free list**.',
      task: 'Write the whole collection: mark, then sweep.',
      needs: [
        'In **codes.js**, write `collect(heap)`.',
        'Mark. Then sweep: every unmarked cell is replaced by null.',
        'Return `{ heap, free }`: the heap with the new cells (same roots), and the positions freed, in order.',
      ],
      hint: '`const marked = mark(heap)`, `const cells = heap.cells.map((c, k) => (marked[k] ? c : null))`, and `free` is the positions where marked is false.',
      solution: `// collect(heap): mark from the roots, then sweep every cell
// not reached: it becomes null and goes on the free list.
function collect(heap) {
  const marked = mark(heap)
  const free = []
  const cells = heap.cells.map((cell, k) => {
    if (marked[k]) return cell
    free.push(k) // garbage: nothing can reach it
    return null
  })
  return { heap: { cells, roots: heap.roots }, free }
}`,
    },
    checks: [
      { call: 'mark({ cells: [{ value: 1, refs: [1] }, { value: 2, refs: [] }, { value: 3, refs: [] }], roots: [0] })', expect: [true, true, false], message: 'Cell 2 is not reached.' },
      { call: 'collect({ cells: [{ value: 1, refs: [1] }, { value: 2, refs: [] }, { value: 3, refs: [] }], roots: [0] }).free', expect: [2], message: 'Cell 2 is freed.' },
      { call: 'collect({ cells: [{ value: 1, refs: [1] }, { value: 2, refs: [2] }, { value: 3, refs: [] }, { value: 4, refs: [4] }, { value: 5, refs: [3] }], roots: [0] }).free', expect: [3, 4], message: 'A cycle nothing reaches is freed.' },
      { call: 'collect({ cells: [{ value: 1, refs: [0] }], roots: [0] }).free', expect: [], message: 'A cell pointing at itself, but reached from a root, stays.' },
      { call: 'collect({ cells: [{ value: 1, refs: [] }, { value: 2, refs: [] }], roots: [] }).heap.cells', expect: [null, null], message: 'No roots: everything is garbage.' },
    ],
    tryIt: ['mark({ cells: [{ value: 0, refs: [1, 2] }, { value: 1, refs: [2] }, { value: 2, refs: [0] }], roots: [1] })', 'collect({ cells: [{ value: "a", refs: [] }, { value: "b", refs: [0] }], roots: [1] })'],
    quiz: [
      { q: 'What makes a cell garbage?', options: ['No chain of pointers from any root reaches it', 'Nothing points at it', 'It is old', 'Its value is 0'], answer: 0, why: 'A cycle has pointers into it but is still garbage if no root leads there.' },
      { q: 'Why doesn\'t marking loop for ever on a cycle?', options: ['An already-marked cell is skipped, so each cell is visited once', 'Cycles are not allowed', 'It stops after 100', 'It does'], answer: 0, why: 'The check "if marked, continue" is what makes cycles safe.' },
      { q: 'Why would counting pointers per cell fail to free a cycle?', options: ['Each cell of the cycle is pointed at by another, so its count never reaches 0', 'Counting is slow', 'Cycles have no pointers', 'It wouldn\'t'], answer: 0, why: 'The counts are about the cells, not about whether the program can reach them.' },
    ],
    limit: 'You can now measure costs and know the fast tools: halving, sorting by merging, hashing. The real skill is noticing the slow part in a program someone hands you, and replacing it.',
  },

  {
    id: 'fcu-5-6-gate', stage: STAGE, num: '5.6', minutes: 35,
    title: 'Gate: find the n² and remove it',
    makes: 'A duplicate finder rewritten from n² comparisons to about n looks, with the counts to prove it',
    walk: [
      {"say": "Here is a program that checks whether a list has any value twice: it compares every item with every later item, a loop inside a loop.", "ask": {"kind": "number", "prompt": "For 1000 items with no repeats, how many comparisons is that? (1000 × 999 ÷ 2)", "answer": 499500, "hint": "1000 × 999 ÷ 2.", "why": "499,500, half a million. For 100,000 items it would be five thousand million."}},
      {"say": "The inner loop's job is to answer one question: \"have I seen this value before?\"", "ask": {"kind": "choice", "prompt": "Which structure from this stage answers that in a few looks?", "options": ["A hash table", "Binary search on the unsorted list", "Merge sort"], "answer": "A hash table", "hint": "5.4.", "why": "A hash table answers \"is this key here?\" in a handful of looks. Go through the list once: look each item up; if it's there, that's a repeat; if not, put it in."}},
      {"say": "Measure before and after.", "ask": {"kind": "choice", "prompt": "With the hash table, double the list. Roughly what happens to the looks?", "options": ["They about double", "They quadruple", "They stay the same"], "answer": "They about double", "hint": "One pass, a few looks per item.", "why": "A few looks per item, once each: linear. Doubling the list doubles the work, instead of quadrupling it."}},
      {"say": "That is this stage's skill: find the part that grows fastest, ask what question it answers, and answer it with a better structure. Then measure, because a claim of speed without counts is a guess. Below you write the fast version and prove it with counts."},
    ],
    board: [
      `Here is a program that checks whether a list has any value twice. It compares every item with every later item: a loop inside a loop. For a list of n with no repeats, that's n(n − 1)/2 comparisons. For 1000 items, half a million; for 100,000, five billion.

The loop inside a loop is the n². Its job is to answer "have I seen this value before?". A **hash table** (5.4) answers that in a few looks. So go through the list once; for each item, look it up; if it's there, that's a repeat; if not, put it in.`,
      `This is the stage's skill: find the part that grows fastest, ask what question it answers, and answer that question with a better structure. Then **measure** before and after: a claim of speed without counts is a guess.`,
    ],
    play: { widget: 'dupes', say: 'The slow way and the fast way, counted for lists up to 2000 long. Step through both on a small list to see where the work goes.' },
    predict: { q: 'For a list of 1000 different numbers, how many comparisons does the slow way make? About how many looks for the fast way?', a: 'Slow: 1000 × 999 / 2 = 499,500. Fast: one lookup per item in a table about twice the list\'s size, each a look or two at most: a few hundred to about a thousand.' },
    pieces: [
      {
        note: 'The program you are handed. It is correct; it is only slow.',
        code: `// hasDuplicateSlow(list, count): every item against every
// later item. count.looks counts the comparisons.
function hasDuplicateSlow(list, count) {
  for (let i = 0; i < list.length; i = i + 1) {
    for (let j = i + 1; j < list.length; j = j + 1) {
      count.looks = count.looks + 1
      if (list[i] === list[j]) return true
    }
  }
  return false
}

// looksOf(check, list): the looks a check makes on a list.
function looksOf(check, list) {
  const count = { looks: 0 }
  check(list, count)
  return count.looks
}`,
      },
    ],
    flow: { id: 'dupesFast', after: 0, say: 'The fast plan, step by step on a short list with a repeat.' },
    turn: {
      know: 'Keys in the hash table are text: `String(x)` turns a number into one. `get` (5.4) counts its looks in the counter you pass it. Make the table twice the list\'s length (at least 1 bucket) so buckets stay short.',
      task: 'Rewrite the duplicate check to go through the list once.',
      needs: [
        'In **codes.js**, write `hasDuplicateFast(list, count)`.',
        'Make a table with `makeTable(Math.max(1, list.length * 2))`.',
        'For each item: if `get(table, String(x), count)` isn\'t undefined, return true; otherwise `put(table, String(x), true)`. After the loop, false.',
      ],
      hint: 'One loop: `for (const x of list) { if (get(table, String(x), count) !== undefined) return true; put(table, String(x), true) }`.',
      solution: `// hasDuplicateFast(list, count): one pass. "Seen it before?"
// is a hash-table lookup instead of a loop over the rest.
function hasDuplicateFast(list, count) {
  const table = makeTable(Math.max(1, list.length * 2))
  for (const x of list) {
    if (get(table, String(x), count) !== undefined) return true
    put(table, String(x), true) // seen now
  }
  return false
}`,
    },
    checks: [
      { call: 'hasDuplicateFast([3, 1, 4, 1, 5], { looks: 0 })', expect: true, message: '1 appears twice.' },
      { call: 'hasDuplicateFast([3, 1, 4, 5, 9], { looks: 0 })', expect: false, message: 'Every number is different: return false.' },
      { call: 'hasDuplicateFast([], { looks: 0 })', expect: false, message: 'An empty list.' },
      { call: 'looksOf(hasDuplicateSlow, Array.from({ length: 1000 }, (_, i) => i))', expect: 499500, message: 'The slow way: half a million.' },
      { call: 'looksOf(hasDuplicateFast, Array.from({ length: 1000 }, (_, i) => i)) < 2000', expect: true, message: 'The fast way: under 2 looks per item.' },
      { call: '(f => f(4000) / f(2000))(n => looksOf(hasDuplicateFast, Array.from({ length: n }, (_, i) => i))) < 2.5', expect: true, message: 'Doubling the list never more than about doubles the looks: at most linear.' },
    ],
    tryIt: ['[250, 500, 1000].map(n => looksOf(hasDuplicateSlow, Array.from({ length: n }, (_, i) => i)))', '[250, 500, 1000].map(n => looksOf(hasDuplicateFast, Array.from({ length: n }, (_, i) => i)))', 'hasDuplicateFast(["a", "b", "a"], { looks: 0 })'],
    quiz: [
      { q: 'Which part of the slow program is the n²?', options: ['The inner loop over all later items, run once per item', 'The return', 'The comparison', 'The counter'], answer: 0, why: 'n items × about n/2 later items each.' },
      { q: 'What question does that inner loop answer?', options: ['Has this value appeared before?', 'Is the list sorted?', 'How long is the list?', 'What is the largest?'], answer: 0, why: 'Once that is named, a structure built for it, a hash table, replaces the loop.' },
      { q: 'Why measure after rewriting, when it is obviously faster?', options: ['Counts confirm the change did what you think; intuition about speed is often wrong', 'Rules require it', 'To fill time', 'It isn\'t needed'], answer: 0, why: 'A table that is too small, or a bad hash, could leave the fast version slow. Only the counts show it.' },
    ],
    limit: 'One program, measured and made fast. A computer runs many programs at once, each believing it has the machine to itself. How can they share one processor and one memory without wrecking each other? That is the operating system.',
  },
]
