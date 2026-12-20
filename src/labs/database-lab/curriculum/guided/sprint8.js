// Sprint 8: before any table, who the database is for and what it must achieve (design document
// sections 0.2 stakeholders and 1.1 goals and objectives). Practised on many small cases.
export default {
  id: 'sprint-8',
  number: 8,
  company: 'Fernwood Tool Library',
  title: 'Who Is It For?',
  subtitle: 'Stakeholders, power and interest, goals and objectives',
  accent: '#7c3aed',
  skills: ['stakeholders'],
  headline: 'Before any table: who the database serves, and what it must achieve',
  intro: 'Sprints 8 to 17 walk through a full design document, the kind Schema Studio builds, one section at a time. Your client is the Fernwood Tool Library, a volunteer-run library that lends drills, ladders and saws instead of books. Each section is practised on many small cases from other businesses until you get them right several times in a row.',
  seedSql: '',
  stages: [
    {
      id: 'request', label: 'The client', kind: 'message',
      from: 'Priya Nair, coordinator, Fernwood Tool Library',
      paragraphs: [
        'We lend about 400 tools to 600 members. Everything is on a clipboard at the front desk and a spreadsheet I update on Sundays.',
        'Volunteers run the desk on Saturdays. They check tools out and back in, and they never know if a tool is out or just missing.',
        'Our two repair volunteers fix broken tools. Right now they find out a tool is broken when a member complains.',
        'The town council gives us our grant. Every year they ask how many people we served, and I spend a weekend counting clipboard pages.',
        'Members want to know if a tool is in before they walk over. Neighbours sometimes complain about members using loud tools early on Sundays.',
      ],
      closing: 'Before writing a single requirement, a designer lists everyone who has a stake in the database. Miss one and their needs show up after the tables are built, when they cost the most to add.',
    },
    {
      id: 'kinds', label: 'Kinds of stakeholder', kind: 'practice', need: 4,
      teach: [
        'A stakeholder is anyone who uses the database, pays for it or decides about it, or is affected by what it records.',
        'Primary stakeholders use it directly: they put data in or read it. Secondary stakeholders never touch it but are affected by its output. Key stakeholders fund it, own it or can stop it, whether or not they ever open it.',
        'Someone who is merely nearby is not a stakeholder. Neither is a piece of software or a building: stakeholders are people or groups.',
      ],
      prompt: 'Sort the people in each case.',
      closing: 'In Schema Studio this is the Type column of 0.2. The same person can be key and primary, like an owner who also works the till: put down the role that matters most for the design, and note the other.',
      rounds: [
        { id: 'fern', type: 'sort', case: 'Fernwood Tool Library.', question: 'What kind of stakeholder is each?', categories: KINDS(), items: [
          { id: 'a', text: 'Saturday desk volunteers', correct: 'primary', why: 'They check tools in and out: they use it every week.' },
          { id: 'b', text: 'The town council', correct: 'key', why: 'They fund the library and want the yearly numbers; they will never open the database.' },
          { id: 'c', text: 'Repair volunteers', correct: 'primary', why: 'They will read which tools are broken and mark them fixed.' },
          { id: 'd', text: 'Neighbours who dislike Sunday noise', correct: 'none', why: 'Nothing the database records affects them. A complaint about noise is a rule for members, not data.' },
        ] },
        { id: 'gym', type: 'sort', case: 'A climbing gym wants a database of memberships and the safety course each member passed.', question: 'What kind of stakeholder is each?', categories: KINDS(), items: [
          { id: 'a', text: 'Front-desk staff who scan membership cards', correct: 'primary', why: 'They read and update memberships at every visit.' },
          { id: 'b', text: 'The gym’s insurer, who requires proof of safety training', correct: 'key', why: 'The insurer can stop the gym opening if training records are missing: high power, never a user.' },
          { id: 'c', text: 'Members', correct: 'secondary', why: 'They don’t use the database, but whether they may climb depends on what it records.' },
          { id: 'd', text: 'The company that sells the climbing holds', correct: 'none', why: 'A supplier of equipment; nothing here is about them.' },
        ] },
        { id: 'bakery', type: 'sort', case: 'A bakery wants to track wholesale orders from cafés.', question: 'What kind of stakeholder is each?', categories: KINDS(), items: [
          { id: 'a', text: 'The owner, who pays for the system and sets prices', correct: 'key', why: 'Owns and funds it, and decides what it must do.' },
          { id: 'b', text: 'The baker who reads tomorrow’s order list at 4 a.m.', correct: 'primary', why: 'Reads it directly every day.' },
          { id: 'c', text: 'Café owners whose orders are recorded', correct: 'secondary', why: 'They don’t log in, but a wrong order record means a wrong delivery to them.' },
          { id: 'd', text: 'Walk-in customers buying a single loaf', correct: 'none', why: 'Walk-in sales aren’t in this database at all.' },
        ] },
        { id: 'school', type: 'sort', case: 'A school wants a database of which students take which bus.', question: 'What kind of stakeholder is each?', categories: KINDS(), items: [
          { id: 'a', text: 'The office secretary who assigns buses', correct: 'primary', why: 'Enters and changes the assignments.' },
          { id: 'b', text: 'Parents', correct: 'secondary', why: 'They are told their child’s bus from it, but never use it.' },
          { id: 'c', text: 'The head teacher, who must approve any new system', correct: 'key', why: 'Can approve or stop it.' },
          { id: 'd', text: 'Bus drivers who print a list of their riders each morning', correct: 'primary', why: 'They read from it directly, even if only on paper.' },
        ] },
        { id: 'vet', type: 'sort', case: 'A dog-walking business wants to record walks, dogs and owners.', question: 'What kind of stakeholder is each?', categories: KINDS(), items: [
          { id: 'a', text: 'Walkers who log each walk on their phone', correct: 'primary', why: 'They enter every walk.' },
          { id: 'b', text: 'Dog owners who get a monthly invoice built from the walks', correct: 'secondary', why: 'They only see output; a wrong walk record means a wrong bill.' },
          { id: 'c', text: 'The dogs', correct: 'none', why: 'Recorded, but not people with a stake: their owners speak for them.' },
          { id: 'd', text: 'The business’s accountant, who signs off the yearly accounts from it', correct: 'key', why: 'Their sign-off depends on it and they can refuse it: power over whether the records are fit for use.' },
        ] },
        { id: 'theatre', type: 'sort', case: 'A community theatre wants to sell numbered seats online.', question: 'What kind of stakeholder is each?', categories: KINDS(), items: [
          { id: 'a', text: 'Ticket buyers choosing seats on the website', correct: 'primary', why: 'They create bookings themselves through the site, so they use the data directly.' },
          { id: 'b', text: 'The fire officer who sets the maximum audience', correct: 'key', why: 'Their limit is a rule the database must enforce, and they can close the show.' },
          { id: 'c', text: 'Actors', correct: 'none', why: 'Nothing about seat sales is about them.' },
          { id: 'd', text: 'Ushers who check tickets at the door', correct: 'primary', why: 'They read bookings at every show.' },
        ] },
        { id: 'clinic', type: 'sort', case: 'A small dental practice wants to keep appointment records.', question: 'What kind of stakeholder is each?', categories: KINDS(), items: [
          { id: 'a', text: 'Patients', correct: 'secondary', why: 'They don’t use it, but their appointments and privacy depend on it.' },
          { id: 'b', text: 'The regulator who audits patient records', correct: 'key', why: 'Can fine or close the practice over how the records are kept.' },
          { id: 'c', text: 'The receptionist who books appointments', correct: 'primary', why: 'Books, moves and cancels them all day.' },
          { id: 'd', text: 'The window cleaner', correct: 'none', why: 'Works on the building; not affected by the records.' },
        ] },
        { id: 'farm', type: 'sort', case: 'A farm shop wants to track the vegetable boxes customers subscribe to.', question: 'What kind of stakeholder is each?', categories: KINDS(), items: [
          { id: 'a', text: 'The packer who reads the week’s box list', correct: 'primary', why: 'Reads it every packing day.' },
          { id: 'b', text: 'Subscribers who get a box', correct: 'secondary', why: 'They receive what the list says, without using it.' },
          { id: 'c', text: 'The farmer who owns the shop and paid for the system', correct: 'key', why: 'Owns and funds it.' },
          { id: 'd', text: 'Tourists who drive past', correct: 'none', why: 'Not in the data, not affected by it.' },
        ] },
      ],
    },
    {
      id: 'grid', label: 'Power and interest', kind: 'practice', need: 4,
      teach: [
        'Schema Studio’s 0.2 asks for each stakeholder’s power (can they change or stop the project?) and interest (how much do they care what it does?), each High or Low.',
        'The two together say how to treat them. High power, high interest: manage closely, involve them in decisions. High power, low interest: keep satisfied, don’t bury them in detail. Low power, high interest: keep informed. Low power, low interest: monitor.',
      ],
      prompt: 'For each person, pick how to treat them.',
      rounds: [
        grid('council', 'The Fernwood town council funds the library but only reads the yearly report.', 'H', 'L', 'Their grant decides whether the library exists, but they care about one number a year. Keep them satisfied: make sure that report is easy.'),
        grid('priya', 'Priya, the coordinator, set up the project and will use it every week.', 'H', 'H', 'She decides what gets built and lives with it: involve her in every decision.'),
        grid('desk', 'Saturday desk volunteers will use it every week but have no say in whether it is built.', 'L', 'H', 'They care a lot and can’t decide; keep them informed, and test the check-out screen with them.'),
        grid('nbr', 'A neighbour who once borrowed a ladder.', 'L', 'L', 'Little power, little interest: just watch for changes.'),
        grid('insurer', 'The gym’s insurer can refuse cover if safety records are missing, but doesn’t care how the gym runs otherwise.', 'H', 'L', 'High power, narrow interest: keep them satisfied by showing the training records meet their rules.'),
        grid('baker', 'The baker reads the order list every morning; the owner decides what gets built.', 'L', 'H', 'Cares deeply, decides nothing: keep informed.'),
        grid('owner', 'The bakery owner pays for the system and checks every order report.', 'H', 'H', 'Pays and cares: manage closely.'),
        grid('regulator', 'The dental regulator audits records once a year and can close the practice.', 'H', 'L', 'Enormous power, attention once a year: keep satisfied by meeting their rules exactly.'),
        grid('parents', 'Parents want the right bus for their child, but the school decides.', 'L', 'H', 'High interest, no decision: keep informed.'),
        grid('supplier', 'The company that supplies the gym’s chalk.', 'L', 'L', 'No power over the database and no interest in it: monitor, if they are listed at all.'),
      ],
    },
    {
      id: 'goals', label: 'Goal or objective?', kind: 'practice', need: 4,
      teach: [
        'Section 1.1 holds the purpose, then goals and objectives. A goal is a broad outcome the business wants (“members can find a tool that is in”). An objective is a measurable target that shows a goal is met (“a member can see if a tool is in, from home, in under 30 seconds”).',
        'A requirement is narrower again: one thing the database must store or allow (“each tool has a status: in, out, or in repair”). Requirements come in the next sprint. Here, keep goals and objectives apart.',
        'A useful test for an objective: could you check it with a stopwatch, a count or a yes/no on a set date? If not, it is a goal.',
      ],
      prompt: 'Sort each statement.',
      rounds: [
        { id: 'f1', type: 'sort', case: 'Fernwood Tool Library.', question: 'Goal, objective or requirement?', categories: GOR(), items: [
          { id: 'a', text: 'Members can find out whether a tool is in without coming to the library.', correct: 'goal', why: 'An outcome, but no measure: how fast? from where?' },
          { id: 'b', text: 'The yearly report for the council takes under one hour to produce, starting in 2027.', correct: 'objective', why: 'Measurable (one hour) with a date.' },
          { id: 'c', text: 'Each loan records the member, the tool, the date out and the date due back.', correct: 'requirement', why: 'One specific thing the database must store.' },
        ] },
        { id: 'f2', type: 'sort', case: 'Fernwood Tool Library.', question: 'Goal, objective or requirement?', categories: GOR(), items: [
          { id: 'a', text: 'Broken tools get fixed sooner.', correct: 'goal', why: 'An outcome without a number.' },
          { id: 'b', text: 'Every tool reported broken is seen by a repair volunteer within 7 days.', correct: 'objective', why: 'A number (7 days) you can check from the records.' },
          { id: 'c', text: 'A tool can be marked “in repair” with the date and a note of the fault.', correct: 'requirement', why: 'Something the database must allow.' },
        ] },
        { id: 'g1', type: 'sort', case: 'A climbing gym.', question: 'Goal, objective or requirement?', categories: GOR(), items: [
          { id: 'a', text: 'Only trained members climb.', correct: 'goal', why: 'An outcome; no measure or date.' },
          { id: 'b', text: 'The desk can confirm a member’s training in under 5 seconds at check-in.', correct: 'objective', why: 'A stopwatch can check it.' },
          { id: 'c', text: 'Each member records the date they passed the safety course.', correct: 'requirement', why: 'A fact the database stores.' },
        ] },
        { id: 'b1', type: 'sort', case: 'A bakery.', question: 'Goal, objective or requirement?', categories: GOR(), items: [
          { id: 'a', text: 'Fewer wrong deliveries to cafés.', correct: 'goal', why: 'A direction, not a target.' },
          { id: 'b', text: 'Wrong deliveries fall below 1 in 200 by June.', correct: 'objective', why: 'A rate and a date.' },
          { id: 'c', text: 'Each order line has a product and a quantity greater than zero.', correct: 'requirement', why: 'A rule the data must obey.' },
        ] },
        { id: 't1', type: 'sort', case: 'A community theatre.', question: 'Goal, objective or requirement?', categories: GOR(), items: [
          { id: 'a', text: 'No seat is ever sold twice for the same show.', correct: 'requirement', why: 'A rule the database enforces (a uniqueness rule on show and seat).' },
          { id: 'b', text: 'Ticket buying is easy.', correct: 'goal', why: '“Easy” can’t be measured as written.' },
          { id: 'c', text: '90% of buyers complete a booking in under 3 minutes in the first season.', correct: 'objective', why: 'A share, a time and a date.' },
        ] },
        { id: 'w1', type: 'sort', case: 'A dog-walking business.', question: 'Goal, objective or requirement?', categories: GOR(), items: [
          { id: 'a', text: 'Owners trust their invoices.', correct: 'goal', why: 'An outcome without a measure.' },
          { id: 'b', text: 'Invoice disputes drop from 6 a month to 1 within a year.', correct: 'objective', why: 'Numbers and a deadline.' },
          { id: 'c', text: 'Each walk records the walker, the dog, the start time and the minutes walked.', correct: 'requirement', why: 'Facts the database stores.' },
        ] },
        { id: 'pick1', type: 'choose', case: 'Fernwood’s goal: “Members can find out whether a tool is in without coming to the library.”', question: 'Which is the best objective for it?', options: [
          { text: 'By March, a member can see from home whether a named tool is in, and it is right 99% of the time.', correct: true, why: 'Measurable (99%), dated (March), and says what “find out” means.' },
          { text: 'Members are happier with the library.', why: 'A different, vaguer goal: nothing to measure.' },
          { text: 'The website looks modern.', why: 'Neither measurable nor about finding a tool.' },
          { text: 'Each tool has a status column.', why: 'A requirement that helps, not a target that proves the goal is met.' },
        ] },
        { id: 'pick2', type: 'choose', case: 'A food bank’s goal: “Nobody leaves without the food their household needs.”', question: 'Which is the best objective for it?', options: [
          { text: 'From April, every visit records household size, and no visit hands out fewer than the standard parcels for that size.', correct: true, why: 'Checkable from the records on any day after April.' },
          { text: 'Volunteers are kind to visitors.', why: 'Important, but not measurable from data and not this goal.' },
          { text: 'The database is fast.', why: 'No measure, and not about the goal.' },
          { text: 'There is a table for households.', why: 'A design choice, not an objective.' },
        ] },
        { id: 'pick3', type: 'choose', case: 'A bike repair co-op’s goal: “Bikes are returned to owners on the promised day.”', question: 'Which is the best objective for it?', options: [
          { text: 'At least 95% of repairs are ready on their promised date, measured each month from the repair records.', correct: true, why: 'A rate, a period, and where the measure comes from.' },
          { text: 'Mechanics work faster.', why: 'No number, and speed isn’t the same as keeping a promise.' },
          { text: 'Each repair has a promised_date column.', why: 'A requirement the objective will need, not the objective.' },
          { text: 'Owners like the co-op.', why: 'A different, unmeasurable outcome.' },
        ] },
        { id: 'pick4', type: 'choose', case: 'Fernwood’s goal: “The council report is no longer a weekend’s work.”', question: 'Which is the best objective for it?', options: [
          { text: 'From 2027 the yearly report (members served, loans, tools lent) is produced in under one hour from the database.', correct: true, why: 'Names what the report holds, a time limit and a start date.' },
          { text: 'Priya spends less time on reports.', why: 'Closer, but how much less? By when?' },
          { text: 'The council gives more money.', why: 'An outcome the library hopes for, not one the database can deliver.' },
          { text: 'Store the number of members.', why: 'A requirement; and storing a count is usually wrong: count the rows instead.' },
        ] },
      ],
    },
    {
      id: 'wrap', label: 'Your 0.2 and 1.1', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'So the council is key but barely interested, the desk volunteers and repair volunteers are primary, members are secondary until they can check tools from home, and the neighbours aren’t on the list at all. That matches how it feels.',
        'And my wish list turned into one goal per problem, each with a number I can actually check next year. Good: I can show the council those.',
      ],
      closing: 'In your own project, fill Schema Studio’s 0.2 and 1.1 the same way: every stakeholder with a type, power and interest, then a goal per problem and at least one measurable objective per goal. Next sprint: turning those goals into requirements a tester can check.',
    },
  ],
}

