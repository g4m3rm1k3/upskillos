// Sprint 16: closing the document (4.1 decisions, 4.2 traceability): which choices to log and
// how, how each goal, requirement, rule and question is met and where, and what the schema
// cannot do by itself.
const LOG = [{ id: 'log', label: 'Log it in 4.1' }, { id: 'skip', label: 'No need to log' }]
const BY = [{ id: 'schema', label: 'The schema enforces it' }, { id: 'outside', label: 'Needs the app, a job or a person' }]
const pick = (id, scene, question, right, why, wrongs) => ({ id, type: 'choose', case: scene, question, options: [{ text: right, correct: true, why }, ...wrongs.map(([text, w]) => ({ text, why: w }))] })
const FERN = 'Fernwood’s final tables: member(member_id, name, phone, address, joined_on), category(category_id, name), tool(tool_id, tag_number, name, category_id, status, donated_by), loan(loan_id, member_id, tool_id, out_on, due_on, returned_on), repair(repair_id, tool_id, fault, reported_on, fixed_on).'

export default {
  id: 'sprint-16',
  number: 16,
  company: 'Fernwood Tool Library',
  title: 'Decisions and Proof',
  subtitle: 'The decision log, traceability, and what the schema can’t do',
  accent: '#0d9488',
  skills: ['document'],
  headline: 'Show your reasoning, then show that every need is met, and where',
  intro: 'Section 4.1 is the decision log: each choice where a reasonable designer could have gone another way, with the options and why you chose. Section 4.2 is the closing proof: one row per goal, Must requirement, rule and question, saying how the design meets it and which tables and columns do the work, followed by an honest list of what the schema does not do by itself.',
  seedSql: '',
  stages: [
    {
      id: 'worth', label: 'Worth logging?', kind: 'practice', need: 3,
      teach: [
        'Log a decision when there was a real alternative and the choice will matter later: a key choice, a table kept below 3NF on purpose, a rule left to the app, something left out. Don’t log what has no alternative (“every table has a primary key”).',
      ],
      prompt: 'Sort each choice.',
      rounds: [
        { id: 'w1', type: 'sort', case: 'Fernwood.', question: 'Log it?', categories: LOG, items: [
          { id: 'a', text: 'tool_id is a generated number, not the tag number, because tags get replaced when they wear out.', correct: 'log', why: 'A real alternative (the tag) rejected for a reason that matters.' },
          { id: 'b', text: 'Every table has a primary key.', correct: 'skip', why: 'No alternative: it’s the rule.' },
          { id: 'c', text: 'The three-tool limit is a trigger, not checked in the app.', correct: 'log', why: 'Could have been the app; the reason (scripts can’t skip it) is worth keeping.' },
          { id: 'd', text: 'Volunteer shifts are left out.', correct: 'log', why: 'Someone will ask; the log says it was decided.' },
        ] },
        { id: 'w2', type: 'sort', case: 'A bakery.', question: 'Log it?', categories: LOG, items: [
          { id: 'a', text: 'order_line keeps price_charged as well as product.price.', correct: 'log', why: 'Looks like a repeat; the log explains it is a different fact (the price on the day).' },
          { id: 'b', text: 'Column names are lowercase with underscores.', correct: 'skip', why: 'A convention, stated once in the notes, not a design decision.' },
          { id: 'c', text: 'Order totals are calculated, not stored.', correct: 'log', why: 'A stored total was an option; the reason (it goes stale) is worth recording.' },
          { id: 'd', text: 'Each café has a name.', correct: 'skip', why: 'A plain requirement, no alternative.' },
        ] },
        { id: 'w3', type: 'sort', case: 'A theatre.', question: 'Log it?', categories: LOG, items: [
          { id: 'a', text: 'booking’s key is (show_id, seat_id), not a booking number.', correct: 'log', why: 'A choice of key that also enforces “one seat per show”.' },
          { id: 'b', text: 'seat_row is TEXT.', correct: 'skip', why: 'The obvious type for a letter.' },
          { id: 'c', text: 'The show list shows the production title by joining, not by copying it onto show.', correct: 'skip', why: 'That is just 3NF; nothing to explain.' },
          { id: 'd', text: 'Refunds are kept as bookings with status refunded, not deleted.', correct: 'log', why: 'Deleting was an option; keeping history is a decision.' },
        ] },
        { id: 'w4', type: 'sort', case: 'A food bank.', question: 'Log it?', categories: LOG, items: [
          { id: 'a', text: 'Households are deleted 2 years after their last visit, by a monthly job.', correct: 'log', why: 'A retention choice with a legal reason.' },
          { id: 'b', text: 'visit has a foreign key to household.', correct: 'skip', why: 'Follows from the rule; nothing chosen.' },
          { id: 'c', text: 'Funder reports use a view without names.', correct: 'log', why: 'A privacy decision someone may question.' },
          { id: 'd', text: 'parcels is an INTEGER.', correct: 'skip', why: 'Obvious type.' },
        ] },
      ],
    },
    {
      id: 'entry', label: 'A good entry', kind: 'practice', need: 3,
      teach: [
        'A 4.1 entry has four parts: the decision (the question you faced), the options you considered, the choice, and the reason. The reason should point at a requirement, rule or risk, not at taste.',
      ],
      prompt: 'Pick the best log entry.',
      rounds: [
        pick('e1', 'Fernwood chose a generated tool_id over the tag number as tool’s key.', 'Which entry?',
          'Decision: tool’s primary key. Options: tag_number; a generated tool_id. Choice: tool_id. Reason: tags are replaced when worn (BR-03 says a tool keeps its history), so a tag can’t be the identity; tag_number stays UNIQUE.',
          'All four parts, and a reason tied to a rule.', [
            ['We used tool_id because it is better.', '“Better” isn’t a reason; no options listed.'],
            ['Decision: keys. Choice: numbers.', 'Too vague to help anyone later.'],
            ['tool_id INTEGER PRIMARY KEY', 'That’s the SQL, not the reasoning.'],
          ]),
        pick('e2', 'A bakery kept price_charged on order_line.', 'Which entry?',
          'Decision: where an order’s price lives. Options: read product.price; store price_charged per line. Choice: store it. Reason: prices change; invoices must show the price on the day (UR-04).',
          'Names the risk and the requirement.', [
            ['Denormalized for speed.', 'Wrong reason: it’s not about speed, and it isn’t a repeat of the same fact.'],
            ['Price is on the line.', 'States the result without the why.'],
            ['Decision: price. Choice: yes.', 'Not usable.'],
          ]),
        pick('e3', 'Fernwood put the three-tool limit in a trigger.', 'Which entry?',
          'Decision: where BR-02 (three open loans) is enforced. Options: the app; a trigger. Choice: trigger. Reason: the coordinator also loads loans from a spreadsheet script; a trigger stops both.',
          'Options and a concrete reason.', [
            ['Triggers are good practice.', 'General, not about this rule.'],
            ['BR-02 is in a trigger.', 'What, not why.'],
            ['We like triggers.', 'Taste, not a reason.'],
          ]),
        pick('e4', 'A theatre keeps refunded bookings with a status.', 'Which entry?',
          'Decision: what happens to a refunded booking. Options: delete it; keep it with status refunded. Choice: keep it. Reason: the season’s sales report must show refunds (Q4), and the seat becomes free because the uniqueness rule only counts active bookings.',
          'Options, choice and a reason tied to a question, with the consequence handled.', [
            ['Refunds are kept.', 'States the choice with no reason.'],
            ['Deleting is bad.', 'Not always; why here?'],
            ['status TEXT CHECK (status IN (\'active\', \'refunded\'))', 'SQL, not reasoning.'],
          ]),
      ],
    },
    {
      id: 'trace', label: 'Trace each item', kind: 'practice', need: 4,
      teach: [
        'Each 4.2 row: the item (G1, UR-03, BR-02, Q1), how the design meets it in one sentence, and where: the tables and columns. Schema Studio’s Fill button finds the tables each item names; you write the how.',
      ],
      prompt: 'Pick the right row.',
      rounds: [
        pick('t1', FERN, 'UR-02: “Desk volunteers need to see who has each tool and when it is due back.” Which row?',
          'How: each open loan links a tool to a member with its due date. Where: loan (member_id, tool_id, due_on, returned_on); member (name); tool (name).',
          'The mechanism and the exact columns.', [
            ['How: there is a loan table. Where: loan.', 'Doesn’t say how; misses member and tool.'],
            ['How: the app shows it. Where: the app.', 'The question is what in the design makes it possible.'],
            ['How: tool.status = out. Where: tool (status).', 'Status says it’s out, not who has it or when it’s due.'],
          ]),
        pick('t2', FERN, 'BR-01: “No two tools share a tag number.” Which row?',
          'How: UNIQUE constraint on the tag. Where: tool (tag_number).',
          'Names the constraint and the column.', [
            ['How: volunteers check the tags. Where: the desk.', 'The schema enforces it; say so.'],
            ['How: tool_id is the primary key. Where: tool (tool_id).', 'The key is tool_id; the tag needs its own UNIQUE.'],
            ['How: a trigger. Where: loan.', 'Wrong mechanism and table.'],
          ]),
        pick('t3', FERN, 'Q3: “Which tools are waiting for repair, oldest first?” Which row?',
          'How: open repairs (fixed_on empty) joined to their tool, ordered by reported_on. Where: repair (tool_id, reported_on, fixed_on); tool (name).',
          'The query path and the columns it uses.', [
            ['How: tool.status = in repair. Where: tool (status).', 'Gives which tools, but not the oldest report first.'],
            ['How: a report. Where: reports.', 'Not a table.'],
            ['How: ask the repair volunteers. Where: —', 'The data answers it.'],
          ]),
        pick('t4', FERN, 'G1: “Members can find out whether a tool is in without coming to the library.” Which row?',
          'How: each tool’s status (in, out, in repair) and, when out, its open loan’s due date can be read by the Member role. Where: tool (name, status); loan (due_on, returned_on).',
          'Connects the goal to the data and the role that reads it.', [
            ['How: a website. Where: the web.', 'The goal is met by data the website reads; name that data.'],
            ['How: members phone the desk. Where: —', 'That is today’s problem.'],
            ['How: all tables. Where: all tables.', 'Says nothing.'],
          ]),
        pick('t5', FERN, 'BR-04: “A tool in repair can’t be lent.” Which row?',
          'How: a trigger refuses a new loan when the tool’s status is in repair. Where: loan (tool_id); tool (status).',
          'The mechanism and both tables it reads.', [
            ['How: CHECK on loan. Where: loan.', 'A CHECK on loan can’t see the tool’s status.'],
            ['How: volunteers know. Where: —', 'Unenforced.'],
            ['How: foreign key. Where: loan (tool_id).', 'The FK makes sure the tool exists, not that it is available.'],
          ]),
        pick('t6', FERN, 'UR-05: “The coordinator needs to produce the yearly council report in one step.” Which row?',
          'How: loans dated in the year give the number of loans and COUNT(DISTINCT member_id); tools lent from COUNT(DISTINCT tool_id). Where: loan (member_id, tool_id, out_on).',
          'Shows the counts come from one table, nothing stored.', [
            ['How: a yearly_totals table. Where: yearly_totals.', 'Stored totals go stale; none was designed.'],
            ['How: Priya counts. Where: clipboard.', 'The old way.'],
            ['How: member table. Where: member (joined_on).', 'Joining isn’t borrowing.'],
          ]),
      ],
    },
    {
      id: 'outside', label: 'What the schema can’t do', kind: 'practice', need: 3,
      teach: [
        'Finish 4.2 honestly: some requirements need the application, a scheduled job, database accounts, or a person. Listing them is what makes the proof trustworthy.',
      ],
      prompt: 'Sort each item.',
      rounds: [
        { id: 'o1', type: 'sort', case: 'Fernwood.', question: 'Who enforces it?', categories: BY, items: [
          { id: 'a', text: 'No two tools share a tag number.', correct: 'schema', why: 'UNIQUE.' + ' The database refuses a duplicate.' },
          { id: 'b', text: 'Members get a reminder email the day before a tool is due.', correct: 'outside', why: 'Email is sent by the app or a scheduled job.' },
          { id: 'c', text: 'Every loan is for an existing member.', correct: 'schema', why: 'Foreign key with NOT NULL.' },
          { id: 'd', text: 'Tools get a yearly safety check.', correct: 'outside', why: 'A person checks; a report lists what is due.' },
        ] },
        { id: 'o2', type: 'sort', case: 'Fernwood.', question: 'Who enforces it?', categories: BY, items: [
          { id: 'a', text: 'Desk volunteers can’t read addresses.', correct: 'schema', why: 'A view without the column and GRANTs per role: the database refuses.' },
          { id: 'b', text: 'The desk laptop is locked when unattended.', correct: 'outside', why: 'A policy for people and devices.' },
          { id: 'c', text: 'A member can have at most three tools out.', correct: 'schema', why: 'A trigger in the database.' },
          { id: 'd', text: 'Backups run every night.', correct: 'outside', why: 'A scheduled job outside the schema.' },
        ] },
        { id: 'o3', type: 'sort', case: 'A bakery.', question: 'Who enforces it?', categories: BY, items: [
          { id: 'a', text: 'Quantity is at least 1.', correct: 'schema', why: 'A CHECK constraint.' },
          { id: 'b', text: 'Invoices are emailed on Fridays.', correct: 'outside', why: 'The app or a job sends them.' },
          { id: 'c', text: 'Orders for tomorrow close at 2 p.m.', correct: 'outside', why: 'Depends on the clock at entry time; the app refuses late orders (a trigger could, but the app shows the message).' },
          { id: 'd', text: 'Every line is for an existing product.', correct: 'schema', why: 'A foreign key.' },
        ] },
        { id: 'o4', type: 'sort', case: 'A food bank.', question: 'Who enforces it?', categories: BY, items: [
          { id: 'a', text: 'Household size is between 1 and 20.', correct: 'schema', why: 'A CHECK constraint.' },
          { id: 'b', text: 'Households unseen for 2 years are deleted.', correct: 'outside', why: 'A monthly job runs the delete.' },
          { id: 'c', text: 'Volunteers ask permission before recording dietary needs.', correct: 'outside', why: 'A person, at the desk.' },
          { id: 'd', text: 'Every visit is for a registered household.', correct: 'schema', why: 'A foreign key.' },
        ] },
      ],
    },
    {
      id: 'wrap', label: 'Your 4.1 and 4.2', kind: 'message',
      from: 'Priya Nair',
      paragraphs: [
        'Seven decisions with reasons, a row for every goal, requirement, rule and question, and a short list of what the database leaves to the app, the nightly job and me. I could hand this to the council.',
      ],
      closing: 'In Schema Studio’s 4.1, log each decision as you make it, not at the end; in 4.2, the Fill button adds every row and the tables each names, and you write each “how”. Last sprint: a new client, the whole document, with less help.',
    },
  ],
}
