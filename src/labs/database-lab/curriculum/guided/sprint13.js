// Sprint 13: the end result (design document 1.4): the questions the finished database must
// answer, which tables each one needs, and whether a design can answer it at all.
const GOODQ = [{ id: 'good', label: 'A question the data can answer' }, { id: 'bad', label: 'Not answerable as written' }]
const NEED = [{ id: 'need', label: 'Needed' }, { id: 'skip', label: 'Not needed' }]
const FERN = 'Fernwood’s tables: member (member_id, name, phone, address, joined_on), tool (tool_id, tag_number, name, status), loan (loan_id, member_id, tool_id, out_on, due_on, returned_on), repair (repair_id, tool_id, fault, reported_on, fixed_on).'
const tables = (id, scene, question, items) => ({ id, type: 'sort', case: scene, question: `To answer “${question}”, which tables are needed?`, categories: NEED, items })
const can = (id, scene, question, right, why, wrongs) => ({ id, type: 'choose', case: scene, question: `Can it answer: “${question}”`, options: [{ text: right, correct: true, why }, ...wrongs.map(([text, w]) => ({ text, why: w }))] })

export default {
  id: 'sprint-13',
  number: 13,
  company: 'Fernwood Tool Library',
  title: 'What It Must Answer',
  subtitle: 'End-result questions, the tables behind them, and gaps',
  accent: '#0891b2',
  skills: ['queries', 'document'],
  headline: 'Write the questions first; then make sure the design can answer every one',
  intro: 'Section 1.4 says what the finished database delivers: a short description, the questions it must answer, and a checklist. The questions are the sharpest test of a design. If a question needs a fact no table holds, you have found a missing column before anyone built the app.',
  seedSql: '',
  stages: [
    {
      id: 'request', label: 'What Priya asks', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'Every Saturday I want to know which tools are overdue and who has them.',
        'The council asks how many different members borrowed something this year.',
        'Repair volunteers want the list of tools waiting for repair, oldest first.',
        'And honestly, I’d love to know if the library is doing well.',
      ],
      closing: 'The first three are questions the data can answer. The last is a feeling: it needs to be turned into questions (loans per month, members who came back) before it belongs in 1.4.',
    },
    {
      id: 'goodq', label: 'A real question?', kind: 'practice', need: 4,
      teach: [
        'An end-result question names what is counted or listed, for which things, over what period: “Which tools are overdue, and who has each one?”',
        'It is not answerable if it asks for an opinion (“is it going well?”), a fact the business never records (“why did they stop coming?”), or a prediction.',
      ],
      prompt: 'Sort each question.',
      rounds: [
        { id: 'q1', type: 'sort', case: 'Fernwood.', question: 'Answerable from the data?', categories: GOODQ, items: [
          { id: 'a', text: 'Which tools are overdue, and who has each one?', correct: 'good', why: 'Loans past their due date without a return, joined to members.' },
          { id: 'b', text: 'Is the library doing well?', correct: 'bad', why: 'An opinion; break it into counts (loans per month, active members).' },
          { id: 'c', text: 'How many different members borrowed at least once in 2026?', correct: 'good', why: 'Count distinct members over loans in a year.' },
          { id: 'd', text: 'Why do members stop borrowing?', correct: 'bad', why: 'The reason is never recorded; the data can show who stopped, not why.' },
        ] },
        { id: 'q2', type: 'sort', case: 'A gym.', question: 'Answerable from the data?', categories: GOODQ, items: [
          { id: 'a', text: 'How many visits were there each day last month?', correct: 'good', why: 'Count visits grouped by date.' },
          { id: 'b', text: 'Will we need more instructors next year?', correct: 'bad', why: 'A prediction; the data can show the trend that informs it.' },
          { id: 'c', text: 'Which members have not visited in 60 days?', correct: 'good', why: 'Members with no visit after a date.' },
          { id: 'd', text: 'Do members enjoy climbing here?', correct: 'bad', why: 'A feeling, not recorded.' },
        ] },
        { id: 'q3', type: 'sort', case: 'A bakery.', question: 'Answerable from the data?', categories: GOODQ, items: [
          { id: 'a', text: 'How many loaves of each product must be baked for Friday?', correct: 'good', why: 'Sum of order-line quantities for Friday’s orders, by product.' },
          { id: 'b', text: 'Which café spent the most last quarter?', correct: 'good', why: 'Sum of quantity × price per café over a period.' },
          { id: 'c', text: 'Is sourdough better than rye?', correct: 'bad', why: 'An opinion.' },
          { id: 'd', text: 'Which cafés are thinking of leaving?', correct: 'bad', why: 'Not recorded; at most, cafés whose orders are falling.' },
        ] },
        { id: 'q4', type: 'sort', case: 'A theatre.', question: 'Answerable from the data?', categories: GOODQ, items: [
          { id: 'a', text: 'How many seats are still free for Saturday’s show?', correct: 'good', why: 'Seats minus bookings for that show.' },
          { id: 'b', text: 'Was the play good?', correct: 'bad', why: 'An opinion.' },
          { id: 'c', text: 'What were ticket sales per show last season?', correct: 'good', why: 'Sum of bookings per show over a period.' },
          { id: 'd', text: 'Who will buy tickets next month?', correct: 'bad', why: 'A prediction.' },
        ] },
        { id: 'q5', type: 'sort', case: 'A food bank.', question: 'Answerable from the data?', categories: GOODQ, items: [
          { id: 'a', text: 'How many parcels were given out each month?', correct: 'good', why: 'Sum of parcels per month.' },
          { id: 'b', text: 'Are households better off than last year?', correct: 'bad', why: 'Not recorded; visits per household is the nearest fact.' },
          { id: 'c', text: 'Which households have visited more than 10 times this year?', correct: 'good', why: 'Count visits per household with a filter.' },
          { id: 'd', text: 'Is the food bank needed?', correct: 'bad', why: 'A judgement; the data can show demand.' },
        ] },
      ],
    },
    {
      id: 'tables', label: 'Which tables', kind: 'practice', need: 4,
      teach: [
        'For each question, follow the facts it mentions to their tables. A question about loans and members needs loan and member, and nothing else, however tempting it is to list every table.',
        'The Where column of Schema Studio’s 4.2 is filled from exactly this: the tables (and columns) each item uses.',
      ],
      prompt: 'Mark the tables each question needs.',
      rounds: [
        tables('t1', FERN, 'Which tools are overdue, and who has each one?', [
          { id: 'member', text: 'member', correct: 'need', why: 'Who has it: the member’s name.' },
          { id: 'tool', text: 'tool', correct: 'need', why: 'Which tool: its name.' },
          { id: 'loan', text: 'loan', correct: 'need', why: 'Overdue means due_on is past and returned_on is empty.' },
          { id: 'repair', text: 'repair', correct: 'skip', why: 'Nothing about repairs is asked.' },
        ]),
        tables('t2', FERN, 'How many different members borrowed at least once in 2026?', [
          { id: 'member', text: 'member', correct: 'skip', why: 'loan.member_id is enough to count distinct members; no member detail is asked.' },
          { id: 'tool', text: 'tool', correct: 'skip', why: 'Not part of the question.' },
          { id: 'loan', text: 'loan', correct: 'need', why: 'COUNT(DISTINCT member_id) over loans out in 2026.' },
          { id: 'repair', text: 'repair', correct: 'skip', why: 'Not part of the question.' },
        ]),
        tables('t3', FERN, 'Which tools are waiting for repair, oldest report first?', [
          { id: 'member', text: 'member', correct: 'skip', why: 'Not part of the question.' },
          { id: 'tool', text: 'tool', correct: 'need', why: 'The tool’s name.' },
          { id: 'loan', text: 'loan', correct: 'skip', why: 'Not part of the question.' },
          { id: 'repair', text: 'repair', correct: 'need', why: 'Open repairs (fixed_on empty), ordered by reported_on.' },
        ]),
        tables('t4', FERN, 'Which members joined this year but have never borrowed?', [
          { id: 'member', text: 'member', correct: 'need', why: 'joined_on, and the names.' },
          { id: 'tool', text: 'tool', correct: 'skip', why: 'Not part of the question.' },
          { id: 'loan', text: 'loan', correct: 'need', why: 'To find members with no loan (a LEFT JOIN or NOT EXISTS).' },
          { id: 'repair', text: 'repair', correct: 'skip', why: 'Not part of the question.' },
        ]),
        tables('t5', FERN, 'Which tools have broken more than twice?', [
          { id: 'member', text: 'member', correct: 'skip', why: 'Not part of the question.' },
          { id: 'tool', text: 'tool', correct: 'need', why: 'The tool’s name.' },
          { id: 'loan', text: 'loan', correct: 'skip', why: 'Breakages are repairs, not loans.' },
          { id: 'repair', text: 'repair', correct: 'need', why: 'Count repairs per tool.' },
        ]),
        tables('t6', 'A bakery: cafe (cafe_id, name), product (product_id, name, price), orders (order_id, cafe_id, deliver_on), order_line (order_id, product_id, quantity, price_charged).', 'How many of each product must be baked for Friday?', [
          { id: 'cafe', text: 'cafe', correct: 'skip', why: 'Which café ordered isn’t asked.' },
          { id: 'product', text: 'product', correct: 'need', why: 'The product’s name.' },
          { id: 'orders', text: 'orders', correct: 'need', why: 'deliver_on picks Friday’s orders.' },
          { id: 'order_line', text: 'order_line', correct: 'need', why: 'The quantities.' },
        ]),
        tables('t7', 'A theatre: production (production_id, title), show (show_id, production_id, starts_at), seat (seat_id, row_letter, number), booking (booking_id, show_id, seat_id, price).', 'How much did each production earn last season?', [
          { id: 'production', text: 'production', correct: 'need', why: 'The title to group by.' },
          { id: 'show', text: 'show', correct: 'need', why: 'Links bookings to productions, and dates the season.' },
          { id: 'seat', text: 'seat', correct: 'skip', why: 'Which seat isn’t asked.' },
          { id: 'booking', text: 'booking', correct: 'need', why: 'The prices to add up.' },
        ]),
      ],
    },
    {
      id: 'gaps', label: 'Can it answer?', kind: 'practice', need: 4,
      teach: [
        'Now the other direction: given a design, can it answer the question? If not, name the missing fact. That missing fact becomes a column (or a table), and a requirement in 1.2 that says why.',
      ],
      prompt: 'Read the design, then answer.',
      rounds: [
        can('c1', FERN, 'Which tools are overdue?', 'Yes: loans with due_on before today and returned_on empty.', 'Both dates are stored.', [
          ['No: there is no overdue column.', 'Overdue is worked out from the dates; storing it would go stale every midnight.'],
          ['No: tools don’t have a due date.', 'The due date belongs to the loan, which is right.'],
          ['Only by asking the volunteers.', 'The data has it.'],
        ]),
        can('c2', FERN, 'Which tools were donated by members?', 'No: nothing records who donated a tool. Add donated_by (a member, may be empty) to tool.', 'A missing fact, found before building.', [
          ['Yes: from the loan table.', 'Loans are borrowing, not giving.'],
          ['Yes: from tool.status.', 'Status is in, out or in repair.'],
          ['No: it can never be recorded.', 'It can, with one column.'],
        ]),
        can('c3', FERN, 'How long does a repair take on average?', 'Yes: fixed_on minus reported_on, averaged over fixed repairs.', 'Both dates are there.', [
          ['No: there is no duration column.', 'Worked out from the two dates.'],
          ['No: repairs have no dates.', 'They have reported_on and fixed_on.'],
          ['Yes: from loan.due_on.', 'Loans aren’t repairs.'],
        ]),
        can('c4', FERN, 'Which members live in the Eastside neighbourhood?', 'Not reliably: address is one free-text column. To answer it, store the neighbourhood (or postcode) as its own column.', 'Searching free text for “Eastside” misses spellings and finds street names.', [
          ['Yes: search the address for “Eastside”.', 'Fragile: “E. side”, “Eastside Road” in another area.'],
          ['No: addresses aren’t stored.', 'They are, as one text.'],
          ['Yes: from tool.name.', 'Tool names say nothing about where members live.'],
        ]),
        can('c5', 'A gym: member (member_id, name, joined_on), visit (visit_id, member_id, arrived_at).', 'How long do members stay per visit?', 'No: only the arrival time is stored. Add left_at to visit.', 'A duration needs both ends.', [
          ['Yes: from arrived_at.', 'One time can’t give a length.'],
          ['Yes: from joined_on.', 'That is when they joined the gym.'],
          ['No: it can’t be recorded.', 'Scanning out would record it.'],
        ]),
        can('c6', 'A bakery: product (product_id, name, price), order_line (order_id, product_id, quantity).', 'What did café X pay for its order on 3 March?', 'Not reliably: lines don’t store the price charged, and product.price may have changed since. Add price_charged to order_line.', 'The price on the day is a fact of the line (Sprint 4’s price problem).', [
          ['Yes: quantity × product.price.', 'Only if the price never changed.'],
          ['No: orders have no café.', 'The order table isn’t shown here; the price is the gap.'],
          ['Yes: from product.name.', 'Names aren’t prices.'],
        ]),
        can('c7', 'A food bank: household (household_id, size), visit (visit_id, household_id, visited_on, parcels).', 'How many parcels were given in March?', 'Yes: sum of parcels for visits in March.', 'Both are stored.', [
          ['No: there is no monthly total.', 'Totals are calculated, not stored.'],
          ['No: parcels are per household.', 'Parcels are recorded per visit, which is right.'],
          ['Only from the paper log.', 'The data has it.'],
        ]),
      ],
    },
    {
      id: 'wrap', label: 'Your 1.4', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'Six questions, each with the tables it needs, and one surprise: we wanted to thank donors, and nothing recorded them. That’s a column now, and a requirement.',
      ],
      closing: 'In Schema Studio’s 1.4, the Draft and Fill buttons start the description, questions and checklist from 1.2 and 1.3. Rewrite each question until it names what is counted, for what, over what period. Next sprint: from the nouns of all this to entities, attributes and what is left out.',
    },
  ],
}
