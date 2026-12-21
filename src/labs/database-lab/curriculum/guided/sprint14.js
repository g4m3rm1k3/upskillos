// Sprint 14: candidates (design document 2.1): every noun from the earlier sections is
// decided as an entity, a junction, an attribute, or left out, with the reason written down.
const DEC = [{ id: 'entity', label: 'Entity' }, { id: 'junction', label: 'Entity (junction)' }, { id: 'attribute', label: 'Attribute' }, { id: 'out', label: 'Left out' }]
const sortc = (id, scene, items) => ({ id, type: 'sort', case: scene, question: 'Decide each candidate.', categories: DEC, items })
const reason = (id, scene, right, why, wrongs) => ({ id, type: 'choose', case: scene, question: 'Which reason belongs in the Reason column?', options: [{ text: right, correct: true, why }, ...wrongs.map(([text, w]) => ({ text, why: w }))] })

export default {
  id: 'sprint-14',
  number: 14,
  company: 'Fernwood Tool Library',
  title: 'From Nouns to Tables',
  subtitle: 'Candidates: entity, junction, attribute, or left out, and why',
  accent: '#059669',
  skills: ['relationships', 'document'],
  headline: 'Decide every noun on purpose, and write down why',
  intro: 'By now the document is full of nouns: member, tool, loan, due date, clipboard, donor, fault. Section 2.1 lists each one as a candidate and decides it: an entity (a table), a junction entity (a table that links two others in a many-to-many), an attribute (a column of some entity), or left out. The reason column is what a reviewer reads: it shows the decision was made, not stumbled into.',
  seedSql: '',
  stages: [
    {
      id: 'request', label: 'The noun list', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'From everything so far: member, tool, loan, repair, due date, tag number, the clipboard, donor, fault, number of loans this year, tool category (we have about 12: garden, woodwork, plumbing…), member’s age, volunteer shift.',
      ],
      closing: 'Every one gets a decision. Some are easy (member is an entity). Some take a moment: a count you can calculate is left out, a category with its own list may be an entity, and a person who is also a member is not a new table.',
    },
    {
      id: 'decide', label: 'Decide them', kind: 'practice', need: 5,
      teach: [
        'Entity: the business keeps many of them, tells them apart, and records details about each. Junction entity: links two entities that are many-to-many, often with facts of its own (the quantity on an order line). Attribute: one value describing one entity. Left out: derived (calculable from other data), out of scope, or not data at all.',
        'A detail that can have several values for one thing (a member’s several phone numbers) is not an attribute: it becomes its own entity.',
      ],
      prompt: 'Decide each candidate.',
      rounds: [
        sortc('d1', 'Fernwood.', [
          { id: 'a', text: 'loan', correct: 'entity', why: 'Many loans, each with dates, a member and a tool. (It links member and tool, but it is an event with its own life: an entity.)' },
          { id: 'b', text: 'due date', correct: 'attribute', why: 'One value describing one loan.' },
          { id: 'c', text: 'number of loans this year', correct: 'out', why: 'Derived: count the loans. A stored count goes wrong.' },
          { id: 'd', text: 'the clipboard', correct: 'out', why: 'Not data: what the database replaces.' },
        ]),
        sortc('d2', 'Fernwood.', [
          { id: 'a', text: 'tool category (about 12, each with a name and a shelf area)', correct: 'entity', why: 'A fixed list with its own details: a table, so spellings can’t drift.' },
          { id: 'b', text: 'tag number', correct: 'attribute', why: 'One value per tool.' },
          { id: 'c', text: 'member’s age', correct: 'out', why: 'Derived from date of birth, and goes stale every birthday. (Store date of birth if it’s needed.)' },
          { id: 'd', text: 'fault', correct: 'attribute', why: 'Describes one repair.' },
        ]),
        sortc('d3', 'Fernwood.', [
          { id: 'a', text: 'donor (a member who gave a tool)', correct: 'attribute', why: 'A donor is a member already: tool.donated_by is a foreign key column to member, not a new table.' },
          { id: 'b', text: 'volunteer shift', correct: 'out', why: 'Out of scope: Priya schedules shifts elsewhere. Written down so nobody adds it later by accident.' },
          { id: 'c', text: 'repair', correct: 'entity', why: 'Many repairs per tool, each with its own dates and fault.' },
          { id: 'd', text: 'member’s phone numbers (some give two)', correct: 'entity', why: 'Several values for one member: a phone table, one row per number.' },
        ]),
        sortc('d4', 'A bakery.', [
          { id: 'a', text: 'order line (a product and quantity on an order)', correct: 'junction', why: 'Links orders and products, many-to-many, with its own quantity and price.' },
          { id: 'b', text: 'café', correct: 'entity', why: 'Many cafés with details.' },
          { id: 'c', text: 'order total', correct: 'out', why: 'Derived: sum the lines.' },
          { id: 'd', text: 'product price', correct: 'attribute', why: 'One current value per product.' },
        ]),
        sortc('d5', 'A theatre.', [
          { id: 'a', text: 'booking (a seat for a show)', correct: 'junction', why: 'Links shows and seats, many-to-many, with its own price and buyer.' },
          { id: 'b', text: 'seat row letter', correct: 'attribute', why: 'Describes one seat.' },
          { id: 'c', text: 'seats left', correct: 'out', why: 'Derived: seats minus bookings.' },
          { id: 'd', text: 'production', correct: 'entity', why: 'Many productions, each with many shows.' },
        ]),
        sortc('d6', 'A gym.', [
          { id: 'a', text: 'member', correct: 'entity', why: 'Many members with details.' },
          { id: 'b', text: 'course pass date', correct: 'attribute', why: 'One value per pass (or per member, if there is only one course).' },
          { id: 'c', text: 'the door scanner', correct: 'out', why: 'Hardware, not data.' },
          { id: 'd', text: 'class attendance (members in classes)', correct: 'junction', why: 'Members attend many classes; classes have many members.' },
        ]),
        sortc('d7', 'A food bank.', [
          { id: 'a', text: 'household', correct: 'entity', why: 'Many households with details.' },
          { id: 'b', text: 'dietary needs (a household can have several: halal, no nuts…)', correct: 'entity', why: 'Several values for one household: a table of needs, one row each (with a fixed list of need types, linked by a junction).' },
          { id: 'c', text: 'household size', correct: 'attribute', why: 'One value per household.' },
          { id: 'd', text: 'total parcels this year', correct: 'out', why: 'Derived: sum the visits.' },
        ]),
        sortc('d8', 'A bike co-op.', [
          { id: 'a', text: 'parts used on a repair (a repair uses many parts; a part is used in many repairs)', correct: 'junction', why: 'Many-to-many, with the quantity used.' },
          { id: 'b', text: 'owner’s phone', correct: 'attribute', why: 'One number per owner here.' },
          { id: 'c', text: 'mechanic', correct: 'entity', why: 'Several mechanics, each with a name and repairs.' },
          { id: 'd', text: 'days until promised date', correct: 'out', why: 'Derived from the date, and stale tomorrow.' },
        ]),
      ],
    },
    {
      id: 'reasons', label: 'The reason', kind: 'practice', need: 4,
      teach: [
        'A good reason names the test that decided it: “many, with their own details”, “one value describing X”, “derived from Y”, “many-to-many between X and Y”, “out of scope: handled by Z”. And it links to the requirement or rule that made it necessary (the Traces to column).',
      ],
      prompt: 'Pick the reason a reviewer would accept.',
      rounds: [
        reason('r1', 'Fernwood: “number of loans this year” → Left out.', 'Derived: COUNT of loans in the year; storing it would go out of date with every loan.', 'Names the rule (derived) and the risk.', [
          ['Not needed.', 'It is needed for the council report; it just isn’t stored.'],
          ['Too hard to store.', 'It’s easy to store; that is the problem.'],
          ['Priya said so.', 'A source, not a reason.'],
        ]),
        reason('r2', 'Fernwood: “tool category” → Entity.', 'A fixed list of about 12 categories with names and shelf areas; a table stops misspellings and lets a category be renamed in one place.', 'The test (a list with details) and the benefit.', [
          ['Categories are important.', 'Importance doesn’t decide entity versus attribute.'],
          ['Because it is a noun.', 'Every candidate is a noun.'],
          ['To have more tables.', 'More tables isn’t a goal.'],
        ]),
        reason('r3', 'Fernwood: “donor” → Attribute (tool.donated_by → member).', 'A donor is always a member, so a foreign key to member records it without a second copy of member details.', 'Avoids duplicating people.', [
          ['Donors are rare.', 'How often it happens doesn’t decide the structure.'],
          ['Donors don’t matter.', 'They do: the thank-you letters.'],
          ['A donor table is simpler.', 'It would copy names and phones that are already in member.'],
        ]),
        reason('r4', 'A bakery: “order line” → Entity (junction).', 'Orders and products are many-to-many; each line records the quantity and the price charged that day.', 'Names the relationship and its own facts.', [
          ['Lines are part of an order.', 'True, but it doesn’t say why it needs its own table.'],
          ['Products have lines.', 'Says nothing about many-to-many.'],
          ['It was in the spreadsheet.', 'The spreadsheet isn’t the design.'],
        ]),
        reason('r5', 'Fernwood: “volunteer shift” → Left out.', 'Out of scope: shifts are planned in the volunteers’ group chat; no requirement needs them (see 1.2 Won’t).', 'Out of scope, where it lives instead, and the trace.', [
          ['Shifts are boring.', 'An opinion.'],
          ['Too many shifts.', 'Volume isn’t a reason to leave something out.'],
          ['Not a noun.', 'It is a noun; it’s out of scope.'],
        ]),
        reason('r6', 'A food bank: “dietary needs” → Entity.', 'A household can have several needs; one column can’t hold a list (1NF), so needs get their own rows.', 'Multi-valued, and the normal form that forbids a list.', [
          ['Needs are medical.', 'Sensitive, maybe, but that is about permissions, not structure.'],
          ['There are many households.', 'Says nothing about needs.'],
          ['Use a comma-separated column.', 'That is the 1NF problem itself.'],
        ]),
      ],
    },
    {
      id: 'model', label: 'Why this model', kind: 'practice', need: 3,
      teach: [
        'Before any candidate is decided, know why a relational model fits at all: usually an entity-relationship model, normalized to 3NF, drawn in crow’s foot notation. The reason comes from the client: many related things, rules that must hold, questions that join them.',
      ],
      prompt: 'Pick the reason that fits the client.',
      rounds: [
        reason('m1', 'Fernwood: members, tools, loans and repairs, all related, with rules (three-tool limit, unique tags) and questions that join them.', 'An ER model in 3NF: the data is several related things, each fact stored once, with rules the database can enforce.', 'Ties the choice to this client’s data.', [
          ['A spreadsheet, because Priya knows spreadsheets.', 'The clipboard and spreadsheet are what failed: no rules, repeated facts.'],
          ['A single table with all columns.', 'Repeats every member’s details on every loan.'],
          ['Whatever is newest.', 'Not a reason.'],
        ]),
        reason('m2', 'A bakery: cafés, products, orders and lines, prices that change, invoices that must match.', 'An ER model in 3NF, with the price charged kept on each order line so history stays true.', 'Fits the related data and names the one deliberate extra fact.', [
          ['One big order table.', 'Repeats café and product details on every row.'],
          ['A text file per order.', 'No way to total or check across orders.'],
          ['No model needed.', 'Every database has a model; the question is whether it was chosen.'],
        ]),
        reason('m3', 'A gym: members, passes, visits; check-in must refuse untrained members.', 'An ER model in 3NF, so the check-in rule can be enforced by a foreign key and constraints.', 'Links the model to the rule that matters most.', [
          ['A list of names on paper.', 'Can’t refuse anything.'],
          ['A spreadsheet with a column per visit.', 'Columns per visit grow forever and break 1NF.'],
          ['A model with as few tables as possible.', 'Fewest tables isn’t the goal; one fact in one place is.'],
        ]),
        reason('m4', 'A theatre: shows, seats, bookings; a seat can never be sold twice.', 'An ER model in 3NF, so UNIQUE (show, seat) on bookings enforces the most important rule.', 'The model makes the rule enforceable.', [
          ['A seat map image.', 'An image can’t refuse a double booking.'],
          ['One booking table with seats as a list.', 'Lists in a cell can’t be made unique.'],
          ['No rules needed: staff are careful.', 'Careful people still double-book at 7:55 p.m.'],
        ]),
      ],
    },
    {
      id: 'wrap', label: 'Your 2.1', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'Thirteen nouns, thirteen decisions, each with a reason. Category became a table, donor became a column, age and counts are calculated, shifts are out. I can see why every table exists.',
      ],
      closing: 'In Schema Studio’s 2.1, “Fill from 1.3, Scratch and tables” lists the candidates for you; you make each decision and write each reason. Next sprint: the dependency diagrams that prove each table is in 3NF.',
    },
  ],
}
