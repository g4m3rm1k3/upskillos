// Sprint 4: anomalies, normal forms (1NF, 2NF, 3NF), and changing a design that already holds data.
import { SPRINT4_SEED } from './harborline.js'
import { column, rows, sameRows } from '../../guided/sqlChecks.js'

const INVOICE_101_TODAY = 'SELECT p.name, oi.quantity, p.current_price, oi.quantity * p.current_price AS line_total FROM order_items oi JOIN products p ON p.product_id = oi.product_id WHERE oi.order_id = 101 ORDER BY oi.order_item_id;'
const INVOICE_101_PAID = 'SELECT p.name, oi.quantity, oi.unit_price, oi.quantity * oi.unit_price AS line_total, p.current_price FROM order_items oi JOIN products p ON p.product_id = oi.product_id WHERE oi.order_id = 101 ORDER BY oi.order_item_id;'

export default {
  id: 'sprint-4',
  number: 4,
  company: 'Harborline Craft Supply',
  title: 'The Price-Change Incident',
  subtitle: 'Anomalies, 1NF/2NF/3NF, ALTER TABLE, moving data',
  accent: '#d97706',
  skills: ['normalization', 'sql'],
  headline: 'Every fact in one place, and a past that never changes',
  intro: 'Harborline’s database holds real orders now. Two problems have turned up in it, and fixing them means changing tables that are full of data, without losing any.',
  seedSql: SPRINT4_SEED,
  requirements: [
    { id: 'R14', text: 'An order line keeps the price actually paid, even when the catalogue price changes later.' },
    { id: 'R15', text: 'Each product comes from one supplier; a supplier supplies many products.' },
    { id: 'R16', text: 'Each supplier has a unique name and a country, and stays on record even when none of its products are sold any more.' },
    { id: 'R17', text: 'Revenue per customer: what each customer has spent, at the prices they actually paid, not counting cancelled orders.' },
    { id: 'R18', text: 'A dormant customer is one with no orders at all.' },
  ],
  stages: [
    {
      id: 'request', label: 'The request', kind: 'message',
      from: 'Elena Vance, accounting',
      paragraphs: [
        'Two things. First, the invoices: we raised the Brass Compass from $45 to $52, and last month’s invoice for Alex changed with it. Invoices are legal records.',
        'Second, suppliers. The temp copied each supplier’s name and country onto every product. Nordic Forge just moved from Norway to Sweden, and I don’t trust that every row will get updated. And we must keep every supplier on record, even ones we stop buying from.',
      ],
      spreadsheet: {
        title: 'products, as the temp left it',
        headers: ['product_id', 'sku', 'name', 'current_price', 'stock_qty', 'supplier_name', 'supplier_country'],
        rows: [
          ['1', 'CMP-01', 'Brass Compass', '45.00', '30', 'Nordic Forge', 'Norway'],
          ['2', 'WAX-02', 'Wax Seal Kit', '22.50', '50', 'Nordic Forge', 'Norway'],
          ['3', 'JRN-03', 'Linen Journal', '18.00', '80', 'Kyoto Paperworks', 'Japan'],
          ['4', 'LTH-04', 'Leather Journal Cover', '35.00', '12', 'Lisbon Leatherworks', 'Portugal'],
        ],
      },
    },
    {
      id: 'experiments', label: 'Make it go wrong', kind: 'prove',
      teach: ['Before fixing anything, make each problem happen on purpose, on the real database. Each of these is a classic anomaly: a way a badly placed fact goes wrong.'],
      prompt: 'Predict, then run.',
      attempts: [
        {
          label: 'The price rise', sql: "UPDATE products SET current_price = 52.00 WHERE sku = 'CMP-01';",
          question: 'Alex paid $45 each for two compasses on order 101. What does that line of his invoice show now?',
          options: [{ id: '90', label: '$90.00, what he paid' }, { id: '104', label: '$104.00, at today’s price' }],
          answer: '104', show: INVOICE_101_TODAY,
          verify: r => r[0][3] === 104,
          why: 'The invoice multiplies by today’s price, because nothing stored what Alex actually paid. Every price rise rewrites history.',
        },
        {
          label: 'Nordic Forge moves to Sweden (update anomaly)', sql: "UPDATE products SET supplier_country = 'Sweden' WHERE sku = 'CMP-01';",
          question: 'Someone updated the compass’s row. Where does the database now say Nordic Forge is?',
          options: [{ id: 'sweden', label: 'Sweden, everywhere' }, { id: 'both', label: 'Sweden on one row, Norway on the other' }],
          answer: 'both', show: "SELECT sku, supplier_name, supplier_country FROM products WHERE supplier_name = 'Nordic Forge' ORDER BY sku;",
          verify: r => r.length === 2 && r[0][2] === 'Sweden' && r[1][2] === 'Norway',
          why: 'One fact stored twice, changed once: the database now contradicts itself, and nothing stopped it.',
        },
        {
          label: 'Stop selling the leather cover (deletion anomaly)', sql: "DELETE FROM products WHERE sku = 'LTH-04';",
          question: 'It was Lisbon Leatherworks’ only product. Can you still find out which country Lisbon Leatherworks is in?',
          options: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No: it’s gone' }],
          answer: 'no', show: 'SELECT DISTINCT supplier_name, supplier_country FROM products ORDER BY supplier_name;',
          verify: r => !r.some(x => x[0] === 'Lisbon Leatherworks'),
          why: 'Deleting a product deleted the only record of its supplier. Elena needs suppliers kept for audits (R16).',
        },
        {
          label: 'Record a new supplier before stocking anything (insertion anomaly)',
          sql: "INSERT INTO products (supplier_name, supplier_country) VALUES ('Oslo Inkworks', 'Norway');",
          expect: 'refused',
          why: 'A supplier can only exist as part of a product row, and a product needs a SKU, a name and a price. Until Harborline stocks something from Oslo Inkworks, there is nowhere to write it down.',
        },
      ],
    },
    {
      id: 'normal-forms', label: 'Normal forms', kind: 'classify',
      teach: [
        'Normalisation is a check on where each fact lives. Every column that isn’t part of the key must depend on the key, the whole key, and nothing but the key.',
        '1NF: one value per cell, no lists. 2NF: when the key is several columns together, no column depends on only part of it. 3NF: no column depends on another non-key column (if A decides B and B decides C, then C belongs in B’s own table).',
        'Here is the export Elena’s old system produces, one row per order. Find what each normal form catches.',
      ],
      sheet: {
        title: 'invoice_export.csv (the old system)',
        headers: ['order_id', 'order_date', 'customer_email', 'customer_city', 'skus', 'product_names', 'quantities', 'supplier_countries'],
        rows: [
          ['101', '2025-03-01', 'alex.r@studio.co', 'Portland', 'CMP-01, WAX-02', 'Brass Compass, Wax Seal Kit', '2, 1', 'Norway, Norway'],
          ['102', '2025-03-14', 'alex.r@studio.co', 'Portland', 'JRN-03', 'Linen Journal', '4', 'Japan'],
          ['103', '2025-03-18', 'priya.p@craftmail.com', '', 'CMP-01', 'Brass Compass', '1', 'Norway'],
        ],
        badCells: [[0, 4], [0, 5], [0, 6], [0, 7]],
        note: 'Highlighted cells hold lists: the easiest problem to see. The others hide in columns that look fine.',
      },
      prompt: 'For each statement, which normal form does it break, or is it fine?',
      categories: [
        { id: 'nf1', label: 'Breaks 1NF' },
        { id: 'nf2', label: 'Breaks 2NF' },
        { id: 'nf3', label: 'Breaks 3NF' },
        { id: 'ok', label: 'Fine' },
      ],
      wrongHint: 'Not quite. Ask: is it a list in one cell (1NF)? Does it depend on only part of a key made of several columns (2NF)? Does it depend on another column that isn’t the key (3NF)?',
      items: [
        { id: 'a', text: 'skus holds “CMP-01, WAX-02” in one cell.', correct: 'nf1', why: 'Two values in one cell. Fix: one row per product on the order.' },
        { id: 'b', text: 'skus, product_names and quantities are lists that only line up by position.', correct: 'nf1', why: 'A repeating group: several products squeezed into one row. Fix: a row per order line, which is order_items.' },
        { id: 'c', text: 'customer_city depends on which customer it is, not on the order.', correct: 'nf3', why: 'order → customer_email → city: the city reaches the order only through the customer. It belongs in customers, where it already is.' },
        { id: 'd', text: 'Split into one row per product, the key becomes (order_id, sku). order_date depends only on order_id.', correct: 'nf2', why: 'It depends on part of the key, so it would repeat on every line of the order. It belongs in orders, keyed by order_id alone.' },
        { id: 'e', text: 'With the key (order_id, sku), the product’s name depends only on sku.', correct: 'nf2', why: 'Part of the key again. The name belongs in products; the line keeps only product_id.' },
        { id: 'f', text: 'With the key (order_id, sku), quantity depends on both: which order, and which product.', correct: 'ok', why: 'The whole key and nothing but: exactly what belongs on the order line.' },
        { id: 'g', text: 'A product’s supplier_country depends on its supplier, not on the product.', correct: 'nf3', why: 'product → supplier → country. The country belongs in a suppliers table, and products keep only a supplier_id. That’s the temp’s columns, and this sprint’s fix.' },
        { id: 'h', text: 'In the orders table, keyed by order_id, order_date is a fact about the order.', correct: 'ok', why: 'It depends on the key and nothing else.' },
      ],
      closing: 'Split this export by the rules and you get customers, orders, products and order_items: the tables you already built. You’ve been normalising since Sprint 1; now it has names. The one fact still in the wrong place is the supplier’s country.',
    },
    {
      id: 'diagnose', label: 'The two fixes', kind: 'choose',
      items: [
        {
          id: 'invoice', question: 'Why did Alex’s old invoice change?',
          options: [
            { text: 'The invoice reads today’s price from products: nothing stored what Alex actually paid.', correct: true, why: 'Right. The missing fact is the price on the day of the order.' },
            { text: 'Someone edited the invoice.', correct: false, why: 'Nobody touched it. The UPDATE was to the product’s price.' },
          ],
        },
        {
          id: 'copy', question: 'If each order line stores a unit_price, isn’t that a copy of current_price, the kind of duplication normalisation removes?',
          options: [
            { text: 'Yes: it should be avoided.', correct: false, why: 'It only looks like a copy. The two say different things, and they will differ after the first price change.' },
            { text: 'No: it’s a different fact, the price on that day, which current_price can’t tell you.', correct: true, why: 'Right. Normalisation removes the same fact stored twice. The price paid and today’s price are two facts.' },
          ],
        },
        {
          id: 'supplier', question: 'How do you stop Nordic Forge’s country disagreeing with itself?',
          options: [
            { text: 'Be careful to update every product row.', correct: false, why: 'That’s what failed. Careful works until the busy day it doesn’t.' },
            { text: 'Store each supplier once, in a suppliers table, and give each product a supplier_id.', correct: true, why: 'Right: one row to update, nothing to contradict, and a supplier exists whether or not it has products.' },
          ],
        },
      ],
    },
    {
      id: 'translate', label: 'Requirements', kind: 'choose',
      showRequirements: 'Requirements, version 4',
      items: [
        {
          id: 'r14', req: 'R14', quote: 'Invoices are legal records.',
          options: [
            { text: 'An order line keeps the price actually paid, even when the catalogue price changes later.', correct: true, why: 'Right. Prices can change; what was paid can’t.' },
            { text: 'Product prices can never change.', correct: false, why: 'Harborline has to be able to change its prices. The past mustn’t change with them.' },
          ],
        },
        {
          id: 'r15', req: 'R15', quote: 'Nordic Forge makes the compasses and the wax seal kits.',
          options: [
            { text: 'Each product comes from one supplier; a supplier supplies many products.', correct: true, why: 'Right, for now. If a product ever comes from two suppliers, that’s a new version, and a new table.' },
            { text: 'A product can come from several suppliers.', correct: false, why: 'Nobody said so. Design for what you’ve been told, and ask if in doubt.' },
          ],
        },
        {
          id: 'r16', req: 'R16', quote: 'We must keep every supplier on record, even ones we stop buying from.',
          options: [
            { text: 'Each supplier has a unique name and a country, and stays on record even when none of its products are sold any more.', correct: true, why: 'Right: the deletion anomaly, ruled out.' },
            { text: 'A supplier is removed when its last product is.', correct: false, why: 'That’s exactly the anomaly you just triggered.' },
          ],
        },
      ],
    },
    {
      id: 'build', label: 'Build suppliers', kind: 'build', diagram: true,
      prompt: 'Build the suppliers table.',
      showRequirements: ['R15', 'R16'],
      keys: { suppliers: 'supplier_id' },
      tables: [{
        design: {
          name: 'suppliers',
          columns: {
            supplier_id: { type: 'INTEGER', pk: true, req: 'R16' },
            name: { type: 'TEXT', nn: true, unique: true, req: 'R16', notPk: 'Names can be corrected or changed; a key never should.' },
            country: { type: 'TEXT', nn: true, req: 'R16', notPk: 'Many suppliers share a country.' },
          },
          distractors: {
            product_id: { type: 'INTEGER', why: 'A supplier has many products, so one column can’t list them. The link goes the other way: products get a supplier_id (the “many” side holds the foreign key).' },
            sku: { type: 'TEXT', why: 'A fact about a product, not a supplier.' },
          },
        },
        pool: ['product_id', 'country', 'supplier_id', 'sku', 'name'],
      }],
    },
    {
      id: 'freeze', label: 'Freeze the prices', kind: 'sql',
      teach: [
        'Real databases are changed while they hold data. ALTER TABLE … ADD COLUMN adds a column to every existing row, empty (NULL) at first. UPDATE … SET then fills it in.',
        'An UPDATE can take each row’s new value from a subquery: a SELECT in brackets, worked out once for every row.',
      ],
      example: "UPDATE customers\nSET city = (SELECT 'Portland')\nWHERE city IS NULL;",
      prompt: 'Add unit_price to order_items, then fill it in. No price has been raised yet in this database, so each product’s current price is what was paid.',
      starter: `-- 1. Give every order line a unit_price column.
ALTER TABLE order_items ADD COLUMN unit_price REAL;

-- 2. Fill it in: each line's unit_price is the current_price of that line's product.
--    TODO: UPDATE order_items SET unit_price = (SELECT ... FROM products WHERE ...);
`,
      hints: [
        'Inside the subquery you can refer to the row being updated: WHERE products.product_id = order_items.product_id',
        'UPDATE order_items SET unit_price = (SELECT current_price FROM products WHERE products.product_id = order_items.product_id);',
      ],
      solution: `ALTER TABLE order_items ADD COLUMN unit_price REAL;

UPDATE order_items
SET unit_price = (SELECT current_price FROM products WHERE products.product_id = order_items.product_id);
`,
      checks: async ({ db }) => {
        const has = Boolean(column(db, 'order_items', 'unit_price'))
        const filled = has ? rows(db, 'SELECT order_item_id, unit_price FROM order_items ORDER BY order_item_id;') : null
        const right = sameRows(filled, [[1, 45], [2, 22.5], [3, 18], [4, 45]], { ordered: true })
        return [
          { label: 'order_items has a unit_price column.', pass: has },
          { label: 'Every line has the price that was paid.', pass: right, why: right ? 'Note: SQLite can only add a NOT NULL column that has a default, so unit_price allows NULL for now. Sprint 6 rebuilds this table and tightens it.' : 'Some lines are still empty or hold the wrong price.' },
        ]
      },
    },
    {
      id: 'move', label: 'Move the suppliers', kind: 'sql', diagram: true,
      teach: [
        'INSERT … SELECT copies rows from a query into a table; SELECT DISTINCT drops repeated rows. ALTER TABLE … DROP COLUMN removes a column once nothing needs it.',
        'The order matters: copy the facts to their new home, point at them, check, and only then delete the old copies.',
      ],
      prompt: 'Move the supplier details out of products into suppliers, and link each product to its supplier.',
      starter: `-- 1. One row per supplier, taken from products (DISTINCT drops the repeats).
INSERT INTO suppliers (name, country)
SELECT DISTINCT supplier_name, supplier_country FROM products;

-- 2. Give products a supplier_id that points at suppliers.
--    TODO: ALTER TABLE products ADD COLUMN supplier_id INTEGER REFERENCES suppliers(supplier_id);

-- 3. Fill it: each product's supplier_id is the id of the supplier whose name matches.
--    TODO

-- 4. The copies are now redundant: drop supplier_name and supplier_country.
--    TODO
`,
      hints: [
        'Step 3 is an UPDATE with a subquery, like the last stage: (SELECT supplier_id FROM suppliers WHERE suppliers.name = products.supplier_name)',
        'Step 4 is two statements: ALTER TABLE products DROP COLUMN supplier_name; and the same for supplier_country.',
      ],
      solution: `INSERT INTO suppliers (name, country)
SELECT DISTINCT supplier_name, supplier_country FROM products;

ALTER TABLE products ADD COLUMN supplier_id INTEGER REFERENCES suppliers(supplier_id);

UPDATE products
SET supplier_id = (SELECT supplier_id FROM suppliers WHERE suppliers.name = products.supplier_name);

ALTER TABLE products DROP COLUMN supplier_name;
ALTER TABLE products DROP COLUMN supplier_country;
`,
      checks: async ({ db }) => {
        const suppliers = rows(db, 'SELECT name, country FROM suppliers ORDER BY name;')
        const suppliersOk = sameRows(suppliers, [['Kyoto Paperworks', 'Japan'], ['Lisbon Leatherworks', 'Portugal'], ['Nordic Forge', 'Norway']], { ordered: true })
        const linked = column(db, 'products', 'supplier_id')
          ? rows(db, 'SELECT p.sku, s.name FROM products p JOIN suppliers s ON s.supplier_id = p.supplier_id ORDER BY p.sku;')
          : null
        const linkedOk = sameRows(linked, [['CMP-01', 'Nordic Forge'], ['JRN-03', 'Kyoto Paperworks'], ['LTH-04', 'Lisbon Leatherworks'], ['WAX-02', 'Nordic Forge']], { ordered: true })
        const gone = !column(db, 'products', 'supplier_name') && !column(db, 'products', 'supplier_country')
        return [
          { label: 'Each supplier is stored once.', pass: suppliersOk, why: suppliersOk ? '' : `suppliers holds ${suppliers?.length ?? 0} row(s); there are 3 suppliers.` },
          { label: 'Every product points at its supplier.', pass: linkedOk, why: linkedOk ? '' : 'Some products have no supplier_id, or the wrong one.' },
          { label: 'The copied columns are gone from products.', pass: gone, why: gone ? 'Each fact now lives in exactly one place.' : 'supplier_name or supplier_country is still in products.' },
        ]
      },
    },
    {
      id: 'again', label: 'Run them again', kind: 'prove',
      prompt: 'The same experiments, on the new design. Predict, then run.',
      attempts: [
        {
          label: 'The price rise', sql: "UPDATE products SET current_price = 52.00 WHERE sku = 'CMP-01';",
          question: 'What does order 101’s compass line show now?',
          options: [{ id: '90', label: '$90.00, what Alex paid' }, { id: '104', label: '$104.00, at today’s price' }],
          answer: '90', show: INVOICE_101_PAID,
          verify: r => r[0][3] === 90 && r[0][4] === 52,
          why: 'The line uses the price it was sold at (R14). Today’s price is $52, and the invoice doesn’t care.',
        },
        {
          label: 'Nordic Forge moves to Sweden', sql: "UPDATE suppliers SET country = 'Sweden' WHERE name = 'Nordic Forge';",
          question: 'Where does the database now say Nordic Forge is?',
          options: [{ id: 'sweden', label: 'Sweden, everywhere' }, { id: 'both', label: 'Sweden on one row, Norway on the other' }],
          answer: 'sweden', show: "SELECT p.sku, s.name, s.country FROM products p JOIN suppliers s ON s.supplier_id = p.supplier_id WHERE s.name = 'Nordic Forge' ORDER BY p.sku;",
          verify: r => r.length === 2 && r.every(x => x[2] === 'Sweden'),
          why: 'One row changed, and every product sees it, because there is only one row to see.',
        },
        {
          label: 'Stop selling the leather cover', sql: "DELETE FROM products WHERE sku = 'LTH-04';",
          question: 'Can you still find Lisbon Leatherworks’ country?',
          options: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No: it’s gone' }],
          answer: 'yes', show: 'SELECT name, country FROM suppliers ORDER BY name;',
          verify: r => r.some(x => x[0] === 'Lisbon Leatherworks'),
          why: 'The supplier lives in its own table now (R16).',
        },
        { label: 'Record Oslo Inkworks before stocking anything', sql: "INSERT INTO suppliers (name, country) VALUES ('Oslo Inkworks', 'Norway');", expect: 'accepted', why: 'A supplier no longer needs a product to exist.' },
      ],
    },
    {
      id: 'change', label: 'What changes next', kind: 'message',
      from: 'Maya Chen, founder',
      paragraphs: [
        'Now I need answers. Who are my best customers? And who signed up and never bought anything? I’d like to send them a welcome coupon.',
      ],
      newRequirements: ['R17', 'R18'],
      requirementsTitle: 'Requirements, version 5 (new)',
    },
    {
      id: 'next', label: 'New tables?', kind: 'choose',
      items: [{
        id: 'tables', question: 'Does answering Maya need new tables or columns?',
        options: [
          { text: 'Yes: a total_spent column on customers, updated after every order.', correct: false, why: 'It can be worked out from what’s stored, and a stored total goes wrong the first time an update is missed: an anomaly you’d be creating on purpose.' },
          { text: 'No: everything is already stored. It needs queries that combine the tables.', correct: true, why: 'Right. Normalising split the facts apart; queries put them back together on demand. That’s Sprint 5.' },
          { text: 'Yes: a nightly copy of everything into one big report table.', correct: false, why: 'The copy is out of date the moment it’s made. Large systems sometimes do this for speed, much later; Harborline doesn’t need it.' },
        ],
      }],
    },
  ],
}
