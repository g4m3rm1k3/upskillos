// Sprint 2: orders, one-to-many, and foreign keys.
import { SPRINT2_SEED } from './harborline.js'

export default {
  id: 'sprint-2',
  number: 2,
  company: 'Harborline Craft Supply',
  title: 'Orders & Ghost Customers',
  subtitle: 'One-to-many relationships and foreign keys',
  accent: '#7c3aed',
  skills: ['requirements', 'relationships'],
  headline: 'Every order belongs to a real customer',
  intro: 'Your customers table is live, with three customers in it. Version 2 of the requirements is about orders: a second table, and a link between the two that the database itself guards.',
  seedSql: SPRINT2_SEED,
  requirements: [
    { id: 'R6', text: 'A customer can place many orders; each order belongs to exactly one customer.' },
    { id: 'R7', text: 'Every order has the date it was placed.' },
    { id: 'R8', text: 'Every order has a status: pending, paid, shipped or cancelled.' },
    { id: 'R9', text: 'An order can only belong to a customer who exists.' },
    { id: 'R10', text: 'A customer who has orders can’t be deleted: their order history must stay.' },
    { id: 'R11', text: 'An order can contain several products, each with its own quantity.' },
    { id: 'R12', text: 'A product can appear on many orders.' },
    { id: 'R13', text: 'Each product has a unique SKU, a name, a current price and a stock count.' },
  ],
  stages: [
    {
      id: 'request', label: 'The request', kind: 'message',
      messages: [
        {
          from: 'Maya Chen, founder',
          paragraphs: [
            'Customers order from us all the time: Alex has ordered twice this month already.',
            'For every order I need the date, and where it’s at: pending, paid, shipped or cancelled. We never throw a cancelled order away; accounting needs it.',
          ],
        },
        {
          from: 'Devon Ortiz, operations',
          paragraphs: [
            'Last month someone typed customer number 9999 on an order. There is no customer 9999. We packed the box and had nowhere to send it.',
            'And if someone asks us to delete their account, we can’t lose their orders: the tax office can ask for them.',
            'Could the order screen show the customer’s name in big letters at the top?',
          ],
        },
      ],
    },
    {
      id: 'sort', label: 'Sort it', kind: 'classify', quoted: true,
      prompt: 'Sort what Maya and Devon said.',
      categories: [
        { id: 'data', label: 'Data to store, or a rule about it' },
        { id: 'app', label: 'About the app' },
      ],
      wrongHint: 'Not quite: does it change what is stored or what the database must allow, or only how a screen looks?',
      items: [
        { id: 'o1', text: 'Alex has ordered twice this month already.', correct: 'data', why: 'Many orders for one customer: a fact about how customers and orders relate.' },
        { id: 'o2', text: 'For every order I need the date, and where it’s at.', correct: 'data', why: 'Two facts every order has: a date and a status.' },
        { id: 'o3', text: 'We never throw a cancelled order away.', correct: 'data', why: '“Cancelled” is a status, not a deletion: the row stays.' },
        { id: 'o4', text: 'Someone typed customer number 9999 on an order. There is no customer 9999.', correct: 'data', why: 'A rule the database should enforce: an order must point at a customer who exists.' },
        { id: 'o5', text: 'If someone asks us to delete their account, we can’t lose their orders.', correct: 'data', why: 'A rule about deleting: a customer with orders must stay.' },
        { id: 'o6', text: 'Could the order screen show the customer’s name in big letters at the top?', correct: 'app', why: 'How a screen looks. The name is already stored; showing it big is the app’s job.' },
      ],
    },
    {
      id: 'translate', label: 'Requirements', kind: 'choose',
      showRequirements: 'Requirements, version 2',
      prompt: 'Write version 2 of the requirements: one precise statement for each rule.',
      items: [
        {
          id: 'o1', req: 'R6', quote: 'Alex has ordered twice this month already.',
          options: [
            { text: 'A customer can place many orders; each order belongs to exactly one customer.', correct: true, why: 'Right: both directions of the relationship, stated.' },
            { text: 'Each customer has one order, which is updated every time they buy.', correct: false, why: 'Updating it would erase every earlier order, and accounting needs them all.' },
            { text: 'An order can belong to several customers.', correct: false, why: 'Nobody said that: one order, one buyer.' },
          ],
        },
        {
          id: 'o2a', req: 'R7', quote: 'For every order I need the date…',
          options: [
            { text: 'Every order has the date it was placed.', correct: true, why: 'Right: required, for every order.' },
            { text: 'Every order has a delivery date.', correct: false, why: 'Maya asked for the date of the order. A delivery date isn’t known when the order is placed.' },
          ],
        },
        {
          id: 'o2b', req: 'R8', quote: '…and where it’s at: pending, paid, shipped or cancelled. We never throw a cancelled order away.',
          options: [
            { text: 'Every order has a status: pending, paid, shipped or cancelled.', correct: true, why: 'Right. Cancelling changes the status; the order stays.' },
            { text: 'Cancelled orders are deleted.', correct: false, why: 'Maya said the opposite: accounting needs them.' },
            { text: 'An order may have no status.', correct: false, why: 'Then nobody would know where that order is.' },
          ],
        },
        {
          id: 'o4', req: 'R9', quote: 'Someone typed customer number 9999 on an order. There is no customer 9999.',
          options: [
            { text: 'An order can only belong to a customer who exists.', correct: true, why: 'Right, and it’s a rule the database can enforce for you.' },
            { text: 'Staff must double-check customer numbers before saving.', correct: false, why: 'People make typos, especially on busy days. A rule the database enforces never gets tired.' },
          ],
        },
        {
          id: 'o5', req: 'R10', quote: 'If someone asks us to delete their account, we can’t lose their orders.',
          options: [
            { text: 'A customer who has orders can’t be deleted: their order history must stay.', correct: true, why: 'Right. (How to honour a deletion request without losing records is a legal question for Maya; the database’s job is not to lose orders by accident.)' },
            { text: 'When a customer is deleted, their orders are deleted too.', correct: false, why: 'That’s exactly the loss Devon said must never happen.' },
          ],
        },
      ],
      closing: 'R8 lists four allowed statuses. Today’s tools can require a status, but refusing a fifth one (“lost”) needs a CHECK constraint, which arrives in Sprint 6. Writing the rule down now is how it doesn’t get forgotten.',
    },
    {
      id: 'model', label: 'Model the link', kind: 'choose',
      teach: [
        'Two entities now: customer and order. How they relate is written as cardinality: how many of one can go with one of the other.',
        'On a crow’s-foot diagram, the symbol at an entity’s end of the line says how many of that entity the other side can have: || means exactly one, o< means zero or many.',
      ],
      items: [
        {
          id: 'many', question: 'Customers and orders: which side is the “many”?',
          options: [
            { text: 'Orders: one customer has many orders.', correct: true, why: 'Right: Alex has two orders, and each order has one customer.' },
            { text: 'Customers: one order has many customers.', correct: false, why: 'R6 says each order belongs to exactly one customer.' },
          ],
        },
        {
          id: 'where', question: 'Where does the link between a customer and their orders live?',
          options: [
            { text: 'A customer_id column in orders.', correct: true, why: 'Right. Each order has one customer, so one column holds it. A column that holds another table’s key is a foreign key, and it always goes on the “many” side.' },
            { text: 'An order_id column in customers.', correct: false, why: 'One column holds one value, and Alex has two orders.' },
            { text: 'A list of order numbers in a column of customers.', correct: false, why: 'That’s the spreadsheet’s comma cell again: no rule can check a list typed into one cell.' },
          ],
        },
        {
          id: 'order-end', code: 'customers ||————o< orders', question: 'What does o< at the orders end say?',
          options: [
            { text: 'A customer has zero or many orders.', correct: true, why: 'Right: o (zero is allowed: a new customer hasn’t ordered yet) and < (many).' },
            { text: 'An order has zero or many customers.', correct: false, why: 'The symbol at the orders end counts orders, not customers.' },
            { text: 'A customer has exactly one order.', correct: false, why: 'That would be ||. The < means many.' },
          ],
        },
        {
          id: 'customer-end', code: 'customers ||————o< orders', question: 'And || at the customers end?',
          options: [
            { text: 'Every order has exactly one customer.', correct: true, why: 'Right: not zero (R9), not two (R6).' },
            { text: 'A customer may have no orders.', correct: false, why: 'True, but that’s said by the o at the other end.' },
          ],
        },
      ],
    },
    {
      id: 'build', label: 'Build the table', kind: 'build', diagram: true,
      teach: [
        'A foreign key is a column whose value must be the primary key of an existing row in another table. Mark customer_id as a foreign key to customers, and SQLite will refuse an order for customer 9999, and refuse to delete a customer that orders still point to.',
        'SQLite has no date type: dates are stored as text written year first (2025-03-01), which also sorts in date order.',
      ],
      prompt: 'Build the orders table. The FK menu sets a foreign key.',
      showRequirements: ['R6', 'R7', 'R8', 'R9', 'R10'],
      keys: { customers: 'customer_id', orders: 'order_id' },
      tables: [{
        design: {
          name: 'orders',
          columns: {
            order_id: { type: 'INTEGER', pk: true, req: 'R6' },
            customer_id: { type: 'INTEGER', nn: true, fk: 'customers', req: 'R9', notPk: 'Many orders share one customer, so it repeats.' },
            order_date: { type: 'TEXT', nn: true, req: 'R7', notPk: 'Two orders can be placed on the same day.' },
            status: { type: 'TEXT', nn: true, req: 'R8', notPk: 'Many orders share a status.' },
          },
          distractors: {
            customer_name: { type: 'TEXT', why: 'It’s already in customers. A copy here is a second place to update when it changes, and the two will drift apart: Sprint 4 shows exactly that.' },
            customer_email: { type: 'TEXT', why: 'Already in customers, for the same reason as the name: the customer_id gets you there.' },
            items_ordered: { type: 'TEXT', why: 'Products aren’t in version 2, and a list of items in one cell is the comma cell again (Sprint 3).' },
          },
        },
        pool: ['customer_name', 'order_id', 'status', 'items_ordered', 'customer_id', 'customer_email', 'order_date'],
      }],
    },
    {
      id: 'prove', label: 'Try to break it', kind: 'prove',
      prompt: 'Predict, then run each statement on the real database. The customers table already holds Alex Rivera (1), the second Alex Rivera (2) and Priya Patel (3).',
      attempts: [
        { label: 'An order for Alex (customer 1)', sql: "INSERT INTO orders (customer_id, order_date, status) VALUES (1, '2025-03-01', 'paid');", expect: 'accepted', why: 'A real customer, a date and a status.' },
        { label: 'A second order for Alex', sql: "INSERT INTO orders (customer_id, order_date, status) VALUES (1, '2025-03-14', 'shipped');", expect: 'accepted', why: 'Many orders per customer (R6).' },
        { label: 'An order for customer 9999', sql: "INSERT INTO orders (customer_id, order_date, status) VALUES (9999, '2025-03-15', 'pending');", expect: 'refused', why: 'The foreign key (R9): no customer 9999, so no order for one. Devon’s ghost order can’t happen again.' },
        { label: 'An order with no date', sql: "INSERT INTO orders (customer_id, order_date, status) VALUES (3, NULL, 'pending');", expect: 'refused', why: 'NOT NULL on order_date (R7).' },
        { label: 'An order with the status “lost”', sql: "INSERT INTO orders (customer_id, order_date, status) VALUES (3, '2025-03-18', 'lost');", expect: 'accepted', why: 'Accepted, though R8 forbids it: NOT NULL demands a value, not a valid one. This is the gap noted in the requirements; Sprint 6 closes it with a CHECK.' },
        { label: 'Delete Alex (customer 1), who has orders', sql: 'DELETE FROM customers WHERE customer_id = 1;', expect: 'refused', why: 'Orders point at Alex, so the foreign key refuses (R10): deleting him would leave them pointing at nobody.' },
        {
          label: 'Delete the second Alex (customer 2), who has none', sql: 'DELETE FROM customers WHERE customer_id = 2;', expect: 'accepted',
          why: 'The rule protects order history, not customers: with no orders, nothing is lost. The table below joins each order to its customer’s name; Sprint 5 teaches how.',
          show: 'SELECT o.order_id, c.full_name, o.order_date, o.status FROM orders o JOIN customers c ON c.customer_id = o.customer_id;',
        },
      ],
    },
    {
      id: 'change', label: 'What changes next', kind: 'message',
      from: 'Priya Nair, warehouse lead',
      paragraphs: [
        'Alex’s first order was two brass compasses and a wax seal kit. Where does that go? Right now the sheet says “Brass Compass x2, Wax Seal x1” in one cell, and I can’t tell how many compasses we sold this month.',
        'Every product has a SKU barcode, like CMP-01, that we never reuse.',
      ],
      newRequirements: ['R11', 'R12', 'R13'],
      requirementsTitle: 'Requirements, version 3 (new)',
    },
    {
      id: 'next', label: 'Can it hold this?', kind: 'choose',
      items: [{
        id: 'hold', question: 'Can the orders table hold what was in each order?',
        options: [
          { text: 'An items column in orders, holding “Brass Compass x2, Wax Seal x1”.', correct: false, why: 'The database would see one piece of text: it can’t add up the compasses, or tell that “Brass Compas” is a typo. That’s the spreadsheet’s problem, moved into a table.' },
          { text: 'product_1, product_2, product_3 columns in orders.', correct: false, why: 'How many? Some order will need one more, most rows will be full of empties, and where would each quantity go?' },
          { text: 'A products table, plus a table with one row for each product on each order.', correct: true, why: 'Right: an order has many products and a product is on many orders, a many-to-many relationship, which needs a table of its own in between. That’s Sprint 3.' },
        ],
      }],
      closing: 'Your orders table was right for version 2. Version 3 needs more, and you’ll add it without changing orders at all.',
    },
  ],
}
