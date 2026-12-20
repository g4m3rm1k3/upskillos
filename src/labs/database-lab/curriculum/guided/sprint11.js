// Sprint 11: business processes and the data map (design document 1.3): each step names the
// things it touches with C R U D, and the map is checked for gaps before any table is drawn.
const step = (id, text, crud, why) => ({ id, text, crud, why })
const map = (id, scene, things, steps, question) => ({ id, type: 'crud', case: scene, things, steps, ...(question ? { question } : {}) })
const THING = [{ id: 'thing', label: 'A thing (entity)' }, { id: 'detail', label: 'A detail of a thing' }, { id: 'none', label: 'Not stored' }]

export default {
  id: 'sprint-11',
  number: 11,
  company: 'Fernwood Tool Library',
  title: 'The Data Map',
  subtitle: 'Business processes, things, and C R U D per step',
  accent: '#2563eb',
  skills: ['processes'],
  headline: 'Walk through how the work is done, and mark what each step does to the data',
  intro: 'Section 1.3 describes each business process as steps, and each step as the things it touches: created, read, updated (changed) or deleted. Put together, that is a CRUD map. It shows which things the database must hold, and it catches gaps (a thing nothing creates, a thing created and never used) before they become tables.',
  seedSql: '',
  stages: [
    {
      id: 'request', label: 'Lending a tool', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'Lending: the member shows their card. The volunteer looks the member up, scans the tool’s tag, and writes the loan on the clipboard with a due date a week away.',
        'Returning: the volunteer finds the loan and writes the return date. If the tool is damaged, they write it in the repair book.',
        'Repairs: the repair volunteer reads the repair book, fixes the tool, and writes the date it was fixed.',
        'Joining: a new member fills in a card with their name, phone and address, and the volunteer copies it into the spreadsheet.',
      ],
      closing: 'Four processes. Each sentence names a thing (member, tool, loan, repair) and does something to it. That’s the map.',
    },
    {
      id: 'things', label: 'Thing or detail?', kind: 'practice', need: 4,
      teach: [
        'The things on the map are entities: kinds of things the business keeps several of and tells apart, each with its own details. Member, Tool, Loan, Repair.',
        'A detail (an attribute) describes one thing: a member’s phone, a loan’s due date. Details aren’t on the map; they go in the step’s attribute list and become columns later.',
        'Some words name nothing stored: the clipboard, the scanner, the desk. They are how the work is done today.',
      ],
      prompt: 'Sort the words from each case.',
      rounds: [
        { id: 't1', type: 'sort', case: 'Fernwood: “The volunteer looks the member up, scans the tool’s tag, and writes the loan on the clipboard with a due date a week away.”', question: 'Thing, detail, or not stored?', categories: THING, items: [
          { id: 'a', text: 'member', correct: 'thing', why: 'Many members, each with details.' },
          { id: 'b', text: 'due date', correct: 'detail', why: 'Describes one loan.' },
          { id: 'c', text: 'clipboard', correct: 'none', why: 'The tool used today; the database replaces it.' },
          { id: 'd', text: 'loan', correct: 'thing', why: 'Many loans, each with a member, a tool and dates.' },
        ] },
        { id: 't2', type: 'sort', case: 'Fernwood: “The repair volunteer reads the repair book, fixes the tool, and writes the date it was fixed.”', question: 'Thing, detail, or not stored?', categories: THING, items: [
          { id: 'a', text: 'repair', correct: 'thing', why: 'Each repair is a separate event with its own fault and dates (the “repair book” is the paper version).' },
          { id: 'b', text: 'date fixed', correct: 'detail', why: 'Describes one repair.' },
          { id: 'c', text: 'tool', correct: 'thing', why: 'Many tools, each with details.' },
          { id: 'd', text: 'repair book', correct: 'none', why: 'The paper it’s kept in today.' },
        ] },
        { id: 't3', type: 'sort', case: 'A bakery: “The café emails an order for 20 sourdough loaves for Friday; the owner enters it with the price.”', question: 'Thing, detail, or not stored?', categories: THING, items: [
          { id: 'a', text: 'café', correct: 'thing', why: 'Many cafés order.' },
          { id: 'b', text: 'email', correct: 'none', why: 'How the order arrives.' },
          { id: 'c', text: 'quantity (20)', correct: 'detail', why: 'Describes one line of the order.' },
          { id: 'd', text: 'product (sourdough)', correct: 'thing', why: 'Many products, each with a price and a name.' },
        ] },
        { id: 't4', type: 'sort', case: 'A gym: “At the desk, staff scan the member’s card, check their safety course date, and log the visit.”', question: 'Thing, detail, or not stored?', categories: THING, items: [
          { id: 'a', text: 'visit', correct: 'thing', why: 'Many visits, each with a member and a time.' },
          { id: 'b', text: 'safety course date', correct: 'detail', why: 'Describes a member’s course pass.' },
          { id: 'c', text: 'card scanner', correct: 'none', why: 'Hardware, not data.' },
          { id: 'd', text: 'member', correct: 'thing', why: 'Many members.' },
        ] },
        { id: 't5', type: 'sort', case: 'A theatre: “The buyer picks a show, then seats B4 and B5, and pays by card.”', question: 'Thing, detail, or not stored?', categories: THING, items: [
          { id: 'a', text: 'show', correct: 'thing', why: 'Many performances, each with a date and time.' },
          { id: 'b', text: 'seat', correct: 'thing', why: 'Many seats, each sold separately for each show.' },
          { id: 'c', text: 'card number', correct: 'none', why: 'Handled by the payment provider; storing it brings legal duties nobody needs.' },
          { id: 'd', text: 'row letter (B)', correct: 'detail', why: 'Describes one seat.' },
        ] },
        { id: 't6', type: 'sort', case: 'A food bank: “The volunteer finds the household, notes how many people live there, and records the visit with the number of parcels.”', question: 'Thing, detail, or not stored?', categories: THING, items: [
          { id: 'a', text: 'household', correct: 'thing', why: 'Many households.' },
          { id: 'b', text: 'number of people', correct: 'detail', why: 'Describes one household.' },
          { id: 'c', text: 'visit', correct: 'thing', why: 'Many visits per household.' },
          { id: 'd', text: 'number of parcels', correct: 'detail', why: 'Describes one visit.' },
        ] },
      ],
    },
    {
      id: 'letters', label: 'Words to letters', kind: 'practice', need: 4,
      teach: [
        'C creates a new one (records, registers, books, adds a new). R reads (looks up, finds, checks, sees, prints). U changes one that exists (marks, updates, writes the return date on, corrects). D deletes (removes, erases).',
        'Mark only what the step says. Finding the row you are about to change is part of the change: “marks the loan returned” is U, not R and U. A step that looks something up and then does something else to it gets both: “checks the member’s course date, then records a visit” is R on the member and C on the visit.',
      ],
      prompt: 'Pick the letters for the step.',
      rounds: [
        lt('l1', '“The volunteer records a new loan.”', 'Loan', 'C', 'A new row: create.'),
        lt('l2', '“The volunteer marks the loan returned.”', 'Loan', 'U', 'Changes a loan that exists; finding it is part of the change.'),
        lt('l3', '“The member looks up whether the drill is in.”', 'Tool', 'R', 'Only reading.'),
        lt('l4', '“The coordinator removes the member at their request.”', 'Member', 'D', 'The row goes.'),
        lt('l5', '“The repair volunteer writes the date the tool was fixed in the repair record.”', 'Repair', 'U', 'Adds a date to a repair that already exists.'),
        lt('l6', '“The bakery owner corrects the quantity on an order line.”', 'Order line', 'U', 'A correction is a change.'),
        lt('l7', '“The receptionist books a new appointment.”', 'Appointment', 'C', 'Booking creates one.'),
        lt('l8', '“The receptionist cancels the appointment, and the record is kept with status cancelled.”', 'Appointment', 'U', 'Kept and marked: a change, not a delete. (If it were erased, D.)'),
        lt('l9', '“The driver prints the list of tomorrow’s riders.”', 'Assignment', 'R', 'Printing is reading.'),
        lt('l10', '“The volunteer registers a household that has never visited.”', 'Household', 'C', 'Registering creates.'),
      ],
    },
    {
      id: 'maps', label: 'Map the steps', kind: 'practice', need: 4,
      teach: [
        'Now whole processes. For each step, mark each thing it touches. Most cells stay empty: a step usually touches one to three things.',
      ],
      prompt: 'Fill the map for each process.',
      rounds: [
        map('lend', 'Fernwood, lending a tool.', ['Member', 'Tool', 'Loan'], [
          step('s1', 'The volunteer looks up the member by card number.', { Member: 'R' }, 'Step 1 reads the member.'),
          step('s2', 'The volunteer checks that the tool is in.', { Tool: 'R' }, 'Step 2 reads the tool.'),
          step('s3', 'The volunteer records a new loan for that member and tool, due in 7 days.', { Loan: 'C' }, 'Step 3 creates a loan. Member and tool are already read; the loan only refers to them.'),
          step('s4', 'The volunteer marks the tool out.', { Tool: 'U' }, 'Step 4 changes the tool’s status.'),
        ]),
        map('return', 'Fernwood, returning a tool.', ['Tool', 'Loan', 'Repair'], [
          step('s1', 'The volunteer finds the open loan for the tool.', { Loan: 'R' }, 'Finding it is a read: nothing changes yet.'),
          step('s2', 'The volunteer writes the return date on the loan.', { Loan: 'U' }, 'Changes the loan.'),
          step('s3', 'If the tool is damaged, the volunteer records a repair with the fault.', { Repair: 'C' }, 'Creates a repair.'),
          step('s4', 'The volunteer marks the tool in, or in repair.', { Tool: 'U' }, 'Changes the tool.'),
        ]),
        map('fix', 'Fernwood, repairs.', ['Tool', 'Repair'], [
          step('s1', 'The repair volunteer lists the open repairs.', { Repair: 'R' }, 'Reads repairs.'),
          step('s2', 'After fixing it, they write the date fixed on the repair.', { Repair: 'U' }, 'Changes the repair.'),
          step('s3', 'They mark the tool in.', { Tool: 'U' }, 'Changes the tool.'),
        ]),
        map('join', 'Fernwood, joining.', ['Member'], [
          step('s1', 'The volunteer checks no member already has that phone number.', { Member: 'R' }, 'Reads members to avoid a duplicate.'),
          step('s2', 'The volunteer registers the new member with name, phone and address.', { Member: 'C' }, 'Creates the member.'),
        ]),
        map('bake', 'A bakery, taking a wholesale order.', ['Café', 'Product', 'Order', 'Order line'], [
          step('s1', 'The owner looks up the café.', { 'Café': 'R' }, 'Reads the café.'),
          step('s2', 'The owner creates an order for Friday for that café.', { Order: 'C' }, 'Creates the order.'),
          step('s3', 'For each item, the owner looks up the product’s price and adds an order line with the quantity and that price.', { Product: 'R', 'Order line': 'C' }, 'Reads the product and creates a line: one step, two things.'),
        ]),
        map('gym', 'A gym, checking a member in.', ['Member', 'Course pass', 'Visit'], [
          step('s1', 'Staff look up the member by card.', { Member: 'R' }, 'Reads the member.'),
          step('s2', 'Staff check the member has a course pass.', { 'Course pass': 'R' }, 'Reads the pass.'),
          step('s3', 'Staff record the visit with the time.', { Visit: 'C' }, 'Creates the visit.'),
        ]),
        map('theatre', 'A theatre, selling seats.', ['Show', 'Seat', 'Booking'], [
          step('s1', 'The buyer picks a show from the list.', { Show: 'R' }, 'Reads the shows.'),
          step('s2', 'The site shows which seats are free for that show.', { Seat: 'R', Booking: 'R' }, 'Reads the seats, and the bookings to see which are taken.'),
          step('s3', 'The buyer books two seats.', { Booking: 'C' }, 'Creates bookings; seats themselves don’t change.'),
        ]),
        map('food', 'A food bank, a visit.', ['Household', 'Visit'], [
          step('s1', 'The volunteer finds the household.', { Household: 'R' }, 'Reads the household.'),
          step('s2', 'The volunteer updates the household size, which has changed.', { Household: 'U' }, 'Changes the record.'),
          step('s3', 'The volunteer records the visit with the parcels given.', { Visit: 'C' }, 'Creates the visit.'),
        ]),
        map('bike', 'A bike co-op, a repair from booking to collection.', ['Owner', 'Repair', 'Payment'], [
          step('s1', 'The desk records a new owner.', { Owner: 'C' }, 'Creates the owner.'),
          step('s2', 'The desk books the repair with a promised date.', { Repair: 'C' }, 'Creates the repair.'),
          step('s3', 'The mechanic marks the repair ready.', { Repair: 'U' }, 'Changes the record.'),
          step('s4', 'On collection the desk records the payment and marks the repair collected.', { Payment: 'C', Repair: 'U' }, 'Creates a payment, changes the repair.'),
        ]),
      ],
    },
    {
      id: 'gaps', label: 'Read the map', kind: 'practice', need: 4,
      teach: [
        'A finished map is checked column by column. A thing no step creates: how does its data get in? (Maybe a process is missing.) A thing created but never read or changed: why store it? A step that reads a thing its process only creates later: the order is wrong. A column that is really a detail: it belongs to a thing.',
        'Schema Studio’s 1.3 runs these checks on your map and lists them under the table.',
      ],
      prompt: 'What does the map tell you?',
      rounds: [
        gap('g1', ['Process', 'Member', 'Tool', 'Loan'], [['P1 Lend a tool', 'R', 'RU', 'C'], ['P2 Return a tool', '', 'U', 'RU'], ['P3 Join', 'C', '', '']],
          'No process creates a Tool.', 'Tools appear from nowhere: a process for adding tools is missing (the coordinator does it). Add it.'),
        gap('g2', ['Process', 'Café', 'Order', 'Feedback'], [['P1 Take an order', 'R', 'C', ''], ['P2 Deliver', 'R', 'RU', ''], ['P3 Ask for feedback', '', '', 'C'], ['P4 Add a café', 'C', '', '']],
          'Feedback is created and never read or changed.', 'If nobody reads feedback, why store it? Find who reads it (add that step) or drop it.'),
        gap('g3', ['Step', 'Member', 'Visit'], [['1 Record the visit', '', 'C'], ['2 Look up the member', 'R', '']],
          'The visit is recorded before the member is looked up.', 'The visit needs the member: look up first, then record. Steps out of order often hide a missing link.'),
        gap('g4', ['Process', 'Customer', 'Order', 'Phone number'], [['P1 Sign up', 'C', '', 'C'], ['P2 Order', 'R', 'C', 'R']],
          '“Phone number” is a detail, not a thing.', 'It describes a customer; it belongs in the Customer’s attributes, not as its own column on the map.'),
        gap('g5', ['Process', 'Household', 'Visit'], [['P1 Register', 'C', ''], ['P2 Visit', 'RU', 'C'], ['P3 Monthly report', 'R', 'R'], ['P4 Two-year clean-up', 'D', '']],
          'Nothing is wrong: every thing is created, used, and the delete has a process.', 'Created by P1 and P2, read and changed later, and removed by a named process.'),
        gap('g6', ['Process', 'Show', 'Seat', 'Booking'], [['P1 Sell seats', 'R', 'R', 'C'], ['P2 Refund', '', '', 'U'], ['P3 Add a show', 'C', '', '']],
          'No process creates a Seat.', 'Seats are set up once when the hall’s layout is entered: still a process (“Set up the seating plan”), or the seats have no source.'),
        gap('g7', ['Step', 'Tool', 'Repair'], [['1 Mark the tool fixed', 'U', ''], ['2 Find the open repair', '', 'R'], ['3 Write the date fixed', '', 'U']],
          'The tool is marked fixed before the repair is even found.', 'Find the repair, write the date, then mark the tool. The order matters when it becomes an app.'),
        gap('g8', ['Process', 'Repair', 'Owner', 'Mechanic'], [['P1 Book in', 'C', 'C', ''], ['P2 Repair', 'U', '', 'R'], ['P3 Collect', 'U', 'R', '']],
          'No process creates a Mechanic.', 'Mechanics are read but never added: who records a new mechanic? A small process is missing.'),
      ],
    },
    {
      id: 'wrap', label: 'Your 1.3', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'The map found what I forgot: we never said how a tool gets into the system. Adding tools is a process too: I do it when someone donates one.',
      ],
      closing: 'In Schema Studio’s 1.3, write each process as steps, pick the things each step touches (choose from the list, so spellings stay the same), set the letters, and list each step’s details. Then read the warnings under the CRUD table. Next sprint: the business rules, and where each is enforced.',
    },
  ],
}

