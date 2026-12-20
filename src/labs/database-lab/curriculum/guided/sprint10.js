// Sprint 10: roles and permissions (design document 1.2, roles): who may create, read, change
// and delete each area of the data, on the least privilege each job needs.
const Q = 'Mark what each role may do to each area: C create, R read, U change, D delete. Give each job only what it needs.'
const roleGrid = (id, scene, things, roles) => ({ id, type: 'crud', case: scene, question: Q, things, steps: roles.map(([rid, text, crud, why]) => ({ id: rid, text, crud, why })) })

export default {
  id: 'sprint-10',
  number: 10,
  company: 'Fernwood Tool Library',
  title: 'Who May Do What',
  subtitle: 'Roles, data areas, least privilege',
  accent: '#dc2626',
  skills: ['security', 'stakeholders'],
  headline: 'Each job gets exactly the access it needs, and no more',
  intro: '“Secure” became concrete rules in Sprint 9. Here those rules become roles: a role is a job (desk volunteer, repair volunteer, coordinator), not a person, and each role gets create, read, change or delete on each area of the data. Schema Studio’s 1.2 holds this table, and Sprint 6 showed how a database enforces it.',
  seedSql: '',
  stages: [
    {
      id: 'request', label: 'Who does what', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'Desk volunteers lend and take back tools, and sign up new members at the desk. They shouldn’t see home addresses: we only need those if a tool goes missing.',
        'Repair volunteers mark tools broken and fixed, and add notes on the fault. They don’t need to see members at all.',
        'I add and retire tools, fix mistakes in loans, and I’m the only one who should ever delete a member, when they ask us to.',
        'Members will be able to look up tools from home, nothing else.',
      ],
    },
    {
      id: 'roles', label: 'Jobs, not people', kind: 'practice', need: 3,
      teach: [
        'A role is named for a job. Two people doing the same job share a role; one person doing two jobs gets two roles. That way, when a volunteer leaves, nothing about the design changes.',
        'Members of the public who only look things up are a role too, with the least access of all.',
      ],
      prompt: 'Pick the right set of roles.',
      rounds: [
        { id: 'r1', type: 'choose', case: 'Fernwood: Priya, six Saturday desk volunteers (one of them, Tom, also repairs tools), a second repair volunteer, and members looking up tools from home.', question: 'Which roles?', options: [
          { text: 'Coordinator, Desk volunteer, Repair volunteer, Member', correct: true, why: 'One role per job. Tom holds two roles (desk and repair).' },
          { text: 'Priya, Tom, Volunteers, Members', why: 'Roles named after people break when people leave; and Tom’s two jobs need two roles, not one.' },
          { text: 'Admin, User', why: 'Too coarse: a desk volunteer and a repair volunteer need different access.' },
          { text: 'One role per volunteer', why: 'Seven identical roles to maintain; a role is a job.' },
        ] },
        { id: 'r2', type: 'choose', case: 'A dental practice: two receptionists, three dentists, one practice manager who also does the payroll, patients who book online.', question: 'Which roles?', options: [
          { text: 'Receptionist, Dentist, Practice manager, Payroll, Patient', correct: true, why: 'One per job; the manager holds two roles.' },
          { text: 'Staff, Patient', why: 'Receptionists shouldn’t read clinical notes; dentists don’t need payroll.' },
          { text: 'Dr Ahmed, Dr Lin, Dr Patel, …', why: 'People, not jobs.' },
          { text: 'Admin for everyone so nothing breaks', why: 'The opposite of least privilege.' },
        ] },
        { id: 'r3', type: 'choose', case: 'A school bus list: the office secretary, the head teacher who only reads reports, 12 drivers, parents who check their child’s bus.', question: 'Which roles?', options: [
          { text: 'Office, Head, Driver, Parent', correct: true, why: 'Four jobs, four kinds of access.' },
          { text: 'Office, Driver 1 … Driver 12, Parent', why: 'Twelve drivers do one job: one role.' },
          { text: 'Everyone is Office', why: 'Parents would be able to change bus assignments.' },
          { text: 'Office, Everyone else', why: 'Drivers and parents need different views (a parent sees only their own child).' },
        ] },
        { id: 'r4', type: 'choose', case: 'A bike co-op: mechanics, a shop volunteer who books repairs in, the treasurer, bike owners who check their repair’s status.', question: 'Which roles?', options: [
          { text: 'Mechanic, Front desk, Treasurer, Owner', correct: true, why: 'Each job needs different access.' },
          { text: 'Mechanic, Owner', why: 'The treasurer needs payments; the desk books repairs: different access.' },
          { text: 'Admin', why: 'One role for all means everyone can do everything.' },
          { text: 'Monday mechanic, Tuesday mechanic, …', why: 'Shifts aren’t jobs.' },
        ] },
      ],
    },
    {
      id: 'grant', label: 'Least privilege', kind: 'practice', need: 3,
      teach: [
        'For each role and each area of the data, give only the letters the job uses. Read is often enough. Delete is rare: most records should be kept, and closed or retired instead.',
        'If you can’t say which task needs a letter, leave it out.',
      ],
      prompt: 'Fill the role table.',
      rounds: [
        roleGrid('fern', 'Fernwood. Desk volunteers sign up members, look members and tools up, record loans and record returns on them; repair volunteers look tools up and mark them broken and fixed; the coordinator adds, looks up and retires tools, looks up and corrects loans, and alone looks up and deletes members on request; members only look up tools.', ['Member', 'Tool', 'Loan'], [
          ['desk', 'Desk volunteer', { Member: 'CR', Tool: 'R', Loan: 'CRU' }, 'Desk: creates members at sign-up and reads them to lend; reads tools; creates loans and changes them on return. (Addresses are hidden from them column by column: the next stage.)'],
          ['repair', 'Repair volunteer', { Tool: 'RU' }, 'Repair: reads tools and changes their status; no members, no loans.'],
          ['coord', 'Coordinator', { Member: 'RD', Tool: 'CRU', Loan: 'RU' }, 'Coordinator: creates and retires (changes) tools, corrects loans, deletes members on request: nothing in the job changes a member, so no U. Tools are retired, not deleted, so old loans still make sense.'],
          ['public', 'Member (at home)', { Tool: 'R' }, 'Members at home: read tools only.'],
        ]),
        roleGrid('bus', 'A school bus list. The office reads, adds and updates students and buses, and creates, moves (changes) and removes assignments; drivers read their own riders; parents read their own child’s bus; the head reads everything.', ['Student', 'Bus', 'Assignment'], [
          ['office', 'Office', { Student: 'CRU', Bus: 'CRU', Assignment: 'CRUD' }, 'Office: keeps students and buses, and assigns, moves and removes assignments.'],
          ['driver', 'Driver', { Student: 'R', Bus: 'R', Assignment: 'R' }, 'Driver: reads (their own) riders; never changes anything.'],
          ['parent', 'Parent', { Student: 'R', Bus: 'R', Assignment: 'R' }, 'Parent: reads, limited to their own child by the app.'],
          ['head', 'Head', { Student: 'R', Bus: 'R', Assignment: 'R' }, 'Head: reads reports only.'],
        ]),
        roleGrid('bike', 'A bike co-op. The front desk records new owners, looks them up, and books repairs in; mechanics read repairs and update their status and parts; the treasurer reads repairs and payments and records payments; owners read their repair’s status.', ['Owner', 'Repair', 'Payment'], [
          ['desk', 'Front desk', { Owner: 'CR', Repair: 'C' }, 'Desk: creates and looks up owners, creates repairs. Nothing says the desk reads repairs afterwards.'],
          ['mech', 'Mechanic', { Repair: 'RU' }, 'Mechanic: reads and updates repairs; no owner details needed.'],
          ['treas', 'Treasurer', { Repair: 'R', Payment: 'CR' }, 'Treasurer: reads repairs, records payments; payments are never changed or deleted, only reversed by a new one.'],
          ['own', 'Owner', { Repair: 'R' }, 'Owner: reads their own repair.'],
        ]),
        roleGrid('gym', 'A climbing gym. The desk signs up and looks up members, reads course passes at check-in and records each visit; instructors look up the member and record course passes; the manager reads everything and changes memberships.', ['Member', 'Course pass', 'Visit'], [
          ['desk', 'Desk', { Member: 'CR', 'Course pass': 'R', Visit: 'C' }, 'Desk: creates and reads members, reads passes, creates visits.'],
          ['inst', 'Instructor', { Member: 'R', 'Course pass': 'C' }, 'Instructor: reads the member, records the pass.'],
          ['mgr', 'Manager', { Member: 'RU', 'Course pass': 'R', Visit: 'R' }, 'Manager: changes memberships, reads the rest.'],
        ]),
        roleGrid('food', 'A food bank. Volunteers register and look up households and record visits; the coordinator corrects households and visits and deletes a household’s record when it has had no visit for two years; the funder reads monthly totals only.', ['Household', 'Visit'], [
          ['vol', 'Volunteer', { Household: 'CR', Visit: 'C' }, 'Volunteer: registers and looks up households, creates visits.'],
          ['coord', 'Coordinator', { Household: 'RUD', Visit: 'RU' }, 'Coordinator: corrects, and deletes old households under the 2-year rule.'],
          ['fund', 'Funder', { Visit: 'R' }, 'Funder: reads visits for totals; no household details.'],
        ]),
      ],
    },
    {
      id: 'sensitive', label: 'Sensitive columns', kind: 'practice', need: 4,
      teach: [
        'Some data needs tighter limits than its table: a member’s address, a patient’s notes, a card’s last digits. A role can read a member’s name but not their address.',
        'The database can enforce this with a view that leaves the column out, or column privileges, and the role reads the view instead of the table. Sprint 6 showed GRANT; here the question is what to protect and from whom.',
      ],
      prompt: 'Choose the right protection.',
      rounds: [
        sens('s1', 'Fernwood desk volunteers need a member’s name and card number to lend, but not their home address.', 'A view of members without the address column; the desk role reads the view, not the table.', 'Hides exactly the column, and the database enforces it.'),
        sens('s2', 'A dental receptionist books appointments but must not read the dentist’s clinical notes.', 'Keep notes in their own table (or leave them out of the receptionist’s view); grant the receptionist no read on it.', 'Clinical notes are a separate fact with a separate audience.'),
        sens('s3', 'A school driver needs riders’ names and stops, but not parents’ phone numbers.', 'A per-route view with name and stop, without phone numbers; drivers read only the view.', 'Leaves out what the job doesn’t need.'),
        sens('s4', 'A food bank funder wants monthly visit totals, never household names.', 'A view that returns counts per month; the funder role reads only that.', 'Aggregates without identities.'),
        sens('s5', 'A bike mechanic needs the repair and the bike, not the owner’s address.', 'Mechanics read repairs and bikes; owner details stay in the owner table they have no read on.', 'Different tables, different grants.'),
        sens('s6', 'A gym desk sees whether a member passed the safety course, but not their medical conditions.', 'Medical conditions in their own table, read only by the manager; the desk reads members and course passes.', 'Separate the sensitive fact so it can be granted separately.'),
      ],
    },
    {
      id: 'wrap', label: 'Your roles', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'Four roles, a short grid, and the address hidden from the desk. Tom gets two roles, and when he moves away we just take them back.',
      ],
      closing: 'In Schema Studio’s 1.2 roles: one row per role, the stakeholders it is for, and C R U D per data area, with a note for any column kept from a role. Then “Send roles to Scratch” lists them for the design. Next sprint: the business processes and what each step does to the data.',
    },
  ],
}

// A sensitive-column round: the right protection, against three wrong ones that recur.
function sens(id, scene, right, why) {
  return { id, type: 'choose', case: scene, question: 'How should the design protect it?', options: [
    { text: right, correct: true, why },
    { text: 'Tell them not to look at it.', why: 'A rule nobody enforces isn’t protection: the database must refuse it.' },
    { text: 'Give them read on the whole table, it’s simpler.', why: 'Simpler, and exposes exactly what had to be protected.' },
    { text: 'Delete the sensitive column.', why: 'Someone does need it; the point is who may read it.' },
  ] }
}
