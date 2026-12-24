export default {
  title: 'Statistics with real data',
  icon: '📈',
  topic: 'data-ai',
  order: 7,
  startsFrom: 'You can do arithmetic, and read a little Python or are willing to.',
  goal: 'Take a data set and a question, choose the right method, run it in Python and in a spreadsheet, and say what the result does and does not show.',
  stages: [
    {
      title: 'Where data comes from',
      why: 'How the data was collected decides what it can show. A biased sample gives a confident wrong answer, and no method afterwards can repair it.',
      steps: [
        'applied-statistics::stat1-001',
        'applied-statistics::stat1-002',
        'applied-statistics::stat1-003',
        'applied-statistics::stat2-003',
      ],
    },
    {
      title: 'Describing data',
      why: 'Every later method starts from a centre, a spread and a shape. The Statistics Lab lets you drag the data and watch each number react, and its Data Bench runs every method of this path on any table, yours included.',
      steps: [
        'applied-statistics::stat3-001',
        'applied-statistics::stat3-002',
        'applied-statistics::stat3-003',
        'applied-statistics::stat3-004',
        'applied-statistics::stat3-005',
        'applied-statistics::stat3-006',
        'lab:statistics-lab',
      ],
    },
    {
      title: 'Graphs that tell the truth',
      why: 'Plot first: a graph shows the outlier, the second hump or the curve that a summary number hides, and a badly drawn one misleads.',
      steps: [
        'applied-statistics::stat2-004',
        'applied-statistics::stat2-005',
        'applied-statistics::stat2-006',
      ],
    },
    {
      title: 'The same work in a spreadsheet',
      why: 'Much statistics at work is done in spreadsheets. The Data Bench shows each result\'s spreadsheet formulas and opens the table in the Spreadsheet Lab, so you can check one tool against the other.',
      steps: [
        'lab:spreadsheet-lab',
      ],
    },
    {
      title: 'Probability and distributions',
      why: 'A p-value and a confidence level are probabilities. The normal curve and the central limit theorem are why the tests that follow work.',
      steps: [
        'applied-statistics::stat4-001',
        'applied-statistics::stat4-002',
        'applied-statistics::stat4-003',
        'applied-statistics::stat4-006',
        'applied-statistics::stat5-001',
        'applied-statistics::stat5-002',
        'applied-statistics::stat5-004',
        'applied-statistics::stat5-005',
      ],
    },
    {
      title: 'Confidence intervals and tests',
      why: 'Estimating a value with its uncertainty, and deciding whether a difference is more than chance: the core of an applied statistics course.',
      steps: [
        'applied-statistics::stat1-004',
        'applied-statistics::stat6-001',
        'applied-statistics::stat6-002',
        'applied-statistics::stat6-004',
        'applied-statistics::stat6-003',
        'applied-statistics::stat6-005',
      ],
    },
    {
      title: 'Relationships and regression',
      why: 'How one variable changes with others, how well a line fits, and how far a prediction can be trusted.',
      steps: [
        'applied-statistics::stat7-003',
        'applied-statistics::stat7-001',
        'applied-statistics::stat7-002',
      ],
    },
    {
      title: 'Statistics at work: is the process changing?',
      why: 'The most common use of statistics in industry is watching a process: a control chart tells a real change from ordinary noise, and a capability study says whether the process can hold its tolerance. Both rest on the normal curve and the confidence intervals of the stages before. The Quality Lab teaches them with worked examples and is built to use on real measurements.',
      steps: [
        'lab:quality-lab',
      ],
    },
    {
      title: 'An analysis of your own',
      why: 'Pick a question and a data set, then do every step yourself, in Python, from reading and cleaning the data to the test and its write-up. Check each result on the Data Bench as you go.',
      steps: [
        'lab:data-science-studio',
      ],
    },
    {
      title: 'Further: counting and rarer distributions',
      why: 'Useful for probability problems and counts of rare events; the rest of the path does not need them.',
      optional: true,
      steps: [
        'applied-statistics::stat4-004',
        'applied-statistics::stat4-005',
        'applied-statistics::stat5-003',
        'applied-statistics::stat1-005',
        'lab:odds-lab',
      ],
    },
  ],
}
