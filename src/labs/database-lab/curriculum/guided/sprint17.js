// Sprint 17: a new client, the whole design document in order, with fewer hints and longer runs.
const choose = (id, scene, question, right, why, wrongs) => ({ id, type: 'choose', case: scene, question, options: [{ text: right, correct: true, why }, ...wrongs.map(([text, w]) => ({ text, why: w }))] })
const step = (id, text, crud, why) => ({ id, text, crud, why })
const CLUB = 'Kestrel Rowing Club.'

export default {
  id: 'sprint-17',
  number: 17,
  company: 'Kestrel Rowing Club',
  title: 'The Whole Document',
  subtitle: 'A new client, every section, less help',
  accent: '#2563eb',
  skills: ['stakeholders', 'requirements', 'processes', 'rules', 'normalization', 'document'],
  headline: 'A new client: from the first conversation to the traceability table',
  intro: 'Kestrel Rowing Club books its boats on a whiteboard. Work through the whole document in order: stakeholders, requirements, the data map, rules, candidates, dependencies and traceability. The explanations are shorter now, and each section needs a longer run of right answers. When you finish, write it for real in Schema Studio.',
  seedSql: '',
  stages: [
    {
      id: 'request', label: 'The club', kind: 'message',
      messages: [
        { from: 'Dev Patel, club captain', paragraphs: [
          'We have 120 members and 14 boats: singles, doubles and eights. Members book a boat for an outing on the whiteboard in the boathouse. Coaches book boats for training crews.',
          'Some boats need a qualified rower: you can’t take out a racing single until a coach signs you off for it.',
          'When a boat is damaged, someone writes it on a sticky note. The boatman fixes it when he sees the note. Sometimes a damaged boat gets booked anyway.',
          'British Rowing, our governing body, wants to know how many members rowed each month, and our insurer wants proof that every outing had a qualified rower in charge.',
          'Oh, and the club bar takes cash only. That’s not changing.',
        ] },
      ],
    },
    {
      id: 'who', label: '0.2 Stakeholders', kind: 'practice', need: 4,
      teach: ['Type, then how to treat them.'],
      rounds: [
        { id: 'k1', type: 'sort', case: CLUB, question: 'What kind of stakeholder?', categories: [{ id: 'primary', label: 'Primary' }, { id: 'secondary', label: 'Secondary' }, { id: 'key', label: 'Key' }, { id: 'none', label: 'Not a stakeholder' }], items: [
          { id: 'a', text: 'Members who book boats', correct: 'primary', why: 'They create bookings.' },
          { id: 'b', text: 'The insurer', correct: 'key', why: 'Can refuse cover; never uses it.' },
          { id: 'c', text: 'The boatman who fixes damage', correct: 'primary', why: 'Reads and closes damage reports.' },
          { id: 'd', text: 'The bar’s cash customers', correct: 'none', why: 'The bar is out of scope.' },
        ] },
        { id: 'k2', type: 'sort', case: CLUB, question: 'What kind of stakeholder?', categories: [{ id: 'primary', label: 'Primary' }, { id: 'secondary', label: 'Secondary' }, { id: 'key', label: 'Key' }, { id: 'none', label: 'Not a stakeholder' }], items: [
          { id: 'a', text: 'Coaches who book boats for crews and sign rowers off', correct: 'primary', why: 'They create bookings and qualifications.' },
          { id: 'b', text: 'British Rowing', correct: 'key', why: 'The governing body sets reporting rules.' },
          { id: 'c', text: 'Rowers in a coach’s crew who never book themselves', correct: 'secondary', why: 'Recorded in crews, but don’t use it.' },
          { id: 'd', text: 'Walkers on the towpath', correct: 'none', why: 'Not recorded or affected.' },
        ] },
        choose('k3', 'The insurer: can refuse cover, reads one report a year.', 'How to treat them?', 'Keep satisfied (high power, low interest)', 'High power, narrow interest.', [['Manage closely', 'Their interest is narrow.'], ['Keep informed', 'They have power.'], ['Monitor', 'They can stop the club.']]),
        choose('k4', 'Dev, the captain: commissioned it, uses it daily.', 'How to treat him?', 'Manage closely (high power, high interest)', 'Decides and cares.', [['Keep satisfied', 'He cares a lot.'], ['Keep informed', 'He decides.'], ['Monitor', 'He is the client.']]),
        choose('k5', 'Members: book every week, no say in the design.', 'How to treat them?', 'Keep informed (low power, high interest)', 'Care, can’t decide.', [['Manage closely', 'They don’t decide.'], ['Keep satisfied', 'Interest is high, power low.'], ['Monitor', 'They use it every week.']]),
      ],
    },
    {
      id: 'reqs', label: '1.1–1.2 Goals and requirements', kind: 'practice', need: 5,
      rounds: [
        { id: 'g1', type: 'sort', case: CLUB, question: 'Goal, objective or requirement?', categories: [{ id: 'goal', label: 'Goal' }, { id: 'objective', label: 'Objective' }, { id: 'requirement', label: 'Requirement' }], items: [
          { id: 'a', text: 'No damaged boat goes on the water.', correct: 'goal', why: 'An outcome without a measure.' },
          { id: 'b', text: 'From May, zero outings in a boat with an open damage report, checked monthly.', correct: 'objective', why: 'Measured and dated.' },
          { id: 'c', text: 'A booking is refused for a boat with an open damage report.', correct: 'requirement', why: 'Something the database refuses.' },
        ] },
        { id: 'f1', type: 'sort', case: CLUB, question: 'F or NF?', categories: [{ id: 'F', label: 'F' }, { id: 'NF', label: 'NF' }], items: [
          { id: 'a', text: 'Each outing records the boat, the date, the start time and the rower in charge.', correct: 'F', why: 'What it stores.' },
          { id: 'b', text: 'Booking a boat on a phone at the boathouse takes under a minute.', correct: 'NF', why: 'How fast.' + ' A number a tester can time.' },
          { id: 'c', text: 'Only coaches can record a qualification.', correct: 'F', why: 'A permission: what it allows.' },
        ] },
        choose('rw1', '“Booking should be easy.”', 'Best rewrite?', 'Members need to book a boat for a date and time from their phone in under a minute, so that the whiteboard can go.', 'Who, what, a number, why.', [['Booking is simple.', 'Still vague.'], ['Use an app.', 'A solution, not a need.'], ['Booking works.', 'Untestable.']]),
        choose('ck1', 'Requirement: a member can’t take out a boat class they aren’t qualified for.', 'Which check proves it?', 'Try to book a racing single for a member with no racing-single qualification: refused; add the qualification and the same booking succeeds.', 'Both sides of the rule.', [['Book a boat for a qualified member.', 'The easy case only.'], ['Look at the qualifications list.', 'Can’t fail.'], ['Ask a coach.', 'An opinion.']]),
        choose('pr1', 'Dev: “The bar takes cash only; that’s not changing.”', 'How does the bar go into 1.2?', 'As a Won’t: bar sales are out of scope.', 'Writing it down stops it creeping in.', [['As a Must.', 'He said it isn’t changing.'], ['Leave it out of the document entirely.', 'Then someone adds it later; record the decision.'], ['As a Could.', 'Out, not optional.']]),
        choose('pr2', 'Dev: “Without knowing which boats are damaged, people will get hurt.”', 'Priority of “record damage and refuse bookings of damaged boats”?', 'Must', 'Safety, the reason for the project.', [['Should', 'There is no workaround: the sticky notes fail.'], ['Could', 'It is the core.'], ['Won’t', 'It is the core.']]),
      ],
    },
    {
      id: 'map', label: '1.3 The data map', kind: 'practice', need: 3,
      rounds: [
        { id: 'm1', type: 'crud', case: 'Booking an outing.', things: ['Member', 'Boat', 'Qualification', 'Damage report', 'Outing'], steps: [
          step('s1', 'The member looks up the boat.', { Boat: 'R' }, 'Reads the boat.'),
          step('s2', 'The system checks the member holds the boat’s qualification.', { Qualification: 'R' }, 'Reads qualifications.'),
          step('s3', 'The system checks the boat has no open damage report.', { 'Damage report': 'R' }, 'Reads damage reports.'),
          step('s4', 'The member books the outing for a date and time.', { Outing: 'C' }, 'Creates the outing.'),
        ] },
        { id: 'm2', type: 'crud', case: 'Reporting and fixing damage.', things: ['Boat', 'Damage report'], steps: [
          step('s1', 'A rower records a damage report for the boat.', { 'Damage report': 'C' }, 'Creates a report.'),
          step('s2', 'The boatman lists the open reports.', { 'Damage report': 'R' }, 'Reads them.'),
          step('s3', 'After the repair he writes the date fixed on the report.', { 'Damage report': 'U' }, 'Changes the report.'),
        ] },
        { id: 'm3', type: 'crud', case: 'A coach books a crew.', things: ['Member', 'Boat', 'Outing', 'Crew place'], steps: [
          step('s1', 'The coach books an eight for Saturday.', { Outing: 'C' }, 'Creates the outing.'),
          step('s2', 'The coach looks up each rower.', { Member: 'R' }, 'Reads members.'),
          step('s3', 'The coach adds each rower to a seat in the outing.', { 'Crew place': 'C' }, 'Creates crew places.'),
        ] },
        { id: 'm4', type: 'crud', case: 'Signing a rower off.', things: ['Member', 'Qualification'], steps: [
          step('s1', 'The coach looks up the member.', { Member: 'R' }, 'Reads the member.'),
          step('s2', 'The coach records the qualification with the date.', { Qualification: 'C' }, 'Creates it.'),
        ] },
      ],
    },
    {
      id: 'rules', label: '1.3 Rules', kind: 'practice', need: 5,
      rounds: [
        choose('r1', 'A boat with an open damage report can’t be booked.', 'Enforced where?', 'Trigger', 'Reads another table before allowing the insert.', [['CHECK constraint', 'The outing row doesn’t hold the damage.'], ['Foreign key', 'Only proves the boat exists.'], ['Report or manual check', 'The database can refuse it.']]),
        choose('r2', 'Each outing has exactly one boat that exists.', 'Enforced where?', 'Foreign key', 'With NOT NULL.', [['UNIQUE constraint', 'A boat has many outings.'], ['CHECK constraint', 'Can’t see the boat table.'], ['Application', 'The database can.']]),
        choose('r3', 'A boat can’t have two outings that overlap in time.', 'Enforced where?', 'Trigger', 'Overlap needs the boat’s other outings.', [['UNIQUE constraint', 'UNIQUE (boat, start) misses an outing starting ten minutes later.'], ['CHECK constraint', 'One row can’t see others.'], ['Primary key', 'Not an identity.']]),
        choose('r4', 'An outing’s duration is between 30 and 240 minutes.', 'Enforced where?', 'CHECK constraint', 'A range on one row.', [['Trigger', 'Heavier than needed.'], ['NOT NULL', 'Only refuses empty.'], ['Application', 'The database can.']]),
        choose('r5', 'Each boat has a unique name.', 'Type of rule?', 'Uniqueness', 'No repeats.', [['Validation', 'Not about allowed values.'], ['Business process', 'One column, no other rows’ state.'], ['Security', 'Not about access.']]),
        choose('r6', 'An outing has many rowers; a rower goes on many outings.', 'Type of rule?', 'Many-to-many', 'Needs a junction: crew place.', [['Mandatory one-to-many', 'Many on both sides.'], ['One-to-one', 'Many on both sides.'], ['Validation', 'About links, not values.']]),
        choose('r7', 'Members are emailed when their booked boat is reported damaged.', 'Enforced where?', 'Application', 'Email is sent outside the database.', [['Trigger', 'Databases shouldn’t send email.'], ['CHECK constraint', 'Not a value rule.'], ['Report or manual check', 'The app can do it every time.']]),
      ],
    },
    {
      id: 'cands', label: '2.1 Candidates', kind: 'practice', need: 3,
      rounds: [
        { id: 'c1', type: 'sort', case: CLUB, question: 'Decide each candidate.', categories: [{ id: 'entity', label: 'Entity' }, { id: 'junction', label: 'Entity (junction)' }, { id: 'attribute', label: 'Attribute' }, { id: 'out', label: 'Left out' }], items: [
          { id: 'a', text: 'crew place (a member in a seat of an outing)', correct: 'junction', why: 'Outings and members, many-to-many, with the seat number.' },
          { id: 'b', text: 'boat class (single, double, eight)', correct: 'entity', why: 'A fixed list with its own qualification: a table.' },
          { id: 'c', text: 'outings this month', correct: 'out', why: 'Derived: count them.' },
          { id: 'd', text: 'whiteboard', correct: 'out', why: 'What the database replaces.' },
        ] },
        { id: 'c2', type: 'sort', case: CLUB, question: 'Decide each candidate.', categories: [{ id: 'entity', label: 'Entity' }, { id: 'junction', label: 'Entity (junction)' }, { id: 'attribute', label: 'Attribute' }, { id: 'out', label: 'Left out' }], items: [
          { id: 'a', text: 'qualification (a member signed off for a boat class)', correct: 'junction', why: 'Members and boat classes, many-to-many, with the date and the coach.' },
          { id: 'b', text: 'damage report', correct: 'entity', why: 'Many per boat, with dates and a description.' },
          { id: 'c', text: 'boat name', correct: 'attribute', why: 'One value per boat.' },
          { id: 'd', text: 'bar sales', correct: 'out', why: 'Out of scope (1.2 Won’t).' },
        ] },
        { id: 'c3', type: 'sort', case: CLUB, question: 'Decide each candidate.', categories: [{ id: 'entity', label: 'Entity' }, { id: 'junction', label: 'Entity (junction)' }, { id: 'attribute', label: 'Attribute' }, { id: 'out', label: 'Left out' }], items: [
          { id: 'a', text: 'coach', correct: 'attribute', why: 'A coach is a member: a flag on member (or a role), and foreign keys like qualification.signed_by point at member.' },
          { id: 'b', text: 'outing', correct: 'entity', why: 'Many outings, each with a boat, a time and a rower in charge.' },
          { id: 'c', text: 'member’s age', correct: 'out', why: 'Derived from date of birth.' },
          { id: 'd', text: 'outing start time', correct: 'attribute', why: 'One value per outing.' },
        ] },
        { id: 'c4', type: 'sort', case: CLUB, question: 'Decide each candidate.', categories: [{ id: 'entity', label: 'Entity' }, { id: 'junction', label: 'Entity (junction)' }, { id: 'attribute', label: 'Attribute' }, { id: 'out', label: 'Left out' }], items: [
          { id: 'a', text: 'boat', correct: 'entity', why: '14 boats, each with a name, a class and reports.' },
          { id: 'b', text: 'date fixed', correct: 'attribute', why: 'Describes one damage report.' },
          { id: 'c', text: 'sticky notes', correct: 'out', why: 'The paper version of damage reports.' },
          { id: 'd', text: 'member', correct: 'entity', why: '120 members with details.' },
        ] },
      ],
    },
    {
      id: 'deps', label: '3.5 Dependencies', kind: 'fd',
      teach: ['The club’s whiteboard, typed up. Key, then what decides each column; one of these is already in 3NF.'],
      problems: [
        {
          id: 'board', title: 'The whiteboard',
          note: 'One row per outing.',
          columns: ['outing_id', 'boat_name', 'boat_class', 'member_id', 'member_name', 'starts_at'],
          rows: [
            ['1', 'Swift', 'Single', 'K12', 'Lena Kim', '2026-05-02 07:00'],
            ['2', 'Heron', 'Double', 'K12', 'Lena Kim', '2026-05-03 07:00'],
            ['3', 'Swift', 'Single', 'K40', 'Omar Haddad', '2026-05-03 09:00'],
          ],
          fds: ['outing_id → boat_name, member_id, starts_at', 'boat_name → boat_class', 'member_id → member_name'],
          names: { outing_id: 'Outing', boat_name: 'Boat', member_id: 'Member' },
        },
        {
          id: 'crew', title: 'Crew places',
          note: 'One row per rower in an outing.',
          columns: ['outing_id', 'member_id', 'seat', 'member_name'],
          rows: [
            ['7', 'K12', '3', 'Lena Kim'],
            ['7', 'K40', '4', 'Omar Haddad'],
            ['8', 'K12', '1', 'Lena Kim'],
          ],
          fds: ['outing_id, member_id → seat', 'member_id → member_name'],
          names: { 'outing_id,member_id': 'Crew place', member_id: 'Member' },
        },
        {
          id: 'damage', title: 'Damage reports',
          note: 'As designed.',
          columns: ['report_id', 'boat_id', 'reported_on', 'description', 'fixed_on'],
          rows: [
            ['D1', 'B3', '2026-04-20', 'Cracked rigger', '2026-04-27'],
            ['D2', 'B3', '2026-05-04', 'Loose seat', ''],
          ],
          fds: ['report_id → boat_id, reported_on, description, fixed_on'],
          names: { report_id: 'Damage report' },
        },
      ],
    },
    {
      id: 'trace', label: '4.1–4.2 Decisions and proof', kind: 'practice', need: 4,
      rounds: [
        choose('t1', 'BR: a boat with an open damage report can’t be booked.', 'Which 4.2 row?', 'How: a trigger refuses an outing when the boat has a damage report with no fixed_on. Where: outing (boat_id); damage_report (boat_id, fixed_on).', 'Mechanism and both tables.', [['How: the boatman checks. Where: —', 'The database enforces it.'], ['How: CHECK. Where: outing.', 'Can’t see damage reports.'], ['How: boat.status. Where: boat.', 'No status column was designed; the open report is the fact.']]),
        choose('t2', 'Q: how many different members rowed each month?', 'Which 4.2 row?', 'How: outings and crew places by month give COUNT(DISTINCT member). Where: outing (starts_at, member_id); crew_place (outing_id, member_id).', 'Both ways a member rows are counted.', [['How: count members. Where: member.', 'Joined is not rowed.'], ['How: count outings. Where: outing.', 'Counts outings, and misses crews.'], ['How: a monthly_total table. Where: monthly_total.', 'Stored totals go stale.']]),
        choose('t3', 'The insurer: every outing has a qualified rower in charge.', 'Which 4.2 row?', 'How: outing.member_id is NOT NULL and a trigger refuses it unless that member holds the boat class’s qualification. Where: outing (member_id, boat_id); qualification (member_id, class_id); boat (class_id).', 'The proof the insurer asked for.', [['How: rowers promise. Where: —', 'Unenforced.'], ['How: outing has a member. Where: outing.', 'Present, not qualified.'], ['How: a report. Where: reports.', 'After the fact.']]),
        choose('t4', 'Decision: outing has a generated outing_id, not (boat, start time).', 'Which 4.1 entry?', 'Decision: outing’s key. Options: (boat_id, starts_at); generated outing_id. Choice: outing_id. Reason: a booking’s time can be moved, and crew places point at the outing; overlap is enforced by a trigger anyway.', 'Options, choice, reason.', [['We used ids.', 'No options or reason.'], ['outing_id INTEGER PRIMARY KEY', 'SQL, not reasoning.'], ['Keys are important.', 'True in general, says nothing about this key.']]),
        { id: 't5', type: 'sort', case: CLUB, question: 'Who enforces it?', categories: [{ id: 'schema', label: 'The schema' }, { id: 'outside', label: 'App, job or person' }], items: [
          { id: 'a', text: 'Boat names are unique.', correct: 'schema', why: 'UNIQUE.' + ' The database refuses a repeat.' },
          { id: 'b', text: 'Members are emailed when their boat is reported damaged.', correct: 'outside', why: 'The app sends it.' },
          { id: 'c', text: 'Outings last 30 to 240 minutes.', correct: 'schema', why: 'A CHECK.' + ' One row’s own values.' },
          { id: 'd', text: 'Boats are inspected each spring.', correct: 'outside', why: 'A person; a report lists what is due.' },
        ] },
      ],
    },
    {
      id: 'wrap', label: 'Now for real', kind: 'message',
      from: 'Dev Patel',
      paragraphs: [
        'Stakeholders, a requirement for every problem with a test for each, a map that caught the crew places, the damage rule in a trigger, and diagrams that show why the whiteboard repeated everyone’s name. That’s the document I’d want to show British Rowing.',
      ],
      closing: 'You have now practised every section of a design document. Open Schema Studio, start a project, and write one for a real client of your own, section by section, in the same order. Its guide (the book icon) has the detail for each section.',
    },
  ],
}
