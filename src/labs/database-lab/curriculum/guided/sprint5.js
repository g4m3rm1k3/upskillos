// Sprint 5: answering questions with SQL: JOIN, expressions, GROUP BY, WHERE, LEFT JOIN, views.
// Each query is graded by the rows it returns, never by how it is written.
import { FULL_DATA, FULL_SCHEMA } from './harborline.js'
import { lastResult, objectExists, rows, sameRows } from '../../guided/sqlChecks.js'

const ORDERS_WITH_NAMES = 'SELECT o.order_id, c.full_name, o.order_date, o.status FROM orders o JOIN customers c ON c.customer_id = o.customer_id;'
const LINE_TOTALS = 'SELECT oi.order_id, p.name, oi.quantity, oi.unit_price, oi.quantity * oi.unit_price AS line_total FROM order_items oi JOIN products p ON p.product_id = oi.product_id;'
const SPENT_ALL = `SELECT c.customer_id, c.full_name, SUM(oi.quantity * oi.unit_price) AS total_spent
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
GROUP BY c.customer_id, c.full_name;`
const REVENUE = `SELECT c.customer_id, c.full_name, SUM(oi.quantity * oi.unit_price) AS total_spent
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status <> 'cancelled'
GROUP BY c.customer_id, c.full_name;`
const DORMANT = `SELECT c.customer_id, c.full_name, c.email
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL;`

// A check that the learner's query returned the same rows as `expectedSql`, in any order.
function sameAnswer(expectedSql, label, explain = () => '') {
  return async ({ db, result }) => {
    const got = lastResult(result)
    const want = rows(db, expectedSql)
    if (!got) return [{ label, pass: false, why: 'Your SQL ran, but returned no table. Is there a SELECT in it?' }]
    const widthOk = got.columns.length === want[0].length
    const pass = widthOk && sameRows(got.values, want)
    let why = ''
    if (!widthOk) why = `Your query returned ${got.columns.length} column(s); the question asks for ${want[0].length}.`
    else if (!pass) why = explain(got.values) || `Your query returned ${got.values.length} row(s); the right answer has ${want.length}. Compare them row by row.`
    return [{ label, pass, why }]
  }
}

