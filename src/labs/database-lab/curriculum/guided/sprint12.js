// Sprint 12: business rules (design document 1.3): a rule is always true or false; its type;
// and where it is enforced (a key, a constraint, a trigger, the application, or a manual check).
const RULE = [{ id: 'rule', label: 'A rule' }, { id: 'not', label: 'Not a rule' }]
const TYPES = ['Mandatory one-to-many', 'Optional one-to-many', 'Many-to-many', 'One-to-one', 'Uniqueness', 'Validation', 'Business process', 'Security']
const WHERE = ['Primary key', 'Foreign key', 'NOT NULL', 'UNIQUE constraint', 'CHECK constraint', 'Trigger', 'Application', 'Report or manual check']
const pickOf = (list, question) => (id, scene, want, why, wrongs = {}) => ({
  id, type: 'choose', case: scene, question,
  options: list.map(x => (x === want ? { text: x, correct: true, why } : { text: x, why: wrongs[x] || DEFAULT_WRONG[x] || `Not ${x}.` })),
})
const DEFAULT_WRONG = {
  'Mandatory one-to-many': 'That would mean each one must have a parent, and a parent can have many.',
  'Optional one-to-many': 'That would mean the link may be missing.',
  'Many-to-many': 'That needs many on both sides.',
  'One-to-one': 'That would allow at most one on each side.',
  Uniqueness: 'That is about no two rows sharing a value.',
  Validation: 'That is about the allowed values of one column.',
  'Business process': 'That is about the order things happen in, or a limit across rows.',
  Security: 'That is about who may see or do what.',
  'Primary key': 'A primary key identifies a row; it doesn’t enforce this.',
  'Foreign key': 'A foreign key makes a reference point at a row that exists; this isn’t a reference.',
  'NOT NULL': 'NOT NULL only refuses an empty value.',
  'UNIQUE constraint': 'UNIQUE refuses a repeated value; this isn’t about repeats.',
  'CHECK constraint': 'A CHECK looks at one row’s own values; this needs more than that.',
  Trigger: 'A trigger can do it, but a simpler declaration does it more clearly.',
  Application: 'The database can enforce this itself, so it should: every app and script then obeys it.',
  'Report or manual check': 'The database can enforce this; leaving it to a person means it will be missed.',
}
const typeQ = pickOf(TYPES, 'What type of rule is it?')
const whereQ = pickOf(WHERE, 'Where should it be enforced?')

