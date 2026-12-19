// Sprint 6: hardening: CHECK constraints (rebuilding tables that hold data), transactions,
// SQL injection and parameters, and permissions.
import { FULL_DATA, FULL_SCHEMA } from './harborline.js'
import { accepts, rows } from '../../guided/sqlChecks.js'

const QA_ROW = 'INSERT INTO order_items (order_item_id, order_id, product_id, quantity, unit_price) VALUES (7, 103, 2, -5, 22.50);'
const STOCK = 'SELECT name, stock_qty FROM products WHERE product_id = 1;'

export default {
  id: 'sprint-6',
  number: 6,
  company: 'Harborline Craft Supply',
  title: 'Hardening for Launch',
  subtitle: 'CHECK, rebuilding a table, transactions, SQL injection, permissions',
  accent: '#dc2626',
  skills: ['integrity', 'security', 'sql'],
  headline: 'A database that protects itself',
  intro: 'Launch is close, and testing found three ways to damage Harborline’s data. Each needs a different tool. The database still contains the −5 line from testing.',
  seedSql: `${FULL_SCHEMA}\n${FULL_DATA}\n${QA_ROW}`,
  requirements: [
    { id: 'R8', text: 'Every order has a status: pending, paid, shipped or cancelled.' },
    { id: 'R19', text: 'Quantities are more than zero; prices are never negative; a status is one of pending, paid, shipped or cancelled.' },
    { id: 'R20', text: 'A checkout either happens completely (stock reduced and order saved) or not at all.' },
    { id: 'R21', text: 'Text typed by a user is never run as SQL.' },
    { id: 'R22', text: 'Each role can do only what its job needs.' },
  ],
  stages: [
    {
      id: 'request', label: 'The findings', kind: 'message',
      from: 'Tomás Reyes, testing the launch',
      paragraphs: [
        'One: I saved an order line with quantity −5, and the invoice paid the customer. Two: the app crashed halfway through a checkout; the stock went down, but no order was saved. Three: typing \' OR \'1\'=\'1 into the customer search box listed every customer, emails included.',
        'Also Maya’s new analyst starts Monday. Reports only, no deleting.',
      ],
      newRequirements: ['R19', 'R20', 'R21', 'R22'],
      requirementsTitle: 'Requirements, version 6',
    },
    {
      id: 'tools', label: 'Which tool?', kind: 'classify', quoted: true,
      teach: [
        'A CHECK constraint is a condition every row must pass, written into the table: the database refuses any insert or update that breaks it.',
        'A transaction groups statements so they succeed or fail together. A parameter sends a value to the database separately from the SQL, so it can’t become SQL. A permission says who may do what.',
      ],
      prompt: 'Which tool enforces each rule?',
      categories: [
        { id: 'check', label: 'CHECK constraint' },
        { id: 'tx', label: 'Transaction' },
        { id: 'param', label: 'Parameters' },
        { id: 'perm', label: 'Permissions' },
      ],
      wrongHint: 'Not quite. Is it about the value in one row (CHECK), several statements succeeding together (transaction), user text becoming SQL (parameters), or who is allowed (permissions)?',
      items: [
        { id: 't1', text: 'A quantity of −5 must be impossible.', correct: 'check', why: 'A condition on one value in one row: CHECK (quantity > 0).' },
        { id: 't2', text: 'A status must be one of the four (R8, promised in Sprint 2).', correct: 'check', why: 'CHECK (status IN (…)): the gap NOT NULL couldn’t close.' },
        { id: 't3', text: 'A unit price can’t be below zero.', correct: 'check', why: 'CHECK (unit_price >= 0). Zero is allowed: a free gift is a real thing.' },
        { id: 't4', text: 'Checkout takes stock off the shelf and saves the order: both, or neither.', correct: 'tx', why: 'Two statements that must succeed or fail together: a transaction.' },
        { id: 't5', text: 'Whatever someone types in the search box, it must never run as SQL.', correct: 'param', why: 'Send the typed text as a parameter, never glued into the SQL string.' },
        { id: 't6', text: 'The analyst can read the reports but never delete an order.', correct: 'perm', why: 'Who may do what: permissions, granted to a role.' },
      ],
    },
    {
      id: 'items-checks', label: 'CHECK the lines', kind: 'sql', diagram: true,
      teach: [
        'SQLite can’t add a CHECK to a table that already exists. The standard move: create the new version beside it, copy the rows across, drop the old table, and rename the new one.',
        'Rules apply to the rows you already have. If an old row breaks the new rule, the copy fails, so find and fix bad rows first.',
        'This also makes unit_price NOT NULL, the tightening promised in Sprint 4.',
      ],
      prompt: 'Rebuild order_items with CHECK constraints for R19.',
      starter: `-- 1. Find the rows that would break R19. Run this on its own first, to see them:
SELECT * FROM order_items WHERE quantity <= 0 OR unit_price < 0;
--    That's the test row. Delete it, by its order_item_id:
--    TODO

-- 2. The new version of the table. Fill in the two CHECKs.
CREATE TABLE order_items_new (
  order_item_id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id),
  product_id INTEGER NOT NULL REFERENCES products(product_id),
  quantity INTEGER NOT NULL,   -- TODO: CHECK (...)
  unit_price REAL NOT NULL     -- TODO: CHECK (...)
);

-- 3. Copy the rows across, then swap the tables.
INSERT INTO order_items_new (order_item_id, order_id, product_id, quantity, unit_price)
SELECT order_item_id, order_id, product_id, quantity, unit_price FROM order_items;
DROP TABLE order_items;
ALTER TABLE order_items_new RENAME TO order_items;
`,
      hints: [
        'A CHECK goes straight after the column’s other rules: quantity INTEGER NOT NULL CHECK (quantity > 0),',
        'The delete is: DELETE FROM order_items WHERE order_item_id = 7;',
      ],
      solution: `DELETE FROM order_items WHERE order_item_id = 7;

CREATE TABLE order_items_new (
  order_item_id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id),
  product_id INTEGER NOT NULL REFERENCES products(product_id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price REAL NOT NULL CHECK (unit_price >= 0)
);

INSERT INTO order_items_new (order_item_id, order_id, product_id, quantity, unit_price)
SELECT order_item_id, order_id, product_id, quantity, unit_price FROM order_items;
DROP TABLE order_items;
ALTER TABLE order_items_new RENAME TO order_items;
`,
      checks: async ({ db }) => {
        const line = (q, p) => `INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (101, 1, ${q}, ${p});`
        const negQty = !(await accepts(db, line(-5, 45)))
        const zeroQty = !(await accepts(db, line(0, 45)))
        const negPrice = !(await accepts(db, line(1, -10)))
        const nullPrice = !(await accepts(db, line(1, 'NULL')))
        const valid = await accepts(db, line(1, 45))
        const kept = rows(db, 'SELECT COUNT(*) FROM order_items;')?.[0]?.[0]
        return [
          { label: 'Quantities of −5 and 0 are refused.', pass: negQty && zeroQty, why: negQty && zeroQty ? '' : 'The database still accepts a quantity that isn’t more than zero.' },
          { label: 'A negative unit price is refused.', pass: negPrice },
          { label: 'A missing unit price is refused.', pass: nullPrice },
          { label: 'A valid line is still accepted.', pass: valid, why: valid ? '' : 'Your rules refuse a perfectly good line: check the conditions.' },
          { label: 'The six real order lines are all still there.', pass: kept === 6, why: kept === 6 ? '' : `order_items holds ${kept} rows.` },
        ]
      },
    },
    {
      id: 'status-check', label: 'CHECK the status', kind: 'sql',
      teach: [
        'orders is harder: order_items points at it, and SQLite won’t drop a table that other rows still point at while foreign keys are on. So for the swap, switch them off, and switch them back on straight after.',
        'PRAGMA foreign_key_check then lists any row that points at nothing. No rows means every link survived.',
      ],
      prompt: 'Rebuild orders so its status must be one of the four (R8). Only the CHECK is missing.',
      starter: `PRAGMA foreign_keys = OFF;

CREATE TABLE orders_new (
  order_id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
  order_date TEXT NOT NULL,
  status TEXT NOT NULL   -- TODO: CHECK that status is one of the four
);
INSERT INTO orders_new (order_id, customer_id, order_date, status)
SELECT order_id, customer_id, order_date, status FROM orders;
DROP TABLE orders;
ALTER TABLE orders_new RENAME TO orders;

PRAGMA foreign_keys = ON;
PRAGMA foreign_key_check;
`,
      hints: ['IN tests membership of a list: CHECK (status IN (\'pending\', \'paid\', \'shipped\', \'cancelled\'))'],
      solution: `PRAGMA foreign_keys = OFF;

CREATE TABLE orders_new (
  order_id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
  order_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'shipped', 'cancelled'))
);
INSERT INTO orders_new (order_id, customer_id, order_date, status)
SELECT order_id, customer_id, order_date, status FROM orders;
DROP TABLE orders;
ALTER TABLE orders_new RENAME TO orders;

PRAGMA foreign_keys = ON;
PRAGMA foreign_key_check;
`,
      checks: async ({ db }) => {
        const order = s => `INSERT INTO orders (customer_id, order_date, status) VALUES (1, '2025-04-01', '${s}');`
        const lost = !(await accepts(db, order('lost')))
        const okAll = (await Promise.all(['pending', 'paid', 'shipped', 'cancelled'].map(s => accepts(db, order(s))))).every(Boolean)
        const fkStill = !(await accepts(db, 'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (9999, 1, 1, 45);'))
        const count = rows(db, 'SELECT COUNT(*) FROM orders;')?.[0]?.[0]
        return [
          { label: 'A status of “lost” is refused.', pass: lost, why: lost ? 'The R8 gap from Sprint 2 is closed.' : '' },
          { label: 'All four real statuses are accepted.', pass: okAll },
          { label: 'Order lines still can’t point at a missing order.', pass: fkStill, why: fkStill ? '' : 'Foreign keys aren’t being enforced: is PRAGMA foreign_keys = ON back at the end?' },
          { label: 'All five orders are still there.', pass: count === 5, why: count === 5 ? '' : `orders holds ${count} rows.` },
        ]
      },
    },
    {
      id: 'prove', label: 'Try to break it', kind: 'prove',
      prompt: 'Predict, then run.',
      attempts: [
        { label: 'A line with quantity −5', sql: 'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (101, 1, -5, 45.00);', expect: 'refused', why: 'CHECK (quantity > 0): Tomás’s first finding, closed.' },
        { label: 'A line with quantity 0', sql: 'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (101, 1, 0, 45.00);', expect: 'refused', why: '“More than zero” (R19) refuses zero too.' },
        { label: 'A free gift (unit price 0)', sql: 'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (101, 3, 1, 0);', expect: 'accepted', why: '“Never negative” allows zero, exactly as R19 says.' },
        { label: 'Mark order 101 as “lost”', sql: "UPDATE orders SET status = 'lost' WHERE order_id = 101;", expect: 'refused', why: 'A CHECK applies to updates as well as inserts.' },
        { label: 'Mark order 101 as shipped', sql: "UPDATE orders SET status = 'shipped' WHERE order_id = 101;", expect: 'accepted', why: 'One of the four.' },
      ],
    },
    {
      id: 'transactions', label: 'Transactions', kind: 'prove',
      teach: [
        'Without a transaction, each statement is permanent the moment it runs. BEGIN starts a transaction; COMMIT makes everything in it permanent; ROLLBACK undoes everything in it.',
        'A checkout is two statements: take the stock, save the order. The Brass Compass has 30 in stock.',
      ],
      prompt: 'Predict, then run. Each attempt continues from the one before.',
      attempts: [
        {
          label: 'Checkout without a transaction, and the second step fails',
          sql: "UPDATE products SET stock_qty = stock_qty - 2 WHERE product_id = 1;\nINSERT INTO orders (customer_id, order_date, status) VALUES (9999, '2025-04-01', 'pending');",
          question: 'The order is refused (there’s no customer 9999). How many compasses does the database say are on the shelf?',
          options: [{ id: '30', label: '30' }, { id: '28', label: '28' }],
          answer: '28', show: STOCK, verify: r => r[0][1] === 28,
          why: 'The first statement was already permanent: two compasses gone, no order. That’s Tomás’s second finding: half a checkout.',
        },
        {
          label: 'The same checkout inside a transaction, rolled back when it fails',
          sql: "BEGIN;\nUPDATE products SET stock_qty = stock_qty - 2 WHERE product_id = 1;\nINSERT INTO orders (customer_id, order_date, status) VALUES (9999, '2025-04-01', 'pending');",
          after: 'ROLLBACK;',
          question: 'It was 28. How many now?',
          options: [{ id: '28', label: '28' }, { id: '26', label: '26' }],
          answer: '28', show: STOCK, verify: r => r[0][1] === 28,
          why: 'ROLLBACK undid the stock change along with everything else in the transaction. In an app, the code catches the error and sends ROLLBACK, as the extra line does here.',
        },
        {
          label: 'A checkout that works, committed',
          sql: "BEGIN;\nUPDATE products SET stock_qty = stock_qty - 2 WHERE product_id = 1;\nINSERT INTO orders (customer_id, order_date, status) VALUES (1, '2025-04-01', 'pending');\nCOMMIT;",
          question: 'How many now?',
          options: [{ id: '28', label: '28' }, { id: '26', label: '26' }],
          answer: '26', show: STOCK, verify: r => r[0][1] === 26,
          why: 'Both statements succeeded, and COMMIT made both permanent together (R20).',
        },
      ],
    },
    {
      id: 'injection', label: 'SQL injection', kind: 'injection',
      teach: [
        'The search box’s code builds its SQL by gluing the typed text between quotes. Typed text that contains a quote can end the string early and add SQL of its own.',
        'A parameter (the ? in the SQL) is sent to the database separately from the statement, as a value. Whatever it contains, it can only ever be compared with email.',
      ],
      prompt: 'Search normally, then type the attack, then send the same attack as a parameter. Every search runs on the real database.',
      template: "SELECT customer_id, full_name, email FROM customers WHERE email = '{input}';",
      paramSql: 'SELECT customer_id, full_name, email FROM customers WHERE email = ?;',
      safeInput: 'priya.p@craftmail.com',
      attackInput: "' OR '1'='1",
      steps: [
        { id: 'glued-safe', text: 'Search for Priya, with the text glued in: one customer.' },
        { id: 'glued-attack', text: 'Type the attack and search the same way: the quote closes the string, OR \'1\'=\'1 is true for every row, and every customer comes back.' },
        { id: 'param-attack', text: 'Send the same attack as a parameter: no rows, because no email is literally that text (R21).' },
      ],
      closing: 'Never build SQL by gluing in text a user typed. Every database library has parameters; use them every time, not only where an attack seems likely.',
    },
    {
      id: 'permissions', label: 'Permissions', kind: 'choose',
      teach: [
        'SQLite, the database running in this page, is a file with no users. Server databases (PostgreSQL, SQL Server, MySQL) have users and roles: GRANT gives a role a permission on a table or view, and nothing is allowed until it is granted.',
        'Least privilege: each role gets what its job needs, and nothing more (R22).',
      ],
      items: [
        {
          id: 'analyst', question: 'The analyst reads the reports. What should the analyst role get?',
          options: [
            { text: 'SELECT on the report views.', correct: true, why: 'Right: GRANT SELECT ON customer_revenue TO analyst; and the same for dormant_customers.' },
            { text: 'SELECT, INSERT, UPDATE and DELETE on every table, so they’re never blocked.', correct: false, why: 'Then one mistaken query, or one stolen password, can delete orders.' },
          ],
        },
        {
          id: 'clerk', question: 'Sales clerks enter orders. What should the clerk role get?',
          options: [
            { text: 'INSERT on orders and order_items, and SELECT on customers and products.', correct: true, why: 'Right: enough to take an order, nothing more.' },
            { text: 'DELETE on orders as well, to fix mistakes.', correct: false, why: 'A mistaken order is cancelled, a status change (R8). Nobody at a till needs to delete history.' },
          ],
        },
        {
          id: 'view', code: 'GRANT SELECT ON customer_revenue TO analyst;', question: 'After only this line, what can the analyst do to the orders table directly?',
          options: [
            { text: 'Nothing.', correct: true, why: 'Right. The view reads orders on the analyst’s behalf; the analyst gets no right to the table itself. Views are also a way to share some data without sharing all of it.' },
            { text: 'Read it, since the view reads it.', correct: false, why: 'The permission is on the view, not on the tables behind it.' },
          ],
        },
      ],
    },
    {
      id: 'done', label: 'Launch', kind: 'message',
      from: 'Maya Chen, founder',
      paragraphs: [
        'We’re live. Every order points at a real customer, every fact lives in one place, invoices never change, and the database refuses −5, “lost”, half a checkout and a search-box attack.',
        'A friend of mine runs a physiotherapy clinic and needs a database built from scratch. I said you’d do it.',
      ],
      closing: 'Next is your first job without step-by-step help: the same method, a new business.',
    },
  ],
}