function KINDS() {
  return [{ id: 'primary', label: 'Primary' }, { id: 'secondary', label: 'Secondary' }, { id: 'key', label: 'Key' }, { id: 'none', label: 'Not a stakeholder' }]
}
function GOR() {
  return [{ id: 'goal', label: 'Goal' }, { id: 'objective', label: 'Objective' }, { id: 'requirement', label: 'Requirement' }]
}
// A power/interest round: the four ways to treat a stakeholder, the right one from H/L.
function grid(id, text, power, interest, why) {
  const opts = [
    { pi: 'HH', text: 'Manage closely (high power, high interest)' },
    { pi: 'HL', text: 'Keep satisfied (high power, low interest)' },
    { pi: 'LH', text: 'Keep informed (low power, high interest)' },
    { pi: 'LL', text: 'Monitor (low power, low interest)' },
  ]
  const want = power + interest
  const wrong = {
    HH: 'They can’t both decide and care deeply here.',
    HL: 'Look again at how much they can decide, or how much they care.',
    LH: 'Look again: can they change or stop the project?',
    LL: 'They matter more than that.',
  }
  return { id, type: 'choose', case: text, question: 'How should the designer treat them?', options: opts.map(o => (o.pi === want ? { text: o.text, correct: true, why } : { text: o.text, why: wrong[o.pi] })) }
}