export default {
  id: 'sprint-12',
  number: 12,
  company: 'Fernwood Tool Library',
  title: 'Rules the Data Obeys',
  subtitle: 'Business rules, their type, and where each is enforced',
  accent: '#d97706',
  skills: ['rules', 'integrity'],
  headline: 'Every rule is enforced somewhere: as close to the data as it can be',
  intro: 'A business rule is a statement about the data that must always be true: “every loan is for exactly one tool”. Section 1.3 lists each rule with its type and where it is enforced. A rule the database itself enforces can’t be broken by any app, script or tired volunteer; a rule left to the application or a manual check can, so those are written down so somebody owns them.',
  seedSql: '',
  stages: [
    {
      id: 'request', label: 'House rules', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'A member can have at most three tools out at once. Every loan is for one tool and one member. Loans are for 7 days, or 14 for big tools.',
        'A tool in repair can’t be lent. Every tool has a tag number, and no two tags are the same.',
        'Members usually return tools on time. Only I can delete a member. We’d like people to be nice to the volunteers.',
      ],
    },
    {
      id: 'isrule', label: 'Rule or not?', kind: 'practice', need: 4,
      teach: [
        'A rule can be checked against the data and is always true or false: “no two tools share a tag”. “Usually”, “should try to” and “be nice” are not rules: there is nothing for the database to refuse.',
        'Ask: if this were broken, which row would be wrong?',
      ],
      prompt: 'Sort each statement.',
      rounds: [
        { id: 'r1', type: 'sort', case: 'Fernwood.', question: 'Rule or not?', categories: RULE, items: [
          { id: 'a', text: 'A member can have at most three tools out at once.', correct: 'rule', why: 'A fourth open loan would be the wrong row.' },
          { id: 'b', text: 'Members usually return tools on time.', correct: 'not', why: '“Usually” can’t be broken by any one row. (A due date is the rule; lateness is a fact to report.)' },
          { id: 'c', text: 'No two tools share a tag number.', correct: 'rule', why: 'A duplicate tag would be the wrong row.' },
          { id: 'd', text: 'Be nice to the volunteers.', correct: 'not', why: 'Behaviour, not data.' },
        ] },
        { id: 'r2', type: 'sort', case: 'A gym.', question: 'Rule or not?', categories: RULE, items: [
          { id: 'a', text: 'A visit can only be recorded for a member with a course pass.', correct: 'rule', why: 'A visit without a pass would be wrong.' },
          { id: 'b', text: 'Most members come on weekends.', correct: 'not', why: 'A pattern to report, not a rule.' },
          { id: 'c', text: 'Each member’s email is unique.', correct: 'rule', why: 'A duplicate would be wrong.' },
          { id: 'd', text: 'Staff should try to learn members’ names.', correct: 'not', why: 'A wish: nothing to refuse.' },
        ] },
        { id: 'r3', type: 'sort', case: 'A bakery.', question: 'Rule or not?', categories: RULE, items: [
          { id: 'a', text: 'An order line’s quantity is at least 1.', correct: 'rule', why: 'A zero or negative quantity is a wrong row.' },
          { id: 'b', text: 'Cafés like the rye bread best.', correct: 'not', why: 'An opinion, or at most a report.' },
          { id: 'c', text: 'Every order belongs to exactly one café.', correct: 'rule', why: 'An order with no café, or two, is wrong.' },
          { id: 'd', text: 'We try to deliver before 7 a.m.', correct: 'not', why: '“Try” isn’t enforceable; “delivery_time is before 07:00” would be, if it were always true.' },
        ] },
        { id: 'r4', type: 'sort', case: 'A theatre.', question: 'Rule or not?', categories: RULE, items: [
          { id: 'a', text: 'A seat is booked at most once per show.', correct: 'rule', why: 'Two bookings of B4 for one show is the wrong row.' },
          { id: 'b', text: 'Matinees are less popular.', correct: 'not', why: 'A pattern to report, not a rule.' },
          { id: 'c', text: 'A show’s ticket price is not negative.', correct: 'rule', why: 'A negative price is wrong.' },
          { id: 'd', text: 'Audiences should switch off their phones.', correct: 'not', why: 'Behaviour, not data.' },
        ] },
        { id: 'r5', type: 'sort', case: 'A food bank.', question: 'Rule or not?', categories: RULE, items: [
          { id: 'a', text: 'Household size is between 1 and 20.', correct: 'rule', why: '0 or 400 would be wrong.' },
          { id: 'b', text: 'Demand rises in winter.', correct: 'not', why: 'A trend to report.' },
          { id: 'c', text: 'Every visit is for a registered household.', correct: 'rule', why: 'A visit for a household that doesn’t exist is wrong.' },
          { id: 'd', text: 'Volunteers should be welcoming.', correct: 'not', why: 'A value, not data.' },
        ] },
      ],
    },
    {
      id: 'types', label: 'Type of rule', kind: 'practice', need: 5,
      teach: [
        'Schema Studio’s rule types: Mandatory one-to-many (each child must have one parent: every loan has a member). Optional one-to-many (the parent may be missing: a tool may have no current repair). Many-to-many (an order has many products, a product is in many orders). One-to-one (a member has at most one locker, a locker at most one member).',
        'Uniqueness (no two rows share a value). Validation (one column’s allowed values or range). Business process (a limit or order across rows or over time: at most 3 open loans; a tool in repair can’t be lent). Security (who may see or do what).',
      ],
      prompt: 'Pick the type.',
      rounds: [
        typeQ('t1', 'Every loan is for exactly one member; a member can have many loans.', 'Mandatory one-to-many', 'Each loan must have a member (mandatory), a member many loans.'),
        typeQ('t2', 'A tool may have a home shelf, and a shelf holds many tools; a new tool may not have one yet.', 'Optional one-to-many', 'The link may be missing.'),
        typeQ('t3', 'No two tools share a tag number.', 'Uniqueness', 'No repeats: uniqueness.'),
        typeQ('t4', 'A loan’s length is 7 or 14 days.', 'Validation', 'Allowed values of one column.'),
        typeQ('t5', 'A member can have at most three tools out at once.', 'Business process', 'A limit across several rows (the member’s open loans).', { Validation: 'No one column says this: you have to count rows.' }),
        typeQ('t6', 'Only the coordinator can delete a member.', 'Security', 'Who may do what.'),
        typeQ('t7', 'A café order contains many products; each product appears in many orders.', 'Many-to-many', 'Many on both sides: it will need a junction table (order lines).'),
        typeQ('t8', 'Each gym member has at most one locker, and each locker at most one member.', 'One-to-one', 'At most one on each side.'),
        typeQ('t9', 'A tool in repair can’t be lent.', 'Business process', 'Depends on the tool’s state when the loan is made: a rule across rows and time.', { Validation: 'It isn’t about the loan’s own values.' }),
        typeQ('t10', 'A household’s size is between 1 and 20.', 'Validation', 'A range on one column.'),
        typeQ('t11', 'Desk volunteers can’t read members’ addresses.', 'Security', 'Who may see what.'),
        typeQ('t12', 'Each show belongs to one production; a production has many shows.', 'Mandatory one-to-many', 'Every show must have its production.'),
      ],
    },
    {
      id: 'where', label: 'Enforced where', kind: 'practice', need: 5,
      teach: [
        'Enforce each rule as close to the data as it can go. A reference to a row that must exist: Foreign key (with NOT NULL when mandatory). A value that must be present: NOT NULL. No repeats: UNIQUE constraint. A range or list of values in one row: CHECK constraint.',
        'A rule that needs other rows or the state of another table (a count, “not in repair”): a Trigger, or the Application when it needs things the database can’t see (an email, a person’s judgement). If nothing can enforce it automatically: Report or manual check, named so someone owns it.',
      ],
      prompt: 'Pick where each rule is enforced.',
      rounds: [
        whereQ('w1', 'Every loan is for one existing tool.', 'Foreign key', 'loan.tool_id REFERENCES tool, with NOT NULL so it can’t be left out.'),
        whereQ('w2', 'No two tools share a tag number.', 'UNIQUE constraint', 'UNIQUE on tool.tag_number.'),
        whereQ('w3', 'A loan’s length is 7 or 14 days.', 'CHECK constraint', 'CHECK (loan_days IN (7, 14)) looks only at the row itself.'),
        whereQ('w4', 'A member can have at most three tools out at once.', 'Trigger', 'Counting the member’s open loans means reading other rows: a CHECK can’t, a trigger before INSERT can.', { 'CHECK constraint': 'A CHECK sees only the new row, not the member’s other loans.' }),
        whereQ('w5', 'Every member has a name.', 'NOT NULL', 'name NOT NULL.', { 'CHECK constraint': 'CHECK (name IS NOT NULL) would work, but NOT NULL says it directly.' }),
        whereQ('w6', 'A tool in repair can’t be lent.', 'Trigger', 'The loan row doesn’t hold the tool’s status: a trigger reads the tool’s row before allowing the insert.', { 'CHECK constraint': 'The status is in the tool’s row, not the loan’s.', Application: 'The database can do it with a trigger, which also stops a script that skips the app.' }),
        whereQ('w7', 'A member gets a reminder email the day before a tool is due.', 'Application', 'Sending email is outside the database; the app (or a scheduled job) reads due dates and sends.', { Trigger: 'A database shouldn’t send email; the app does that from the data.', 'Report or manual check': 'A person could, but the app can send it every time without anyone remembering.' }),
        whereQ('w8', 'Each tool is identified by its own number that never changes.', 'Primary key', 'tool_id as the primary key.', { 'UNIQUE constraint': 'UNIQUE stops repeats, but the primary key is what identifies the row and what foreign keys point at.', 'NOT NULL': 'Needed, but a primary key already implies it and also stops repeats.' }),
        whereQ('w9', 'Tools are checked for safety once a year by a qualified person.', 'Report or manual check', 'A person does the check; the database can record the date and a report can list the overdue ones.', { Application: 'No app can inspect a saw; a report lists what is due.', Trigger: 'A trigger can’t inspect a saw.', 'CHECK constraint': 'A CHECK can’t inspect a saw either.' }),
        whereQ('w10', 'An order line’s quantity is at least 1.', 'CHECK constraint', 'CHECK (quantity >= 1).'),
        whereQ('w11', 'Each household’s phone number, when given, is unique.', 'UNIQUE constraint', 'UNIQUE allows several NULLs but no repeated number.'),
        whereQ('w12', 'Every visit is for a registered household.', 'Foreign key', 'visit.household_id REFERENCES household, NOT NULL.'),
      ],
    },
    {
      id: 'sql', label: 'Write it down', kind: 'practice', need: 4,
      teach: [
        'Once you know where a rule goes, the SQL is short. Pick the declaration that enforces the rule exactly: not more, not less.',
      ],
      prompt: 'Pick the SQL that enforces the rule.',
      rounds: [
        sq('q1', 'A loan’s length is 7 or 14 days.', 'loan_days INTEGER NOT NULL CHECK (loan_days IN (7, 14))', [
          ['loan_days INTEGER CHECK (loan_days > 0)', 'Allows 3, or 365.'],
          ['loan_days INTEGER UNIQUE', 'Would allow only one 7-day loan in the whole library.'],
          ['loan_days TEXT', 'Allows anything at all.'],
        ]),
        sq('q2', 'No two tools share a tag number, and every tool has one.', 'tag_number TEXT NOT NULL UNIQUE', [
          ['tag_number TEXT UNIQUE', 'Allows a tool without a tag.'],
          ['tag_number TEXT NOT NULL', 'Allows two tools with the same tag.'],
          ['tag_number TEXT PRIMARY KEY CHECK (tag_number > 0)', 'A text compared with 0, and makes the tag the key, which may change if a tag is replaced.'],
        ]),
        sq('q3', 'Every loan is for one member who exists.', 'member_id INTEGER NOT NULL REFERENCES member(member_id)', [
          ['member_id INTEGER REFERENCES member(member_id)', 'Allows a loan with no member.'],
          ['member_id INTEGER NOT NULL', 'Allows member 9999 who doesn’t exist.'],
          ['member_id INTEGER UNIQUE REFERENCES member(member_id)', 'One loan per member, ever.'],
        ]),
        sq('q4', 'An order line’s quantity is at least 1.', 'quantity INTEGER NOT NULL CHECK (quantity >= 1)', [
          ['quantity INTEGER CHECK (quantity > -1)', 'Still allows 0.'],
          ['quantity INTEGER NOT NULL', 'Still allows -5.'],
          ['quantity INTEGER DEFAULT 1', 'A default isn’t a rule: 0 can still be saved.'],
        ]),
        sq('q5', 'A seat is booked at most once per show.', 'UNIQUE (show_id, seat_id)', [
          ['seat_id INTEGER UNIQUE', 'A seat could then be booked only once, for one show, forever.'],
          ['show_id INTEGER UNIQUE', 'Only one booking per show.'],
          ['CHECK (seat_id <> show_id)', 'Compares unrelated numbers.'],
        ]),
        sq('q6', 'A household’s size is between 1 and 20.', 'size INTEGER NOT NULL CHECK (size BETWEEN 1 AND 20)', [
          ['size INTEGER CHECK (size < 20)', 'Allows 0 and negatives, and refuses 20.'],
          ['size INTEGER CHECK (size BETWEEN 0 AND 20)', 'Still allows 0.'],
          ['size TEXT CHECK (size IN (\'small\', \'large\'))', 'A different rule.'],
        ]),
      ],
    },
    {
      id: 'wrap', label: 'Your rules', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'Six rules the database enforces itself, one trigger for the three-tool limit and one for tools in repair, the reminder email in the app, and the yearly safety check as a report I run. Nothing left to memory.',
      ],
      closing: 'In Schema Studio’s 1.3 rules table, pick the type and the place from the lists (or Other…), and paste rows from your notes if you wrote them elsewhere. Next sprint: the questions the finished database must answer.',
    },
  ],
}

function sq(id, rule, right, wrongs) {
  return { id, type: 'choose', case: `Rule: ${rule}`, question: 'Which declaration enforces it exactly?', options: [
    { text: right, correct: true, why: 'Enforces the rule, and only the rule.' },
    ...wrongs.map(([text, why]) => ({ text, why })),
  ] }
}
