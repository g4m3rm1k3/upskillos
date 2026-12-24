export default {
  title: 'Contribute to UpSkillOS',
  icon: '🤝',
  topic: 'programming',
  order: 6,
  startsFrom: 'You use this app and would like to improve it.',
  goal: 'Open a pull request that changes this app, and take it through review.',
  stages: [
    {
      title: 'A first contribution, with no code',
      why: 'Improve a lesson you have used. The Lesson Builder opens the pull request for you, so you see the whole process before learning its tools.',
      steps: [
        'lab:lesson-builder',
      ],
    },
    {
      title: 'The terminal',
      why: 'The project is started, tested and built with typed commands.',
      steps: [
        'command-line-interface::cli-0-001',
        'command-line-interface::cli-0-002',
        'command-line-interface::cli-0-003',
        'command-line-interface::cli-0-004',
      ],
    },
    {
      title: 'Git and GitHub',
      why: 'You work on your own copy, on a branch. These are the steps from a change on your computer to a pull request.',
      steps: [
        'git::git-0-001',
        'git::git-0-002',
        'git::git-0-003',
        'git::git-0-004',
        'git::git-0-006',
        'git::git-0-007',
        'git::git-0-008',
        'git::git-0-009',
        'git::git-0-010',
        'git::git-0-011',
        'git::git-0-012',
        'git::git-0-021',
      ],
    },
    {
      title: 'The JavaScript this project uses',
      why: 'You will read more code than you write. These are the parts that come up in almost every file.',
      steps: [
        'javascript::js-core-2-1-functions',
        'javascript::js-core-2-2-closures',
        'javascript::js-core-2-3-arrays',
        'javascript::js-core-2-4-objects',
        'javascript::js-core-3-3-async-await',
        'javascript::js-core-4-4-modules-esm',
      ],
    },
    {
      title: 'React',
      why: 'Every page is a React component that draws state. Once you can read one, you can change one.',
      steps: [
        'web::w4-001',
        'web::w4-002',
        'lab:react-mastery',
      ],
    },
  ],
}
