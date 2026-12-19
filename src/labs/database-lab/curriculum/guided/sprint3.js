// Sprint 3: the comma cell, first normal form, many-to-many and junction tables; first SQL written by hand.
import { SPRINT3_SEED } from './harborline.js'
import { rows, sameRows } from '../../guided/sqlChecks.js'

const PRODUCTS = [
  ['CMP-01', 'Brass Compass', 45, 30],
  ['JRN-03', 'Linen Journal', 18, 80],
  ['WAX-02', 'Wax Seal Kit', 22.5, 50],
]
const LINES = [
  [101, 'CMP-01', 2],
  [101, 'WAX-02', 1],
  [102, 'JRN-03', 4],
  [103, 'CMP-01', 1],
]

export default {
  id: 'sprint-3',
  number: 3,
  company: 'Harborline Craft Supply',
  title: 'Breaking the Comma Cell',
  subtitle: 'First normal form, many-to-many, junction tables, INSERT',
  accent: '#0d9488',
  skills: ['normalization', 'relationships', 'sql'],
  headline: 'One fact per cell: products and what each order contained',
  intro: 'Customers and orders are in the database. What was in each order is still typed into one spreadsheet cell. This sprint takes that cell apart, and you write your first SQL by hand.',
  seedSql: SPRINT3_SEED,
  requirements: [
    { id: 'R11', text: 'An order can contain several products, each with its own quantity.' },
    { id: 'R12', text: 'A product can appear on many orders.' },
    { id: 'R13', text: 'Each product has a unique SKU, a name, a current price and a stock count.' },
    { id: 'R14', text: 'An order line keeps the price actually paid, even when the catalogue price changes later.' },
    { id: 'R15', text: 'Each product comes from one supplier; a supplier supplies many products.' },
    { id: 'R16', text: 'Each supplier has a unique name and a country, and stays on record even when none of its products are sold any more.' },
  ],
  stages: [
    {
      id: 'request', label: 'The request', kind: 'message',
      from: 'Priya Nair, warehouse lead',
      paragraphs: [
        'How many brass compasses did we sell this month? I honestly can’t tell: the items are typed into one cell per order.',
        'Every product has a SKU barcode, like CMP-01, that we never reuse. And a name, today’s price, and how many we have on the shelf.',
        'Could the packing slips be printed bigger?',
        'Oh, and Elena in accounting wants to know which supplier makes each product.',
      ],
      spreadsheet: {
        title: 'The orders sheet',
        headers: ['Order', 'Customer', 'Items Ordered'],
        rows: [
          ['101', 'Alex Rivera', 'Brass Compass x2, Wax Seal Kit x1'],
          ['102', 'Alex Rivera', 'Linen Journal x4'],
          ['103', 'Priya Patel', 'Brass Compass x1'],
        ],
      },
    },
    {
      id: 'sort', label: 'Sort it', kind: 'classify', quoted: true,
      prompt: 'Sort what Priya said.',
      categories: [
        { id: 'data', label: 'Data to store' },
        { id: 'app', label: 'About the app' },
        { id: 'later', label: 'Not in this version' },
      ],
      wrongHint: 'Not quite: is it something the tables must hold now, a screen or printout, or something nobody needs from this version yet?',
      items: [
        { id: 'p1', text: 'How many brass compasses did we sell this month?', correct: 'data', why: 'A question the data must be able to answer: each product’s quantity on each order, stored as a number.' },
        { id: 'p2', text: 'Every product has a SKU barcode that we never reuse.', correct: 'data', why: 'A fact about products, with a rule: unique.' },
        { id: 'p3', text: 'A name, today’s price, and how many we have on the shelf.', correct: 'data', why: 'Three more facts about every product.' },
        { id: 'p4', text: 'Could the packing slips be printed bigger?', correct: 'app', why: 'A printout. Nothing to store.' },
        { id: 'p5', text: 'Elena wants to know which supplier makes each product.', correct: 'later', why: 'A real need, but suppliers are another entity with their own facts. Write it down; it’s next sprint’s work.' },
      ],
    },
    {
      id: 'nf1', label: 'First normal form', kind: 'choose',
      teach: [
        'First normal form (1NF) is the first rule of table design: every cell holds one value, and every row is one thing.',
        'A table can follow it or break it, and so can a spreadsheet. Harborline’s sheet breaks it in the Items Ordered column.',
      ],
      items: [
        {
          id: 'facts', code: 'Brass Compass x2, Wax Seal Kit x1', question: 'How many separate facts are in this one cell?',
          options: [
            { text: 'One: the order’s items.', correct: false, why: 'Look closer: two products, and how many of each.' },
            { text: 'Four: two products, and a quantity for each.', correct: true, why: 'Right. Four facts squeezed into one value is exactly what 1NF forbids.' },
          ],
        },
        {
          id: 'count', question: 'Why can’t the database count compasses from cells like that?',
          options: [
            { text: 'To the database it’s one piece of text: it can’t add up numbers buried in it, or check that “Brass Compas” is a real product.', correct: true, why: 'Right. Once each fact has its own column, counting is one line of SQL, and a typo is refused.' },
            { text: 'It can, with enough text functions.', correct: false, why: 'Only until someone types “compass x2” or “2 x Brass Compass”. Every way of typing it becomes a wrong total.' },
          ],
        },
        {
          id: 'rel', question: 'Orders and products: what kind of relationship?',
          options: [
            { text: 'One-to-many: one order has many products.', correct: false, why: 'Half of it. The Brass Compass is on orders 101 and 103, so a product also has many orders.' },
            { text: 'Many-to-many: an order has many products, and a product is on many orders.', correct: true, why: 'Right (R11, R12). A foreign key column can only point one way, so many-to-many needs a table in between.' },
          ],
        },
        {
          id: 'qty', question: 'Where does “x2” (the quantity) belong?',
          options: [
            { text: 'In products: it’s about the compass.', correct: false, why: 'The compass is ×2 on order 101 and ×1 on order 103. The quantity isn’t a fact about the product alone.' },
            { text: 'In orders: it’s about the order.', correct: false, why: 'Order 101 has two products, each with its own quantity. One column can’t hold both.' },
            { text: 'In a new table with one row for each product on each order.', correct: true, why: 'Right. The quantity describes this product on this order. That table is order_items: a junction table, with a foreign key to each side.' },
          ],
        },
      ],
    },
    {
      id: 'translate', label: 'Requirements', kind: 'choose',
      showRequirements: 'Requirements, version 3',
      prompt: 'Confirm version 3 of the requirements.',
      items: [
        {
          id: 'r11', req: 'R11', quote: 'How many brass compasses did we sell this month?',
          options: [
            { text: 'An order can contain several products, each with its own quantity.', correct: true, why: 'Right: with a quantity per product per order, the count is a sum.' },
            { text: 'Each order has a total number of items.', correct: false, why: 'A total can’t tell compasses from wax seals.' },
          ],
        },
        {
          id: 'r12', req: 'R12', quote: 'Brass Compass x2 (order 101) … Brass Compass x1 (order 103)',
          options: [
            { text: 'A product can appear on many orders.', correct: true, why: 'Right: the sheet already shows it.' },
            { text: 'A product can be on only one order.', correct: false, why: 'Then Harborline could sell each product once.' },
          ],
        },
        {
          id: 'r13', req: 'R13', quote: 'Every product has a SKU barcode that we never reuse. And a name, today’s price, and how many we have on the shelf.',
          options: [
            { text: 'Each product has a unique SKU, a name, a current price and a stock count.', correct: true, why: 'Right. The SKU is unique, but it still won’t be the key: see the next stage.' },
            { text: 'The SKU is the product’s primary key.', correct: false, why: 'It could work, but SKUs are typed by people and printed on labels. A mistyped one would have to be corrected everywhere it is referenced. Give products a product_id, and make sku UNIQUE.' },
          ],
        },
      ],
    },
    {
      id: 'build', label: 'Build the tables', kind: 'build', diagram: true,
      prompt: 'Build products, then order_items: one row per product on an order. Create products first: order_items points at it.',
      showRequirements: ['R11', 'R12', 'R13'],
      keys: { customers: 'customer_id', orders: 'order_id', products: 'product_id', order_items: 'order_item_id' },
      tables: [
        {
          design: {
            name: 'products',
            columns: {
              product_id: { type: 'INTEGER', pk: true, req: 'R13' },
              sku: { type: 'TEXT', nn: true, unique: true, req: 'R13', notPk: 'SKUs are printed and typed by people. A key should never need correcting: keep sku UNIQUE instead.' },
              name: { type: 'TEXT', nn: true, req: 'R13' },
              current_price: { type: 'REAL', nn: true, req: 'R13' },
              stock_qty: { type: 'INTEGER', nn: true, req: 'R13' },
            },
            distractors: {
              order_id: { type: 'INTEGER', why: 'A product is on many orders: one column can’t hold them all. Linking products to orders is order_items’ job.' },
              quantity: { type: 'INTEGER', why: 'The quantity differs from order to order: it belongs on the order line.' },
              supplier_name: { type: 'TEXT', why: 'Suppliers aren’t in version 3 (Elena’s question was for later).' },
            },
          },
          pool: ['quantity', 'product_id', 'name', 'order_id', 'stock_qty', 'sku', 'supplier_name', 'current_price'],
        },
        {
          design: {
            name: 'order_items',
            columns: {
              order_item_id: { type: 'INTEGER', pk: true, req: 'R11' },
              order_id: { type: 'INTEGER', nn: true, fk: 'orders', req: 'R11', notPk: 'An order has several lines, so order_id repeats.' },
              product_id: { type: 'INTEGER', nn: true, fk: 'products', req: 'R12', notPk: 'A product is on many lines, so product_id repeats.' },
              quantity: { type: 'INTEGER', nn: true, req: 'R11' },
            },
            distractors: {
              product_name: { type: 'TEXT', why: 'Already in products. A copy on every line is a second place to update.' },
              customer_id: { type: 'INTEGER', why: 'The order already knows its customer. Storing it again on each line means two answers that could disagree.' },
              items_text: { type: 'TEXT', why: 'That’s the comma cell again.' },
            },
          },
          pool: ['order_id', 'product_name', 'quantity', 'order_item_id', 'customer_id', 'product_id', 'items_text'],
        },
      ],
    },
    {
      id: 'load', label: 'Write the rows', kind: 'sql', diagram: true,
      teach: [
        'Now you write SQL yourself, a little. INSERT INTO adds rows: name the table, list the columns, then give each row’s values in the same order, in brackets. Rows are separated by commas; the statement ends with a semicolon.',
        'Text goes in single quotes (\'CMP-01\'); numbers don’t.',
      ],
      prompt: 'Finish the SQL: add the two missing products, then the order lines for orders 101, 102 and 103 (from the sheet in the first stage). Run it as often as you like; it starts from a fresh database each time.',
      starter: `-- The catalogue. One product is written for you; add the other two:
--   WAX-02  Wax Seal Kit    22.50, 50 in stock
--   JRN-03  Linen Journal   18.00, 80 in stock
INSERT INTO products (product_id, sku, name, current_price, stock_qty) VALUES
  (1, 'CMP-01', 'Brass Compass', 45.00, 30);

-- Order 101 was two Brass Compasses and one Wax Seal Kit.
-- The first line is written for you.
INSERT INTO order_items (order_id, product_id, quantity) VALUES
  (101, 1, 2);

-- Still to add: the Wax Seal Kit on order 101,
-- four Linen Journals on order 102, and one Brass Compass on order 103.
`,
      hints: [
        'Add rows to an INSERT by putting a comma after the last bracket and writing another: (1, ...),\n  (2, \'WAX-02\', ...);',
        'Give the Wax Seal Kit product_id 2 and the Linen Journal product_id 3; the order lines then use those numbers.',
      ],
      solution: `INSERT INTO products (product_id, sku, name, current_price, stock_qty) VALUES
  (1, 'CMP-01', 'Brass Compass', 45.00, 30),
  (2, 'WAX-02', 'Wax Seal Kit', 22.50, 50),
  (3, 'JRN-03', 'Linen Journal', 18.00, 80);

INSERT INTO order_items (order_id, product_id, quantity) VALUES
  (101, 1, 2),
  (101, 2, 1),
  (102, 3, 4),
  (103, 1, 1);
`,
      checks: async ({ db }) => {
        const products = rows(db, 'SELECT sku, name, current_price, stock_qty FROM products ORDER BY sku;')
        const lines = rows(db, 'SELECT oi.order_id, p.sku, oi.quantity FROM order_items oi JOIN products p ON p.product_id = oi.product_id;')
        const productsOk = sameRows(products, PRODUCTS, { ordered: true })
        const linesOk = sameRows(lines, LINES)
        return [
          { label: 'The three products are in the catalogue.', pass: productsOk, why: productsOk ? '' : `The products table holds ${products?.length ?? 0} row(s); check each SKU, name, price and stock count against the list.` },
          { label: 'Each order’s lines match the sheet.', pass: linesOk, why: linesOk ? 'Four facts that were one cell are now four rows the database can count.' : `There are ${lines?.length ?? 0} order line(s); the sheet has 4.` },
        ]
      },
    },
    {
      id: 'prove', label: 'Try to break it', kind: 'prove',
      prompt: 'Predict, then run.',
      attempts: [
        {
          label: 'Priya’s question', sql: 'SELECT SUM(quantity) AS compasses_sold FROM order_items WHERE product_id = 1;',
          question: 'How many Brass Compasses has Harborline sold?',
          options: [{ id: '1', label: '1' }, { id: '2', label: '2' }, { id: '3', label: '3' }],
          answer: '3', show: 'SELECT SUM(quantity) AS compasses_sold FROM order_items WHERE product_id = 1;',
          verify: r => r[0][0] === 3,
          why: 'Two on order 101 and one on order 103. The question nobody could answer from the sheet is one line of SQL now.',
        },
        { label: 'A second product with SKU CMP-01', sql: "INSERT INTO products (sku, name, current_price, stock_qty) VALUES ('CMP-01', 'Copper Compass', 39.00, 5);", expect: 'refused', why: 'UNIQUE on sku (R13).' },
        { label: 'Product 9999 on order 101', sql: 'INSERT INTO order_items (order_id, product_id, quantity) VALUES (101, 9999, 1);', expect: 'refused', why: 'The foreign key to products: no product 9999.' },
        { label: 'A line on order 9999', sql: 'INSERT INTO order_items (order_id, product_id, quantity) VALUES (9999, 1, 1);', expect: 'refused', why: 'The foreign key to orders: no order 9999.' },
        { label: 'A Brass Compass on order 102 as well', sql: 'INSERT INTO order_items (order_id, product_id, quantity) VALUES (102, 1, 1);', expect: 'accepted', why: 'A product on many orders (R12): just another row.' },
        {
          label: 'A line with no quantity', sql: 'INSERT INTO order_items (order_id, product_id, quantity) VALUES (103, 2, NULL);', expect: 'refused', why: 'NOT NULL on quantity (R11).',
          show: 'SELECT o.order_id, c.full_name, p.name, oi.quantity FROM order_items oi JOIN orders o ON o.order_id = oi.order_id JOIN customers c ON c.customer_id = o.customer_id JOIN products p ON p.product_id = oi.product_id ORDER BY o.order_id;',
        },
      ],
    },
    {
      id: 'change', label: 'What changes next', kind: 'message',
      from: 'Elena Vance, accounting',
      paragraphs: [
        'We raised the Brass Compass to $52 yesterday, and now last month’s invoice for Alex says $104 for his two compasses. He paid $90! Invoices are legal records: they can never change.',
        'Also, suppliers. Nordic Forge makes the compasses and the wax seal kits; Kyoto Paperworks makes the journals. While you were away a temp added supplier_name and supplier_country columns to products.',
        'And we must keep every supplier on record for audits, even ones we no longer buy from.',
      ],
      newRequirements: ['R14', 'R15', 'R16'],
      requirementsTitle: 'Requirements, version 4 (new)',
    },
    {
      id: 'next', label: 'Where does it go?', kind: 'choose',
      items: [{
        id: 'price', question: 'Where should the price Alex actually paid be stored?',
        options: [
          { text: 'products.current_price.', correct: false, why: 'That’s the price today, and it just changed. It can’t also be the price of last month.' },
          { text: 'On each order line, as unit_price: the price of that product on that order, fixed when the order was placed.', correct: true, why: 'Right. It looks like a copy of current_price, but it’s a different fact: the price on the day. Sprint 4 adds it, to a table that already holds data.' },
          { text: 'A total column on orders.', correct: false, why: 'A total can be worked out from the lines, and it loses the price of each product.' },
        ],
      }],
      closing: 'Your tables were right for version 3. Version 4 changes tables that already hold real orders: next you’ll change a design without losing anything.',
    },
  ],
}
