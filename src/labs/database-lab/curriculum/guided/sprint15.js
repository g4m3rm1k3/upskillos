// Sprint 15: dependency diagrams (design document 3.5): reading each arrow as full, partial or
// transitive, naming the normal form, splitting, and what the report shows for each table.
const ARROW = [{ id: 'full', label: 'Full: on the whole key' }, { id: 'partial', label: 'Partial (breaks 2NF)' }, { id: 'transitive', label: 'Transitive (breaks 3NF)' }]
const arrows = (id, table, key, items) => ({ id, type: 'sort', case: `Table ${table}, key ${key}.`, question: 'What kind of dependency is each arrow?', categories: ARROW, items })
const NF = ['1NF only', '2NF, not 3NF', '3NF']
const nf = (id, diagram, want, why, wrongs) => ({ id, type: 'choose', code: diagram, question: 'Which normal form is this table in?', options: NF.map(x => (x === want ? { text: x, correct: true, why } : { text: x, why: wrongs[x] })) })

export default {
  id: 'sprint-15',
  number: 15,
  company: 'Fernwood Tool Library',
  title: 'Dependency Diagrams',
  subtitle: 'Full, partial and transitive arrows; one diagram per table',
  accent: '#7c3aed',
  skills: ['normalization', 'document'],
  headline: 'Draw what decides what: the diagram is the proof of 3NF',
  intro: 'Section 3.5 proves each table is in 3NF with a dependency diagram: the table’s columns in a row, the key marked, and an arrow from each determinant to what it decides. Arrows from the whole key are fine. An arrow from part of a key (partial) breaks 2NF; an arrow from a non-key column (transitive) breaks 3NF. A table already in 3NF needs one diagram; a table that was split shows the series from 1NF to 3NF.',
  seedSql: '',
  stages: [
    {
      id: 'read', label: 'Read the arrows', kind: 'practice', need: 5,
      teach: [
        'For each arrow, look at where it starts. The whole key: full. Part of a key of several columns: partial. A column that is not part of the key: transitive (the key decides it, and it decides the next).',
        'A key of one column can’t have a partial dependency: there is no “part” of it.',
      ],
      example: 'loan( loan_id*, member_id, member_name, tool_id, out_on )\n  loan_id   → member_id, tool_id, out_on     full\n  member_id → member_name                    transitive: member_name hangs off a non-key column',
      prompt: 'Classify each arrow.',
      rounds: [
        arrows('a1', 'loan(loan_id, member_id, member_name, tool_id, out_on)', 'loan_id', [
          { id: 'x', text: 'loan_id → member_id, tool_id, out_on', correct: 'full', why: 'Starts at the whole key.' },
          { id: 'y', text: 'member_id → member_name', correct: 'transitive', why: 'Starts at a non-key column.' },
        ]),
        arrows('a2', 'repair_part(repair_id, part_id, qty_used, part_name)', '(repair_id, part_id)', [
          { id: 'x', text: 'repair_id, part_id → qty_used', correct: 'full', why: 'The quantity used depends on both.' },
          { id: 'y', text: 'part_id → part_name', correct: 'partial', why: 'Starts at part of the key.' },
        ]),
        arrows('a3', 'tool(tool_id, tag_number, name, category_id, category_name)', 'tool_id', [
          { id: 'x', text: 'tool_id → tag_number, name, category_id', correct: 'full', why: 'Starts at the key.' },
          { id: 'y', text: 'category_id → category_name', correct: 'transitive', why: 'category_id is not the key.' },
        ]),
        arrows('a4', 'order_line(order_id, product_id, quantity, price_charged, product_name, order_date)', '(order_id, product_id)', [
          { id: 'x', text: 'order_id, product_id → quantity, price_charged', correct: 'full', why: 'Facts of the line: both keys needed.' },
          { id: 'y', text: 'product_id → product_name', correct: 'partial', why: 'Only the product part of the key.' },
          { id: 'z', text: 'order_id → order_date', correct: 'partial', why: 'Only the order part of the key.' },
        ]),
        arrows('a5', 'visit(visit_id, household_id, household_size, visited_on, parcels)', 'visit_id', [
          { id: 'x', text: 'visit_id → household_id, visited_on, parcels', correct: 'full', why: 'From the key.' },
          { id: 'y', text: 'household_id → household_size', correct: 'transitive', why: 'From a non-key column.' },
        ]),
        arrows('a6', 'booking(show_id, seat_id, price, show_starts_at, seat_row)', '(show_id, seat_id)', [
          { id: 'x', text: 'show_id, seat_id → price', correct: 'full', why: 'A booking’s price depends on both.' },
          { id: 'y', text: 'show_id → show_starts_at', correct: 'partial', why: 'Part of the key.' },
          { id: 'z', text: 'seat_id → seat_row', correct: 'partial', why: 'Part of the key.' },
        ]),
        arrows('a7', 'class_attendance(member_id, class_id, attended_on, instructor_id, instructor_name)', '(member_id, class_id, attended_on)', [
          { id: 'x', text: 'member_id, class_id, attended_on → instructor_id', correct: 'full', why: 'Who taught that member that class that day: the whole key.' },
          { id: 'y', text: 'instructor_id → instructor_name', correct: 'transitive', why: 'From a non-key column.' },
        ]),
        arrows('a8', 'member(member_id, name, phone, joined_on)', 'member_id', [
          { id: 'x', text: 'member_id → name, phone, joined_on', correct: 'full', why: 'Everything from the key: this table is already in 3NF.' },
        ]),
      ],
    },
    {
      id: 'forms', label: 'Which normal form', kind: 'practice', need: 4,
      teach: [
        'A table is in 3NF when every arrow is full. One partial arrow and it is at most 1NF. No partial arrows but one transitive: 2NF, not 3NF.',
      ],
      prompt: 'Read the diagram, name the form.',
      rounds: [
        nf('n1', 'member( member_id*, name, phone, joined_on )\n  member_id → name, phone, joined_on', '3NF', 'Every arrow starts at the key.', { '1NF only': 'No partial arrow.', '2NF, not 3NF': 'No transitive arrow.' }),
        nf('n2', 'tool( tool_id*, name, category_id, category_name )\n  tool_id → name, category_id\n  category_id → category_name', '2NF, not 3NF', 'One transitive arrow, no partial ones (the key is one column).', { '1NF only': 'A single-column key can’t have a partial dependency.', '3NF': 'category_id → category_name is transitive.' }),
        nf('n3', 'repair_part( repair_id*, part_id*, qty_used, part_name )\n  repair_id, part_id → qty_used\n  part_id → part_name', '1NF only', 'part_id → part_name is partial: it breaks 2NF.', { '2NF, not 3NF': 'There is a partial arrow.', '3NF': 'There is a partial arrow.' }),
        nf('n4', 'loan( loan_id*, member_id, tool_id, out_on, due_on, returned_on )\n  loan_id → member_id, tool_id, out_on, due_on, returned_on', '3NF', 'All from the key; member and tool details live in their own tables.', { '1NF only': 'No partial arrow.', '2NF, not 3NF': 'No transitive arrow.' }),
        nf('n5', 'order_line( order_id*, product_id*, quantity, price_charged )\n  order_id, product_id → quantity, price_charged', '3NF', 'Both facts need the whole key.', { '1NF only': 'No partial arrow.', '2NF, not 3NF': 'No transitive arrow.' }),
        nf('n6', 'visit( visit_id*, household_id, household_size, parcels )\n  visit_id → household_id, parcels\n  household_id → household_size', '2NF, not 3NF', 'One transitive arrow.', { '1NF only': 'Single-column key: no partial arrows possible.', '3NF': 'household_id → household_size is transitive.' }),
        nf('n7', 'booking( show_id*, seat_id*, price, seat_row )\n  show_id, seat_id → price\n  seat_id → seat_row', '1NF only', 'seat_id → seat_row is partial.', { '2NF, not 3NF': 'A partial arrow means not 2NF.', '3NF': 'A partial arrow means not even 2NF.' }),
      ],
    },
    {
      id: 'split', label: 'Split them', kind: 'fd',
      teach: [
        'Now do it from the dependencies: pick each table’s key, then for every other column say what decides it and whether that is fine, breaks 2NF or breaks 3NF. The split follows. One of these tables is already in 3NF: it needs no split, and its single diagram is the proof.',
      ],
      problems: [
        {
          id: 'loans', title: 'Fernwood’s old loan sheet',
          note: 'One row per loan, copied from the spreadsheet.',
          columns: ['loan_id', 'tool_tag', 'tool_name', 'category_id', 'category_name', 'member_id', 'member_name', 'out_on'],
          rows: [
            ['1', 'T-014', 'Cordless drill', 'C2', 'Power tools', 'M7', 'Ana Ruiz', '2026-03-07'],
            ['2', 'T-031', 'Ladder 3m', 'C5', 'Access', 'M7', 'Ana Ruiz', '2026-03-07'],
            ['3', 'T-014', 'Cordless drill', 'C2', 'Power tools', 'M9', 'Ben Osei', '2026-03-14'],
          ],
          fds: [
            'loan_id → tool_tag, member_id, out_on',
            'tool_tag → tool_name, category_id',
            'category_id → category_name',
            'member_id → member_name',
          ],
          names: { loan_id: 'Loan', tool_tag: 'Tool', category_id: 'Category', member_id: 'Member' },
        },
        {
          id: 'parts', title: 'Parts used in repairs',
          note: 'One row per part used in a repair.',
          columns: ['repair_id', 'part_id', 'qty_used', 'part_name', 'fault'],
          rows: [
            ['R1', 'P3', '2', 'Drill chuck', 'Chuck slips'],
            ['R1', 'P8', '1', 'Carbon brush', 'Chuck slips'],
            ['R2', 'P3', '1', 'Drill chuck', 'Won’t grip'],
          ],
          fds: [
            'repair_id, part_id → qty_used',
            'part_id → part_name',
            'repair_id → fault',
          ],
          names: { 'repair_id,part_id': 'Repair part', part_id: 'Part', repair_id: 'Repair' },
        },
        {
          id: 'members', title: 'Members',
          note: 'The member table as designed.',
          columns: ['member_id', 'name', 'phone', 'joined_on'],
          rows: [
            ['M7', 'Ana Ruiz', '555-0142', '2025-09-01'],
            ['M9', 'Ben Osei', '555-0177', '2026-01-12'],
          ],
          fds: ['member_id → name, phone, joined_on'],
          names: { member_id: 'Member' },
        },
      ],
    },
    {
      id: 'report', label: 'What the report shows', kind: 'practice', need: 4,
      teach: [
        'In the document, each final table gets its dependency diagram. A table that was in 3NF from the start: one diagram, labelled 3NF. A table that was split: the diagrams in order (1NF with its partial and transitive arrows marked, then 2NF, then 3NF), so the reader sees each step. Under each, a caption names it.',
        'Schema Studio draws these in its Normalization tab and puts them in 3.5 of the Word and Markdown exports.',
      ],
      prompt: 'Pick what the report should show.',
      rounds: [
        show('s1', 'member: every arrow from member_id, never split.', 'One diagram, labelled 3NF, captioned “Dependency diagram: member (3NF)”.', 'Already in 3NF: one diagram is the proof.'),
        show('s2', 'The old loan sheet, split into loan, tool, category and member.', 'The series: the 1NF sheet with its transitive arrows marked, then the 3NF tables, each with its own diagram.', 'The reader sees what was wrong and how each split fixed it.'),
        show('s3', 'repair_part, which had partial arrows, split into repair_part, part and repair.', 'The 1NF table with both partial arrows marked, then each resulting table’s diagram.', 'Shows the 2NF problem and its fix.'),
        show('s4', 'category: category_id → name, shelf_area. Never split.', 'One diagram, labelled 3NF.', 'A small table still gets its proof.'),
        show('s5', 'visit, which had household_id → household_size, split into visit and household.', 'The 2NF table with the transitive arrow marked, then visit and household in 3NF.', 'Shows the 3NF problem and its fix.'),
        show('s6', 'loan as designed: loan_id → member_id, tool_id, out_on, due_on, returned_on.', 'One diagram, labelled 3NF.', 'All arrows from the key.'),
      ],
    },
    {
      id: 'wrap', label: 'Your 3.5', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'So the old sheet had a tool’s name on every loan and a category’s name on every tool row, and the diagrams show exactly which arrow caused each. The member table was fine all along, and one diagram says so.',
      ],
      closing: 'In Schema Studio, the Normalization tab draws each table’s diagram from the dependencies you tick; the exports put them in 3.5 as captioned figures. Next sprint: the decision log and the traceability table that close the document.',
    },
  ],
}

function show(id, scene, right, why) {
  return { id, type: 'choose', case: scene, question: 'What goes in 3.5 for it?', options: [
    { text: right, correct: true, why },
    { text: 'Nothing: the SQL is enough.', why: 'The SQL shows the tables, not why they are in 3NF; the diagram is the proof.' },
    { text: 'A list of its columns.', why: 'A list shows no arrows, so it proves nothing about dependencies.' },
    { text: 'The 1NF, 2NF and 3NF diagrams, even if they are all the same.', why: 'Three identical diagrams labelled 1NF, 2NF and 3NF suggest a problem that never existed. One for a table that was always in 3NF; the series only for a table that was split.' },
  ].filter((o, i, all) => i === 0 || o.text !== right) }
}
