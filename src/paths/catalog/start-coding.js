export default {
  title: 'Start coding from zero',
  icon: '🌱',
  topic: 'programming',
  order: 1,
  startsFrom: 'You have never written a program.',
  goal: 'Write a Python program of your own, test it, and keep its history in Git.',
  stages: [
    {
      title: 'What a program does',
      why: 'Everything later is built from values, names for them, and the order in which lines run.',
      steps: [
        'python::py-0-1',
        'python::py-0-2-values',
        'python::py-0-2-expressions',
        'python::py-0-2-types',
        'python::py-0-2-variables',
        'python::py-0-2-state',
      ],
    },
    {
      title: 'Name a piece of work',
      why: 'A function lets you write a calculation once and use it anywhere. The rest of the path is written as functions.',
      steps: [
        'python::py-0-3-builtins',
        'python::py-0-3-composition',
        'python::py-0-3-writing-functions',
      ],
    },
    {
      title: 'Decide and repeat',
      why: 'With conditions and loops, the same few lines can handle any input of any length.',
      steps: [
        'python::py-0-4-booleans',
        'python::py-0-4-conditionals',
        'python::py-0-5-for-loops',
        'python::py-0-5-iterables',
        'python::py-0-5-while-loops',
      ],
    },
    {
      title: 'Keep data together',
      why: 'Real programs work on collections. Mutability comes after them because it explains the bugs you will have met by then.',
      steps: [
        'python::py-0-6-lists',
        'python::py-0-6-dicts',
        'python::py-0-6-mutability',
        'python::py-0-7-decomposition',
      ],
    },
    {
      title: 'Programs that hold up',
      why: 'A program you can trust handles bad input, has tests, and can be debugged on purpose instead of by luck.',
      steps: [
        'guttag-python::gp-15-exceptions',
        'guttag-python::gp-16-testing',
        'guttag-python::gp-17-debugging',
        'guttag-python::gp-18-files',
      ],
    },
    {
      title: 'Work like a developer',
      why: 'The terminal runs your programs outside this app, and Git lets you try things without fear of losing what worked.',
      steps: [
        'command-line-interface::cli-0-001',
        'command-line-interface::cli-0-002',
        'command-line-interface::cli-0-003',
        'command-line-interface::cli-0-004',
        'git::git-0-001',
        'git::git-0-002',
        'git::git-0-003',
        'git::git-0-006',
        'git::git-0-021',
      ],
    },
    {
      title: 'Build a real project',
      why: 'Use all of it at once, in a project you keep.',
      steps: [
        'lab:project-studio',
      ],
    },
    {
      title: 'Go further',
      why: 'Classes group data with the functions that work on it. Larger Python programs are usually organised this way.',
      optional: true,
      steps: [
        'python::py-4-1-oop-intro',
        'python::py-4-2-methods-and-self',
        'python::py-4-3-inheritance',
      ],
    },
  ],
}