// A one-step, one-thing round: which letters?
function lt(id, text, thing, want, why) {
  const all = ['C', 'R', 'U', 'D', 'R and U']
  const wrongs = {
    C: 'Nothing new is made.', R: 'Something changes, or is made, not only read.', U: 'Nothing that exists is changed.', D: 'Nothing is removed.',
    'R and U': 'Finding the row to change it is part of the change: just U. And here nothing is changed at all, or something is made.',
  }
  return { id, type: 'choose', case: text, question: `What does the step do to ${thing}?`, options: all.map(x => (x === want ? { text: x, correct: true, why } : { text: x, why: wrongs[x] })) }
}

// A finished map shown as a sheet: what does it tell you?
function gap(id, headers, rows, right, why) {
  const wrong = [
    ['No process creates a Tool.', 'Look at the columns that do have a C.'],
    ['Feedback is created and never read or changed.', 'Check that column again.'],
    ['The visit is recorded before the member is looked up.', 'Look at the step order again.'],
    ['“Phone number” is a detail, not a thing.', 'Look at what each column names.'],
    ['Nothing is wrong: every thing is created, used, and the delete has a process.', 'Something is missing or out of place.'],
    ['No process creates a Seat.', 'Look at which columns have a C.'],
    ['The tool is marked fixed before the repair is even found.', 'Read the steps in order.'],
    ['No process creates a Mechanic.', 'Look at which columns have a C.'],
  ].filter(([t]) => t !== right)
  // three wrong options, picked by a stable rule so each round differs
  const n = id.charCodeAt(id.length - 1)
  const picks = [wrong[n % wrong.length], wrong[(n + 2) % wrong.length], wrong[(n + 4) % wrong.length]]
  return { id, type: 'choose', sheet: { title: 'The CRUD map', headers, rows: rows.map(r => r.map(c => c || '–')) }, question: 'What does the map tell you?', options: [{ text: right, correct: true, why }, ...picks.map(([text, w]) => ({ text, why: w }))] }
}
