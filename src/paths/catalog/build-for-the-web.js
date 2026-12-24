export default {
  title: 'Build a web app',
  icon: '🕸️',
  topic: 'programming',
  order: 3,
  startsFrom: 'You can use a computer. Programming experience helps, but is not needed.',
  goal: 'Build a web app with its own state that loads data from a server.',
  stages: [
    {
      title: 'A page',
      why: 'Every web app ends up as HTML and CSS, so this is what your code will be changing.',
      steps: [
        'web::w1-001',
        'web::w1-002',
        'web::w1-003',
        'web::w1-004',
      ],
    },
    {
      title: 'Make it respond',
      why: 'JavaScript changes the page when something happens. Events are the turning point: your code stops running top to bottom and starts waiting.',
      steps: [
        'web::w2-001',
        'web::w2-002',
        'web::w2-003',
        'web::w2-004',
        'web::w2-005',
      ],
    },
    {
      title: 'The language in more depth',
      why: 'Closures, arrays and objects are the parts of JavaScript that components are made of.',
      steps: [
        'javascript::js-core-2-1-functions',
        'javascript::js-core-2-2-closures',
        'javascript::js-core-2-3-arrays',
        'javascript::js-core-2-4-objects',
      ],
    },
    {
      title: 'Wait without stopping',
      why: 'Data from a server arrives later. Promises let the page go on working until it does.',
      steps: [
        'web::w3-001',
        'javascript::js-core-3-2-promises',
        'javascript::js-core-3-3-async-await',
        'javascript::js-core-3-4-fetch',
      ],
    },
    {
      title: 'Let state draw the page',
      why: 'Keeping the page in step with your data by hand breaks as an app grows. This idea, which React is built on, fixes that.',
      steps: [
        'web::w4-001',
        'web::w4-002',
        'web::w4-003',
        'web::w5-001',
        'web::w5-002',
      ],
    },
    {
      title: 'Build the app',
      why: 'All of it in one project.',
      steps: [
        'web::w7-001',
      ],
    },
    {
      title: 'Go further',
      why: 'Practise layout, then learn React.',
      optional: true,
      steps: [
        'lab:css-mastery',
        'lab:react-mastery',
      ],
    },
  ],
}