export default {
  id: 'sprint-5',
  number: 5,
  company: 'Harborline Craft Supply',
  title: 'Executive Reports',
  subtitle: 'JOIN, GROUP BY, WHERE, LEFT JOIN, views',
  accent: '#2563eb',
  skills: ['queries', 'sql'],
  headline: 'Normalising split the facts apart; queries put them back together',
  intro: 'A full quarter of orders is in the database: five orders, six order lines, four customers (one of them hasn’t ordered yet), and the compass now costs $52. Each stage is one small query, built on the one before.',
  seedSql: `${FULL_SCHEMA}\n${FULL_DATA}`,
  requirements: [
    { id: 'R17', text: 'Revenue per customer: what each customer has spent, at the prices they actually paid, not counting cancelled orders.' },
    { id: 'R18', text: 'A dormant customer is one with no orders at all.' },
    { id: 'R19', text: 'Quantities are more than zero; prices are never negative; a status is one of pending, paid, shipped or cancelled.' },
    { id: 'R20', text: 'A checkout either happens completely (stock reduced and order saved) or not at all.' },
    { id: 'R21', text: 'Text typed by a user is never run as SQL.' },
    { id: 'R22', text: 'Each role can do only what its job needs.' },
  ],
  stages: [
    {
      id: 'request', label: 'The request', kind: 'message',
      messages: [
        { from: 'Maya Chen, founder', paragraphs: ['Who are my best customers? And who signed up and never bought anything? Marketing will send those a welcome coupon.', 'Could the report come out as a PDF?'] },
        { from: 'Elena Vance, accounting', paragraphs: ['Cancelled orders don’t count as revenue: that money never came in. And use what people actually paid.'] },
      ],
    },
    {
      id: 'translate', label: 'Pin it down', kind: 'choose',
      showRequirements: 'Requirements, version 5',
      prompt: 'A report is only as right as its definition. Pin down exactly what each one means.',
      items: [
        {
          id: 'r17', req: 'R17', quote: 'Who are my best customers? … Cancelled orders don’t count … use what people actually paid.',
          options: [
            { text: 'For each customer: the sum of quantity × unit_price over their order lines, leaving out cancelled orders.', correct: true, why: 'Right: unit_price (what was paid, R14), and the cancelled ones left out.' },
            { text: 'For each customer: the sum of quantity × current_price over all their order lines.', correct: false, why: 'Two mistakes: today’s price instead of the price paid, and cancelled orders counted.' },
            { text: 'For each customer: how many orders they placed.', correct: false, why: 'Best by money, not by number of orders: one big order can be worth more than five small ones.' },
          ],
        },
        {
          id: 'r18', req: 'R18', quote: 'Who signed up and never bought anything?',
          options: [
            { text: 'Customers with no orders at all.', correct: true, why: 'Right: no order rows, cancelled or otherwise.' },
            { text: 'Customers whose orders were all cancelled.', correct: false, why: 'They did order. Maya asked about people who never bought anything; if she wants this group too, ask her.' },
          ],
        },
        {
          id: 'pdf', quote: 'Could the report come out as a PDF?',
          options: [
            { text: 'That’s for the app: the database returns rows, and the app can turn them into a PDF.', correct: true, why: 'Right: not a database requirement.' },
            { text: 'Store each report as a PDF in a table.', correct: false, why: 'A stored PDF is out of date the next time an order arrives. Store the facts; produce the report on demand.' },
          ],
        },
      ],
    },
    {
      id: 'join', label: 'JOIN', kind: 'sql',
      teach: [
        'SELECT picks columns, FROM names a table. A JOIN puts the rows of two tables side by side wherever a condition holds: here, wherever the order’s customer_id equals the customer’s customer_id.',
        'Short names after a table (orders o) save typing: o.status means the status column of orders.',
      ],
      example: 'SELECT p.name, s.name, s.country\nFROM products p\nJOIN suppliers s ON s.supplier_id = p.supplier_id;',
      prompt: 'List every order with its customer’s name: order_id, full_name, order_date, status.',
      starter: 'SELECT order_id, order_date, status\nFROM orders;\n',
      hints: ['Add JOIN customers c ON c.customer_id = o.customer_id after FROM orders o, then put c.full_name in the column list.'],
      solution: ORDERS_WITH_NAMES,
      checks: sameAnswer(ORDERS_WITH_NAMES, 'Every order, with its customer’s name.'),
    },
    {
      id: 'lines', label: 'Calculate', kind: 'sql',
      teach: ['A column can be a calculation. AS gives it a name.'],
      example: 'SELECT name, current_price, current_price * 1.2 AS price_with_tax\nFROM products;',
      prompt: 'Every order line with its total: order_id, the product’s name, quantity, unit_price, and quantity × unit_price as line_total.',
      starter: 'SELECT order_id, quantity, unit_price\nFROM order_items;\n',
      hints: ['You need the products table for the name: JOIN products p ON p.product_id = oi.product_id.', 'The last column is oi.quantity * oi.unit_price AS line_total.'],
      solution: LINE_TOTALS,
      checks: sameAnswer(LINE_TOTALS, 'Every line, with what it cost.', got => (got.some(r => r[4] === 104) ? 'One line comes to 104: that’s today’s compass price. Use unit_price, what was paid (R14).' : '')),
    },
    {
      id: 'group', label: 'GROUP BY', kind: 'sql',
      teach: [
        'GROUP BY collapses rows that share a value into one row per group; SUM, COUNT, AVG then work over each group.',
        'Group by the key, not by a name: two of Harborline’s customers are called Alex Rivera.',
      ],
      example: 'SELECT o.customer_id, COUNT(*) AS orders_placed\nFROM orders o\nGROUP BY o.customer_id;',
      prompt: 'What has each customer spent, counting every order for now: customer_id, full_name, total_spent.',
      starter: `SELECT c.customer_id, c.full_name, oi.quantity * oi.unit_price AS line_total
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
JOIN order_items oi ON oi.order_id = o.order_id;
`,
      hints: ['Wrap the calculation in SUM(...) and add GROUP BY c.customer_id, c.full_name at the end.'],
      solution: SPENT_ALL,
      checks: sameAnswer(SPENT_ALL, 'One row per customer who has ordered, with their total.', got => (got.some(r => r[2] === 202.5) ? 'One Alex Rivera has 202.50: that’s both Alexes added together. Group by customer_id.' : got.length > 3 ? 'There’s more than one row per customer: is the SUM and GROUP BY there?' : '')),
    },
    {
      id: 'where', label: 'WHERE', kind: 'sql',
      teach: ['WHERE keeps only the rows that pass a condition, before they are grouped. <> means “is not”.'],
      example: "SELECT order_id, status FROM orders WHERE status <> 'shipped';",
      prompt: 'The same report, without cancelled orders (R17).',
      starter: SPENT_ALL,
      hints: ['Put WHERE o.status <> \'cancelled\' after the joins and before GROUP BY.'],
      solution: REVENUE,
      checks: sameAnswer(REVENUE, 'Revenue per customer, cancelled orders left out.', got => (got.some(r => r[0] === 3 && r[2] === 112.5) ? 'Priya still has 112.50: her cancelled order 104 is being counted.' : '')),
    },
    {
      id: 'missing', label: 'Who’s missing?', kind: 'prove',
      prompt: 'Two things to notice about the report you just wrote. Predict, then run.',
      attempts: [
        {
          label: 'Liam Brooks has never ordered', sql: REVENUE,
          question: 'Does Liam appear in the revenue report, with 0?',
          options: [{ id: 'yes', label: 'Yes, with 0' }, { id: 'no', label: 'No, he’s not there at all' }],
          answer: 'no', show: REVENUE,
          verify: r => !r.some(x => x[1] === 'Liam Brooks'),
          why: 'A JOIN keeps only rows that match. Liam has no orders to match, so he vanishes. That gives you the way to find dormant customers: keep everyone, and look for the ones with no match.',
        },
        {
          label: 'The same report, with today’s prices', sql: REVENUE.replace('oi.unit_price', 'p.current_price').replace('JOIN order_items oi ON oi.order_id = o.order_id', 'JOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id'),
          question: 'Alex Rivera (customer 1) really spent $184.50. With current_price instead of unit_price, what would the report say?',
          options: [{ id: '184.5', label: '$184.50' }, { id: '198.5', label: '$198.50' }],
          answer: '198.5',
          show: REVENUE.replace('oi.unit_price', 'p.current_price').replace('JOIN order_items oi ON oi.order_id = o.order_id', 'JOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id'),
          verify: r => r.some(x => x[0] === 1 && x[2] === 198.5),
          why: 'His two compasses would count at $52 instead of $45. The Sprint 4 fix only helps if the reports use it.',
        },
      ],
    },
    {
      id: 'dormant', label: 'LEFT JOIN', kind: 'sql',
      teach: [
        'A LEFT JOIN keeps every row of the left table, even with no match; where nothing matched, the right table’s columns are NULL.',
        'So “customers with no orders” is: every customer, LEFT JOIN orders, keep the rows where the order is NULL. Test for NULL with IS NULL (= NULL is never true).',
      ],
      example: 'SELECT p.name\nFROM products p\nLEFT JOIN order_items oi ON oi.product_id = p.product_id\nWHERE oi.order_item_id IS NULL;   -- products never ordered',
      prompt: 'The dormant customers (R18): customer_id, full_name, email.',
      starter: 'SELECT c.customer_id, c.full_name, c.email\nFROM customers c;\n',
      hints: ['Add LEFT JOIN orders o ON o.customer_id = c.customer_id, then WHERE o.order_id IS NULL.'],
      solution: DORMANT,
      checks: sameAnswer(DORMANT, 'Exactly the customers with no orders.', got => (got.length === 0 ? 'No rows: a plain JOIN drops the very customers you’re looking for. Use LEFT JOIN.' : got.length > 1 ? 'Too many rows: is the WHERE … IS NULL there?' : '')),
    },
    {
      id: 'views', label: 'Save them', kind: 'sql', diagram: true,
      teach: ['A view is a saved query with a name. It stores no rows: every time you SELECT from it, its query runs again on the current data.'],
      example: 'CREATE VIEW order_list AS\nSELECT order_id, status FROM orders;\n\nSELECT * FROM order_list;',
      prompt: 'Save both reports as views named customer_revenue and dormant_customers, so the app can ask for them by name.',
      starter: 'CREATE VIEW customer_revenue AS\n-- paste your revenue query here (from the WHERE stage)\n;\n\n-- and the same for dormant_customers\n',
      hints: ['CREATE VIEW customer_revenue AS SELECT ... ; then CREATE VIEW dormant_customers AS SELECT ... ;'],
      solution: `CREATE VIEW customer_revenue AS\n${REVENUE}\n\nCREATE VIEW dormant_customers AS\n${DORMANT}\n`,
      checks: async ({ db }) => {
        const rev = objectExists(db, 'view', 'customer_revenue')
        const dor = objectExists(db, 'view', 'dormant_customers')
        const revOk = rev && sameRows(rows(db, 'SELECT * FROM customer_revenue;'), rows(db, REVENUE))
        const dorOk = dor && sameRows(rows(db, 'SELECT * FROM dormant_customers;'), rows(db, DORMANT))
        return [
          { label: 'customer_revenue gives the revenue report.', pass: revOk, why: rev ? (revOk ? '' : 'The view exists, but its rows differ from the report.') : 'There’s no view called customer_revenue yet.' },
          { label: 'dormant_customers gives the dormant customers.', pass: dorOk, why: dor ? (dorOk ? '' : 'The view exists, but its rows differ from the report.') : 'There’s no view called dormant_customers yet.' },
        ]
      },
    },
    {
      id: 'live', label: 'Views are live', kind: 'prove',
      prompt: 'Predict, then run.',
      attempts: [
        {
          label: 'Priya’s cancelled order turns out to be paid after all', sql: 'UPDATE orders SET status = \'paid\' WHERE order_id = 104;',
          question: 'Without re-creating the view, does customer_revenue now show Priya’s $67.50 order?',
          options: [{ id: 'yes', label: 'Yes: Priya is at $112.50' }, { id: 'no', label: 'No: still $45.00 until the view is rebuilt' }],
          answer: 'yes', show: 'SELECT * FROM customer_revenue ORDER BY customer_id;',
          verify: r => r.some(x => x[0] === 3 && x[2] === 112.5),
          why: 'A view is a query, not a copy: it’s always as current as the tables. That’s why Maya didn’t need a total_spent column.',
        },
      ],
    },
    {
      id: 'change', label: 'What changes next', kind: 'message',
      messages: [
        {
          from: 'Tomás Reyes, testing the launch',
          paragraphs: [
            'Three findings before launch. One: I saved an order line with quantity −5, and the invoice paid the customer. Two: the app crashed halfway through a checkout; the stock went down, but no order was saved. Three: typing \' OR \'1\'=\'1 into the customer search box listed every customer, emails included.',
          ],
        },
        { from: 'Maya Chen, founder', paragraphs: ['And I’m hiring an analyst. They should see the reports, and never be able to delete an order.'] },
      ],
      newRequirements: ['R19', 'R20', 'R21', 'R22'],
      requirementsTitle: 'Requirements, version 6 (new)',
      closing: 'Three of these are about the database protecting itself: from bad values, from half-finished work, and from text pretending to be SQL. That’s Sprint 6.',
    },
  ],
}
