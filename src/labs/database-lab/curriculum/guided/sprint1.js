// Sprint 1: from what the owner says to a table that refuses bad data.
export default {
  id: 'sprint-1',
  number: 1,
  company: 'Harborline Craft Supply',
  title: 'The Messy Customer Sheet',
  subtitle: 'Requirements, entities, primary keys, NOT NULL, UNIQUE',
  accent: '#0891b2',
  skills: ['requirements', 'keys'],
  headline: 'From what the owner says to a table that refuses bad data',
  intro: 'Maya Chen runs Harborline Craft Supply from one spreadsheet. She will not tell you what tables to build: owners describe their business and their problems, in their own words. Turning that into database requirements is your job, and the first requirements you write (R1 to R5) cover only what Maya has asked for so far. They will grow as the business tells you more.',
  seedSql: '',
  requirements: [
    { id: 'R1', text: 'Each customer has an identifier that never repeats and never changes.' },
    { id: 'R2', text: 'Every customer has a full name.' },
    { id: 'R3', text: 'Every customer has an email address, and no two customers share one.' },
    { id: 'R4', text: 'A customer may have no phone number.' },
    { id: 'R5', text: 'A customer may have no city.' },
    { id: 'R6', text: 'A customer can place many orders; each order belongs to exactly one customer.' },
    { id: 'R7', text: 'Every order has the date it was placed.' },
    { id: 'R8', text: 'Every order has a status: pending, paid, shipped or cancelled.' },
    { id: 'R9', text: 'An order can only belong to a customer who exists.' },
  ],
  stages: [
    {
      id: 'request', label: 'The request', kind: 'message',
      from: 'Maya Chen, founder',
      paragraphs: [
        'Two customers called Alex Rivera got each other’s invoices last month. That was embarrassing.',
        'Customers sign in to our portal with their email address, and that’s where their receipts go.',
        'Lots of online buyers don’t give us a phone number, and that’s fine.',
        'We put the customer’s full name on every invoice.',
        'We note which city a customer is in, when they tell us.',
        'Could the portal be teal? It’s our brand colour.',
        'The customer page has to load fast.',
        'And I want to see everything each customer has ordered.',
      ],
      spreadsheet: {
        title: 'What she has now: harborline_orders_2025.xlsx (excerpt)',
        headers: ['Row', 'Customer', 'Email', 'Phone', 'City', 'Items Ordered'],
        rows: [
          ['1', 'Alex Rivera', 'alex.r@studio.co', '555-0101', 'Portland', 'Brass Compass x2, Wax Seal x1'],
          ['2', 'Alex Rivera', 'arivera@north.io', '', 'Seattle', 'Linen Journal x3'],
          ['3', 'Priya Patel', 'alex.r@studio.co', '555-0199', 'Portland', 'Brass Compass x1'],
          ['4', '', 'ghost@unknown.com', '555-0144', 'Tacoma', 'Wax Seal x5'],
        ],
      },
    },
    {
      id: 'sort', label: 'Sort it', kind: 'classify', quoted: true,
      prompt: 'Sort each thing Maya said. Only some of it is about what the database stores.',
      categories: [
        { id: 'data', label: 'Data to store' },
        { id: 'app', label: 'About the app' },
        { id: 'later', label: 'Needs more than customers' },
      ],
      wrongHint: 'Not quite. Read it again: is it about a stored fact, about the app, or about something other than customers?',
      items: [
        { id: 's1', text: 'Two customers called Alex Rivera got each other’s invoices last month.', correct: 'data', why: 'This is about telling customers apart: something the stored data has to make possible.' },
        { id: 's2', text: 'Customers sign in to our portal with their email address, and that’s where their receipts go.', correct: 'data', why: 'Each customer has an email, and the business relies on it to know who is who.' },
        { id: 's3', text: 'Lots of online buyers don’t give us a phone number, and that’s fine.', correct: 'data', why: 'It tells you a phone number may be missing: a rule about what is stored.' },
        { id: 's4', text: 'We put the customer’s full name on every invoice.', correct: 'data', why: 'The full name is a fact the business keeps about every customer.' },
        { id: 's5', text: 'We note which city a customer is in, when they tell us.', correct: 'data', why: 'City is a fact about a customer, and “when they tell us” is a rule about it.' },
        { id: 's6', text: 'Could the portal be teal? It’s our brand colour.', correct: 'app', why: 'A real wish, but about how the portal looks. Nothing about it is stored per customer.' },
        { id: 's7', text: 'The customer page has to load fast.', correct: 'app', why: 'A real requirement, but for the app and the physical design (indexes come much later), not for what the tables hold.' },
        { id: 's8', text: 'And I want to see everything each customer has ordered.', correct: 'later', why: 'Orders are a different thing from customers, with their own facts. That’s the next sprint, and it will add to today’s design.' },
      ],
    },
    {
      id: 'translate', label: 'Requirements', kind: 'choose',
      showRequirements: 'The first requirements: R1 to R5',
      prompt: 'Turn each data sentence into a database requirement: a precise statement about what every row must, may or must not hold. Pick the one that says exactly what Maya said, no more and no less.',
      items: [
        {
          id: 's1', req: 'R1', quote: 'Two customers called Alex Rivera got each other’s invoices last month.',
          options: [
            { text: 'Names can repeat, so each customer needs an identifier that never repeats and never changes.', correct: true, why: 'Right. Maya’s problem is two real people with one name, so a name can’t tell them apart. Something else must.' },
            { text: 'No two customers may have the same full name.', correct: false, why: 'That would turn away the second real Alex Rivera. The names really do repeat; the design must allow it.' },
            { text: 'Store the invoice number on each customer.', correct: false, why: 'A customer gets many invoices over time, and invoices aren’t part of this version. The problem is identifying the customer.' },
          ],
        },
        {
          id: 's4', req: 'R2', quote: 'We put the customer’s full name on every invoice.',
          options: [
            { text: 'Every customer has a full name.', correct: true, why: 'Right: every invoice shows one, so no customer can be without one.' },
            { text: 'Every customer has a first name and a last name, stored separately.', correct: false, why: 'Maybe one day, but Maya never asked for it. Don’t invent requirements; if you think it matters, ask her.' },
            { text: 'Every customer’s full name is different from every other customer’s.', correct: false, why: 'The two Alex Riveras say otherwise.' },
          ],
        },
        {
          id: 's2', req: 'R3', quote: 'Customers sign in to our portal with their email address, and that’s where their receipts go.',
          options: [
            { text: 'Every customer has an email address, and no two customers share one.', correct: true, why: 'Right. Signing in needs an email, and if two customers shared one, a sign-in couldn’t tell whose account it is.' },
            { text: 'The email address identifies the customer, so it is the customer’s key.', correct: false, why: 'People change email addresses, and a key must never change. Email is still unique, but the identifier from R1 does the identifying.' },
            { text: 'A customer can have several email addresses.', correct: false, why: 'Maya said customers sign in with their email: one each, in this version. If that changes, the design changes, and that’s normal.' },
          ],
        },
        {
          id: 's3', req: 'R4', quote: 'Lots of online buyers don’t give us a phone number, and that’s fine.',
          options: [
            { text: 'A customer may have no phone number.', correct: true, why: 'Right: missing is allowed, so the column must accept an empty value (NULL).' },
            { text: 'Every customer has a phone number.', correct: false, why: 'Maya said many buyers don’t give one, and that’s fine.' },
            { text: 'No two customers share a phone number.', correct: false, why: 'Nobody said that, and two people in one household could share a number. Don’t add rules the business never stated.' },
          ],
        },
        {
          id: 's5', req: 'R5', quote: 'We note which city a customer is in, when they tell us.',
          options: [
            { text: 'A customer may have no city.', correct: true, why: 'Right: “when they tell us” means sometimes they don’t.' },
            { text: 'Every customer has a city.', correct: false, why: '“When they tell us” means it can be missing.' },
          ],
        },
      ],
    },
    {
      id: 'model', label: 'Model', kind: 'classify', compact: true,
      teach: [
        'Design only what the requirements ask for today: R1 to R5, which are all about customers. Words Maya used that no requirement needs yet wait for a later sprint; you add them when a requirement does.',
      ],
      prompt: 'Which of these words is a thing the business keeps many of and tells apart (an entity, which becomes a table)? Which are facts about one of those things (attributes, which become columns)? And which does no requirement need yet?',
      categories: [
        { id: 'entity', label: 'Entity' },
        { id: 'attribute', label: 'Attribute' },
        { id: 'notnow', label: 'Not needed yet' },
      ],
      wrongHint: 'Not quite: does the business keep many of these and tell them apart, or is it one fact about something?',
      items: [
        { id: 'customer', text: 'customer', correct: 'entity', why: 'Harborline keeps many customers and must tell them apart (R1).' },
        { id: 'full name', text: 'full name', correct: 'attribute', why: 'A fact about one customer (R2).' },
        { id: 'email', text: 'email', correct: 'attribute', why: 'A fact about one customer (R3), even though it’s unique.' },
        { id: 'phone', text: 'phone', correct: 'attribute', why: 'A fact about one customer that may be missing (R4).' },
        { id: 'city', text: 'city', correct: 'attribute', why: 'A fact about one customer that may be missing (R5).' },
        { id: 'order', text: 'order', correct: 'notnow', why: 'An entity in its own right, with its own facts, but R1 to R5 never mention one. It arrives in Sprint 2, when Maya asks about orders.' },
        { id: 'invoice', text: 'invoice', correct: 'notnow', why: 'Also a thing of its own (a customer gets many), and no requirement asks for one yet.' },
        { id: 'teal', text: 'teal', correct: 'notnow', why: 'Not data at all: it’s about the app’s look.' },
      ],
      closing: 'Notice what isn’t on the list: an identifier. Maya never said “customer number”; R1 only says one is needed. Designers add the key themselves. Here it will be customer_id.',
    },
    {
      id: 'build', label: 'Build the table', kind: 'build', diagram: true,
      prompt: 'Build the customers table. Click a column to add it, then set its flags. Some columns don’t belong here. Each choice must trace back to a requirement. The SQL below is written from your choices: you don’t have to write it yet, just read each line against your flags.',
      showRequirements: ['R1', 'R2', 'R3', 'R4', 'R5'],
      keys: {},
      tables: [{
        design: {
          name: 'customers',
          columns: {
            customer_id: { type: 'INTEGER', pk: true, req: 'R1' },
            full_name: { type: 'TEXT', nn: true, req: 'R2', notPk: 'Names repeat: two Alex Riveras would collide.' },
            email: { type: 'TEXT', nn: true, unique: true, req: 'R3', notPk: 'Emails are unique, but people change them, and a key must never change (R1).' },
            phone: { type: 'TEXT', req: 'R4', notPk: 'A phone can be missing, and a key never can.' },
            city: { type: 'TEXT', req: 'R5', notPk: 'Many customers share a city, and it can be missing.' },
          },
          distractors: {
            items_ordered: { type: 'TEXT', why: 'No requirement asks for orders yet, and a list of items in one cell is exactly the spreadsheet’s problem (Sprint 3 shows why).' },
            portal_colour: { type: 'TEXT', why: 'That’s about the app’s look, not a fact about a customer.' },
            invoice_number: { type: 'TEXT', why: 'A customer has many invoices over time, and one column holds one value. Invoices will be a table of their own.' },
          },
        },
        pool: ['full_name', 'items_ordered', 'customer_id', 'phone', 'portal_colour', 'email', 'invoice_number', 'city'],
      }],
    },
    {
      id: 'prove', label: 'Try to break it', kind: 'prove',
      prompt: 'Now try to break it. For each insert, predict whether the database accepts or refuses it, then run it on the real database.',
      attempts: [
        {
          label: 'Add Alex Rivera (alex.r@studio.co, Portland)',
          sql: "INSERT INTO customers (full_name, email, phone, city) VALUES ('Alex Rivera', 'alex.r@studio.co', '555-0101', 'Portland');",
          expect: 'accepted',
          why: 'A complete, valid customer. customer_id was filled in automatically: an INTEGER PRIMARY KEY numbers new rows itself.',
        },
        {
          label: 'Add a second Alex Rivera (arivera@north.io, no phone, Seattle)',
          sql: "INSERT INTO customers (full_name, email, phone, city) VALUES ('Alex Rivera', 'arivera@north.io', NULL, 'Seattle');",
          expect: 'accepted',
          why: 'Same name, different person: R1 says names can repeat, and the new customer_id tells them apart. This is Maya’s invoice mix-up, fixed.',
        },
        {
          label: 'Add Priya Patel with alex.r@studio.co',
          sql: "INSERT INTO customers (full_name, email, phone, city) VALUES ('Priya Patel', 'alex.r@studio.co', '555-0199', 'Portland');",
          expect: 'refused',
          why: 'That email already belongs to the first Alex. UNIQUE on email (R3) refuses it, so a sign-in can never match two accounts.',
        },
        {
          label: 'Add a customer with no name (ghost@unknown.com)',
          sql: "INSERT INTO customers (full_name, email, phone, city) VALUES (NULL, 'ghost@unknown.com', '555-0144', 'Tacoma');",
          expect: 'refused',
          why: 'NOT NULL on full_name (R2) refuses it: this row was in Maya’s spreadsheet, and the database won’t let it back in.',
        },
        {
          label: 'Add Priya Patel with her own email, no phone and no city',
          sql: "INSERT INTO customers (full_name, email, phone, city) VALUES ('Priya Patel', 'priya.p@craftmail.com', NULL, NULL);",
          expect: 'accepted',
          why: 'Phone and city may be missing (R4, R5). Had you made them NOT NULL, the database would have turned away a real customer.',
          show: 'SELECT * FROM customers;',
        },
      ],
    },
    {
      id: 'change', label: 'What changes next', kind: 'message',
      from: 'Maya Chen, a week later',
      paragraphs: [
        'This is great: no more mix-ups. Now the big one. Customers order from us all the time, and I need every order: when it was placed and where it is (pending, paid, shipped or cancelled).',
        'Last month someone entered an order for a customer who doesn’t exist, and we shipped it to nobody.',
      ],
      newRequirements: ['R6', 'R7', 'R8', 'R9'],
      requirementsTitle: 'Requirements, version 2 (new)',
    },
    {
      id: 'next', label: 'Can it hold this?', kind: 'choose',
      items: [{
        id: 'hold', question: 'Can the customers table hold orders?',
        options: [
          { text: 'Add order_date and order_status columns to customers.', correct: false, why: 'One row per customer holds one order. Maya’s customers order many times (R6).' },
          { text: 'Add order_1, order_2, order_3 … columns to customers.', correct: false, why: 'How many? Whatever number you pick, a customer will exceed it, and most rows will be full of empties.' },
          { text: 'A new orders table, where each order points back to its customer.', correct: true, why: 'Right. Many orders, each pointing to one customer, is a one-to-many relationship, and the pointer is a foreign key. That’s Sprint 2.' },
        ],
      }],
      closing: 'R1 to R5 weren’t wrong: they were right for what you knew. Requirements grow as the business tells you more, and the design grows with them. That’s how every real database is built.',
    },
  ],
}
