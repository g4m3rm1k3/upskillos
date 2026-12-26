export default {
  title: 'Junior to senior engineer',
  icon: '🧭',
  topic: 'programming',
  order: 2,
  startsFrom: 'You have never written a program. If you already work as a junior, tick off the first stage and start at the second.',
  goal: 'Take a vague request, turn it into a design, build it so others can change it safely, run it in production, and explain the trade-offs you made.',
  stages: [
    {
      title: 'Become a junior',
      why: 'Before anyone can call you a junior you need one language you can think in, a page that reacts to a person, and a way to save and share your work.',
      steps: [
        'javascript::js-core-0-1-language-model',
        'series:javascript-fundamentals',
        'series:html-dom',
        'series:git-version-control',
      ],
      checkpoint: 'Build a page that adds, ticks off and removes tasks, and save it in Git in at least three commits that each say what changed.',
    },
    {
      title: 'Code that somebody else can change',
      why: 'A junior is asked whether it works. A senior is also asked whether the next person can change it. Clear code, a method for finding bugs, and tests come first, because every later stage leans on them.',
      steps: [
        'series:clean-code',
        'series:debugging-fundamentals',
        'series:testing-fundamentals',
        'series:software-construction',
      ],
      checkpoint: 'Take the oldest code you still have. Put tests around it, then change its structure without changing what it does. The tests should stay green the whole way.',
    },
    {
      title: 'What the machine does with it',
      why: 'To judge a design you have to know what it costs. This is where memory, complexity and the event loop stop being surprises.',
      steps: [
        'series:cs-foundations',
        'series:async-programming',
        'data-structures-and-algorithms::dsa0-002',
        'data-structures-and-algorithms::dsa1-001',
        'data-structures-and-algorithms::dsa3-001',
        'data-structures-and-algorithms::dsa4-001',
        'data-structures-and-algorithms::dsa5-001',
      ],
      checkpoint: 'Explain to somebody why looking a name up in a Map stays fast as it grows, and why a slow loop freezes a page although fetch does not.',
    },
    {
      title: 'Design inside a program',
      why: 'Types write down what the parts promise each other. Object design and patterns are known ways to split a program where it is going to change.',
      steps: [
        'series:typescript-fundamentals',
        'series:oop-design',
        'series:design-patterns',
      ],
      checkpoint: 'Design a notifier that sends by email today and by text message next month. Show which file changes next month, and why only that one.',
    },
    {
      title: 'Services and data',
      why: 'Most systems are a service in front of a database. The data usually outlives the code, so design it with the most care.',
      steps: [
        'series:sql-fundamentals',
        'series:database-design',
        'series:rest-apis',
        'series:backend-fundamentals',
      ],
      checkpoint: 'Design the tables and the endpoints for a library that lends books. What stops two people borrowing the last copy at the same moment?',
    },
    {
      title: 'In production',
      why: 'The work is not over when it is merged. It has to be released, stay fast, and hold up when somebody attacks it.',
      steps: [
        'series:devops-concepts',
        'series:web-security',
        'series:performance-engineering',
      ],
      checkpoint: 'For a service you have written, list what happens between "merged" and "running", three ways to attack it, and what you would measure first if it became slow.',
    },
    {
      title: 'Design a whole system',
      why: 'Now the choice is between systems instead of functions. Write down what is needed, draw the design, and give your reasons, before the code makes the decision for you.',
      steps: [
        'series:software-architecture',
        'lab:requirements-studio',
        'lab:uml-studio',
      ],
      checkpoint: 'Turn "we need a booking tool" into one page: what it must do, how you will know it does, two possible designs, and why you chose one.',
    },
    {
      title: 'Work that reaches past your own code',
      why: 'Technical debt, incidents, reviews and helping other people are most of what separates a senior from a strong junior.',
      steps: [
        'series:professional-engineering',
        'series:git-advanced',
        'series:contributor-series',
      ],
      checkpoint: 'Open a pull request on a real project, this one if you like, and take it through review.',
    },
    {
      title: 'Prove it on something that grows',
      why: 'Seniority shows when a program gets bigger and stays easy to change. In this course the projects grow side by side, and you write down each decision.',
      steps: [
        'project:swe-s01-ignition',
        'project:swe-s02-deciding',
        'project:swe-s03-structure',
      ],
      checkpoint: 'Hand one of your specifications to a colleague or a coding agent. If what comes back is not what you meant, repair the specification, not the code.',
    },
    {
      title: 'Go further',
      why: 'Pick what your work needs: a second style of programming, the front end in depth, or another language with a different view of errors and concurrency.',
      optional: true,
      steps: [
        'series:functional-programming',
        'series:frontend-engineering',
        'series:react-fundamentals',
        'series:go-fundamentals',
        'series:java-architecture',
      ],
    },
  ],
}
