// Sprint 9: requirements a tester can check (design document 1.2): functional or not, the
// "[stakeholder] needs to ___ so that ___" form, a check that proves each one, and a priority.
const FNF = [{ id: 'F', label: 'Functional (F)' }, { id: 'NF', label: 'Non-functional (NF)' }]
const MOSCOW = ['Must', 'Should', 'Could', 'Won’t']
const prio = (id, scene, want, why, wrongs) => ({
  id, type: 'choose', case: scene, question: 'What priority should it get?',
  options: MOSCOW.map(p => (p === want ? { text: p, correct: true, why } : { text: p, why: wrongs[p] || `Not ${p}: read again what happens if it is missing.` })),
})

export default {
  id: 'sprint-9',
  number: 9,
  company: 'Fernwood Tool Library',
  title: 'Requirements You Can Check',
  subtitle: 'F and NF, the needs-to/so-that form, acceptance checks, priority',
  accent: '#0d9488',
  skills: ['requirements'],
  headline: 'A requirement is only finished when someone can prove it is met',
  intro: 'Priya has sent her wish list. Most of it is real, some of it is vague, and one item is two requirements pretending to be one. Section 1.2 of the design document turns a wish list into requirements a tester could tick off: each says who needs what and why, and how you would prove it.',
  seedSql: '',
  stages: [
    {
      id: 'request', label: 'The wish list', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        '1. The desk needs to check a tool out quickly.',
        '2. We need to know who has every tool and when it is due back.',
        '3. Members should be able to see what’s in.',
        '4. Repair volunteers need a list of broken tools.',
        '5. The system should be secure.',
        '6. Late returns should be flagged, and members with three late returns should be suspended and emailed.',
        '7. The council report needs to be easy.',
      ],
      closing: 'Words like quickly, secure and easy feel like requirements but can’t be tested. Item 6 hides three. This sprint is about fixing exactly that.',
    },
    {
      id: 'fnf', label: 'F or NF', kind: 'practice', need: 4,
      teach: [
        'A functional requirement (F) is something the database must store, allow or refuse: “each loan records the date it is due back”.',
        'A non-functional requirement (NF) is how well it must do it: speed, security, availability, backups, how many users at once. “Check-out takes under 20 seconds” is NF.',
        'Both belong in 1.2. NF requirements still need a number, or they can’t be checked.',
      ],
      prompt: 'Sort each requirement.',
      rounds: [
        { id: 'r1', type: 'sort', case: 'Fernwood Tool Library.', question: 'F or NF?', categories: FNF, items: [
          { id: 'a', text: 'Each loan records the member, the tool and the due date.', correct: 'F', why: 'What it stores.' },
          { id: 'b', text: 'A tool check-out takes under 20 seconds at the desk.', correct: 'NF', why: 'How fast, not what.' },
          { id: 'c', text: 'Only the coordinator can delete a member.', correct: 'F', why: 'What it allows and refuses: a permission is functional.' },
          { id: 'd', text: 'The data is backed up every night and a backup can be restored in under an hour.', correct: 'NF', why: 'Reliability, with numbers.' },
        ] },
        { id: 'r2', type: 'sort', case: 'A climbing gym.', question: 'F or NF?', categories: FNF, items: [
          { id: 'a', text: 'A member cannot be checked in unless they have passed the safety course.', correct: 'F', why: 'What it refuses.' },
          { id: 'b', text: 'Check-in still works when the internet is down.', correct: 'NF', why: 'Availability.' },
          { id: 'c', text: 'Each visit records the member and the time they arrived.', correct: 'F', why: 'What it stores.' },
          { id: 'd', text: 'Up to 5 desks can check members in at the same time.', correct: 'NF', why: 'Capacity: how many at once.' },
        ] },
        { id: 'r3', type: 'sort', case: 'A bakery’s wholesale orders.', question: 'F or NF?', categories: FNF, items: [
          { id: 'a', text: 'Each order line records the price charged on the day.', correct: 'F', why: 'What it stores.' },
          { id: 'b', text: 'Tomorrow’s order list prints in under 10 seconds.', correct: 'NF', why: 'How fast, not what: speed.' },
          { id: 'c', text: 'A café can’t order a product that is discontinued.', correct: 'F', why: 'What it refuses.' },
          { id: 'd', text: 'Card details are never stored in the database.', correct: 'NF', why: 'A security constraint on the whole system, not a feature: NF.' },
        ] },
        { id: 'r4', type: 'sort', case: 'A school bus list.', question: 'F or NF?', categories: FNF, items: [
          { id: 'a', text: 'Each student is assigned to at most one bus.', correct: 'F', why: 'A rule the data obeys.' },
          { id: 'b', text: 'Parents’ phone numbers can only be read by office staff.', correct: 'F', why: 'Who may read what: a permission.' },
          { id: 'c', text: 'The bus lists are available from 6 a.m. on school days, 99% of the time.', correct: 'NF', why: 'Availability with a number.' },
          { id: 'd', text: 'Changes made by the office appear on drivers’ lists within 1 minute.', correct: 'NF', why: 'How soon a change shows: timeliness.' },
        ] },
        { id: 'r5', type: 'sort', case: 'A food bank.', question: 'F or NF?', categories: FNF, items: [
          { id: 'a', text: 'Each visit records the household and the number of parcels given.', correct: 'F', why: 'What it stores.' },
          { id: 'b', text: 'A volunteer new to the system can record a visit after 10 minutes of training.', correct: 'NF', why: 'Usability, measured.' },
          { id: 'c', text: 'A household’s address is kept for no more than 2 years after its last visit.', correct: 'F', why: 'A rule about what is kept and deleted: the database must do it.' },
          { id: 'd', text: 'The database runs on the food bank’s one laptop.', correct: 'NF', why: 'A constraint on where it runs.' },
        ] },
        { id: 'r6', type: 'sort', case: 'A bike repair co-op.', question: 'F or NF?', categories: FNF, items: [
          { id: 'a', text: 'Each repair records the promised date.', correct: 'F', why: 'What it stores.' },
          { id: 'b', text: 'A mechanic can find a repair by the owner’s phone number.', correct: 'F', why: 'What it allows.' },
          { id: 'c', text: 'Search by phone returns in under 2 seconds with 10,000 repairs stored.', correct: 'NF', why: 'Performance at a size.' },
        ] },
      ],
    },
    {
      id: 'rewrite', label: 'Make it checkable', kind: 'practice', need: 4,
      teach: [
        'Schema Studio’s 1.2 asks for each requirement as: [stakeholder] needs to ___ so that ___. Naming who needs it tells you whom to ask when it’s unclear. The “so that” tells you why, which settles arguments later about what is enough.',
        'Replace every vague word (quickly, easy, secure, user-friendly, all, etc.) with something a tester can observe: a number, a list, a yes or no.',
      ],
      prompt: 'Pick the best rewrite.',
      rounds: [
        rw('w1', '“The desk needs to check a tool out quickly.”', [
          ['Desk volunteers need to check out a tool by scanning the member card and the tool tag, in under 20 seconds, so that the Saturday queue moves.', 'A stakeholder, what they do, a number and why.'],
          ['The check-out should be quick and easy.', 'Still two untestable words.'],
          ['Check-out uses a barcode scanner.', 'A solution, not the need: the need is speed. A scanner is one way to meet it.'],
          ['Volunteers need to check out tools so that they can.', 'The “so that” repeats the need; it gives no reason and no measure.'],
        ]),
        rw('w2', '“Members should be able to see what’s in.”', [
          ['Members need to see, from home, whether a named tool is in, out (with its due date), or in repair, so that they don’t walk over for nothing.', 'Who, what exactly they see, and why.'],
          ['Members can see everything.', '“Everything” includes other members’ loans: too broad, and a privacy problem.'],
          ['There is a member website.', 'A solution; it doesn’t say what the website must show.'],
          ['The tool list is up to date.', 'Vague: up to date by when? Shown to whom?'],
        ]),
        rw('w3', '“The system should be secure.” (Fernwood)', [
          ['Only the coordinator can delete or change a member; desk volunteers can create loans and returns but cannot see members’ home addresses, so that member data stays private.', 'Concrete permissions per role, with the reason.'],
          ['The database has a password.', 'One measure, but it doesn’t say who may do what.'],
          ['The system is very secure.', 'Repeats the vague word.'],
          ['Use encryption.', 'A technique, without saying what it protects or from whom.'],
        ]),
        rw('w4', '“The council report needs to be easy.”', [
          ['The coordinator needs to produce the yearly report (members who borrowed, number of loans, tools lent) for any year in one step, so that the council grant can be renewed.', 'Says what the report contains, so the database is sure to store it.'],
          ['Reports are easy to make.', 'Still “easy”.'],
          ['There is a report button.', 'A screen, not what the report must contain.'],
          ['Store the number of loans per year.', 'A design choice (and a bad one: count the loans instead).'],
        ]),
        rw('w5', 'A gym: “Members need to be safe.”', [
          ['Front-desk staff need to be refused a check-in for any member without a passed safety course, so that untrained members never climb.', 'Turns “safe” into something the database refuses.'],
          ['The gym is safe.', 'Not something the database can do or a tester can check.'],
          ['Members wear helmets.', 'A rule for the gym floor, not data.'],
          ['Safety is a priority.', 'An attitude, not a requirement.'],
        ]),
        rw('w6', 'A bakery: “Orders must be accurate.”', [
          ['The owner needs each order line to record the product, a quantity above zero and the price on the day, so that invoices match deliveries.', 'Spells out what “accurate” means in data.'],
          ['Orders have no mistakes.', 'Untestable as stated.'],
          ['The baker double-checks orders.', 'A process, not something the database stores or refuses.'],
          ['Use a good database.', 'Says nothing.'],
        ]),
        rw('w7', 'A theatre: “The box office needs a fast system.”', [
          ['Box-office staff need to sell a seat in under 30 seconds at a busy desk, so that the queue clears before curtain up.', 'A number and a reason; the tester can time it.'],
          ['The system is fast.', 'Fast is not a number.'],
          ['Buy a faster computer.', 'A solution, not a requirement.'],
          ['The box office is efficient.', 'Efficient by what measure?'],
        ]),
        rw('w8', 'A food bank: “We need all the information about households.”', [
          ['Volunteers need to record each household’s size and any dietary needs, so that the parcel matches the household.', 'Lists what is needed and why: no more.'],
          ['Store all household information.', '“All” invites collecting data nobody uses, which you then have to protect.'],
          ['Households fill in a form.', 'A process; doesn’t say what is recorded.'],
          ['Information is complete.', 'Complete compared with what?'],
        ]),
      ],
    },
    {
      id: 'checks', label: 'The check that proves it', kind: 'practice', need: 4,
      teach: [
        'The last column of 1.2 is the acceptance check: what a tester does, and what they must see, to prove the requirement is met. Write it as an action and an expected result.',
        'A good check can fail. “Look at the system” can’t fail, so it proves nothing.',
      ],
      prompt: 'Pick the check that proves the requirement.',
      rounds: [
        ck('c1', 'Each tool has one status at a time: in, out or in repair.', [
          ['Try to save a tool with status “lost”, and try to save one with no status: both are refused.', 'Tries the cases that must fail.'],
          ['Open the tool list and see that tools have a status.', 'Can’t fail: having a status doesn’t prove the wrong ones are refused.'],
          ['Ask Priya whether the statuses are right.', 'An opinion, not a test.'],
          ['Check that the tool table exists.', 'Says nothing about the status rule.'],
        ]),
        ck('c2', 'A member can’t have more than 3 tools out at once.', [
          ['Lend a member 3 tools, then try a 4th: it is refused with a message; return one and the 4th is allowed.', 'Tests the edge on both sides.'],
          ['Lend a member 1 tool: it works.', 'Doesn’t reach the limit.'],
          ['Read the code.', 'Reading isn’t testing.'],
          ['Count the members.', 'Has nothing to do with the limit.'],
        ]),
        ck('c3', 'Desk volunteers cannot see members’ home addresses.', [
          ['Sign in as a desk volunteer, open a member: no address shown; query the member table directly as that role: refused.', 'Tests the screen and the database permission.'],
          ['Sign in as the coordinator and see the address.', 'Tests the opposite role.'],
          ['Check that addresses are stored.', 'Proves they exist, not that they’re hidden.'],
          ['Ask a volunteer if they have seen an address.', 'Not repeatable.'],
        ]),
        ck('c4', 'Check-out takes under 20 seconds.', [
          ['Time five check-outs by a new volunteer on the desk laptop, with 400 tools and 600 members loaded: each under 20 seconds.', 'Real user, real size, a stopwatch.'],
          ['Time one check-out on the developer’s fast computer with 3 test rows.', 'Not the real conditions.'],
          ['Ask whether it feels fast.', 'A feeling, not a measure.'],
          ['Count the screens in the check-out.', 'Related, but doesn’t prove the time.'],
        ]),
        ck('c5', 'A café can’t order a discontinued product. (Bakery)', [
          ['Mark a product discontinued, then try to add it to a new order: refused; past orders of it still show.', 'Refuses new, keeps history.'],
          ['Order a current product: it works.', 'Doesn’t test the rule.'],
          ['Delete the product and check it’s gone.', 'Deleting would break past orders; that’s not the requirement.'],
          ['Look at the product list.', 'Can’t fail.'],
        ]),
        ck('c6', 'Each student is assigned to at most one bus. (School)', [
          ['Assign a student to bus 4, then to bus 7: the second is refused (or moves them, if that is the agreed behaviour), and the student is never on two lists.', 'Tries the violation.'],
          ['Assign a student to a bus.', 'The easy case.'],
          ['Print the list for bus 4.', 'Doesn’t show duplicates across buses.'],
          ['Check the bus table has 12 rows.', 'Says nothing about duplicates.'],
        ]),
        ck('c7', 'The yearly report shows the number of members who borrowed at least once. (Fernwood)', [
          ['Load a test year with 5 members, 3 of whom borrowed (one of them twice): the report says 3.', 'Known data with a trap (the repeat borrower) and an exact expected answer.'],
          ['Run the report and see a number.', 'Any number would pass.'],
          ['Check the report has a title.', 'Says nothing about the number.'],
          ['Compare with last year’s clipboard count.', 'The clipboard count is what was unreliable.'],
        ]),
      ],
    },
    {
      id: 'priority', label: 'Priority', kind: 'practice', need: 4,
      teach: [
        'Priority uses MoSCoW. Must: without it the database fails its purpose, or the law is broken. Should: important, but there is a workaround for now. Could: nice if time allows. Won’t (this time): agreed to be out of scope, written down so nobody expects it.',
        'Only Must requirements go into 1.4’s checklist and 4.3’s traceability by default, so be honest: if everything is Must, nothing is.',
      ],
      prompt: 'Pick the priority, using what the client said.',
      rounds: [
        prio('p1', 'Fernwood: “We need to know who has every tool and when it is due back. That’s the whole point.”', 'Must', 'The purpose of the database.', { Should: 'Priya called it the whole point.' }),
        prio('p2', 'Fernwood: “A list of broken tools for the repair volunteers would help. For now they read the notes book.”', 'Should', 'Important, with a workaround (the notes book).', { Must: 'There is a workaround today.', Could: 'It solves a real problem she named.' }),
        prio('p3', 'Fernwood: “It’d be fun to show members which tools are most popular.”', 'Could', 'Nice, no problem it solves.', { Must: 'Nothing fails without it.' }),
        prio('p4', 'Fernwood: “Online payments for late fees? Not this year: we don’t charge fees yet.”', 'Won’t', 'Agreed out of scope for now; writing it down stops it creeping in.', { Could: 'She said not this year.' }),
        prio('p5', 'Dental practice: “Patient records must be kept 10 years by law.”', 'Must', 'A legal requirement is always Must.', {}),
        prio('p6', 'Gym: “Members could see their climbing history in an app one day.”', 'Could', 'A someday idea.', { Should: 'No problem today that it solves.' }),
        prio('p7', 'Bakery: “Invoices are typed by hand now. It takes my Friday, but it works. I’d love them generated.”', 'Should', 'Real cost, working workaround.', { Must: 'It works today, slowly.' }),
        prio('p8', 'School: “A parent app is out for this term. We’ll revisit next year.”', 'Won’t', 'Explicitly out this time.', {}),
        prio('p9', 'Food bank: “Without recording household size, we can’t give the right parcels. That’s the job.”', 'Must', 'Core to the purpose.', {}),
      ],
    },
    {
      id: 'faults', label: 'Spot the fault', kind: 'practice', need: 4,
      teach: [
        'Four faults turn up again and again. Two in one: an “and” joining separate needs (each needs its own check). A solution instead of a need: “use a barcode scanner”. Untestable: a vague word with no measure. Not about the data: true, but nothing the database stores, allows or refuses.',
      ],
      prompt: 'What is wrong with each requirement?',
      rounds: [
        { id: 'f1', type: 'sort', case: 'Fernwood’s first drafts.', question: 'What is the fault?', categories: FAULTS(), items: [
          { id: 'a', text: 'Late returns are flagged, and members with three late returns are suspended and emailed.', correct: 'two', why: 'Three needs (flag, suspend, email), each with its own check.' },
          { id: 'b', text: 'The desk uses a barcode scanner.', correct: 'solution', why: 'The need is fast, accurate check-out; a scanner is one way.' },
          { id: 'c', text: 'The system is reliable.', correct: 'vague', why: 'Reliable how? Backups? Uptime? A number?' },
          { id: 'd', text: 'Volunteers get a free coffee on Saturdays.', correct: 'notdata', why: 'Nice, and nothing to do with the database.' },
        ] },
        { id: 'f2', type: 'sort', case: 'A gym’s drafts.', question: 'What is the fault?', categories: FAULTS(), items: [
          { id: 'a', text: 'Use a fingerprint reader at the door.', correct: 'solution', why: 'The need is identifying the member; a fingerprint reader is a choice.' },
          { id: 'b', text: 'Record each visit and send a monthly summary to members.', correct: 'two', why: 'Recording visits and sending summaries are separate.' },
          { id: 'c', text: 'Check-in is smooth.', correct: 'vague', why: 'Smooth isn’t measurable.' },
          { id: 'd', text: 'The walls are repainted every year.', correct: 'notdata', why: 'Building upkeep.' },
        ] },
        { id: 'f3', type: 'sort', case: 'A theatre’s drafts.', question: 'What is the fault?', categories: FAULTS(), items: [
          { id: 'a', text: 'Ticket sales are user-friendly.', correct: 'vague', why: 'For whom, measured how?' },
          { id: 'b', text: 'Store seats in a JSON column.', correct: 'solution', why: 'A storage design, not a need (and a poor one).' },
          { id: 'c', text: 'Seats can’t be sold twice, and refunds are paid in 5 days.', correct: 'two', why: 'A uniqueness rule and a refund process.' },
          { id: 'd', text: 'The bar opens an hour before the show.', correct: 'notdata', why: 'Not stored or checked by this database.' },
        ] },
        { id: 'f4', type: 'sort', case: 'A food bank’s drafts.', question: 'What is the fault?', categories: FAULTS(), items: [
          { id: 'a', text: 'Volunteers are friendly.', correct: 'notdata', why: 'A value of the food bank, not data.' },
          { id: 'b', text: 'Data is kept safe.', correct: 'vague', why: 'Safe from what? Who may see what?' },
          { id: 'c', text: 'Use a spreadsheet with a tab per month.', correct: 'solution', why: 'A tool and a layout, not a need.' },
          { id: 'd', text: 'Record each visit and print a parcel label.', correct: 'two', why: 'Recording and printing are separate.' },
        ] },
        { id: 'f5', type: 'sort', case: 'A bike co-op’s drafts.', question: 'What is the fault?', categories: FAULTS(), items: [
          { id: 'a', text: 'Repairs are tracked properly.', correct: 'vague', why: '“Properly” hides what is tracked.' },
          { id: 'b', text: 'Add a column called status to the repairs table.', correct: 'solution', why: 'A design step; the need is knowing each repair’s stage.' },
          { id: 'c', text: 'Mechanics wear gloves.', correct: 'notdata', why: 'Workshop safety.' },
          { id: 'd', text: 'Owners are texted when the bike is ready, and they pay on collection.', correct: 'two', why: 'Notification and payment are separate needs.' },
        ] },
        { id: 'f6', type: 'sort', case: 'A bakery’s drafts.', question: 'What is the fault?', categories: FAULTS(), items: [
          { id: 'a', text: 'Ovens are cleaned daily.', correct: 'notdata', why: 'Kitchen routine.' },
          { id: 'b', text: 'Orders are taken by email and confirmed within an hour.', correct: 'two', why: 'Taking orders and confirming them are separate, with separate checks.' },
          { id: 'c', text: 'Order entry is efficient.', correct: 'vague', why: 'Efficient by what measure?' },
          { id: 'd', text: 'Build it in Microsoft Access.', correct: 'solution', why: 'A product choice, not a need.' },
        ] },
      ],
    },
    {
      id: 'wrap', label: 'Your 1.2', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'Item 6 became three requirements, “secure” became a list of who may do what, and every line now has a test I could run myself. The popular-tools idea is a Could, and fees are a Won’t, written down so nobody builds them by accident.',
      ],
      closing: 'In Schema Studio’s 1.2, every row gets F or NF, the needs-to/so-that sentence, a stakeholder from 0.2, a priority and a check that can fail. Next sprint: who may do what, as roles.',
    },
  ],
}

function FAULTS() {
  return [{ id: 'two', label: 'Two in one' }, { id: 'solution', label: 'A solution, not a need' }, { id: 'vague', label: 'Untestable' }, { id: 'notdata', label: 'Not about the data' }]
}
// A rewrite or check round: the first option is the right one.
function rw(id, scene, opts) {
  return { id, type: 'choose', case: scene, question: 'Which rewrite can a tester check?', options: opts.map(([text, why], i) => ({ text, why, ...(i === 0 ? { correct: true } : {}) })) }
}
function ck(id, req, opts) {
  return { id, type: 'choose', case: `Requirement: ${req}`, question: 'Which acceptance check proves it?', options: opts.map(([text, why], i) => ({ text, why, ...(i === 0 ? { correct: true } : {}) })) }
}
