// The guide's running example, filled in: Pinecrest Community Library. The same scenario as
// the database guide. All baselines, costs and targets are invented for teaching.
import { docOf } from './model.js'

const scenario = (name, given, when, then) => ({ name, given, when, then })

export function exampleDoc() {
  return docOf({
    header: { title: 'Pinecrest lending system', product: 'Pinecrest lending web app', version: '0.2', status: 'Draft', owner: 'Project lead', approver: 'Library director', date: '2026-12-21', related: 'Database design (Schema Studio)', team: 'One developer, one volunteer tester' },
    revisions: [
      { version: '0.1', date: '2026-12-07', by: 'Project lead', change: 'First draft' },
      { version: '0.2', date: '2026-12-21', by: 'Project lead', change: 'Added transition requirements' },
    ],
    stakeholders: [
      { name: 'Library director', type: 'owner', goal: 'Stay in budget, decide purchases', data: 'Reads usage reports', power: 'H', interest: 'H', raci: 'A', contact: 'Fortnightly meeting' },
      { name: 'Librarians', type: 'user', goal: 'Fast checkout and returns', data: 'Records loans and returns', power: 'M', interest: 'H', raci: 'C', contact: 'Desk observation, staff meeting' },
      { name: 'Project lead', type: 'maintainer', goal: 'Deliver on time', data: 'Maintains the system', power: 'M', interest: 'H', raci: 'R', contact: 'Daily' },
      { name: 'Members', type: 'indirect', goal: 'Know what is due', data: 'Read their own loans', power: 'L', interest: 'H', raci: 'I', contact: 'Survey at the desk' },
      { name: 'City council', type: 'funder', goal: 'See yearly usage', data: 'Reads the yearly report', power: 'H', interest: 'L', raci: 'I', contact: 'Yearly report' },
    ],
    glossary: [
      { term: 'Copy', meaning: 'One physical item on a shelf. A title can have many copies.', aka: 'Item' },
      { term: 'Loan', meaning: 'One copy lent to one member, from checkout until return.', aka: 'Checkout' },
    ],
    brd: {
      summary: {
        decision: 'We ask the director to approve building a shared lending system for both branches, with a decision by January 29, 2027.',
        problem: 'Today, paper cards and a spreadsheet cause late returns and two days of work per quarterly report.',
        proposal: 'A small web system records every copy and loan across both branches.',
        cost: 'It costs about $15,600 over three years.',
        benefit: 'It should save about $33,000 in staff time and halve overdue loans.',
      },
      problem: {
        today: 'Loans are written on cards, then copied into a spreadsheet. The branches can’t see each other’s copies.',
        pain: 'About 14% of loans are overdue. A checkout takes 3 minutes. The quarterly report takes 2 days.',
        cause: 'Each loan is recorded twice by hand, in two places nobody else can see, and members get no reminder.',
      },
      purpose: 'One shared, current record of the library’s copies and loans.',
      objectives: [
        { text: 'Reduce overdue loans', baseline: '14%', target: '7%', by: '12 months after launch', source: 'Loan records' },
        { text: 'Speed up checkout', baseline: '3 min', target: 'Under 1 min', by: '3 months after launch', source: 'Timed sample' },
        { text: 'Speed up the quarterly report', baseline: '2 days', target: 'Under 15 min', by: 'First full quarter', source: 'Director’s log' },
      ],
      scopeIn: [{ text: 'Members, catalog, copies, loans, returns, fines' }, { text: 'Both branches' }, { text: 'Member view of own loans' }, { text: 'Usage reports' }],
      scopeOut: [
        { text: 'Online fine payment', why: 'Needs a payment provider and policy' },
        { text: 'Event booking', why: 'Separate process' },
        { text: 'Public website redesign', why: 'Separate budget' },
        { text: 'Payroll', why: 'Handled by the city' },
      ],
      needs: [
        { kind: 'BR', type: 'F', text: 'The business needs one current record of every copy and loan across both branches', stakeholder: 'Library director', priority: 'Must', serves: 'BO-01, BO-03', check: 'A copy lent at one branch shows as on loan at the other' },
        { kind: 'BR', type: 'F', text: 'The business needs members to know when items are due', stakeholder: 'Library director', priority: 'Must', serves: 'BO-01', check: 'Every loan has a due date the member can see' },
        { kind: 'SR', type: 'F', text: 'Librarians need to lend and return a copy without retyping member details', stakeholder: 'Librarians', priority: 'Must', serves: 'BO-02', check: 'Timed checkout under 1 minute' },
        { kind: 'SR', type: 'F', text: 'The director needs usage figures by quarter', stakeholder: 'Library director', priority: 'Should', serves: 'BO-03', check: 'Quarterly report in under 15 minutes' },
        { kind: 'SR', type: 'F', text: 'Members need to see their own loans from home', stakeholder: 'Members', priority: 'Should', serves: 'BO-01', check: 'A member signs in and sees their loans' },
      ],
      rules: [
        { text: 'A member holds at most 5 items at once', type: 'Validation', where: 'Application', owner: 'Director' },
        { text: 'The loan period is 21 days', type: 'Validation', where: 'Application', owner: 'Director' },
        { text: 'Each copy belongs to exactly one branch', type: 'Mandatory one-to-many', where: 'Foreign key', owner: 'Branch managers' },
      ],
      processes: [
        { name: 'Borrow a book', steps: ['Identify the member', 'Scan the copy', 'Check the limit and fines', 'Record the loan', 'Give the due date'].map(text => ({ text, data: '', attrs: '', touches: [] })) },
      ],
      transition: [
        { text: 'Move members and open loans from the spreadsheet and cards', done: 'Counts match and 50 sampled records are correct' },
        { text: 'Train all librarians', done: 'Each completes a checkout and return unaided' },
        { text: 'Keep cards as fallback for two weeks', done: 'Director signs off the switch' },
      ],
      raid: [
        { type: 'Assumption', text: 'Both branches have reliable internet', likelihood: '', impact: '', owner: 'Project lead', response: 'Test before design' },
        { type: 'Constraint', text: 'Budget is capped at $16,000 over three years', likelihood: '', impact: '', owner: 'Director', response: 'Cut Could items first' },
        { type: 'Dependency', text: 'Barcode labels are on every copy before launch', likelihood: '', impact: '', owner: 'Branch managers', response: 'Start labeling early' },
        { type: 'Risk', text: 'Only one volunteer can maintain the system', likelihood: 'M', impact: 'H', owner: 'Director', response: 'Document it and train a second person' },
      ],
      options: [
        { name: 'Do nothing', cost: '$0', benefit: '$0', net: '$0', note: 'Problems remain', chosen: '' },
        { name: 'Buy a library package ($5,000 setup, $5,000 a year)', cost: '$20,000', benefit: '$33,000', net: '$13,000', note: 'Over budget', chosen: '' },
        { name: 'Build a small system ($12,000 setup, $1,200 a year)', cost: '$15,600', benefit: '$33,000', net: '$17,400', note: 'Maintenance risk', chosen: 'Yes' },
      ],
      costNote: 'Over three years. The saving assumes 10 hours a week × $22 an hour × 50 weeks, or $11,000 a year. We recommend building: it is the only option within budget with a positive net.',
    },
    prd: {
      overview: 'A web app for Pinecrest staff to lend and return items at both branches, and for members to check their own loans. Cards and a spreadsheet make desk work slow and due dates easy to forget.',
      serves: 'BO-01, BO-02, BO-03',
      personas: [
        { name: 'Maya, librarian', primary: 'Yes', context: 'Busy desk, shared computer', job: 'Serve a queue quickly', pain: 'Writes the same details twice', evidence: 'Observation' },
        { name: 'Luis, member', primary: '', context: 'Phone, visits twice a month', job: 'Avoid fines', pain: 'Loses the date slip', evidence: 'Interview' },
        { name: 'Dana, director', primary: '', context: 'Office, quarterly reporting', job: 'Decide what to buy', pain: 'Counts cards by hand', evidence: 'Interview' },
      ],
      metrics: [
        { kind: 'Main', metric: 'Share of loans overdue', baseline: '14%', target: '7%', by: '12 months after launch' },
        { kind: 'Supporting', metric: 'Median checkout time', baseline: '3 min', target: 'Under 1 minute', by: '3 months after launch' },
        { kind: 'Supporting', metric: 'Members who view loans online monthly', baseline: '0%', target: '30% of active members', by: '12 months after launch' },
        { kind: 'Guardrail', metric: 'Checkout errors needing correction', baseline: 'Today’s rate', target: 'No higher than today', by: 'Always' },
      ],
      nonGoals: [{ text: 'Online payment', why: 'Out of scope in the BRD' }, { text: 'Holds and reservations', why: 'Release 2 at the earliest' }, { text: 'A native mobile app', why: 'The web app works on phones' }],
      stories: [
        { role: 'librarian', action: 'to register a member once', benefit: 'I never retype their details', priority: 'Must', traces: 'SR-01', scenarios: [
          scenario('New member', 'a person with no member record', 'the librarian enters their name and email', 'a member record is created\nthe member can borrow at either branch'),
          scenario('Email already used', 'a member with the email luis@example.org', 'the librarian registers another person with that email', 'no member is created\nthe librarian is shown the existing member'),
        ] },
        { role: 'librarian', action: 'to lend a copy by scanning it', benefit: 'the queue keeps moving', priority: 'Must', traces: 'SR-01, RULE-01, RULE-02', scenarios: [
          scenario('Successful checkout', 'a member with 4 open loans and no blocking fine', 'the librarian scans an available copy', 'a loan is recorded with a due date 21 days from today\nthe copy shows as on loan'),
          scenario('Loan limit reached', 'a member with 5 open loans', 'the librarian scans an available copy', 'no loan is recorded\nthe librarian sees that the limit is 5'),
          scenario('Copy already on loan', 'a copy with an open loan', 'the librarian scans it for another member', 'no loan is recorded\nthe librarian is offered the return screen'),
        ] },
        { role: 'member', action: 'to see my loans and their due dates', benefit: 'I return books on time', priority: 'Should', traces: 'SR-03', scenarios: [
          scenario('Loans shown', 'a member with 2 open loans, one overdue', 'they sign in', 'both loans are listed with due dates\nthe overdue loan is listed first with its fine'),
          scenario('Another member’s loans', 'two members, each with loans', 'one signs in', 'only their own loans are shown'),
        ] },
        { role: 'member', action: 'a reminder before a loan is due', benefit: 'I am not fined', priority: 'Should', traces: 'BR-02', scenarios: [
          scenario('Reminder sent', 'a loan due in 3 days', 'the daily reminder job runs', 'the member receives one email naming the item and its due date'),
        ] },
        { role: 'director', action: 'the most borrowed titles each quarter', benefit: 'I can decide what to buy', priority: 'Should', traces: 'SR-02', scenarios: [
          scenario('Quarter report', 'loans recorded through a whole quarter', 'the director opens the quarterly report', 'titles are listed by number of loans, most first'),
        ] },
        { role: 'librarian', action: 'to return a copy by scanning it', benefit: 'it is back on the shelf at once', priority: 'Must', traces: 'BR-01, SR-01', scenarios: [
          scenario('On-time return', 'a copy on loan, not yet due', 'the librarian scans it at return', 'the loan is closed\nthe copy shows as available'),
          scenario('Late return', 'a copy 4 days overdue', 'the librarian scans it at return', 'the loan is closed\na fine is recorded for 4 days'),
        ] },
      ],
      functional: [
        { text: 'The system shall register a member with name and email', priority: 'Must', traces: 'SR-01', story: 'US-01' },
        { text: 'When a copy is scanned for a member, the system shall record a loan due in 21 days', priority: 'Must', traces: 'BR-01, RULE-02', story: 'US-02' },
        { text: 'If a member has 5 open loans, the system shall refuse another', priority: 'Must', traces: 'RULE-01', story: 'US-02' },
        { text: 'The system shall show members their open loans with due dates', priority: 'Should', traces: 'SR-03', story: 'US-03' },
        { text: 'When a loan is 3 days from due, the system shall email the member', priority: 'Should', traces: 'BR-02', story: 'US-04' },
        { text: 'The system shall list the most borrowed titles per quarter', priority: 'Should', traces: 'SR-02', story: 'US-05' },
        { text: 'The system shall let members renew online', priority: 'Won’t', traces: 'BO-01', story: '' },
        { text: 'When a loaned copy is scanned at return, the system shall close the loan', priority: 'Must', traces: 'BR-01, SR-01', story: 'US-06' },
        { text: 'When a copy is returned late, the system shall record a fine', priority: 'Must', traces: 'BR-01', story: 'US-06' },
      ],
      nfr: [
        { characteristic: 'Functional suitability', text: 'Due dates are correct across month and year ends', test: 'Date boundary tests' },
        { characteristic: 'Performance efficiency', text: 'A scan responds within 2 seconds with 50,000 loans', test: 'Load test' },
        { characteristic: 'Compatibility', text: 'Works with the desk’s USB barcode scanner', test: 'Test on desk hardware' },
        { characteristic: 'Interaction capability (usability, accessibility)', text: 'A new librarian completes a checkout after 10 minutes of training; member pages meet WCAG 2.2 AA', test: 'Observed trial, accessibility audit' },
        { characteristic: 'Reliability', text: '99% available during opening hours', test: 'Monitoring' },
        { characteristic: 'Security (and privacy)', text: 'Members see only their own loans', test: 'Two-account test' },
        { characteristic: 'Maintainability', text: 'A second volunteer can deploy from the written steps', test: 'Dry run' },
        { characteristic: 'Flexibility', text: 'A third branch needs no code change', test: 'Add a test branch' },
        { characteristic: 'Safety', text: 'Not applicable: no risk of physical harm', test: 'Review' },
      ],
      flows: [
        { name: 'Member checks loans', steps: 'Open site → sign in → see items with due dates → overdue items listed first with any fine.', failure: 'A failed sign-in offers a reset link. With no loans, the page says so and shows opening hours.' },
        { name: 'Librarian lends a copy', steps: 'Scan member card → scan copy → see due date → hand over.', failure: 'At the limit, the screen says the limit is 5 and records nothing. An unknown barcode asks for the copy to be checked at the desk.' },
      ],
      releases: [
        { name: 'Pilot, main branch', contents: 'FR-01 to FR-03, FR-08, FR-09', date: 'April 2027', ready: 'One week with no lost loans' },
        { name: 'Release 1, both branches', contents: 'FR-04 to FR-06', date: 'June 2027', ready: 'All Must criteria pass and TR-02 is done' },
      ],
      questions: [
        { text: 'What fine amount blocks borrowing?', owner: 'Director', by: 'February 12, 2027', answer: '' },
        { text: 'May staff override the 5-item limit?', owner: 'Director', by: 'February 12, 2027', answer: '' },
      ],
    },
    models: {
      sequences: [{ name: 'Lend a copy', story: 'US-02', text: `sequenceDiagram
  actor Librarian
  participant System
  Librarian->>System: scan the member card
  System-->>Librarian: the member and their open loans
  Librarian->>System: scan the copy
  alt member has 5 open loans
    System-->>Librarian: the limit is 5, no loan recorded
  else copy already on loan
    System-->>Librarian: offer the return screen
  else
    System->>System: record the loan, due in 21 days
    System-->>Librarian: the due date
  end` }],
      states: [{ name: 'A copy’s life', entity: 'Copy', text: `stateDiagram-v2
  state "On loan" as OnLoan
  [*] --> Available
  Available --> OnLoan : lent
  OnLoan --> Available : returned
  OnLoan --> Overdue : due date passes
  Overdue --> Available : returned, fine recorded
  Overdue --> Lost : 60 days overdue
  Lost --> [*]` }],
    },
    approvals: [{ name: 'Library director', role: 'Approver', decision: 'Pending', date: '' }],
  })
}
