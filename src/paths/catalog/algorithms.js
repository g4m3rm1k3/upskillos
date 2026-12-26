export default {
  title: 'Data structures and algorithms',
  icon: '🌳',
  topic: 'computer-science',
  order: 9,
  startsFrom: 'You have never written a program.',
  goal: 'Look at a problem you have not seen, choose the data structure that fits it, write the algorithm, and say how its cost grows.',
  stages: [
    {
      title: 'Enough JavaScript',
      why: 'Values, functions, loops, arrays and objects are the material every structure here is built from.',
      steps: [
        'javascript::js-core-0-1-language-model',
        'series:javascript-fundamentals',
      ],
      checkpoint: 'Write a function that returns the largest number in an array, without Math.max.',
    },
    {
      title: 'Measure before you choose',
      why: 'One algorithm is better than another only when you can say what it costs. That needs a picture of memory and a way to count work.',
      steps: [
        'data-structures-and-algorithms::dsa0-001',
        'data-structures-and-algorithms::dsa0-002',
        'data-structures-and-algorithms::dsa0-003',
      ],
      checkpoint: 'Write one function that takes O(n) time and one that takes O(n²), and predict what doubling the input does to each. Then time them.',
    },
    {
      title: 'Data in a row',
      why: 'Arrays and linked lists make opposite trades. Stacks and queues are lists with a rule about which end you use.',
      steps: [
        'data-structures-and-algorithms::dsa1-001',
        'data-structures-and-algorithms::dsa1-002',
        'data-structures-and-algorithms::dsa1-003',
        'data-structures-and-algorithms::dsa1-004',
      ],
      checkpoint: 'Build a linked list and use it to make a stack. Then check whether the brackets in a string match.',
    },
    {
      title: 'Recursion',
      why: 'Trees, graphs, fast sorting and dynamic programming are all written with it.',
      steps: [
        'data-structures-and-algorithms::dsa2-001',
        'data-structures-and-algorithms::dsa2-002',
        'data-structures-and-algorithms::dsa2-003',
      ],
      checkpoint: 'Print every way to order the letters of a word. Draw the tree of calls first.',
    },
    {
      title: 'Find things fast',
      why: 'A hash table answers "have I seen this?" in constant time. Sorted data answers more questions, for a little more work.',
      steps: [
        'data-structures-and-algorithms::dsa3-001',
        'data-structures-and-algorithms::dsa3-002',
        'data-structures-and-algorithms::dsa6-001',
        'data-structures-and-algorithms::dsa6-002',
      ],
      checkpoint: 'Write merge sort and binary search with no notes. Test them on an empty array, one item, and items that repeat.',
    },
    {
      title: 'Trees and graphs',
      why: 'Folders, routes and dependencies are not rows. A tree is a graph with no loops, so it comes first.',
      steps: [
        'data-structures-and-algorithms::dsa4-001',
        'data-structures-and-algorithms::dsa4-002',
        'data-structures-and-algorithms::dsa4-003',
        'data-structures-and-algorithms::dsa5-001',
        'data-structures-and-algorithms::dsa5-002',
      ],
      checkpoint: 'Given a map as a list of roads with lengths, print the shortest route between two towns.',
    },
    {
      title: 'Choose the approach yourself',
      why: 'The lesson compares the main strategies. The lab then has you build the structures, together with the design patterns that keep them clean.',
      steps: [
        'data-structures-and-algorithms::dsa7-001',
        'lab:dsa-patterns',
      ],
      checkpoint: 'For each problem in the lab, write down the structure you would use and its cost before you write any code.',
    },
    {
      title: 'Go further',
      why: 'The same ideas in Python and in C++, where you manage the memory yourself. The path "Dynamic programming" goes deeper into one strategy.',
      optional: true,
      steps: [
        'series:dsa-python',
        'lab:dsa-arrays-lab',
        'lab:dsa-linked-lists-lab',
        'project:cpp-dsa',
      ],
    },
  ],
}
