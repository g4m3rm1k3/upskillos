import { cloneDatabase, introspectSchema, runSqlScript } from '../dbEngine.js'

function findTable(schema, name) {
  return schema.tables.find((t) => t.name.toLowerCase() === name.toLowerCase()) || null
}

function hasCol(table, name) {
  return Boolean(table?.columns.find((c) => c.name.toLowerCase() === name.toLowerCase()))
}

function getCol(table, name) {
  return table?.columns.find((c) => c.name.toLowerCase() === name.toLowerCase()) || null
}

function hasFkTo(table, targetTable) {
  return Boolean(
    table?.columns.some((c) => c.fk && c.fk.table.toLowerCase() === targetTable.toLowerCase()),
  )
}

export const SPRINTS = [
  // =========================================================================
  // SPRINT 1: Requirements -> Messy Sheet -> First Table -> PK & UNIQUE
  // =========================================================================
  {
    id: 'sprint-1',
    number: 1,
    company: 'Harborline Craft Supply',
    title: 'The Messy Customer Sheet',
    subtitle: 'Requirements, Entities, Primary Keys & UNIQUE',
    accent: '#0891b2',
    skills: ['requirements', 'keys'],
    briefing:
      'Harborline Craft Supply tracks customers and orders in one chaotic spreadsheet. Last week two customers named "Alex Rivera" got their invoices mixed up, and a staff member accidentally entered the same email twice. Before writing any SQL, review the spreadsheet, call founder Maya Chen to uncover the business rules, then build and test your first real table.',
    lesson: {
      why: 'Spreadsheets let you type anything anywhere — blank names, duplicate emails, and no reliable way to tell two people with the same name apart. A relational table enforces rules at the database level so bad data can never sneak in.',
      concepts: [
        {
          term: 'Entity & Table',
          definition: 'An entity is one distinct real-world thing the business tracks (like a Customer). Each entity becomes a table; each row is one instance; each column is one attribute.',
          example: 'CREATE TABLE customers (id INTEGER PRIMARY KEY, full_name TEXT NOT NULL);',
        },
        {
          term: 'Primary Key (PK)',
          definition: 'A column (usually an integer id) that uniquely identifies every single row and can never be NULL or duplicated.',
          example: 'id INTEGER PRIMARY KEY',
        },
        {
          term: 'UNIQUE & NOT NULL',
          definition: 'Constraints that enforce business rules automatically. NOT NULL rejects blanks; UNIQUE rejects duplicate emails or SKUs.',
          example: 'email TEXT NOT NULL UNIQUE',
        },
      ],
      antiPattern:
        'Using full_name as a Primary Key breaks the moment two customers share a name — or someone changes their last name.',
    },
    spreadsheet: {
      filename: 'harborline_orders_2025.xlsx (excerpt)',
      headers: ['Row', 'Customer', 'Email', 'Phone', 'City', 'Items Ordered'],
      rows: [
        ['1', 'Alex Rivera', 'alex.r@studio.co', '555-0101', 'Portland', 'Brass Compass x2, Wax Seal x1'],
        ['2', 'Alex Rivera', 'arivera@north.io', '', 'Seattle', 'Linen Journal x3'],
        ['3', 'Priya Patel', 'alex.r@studio.co', '555-0199', 'Portland', 'Brass Compass x1'],
        ['4', '', 'ghost@unknown.com', '555-0144', 'Tacoma', 'Wax Seal x5'],
      ],
      anomalies: [
        { row: 0, col: 1, note: 'Two different people named Alex Rivera — name is NOT unique!' },
        { row: 1, col: 3, note: 'Blank phone — ask Maya if phone is optional.' },
        { row: 2, col: 2, note: 'Duplicate email shared across two different people!' },
        { row: 3, col: 1, note: 'Blank customer name — bad data snuck into the spreadsheet.' },
        { row: 0, col: 5, note: 'Multiple products crammed into one cell (we will fix this in Sprint 3!).' },
      ],
    },
    stakeholder: {
      name: 'Maya Chen',
      role: 'Founder & Owner',
      avatar: 'MC',
      callBudget: 3,
      greeting:
        'Thanks for jumping in! I only have 5 minutes before a supplier call — you have time for 3 focused questions about how we track customers.',
      questions: [
        {
          id: 'q1-email',
          text: 'Can two customers ever share the same email address?',
          quality: 'high',
          tag: 'Business Rule',
          answer:
            'Never. Email is how customers log into our portal and receive receipts. Every customer must have a unique email.',
          unlocksRule: 'Customer email is REQUIRED (NOT NULL) and must be UNIQUE.',
        },
        {
          id: 'q1-phone',
          text: 'Is a phone number required for every customer, or can it be blank?',
          quality: 'high',
          tag: 'Nullability',
          answer:
            'Phone is optional — lots of online buyers leave it blank. Full name and email are mandatory, though.',
          unlocksRule: 'full_name is NOT NULL; phone is optional (nullable).',
        },
        {
          id: 'q1-names',
          text: 'Could two different customers have the exact same full name?',
          quality: 'high',
          tag: 'Primary Key',
          answer:
            'Already happened twice! We have two Alex Riveras. Please give every customer a permanent numeric ID.',
          unlocksRule: 'Use a surrogate INTEGER PRIMARY KEY (id), never full_name.',
        },
        {
          id: 'q1-logo',
          text: 'What color palette do you want for the customer portal?',
          quality: 'low',
          tag: 'Off-topic',
          answer:
            'Uh, teal I guess? That doesn’t really affect how we store customer records though — let’s focus on data rules!',
          unlocksRule: null,
        },
        {
          id: 'q1-founded',
          text: 'What year was Harborline Craft Supply founded?',
          quality: 'low',
          tag: 'Redundant',
          answer: '2021, it’s on our website. Save your questions for rules that shape the database!',
          unlocksRule: null,
        },
      ],
    },
    initialRequirements: {
      confirmed: ['Store each customer with full_name, email, phone, and city.'],
      assumptions: ['Phone number might be optional — confirm with Maya.'],
      openQuestions: ['Can two customers share an email?', 'Can two customers have the same name?'],
    },
    seedSql: '',
    starterSql: `-- Sprint 1: Create the customers table & insert at least 3 customers
-- Required columns: id (PK), full_name (NOT NULL), email (NOT NULL UNIQUE), phone, city

CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  -- TODO: add email (required & unique), phone (optional), city
);

-- TODO: INSERT at least 3 customers (including two people named 'Alex Rivera' with different emails!)
`,
    rescueSql: `CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  city TEXT
);

INSERT OR IGNORE INTO customers (id, full_name, email, phone, city) VALUES
  (1, 'Alex Rivera', 'alex.r@studio.co', '555-0101', 'Portland'),
  (2, 'Alex Rivera', 'arivera@north.io', NULL, 'Seattle'),
  (3, 'Priya Patel', 'priya.p@craftmail.com', '555-0199', 'Portland');

SELECT * FROM customers;`,
    rescueExplanation:
      'Defined `id INTEGER PRIMARY KEY` so duplicate names like "Alex Rivera" never collide, `full_name TEXT NOT NULL` to block blank names, `email TEXT NOT NULL UNIQUE` to prevent duplicate logins, and left `phone` nullable.',
    checks: async (db, ctx) => {
      const schema = introspectSchema(db)
      const cust = findTable(schema, 'customers')
      const out = []

      // 1. Stakeholder discovery check
      const highAsked = (ctx.askedIds || []).filter((id) =>
        ['q1-email', 'q1-phone', 'q1-names'].includes(id),
      ).length
      out.push({
        id: 'req-call',
        label: 'Uncovered customer rules on call with Maya (2+ key questions)',
        pass: highAsked >= 2,
        businessImpact:
          highAsked >= 2
            ? 'You confirmed key rules before designing the table.'
            : 'Call Maya Chen on the Stakeholder Desk and ask at least 2 high-value questions.',
      })

      // 2. Table & PK
      const hasPk = Boolean(cust && cust.columns.some((c) => c.pk > 0))
      const hasCols = Boolean(
        cust && hasCol(cust, 'full_name') && hasCol(cust, 'email') && hasCol(cust, 'phone'),
      )
      out.push({
        id: 'table-pk',
        label: 'customers table exists with Primary Key & required columns',
        pass: Boolean(cust && hasPk && hasCols),
        businessImpact:
          cust && hasPk && hasCols
            ? 'Every customer now has a stable, unique identifier.'
            : 'Create `customers` with a PRIMARY KEY (`id`) plus `full_name`, `email`, `phone`, and `city`.',
      })

      // 3. Seeded rows
      out.push({
        id: 'rows',
        label: 'Populated at least 3 customers',
        pass: Boolean(cust && cust.rowCount >= 3),
        businessImpact:
          cust && cust.rowCount >= 3
            ? `${cust.rowCount} customer records loaded and ready to test.`
            : 'Insert at least 3 sample customers so we can test constraints against real data.',
      })

      // 4. Consequence test: Duplicate email blocked
      let dupBlocked = false
      let nullNameBlocked = false
      let nullPhoneAllowed = false
      if (cust && hasCols) {
        const copy = await cloneDatabase(db)
        try {
          // Insert a probe email twice
          runSqlScript(
            copy,
            `INSERT INTO customers (full_name, email, phone, city) VALUES ('Test One', '__probe_dup@test.io', '555-9999', 'Bend');`,
          )
          const r2 = runSqlScript(
            copy,
            `INSERT INTO customers (full_name, email, phone, city) VALUES ('Test Two', '__probe_dup@test.io', '555-8888', 'Bend');`,
          )
          dupBlocked = !r2.ok

          const rNull = runSqlScript(
            copy,
            `INSERT INTO customers (full_name, email, phone, city) VALUES (NULL, '__probe_null@test.io', '555-7777', 'Bend');`,
          )
          nullNameBlocked = !rNull.ok

          const rPhone = runSqlScript(
            copy,
            `INSERT INTO customers (full_name, email, phone, city) VALUES ('No Phone', '__probe_nophone@test.io', NULL, 'Bend');`,
          )
          nullPhoneAllowed = rPhone.ok
        } finally {
          copy.close()
        }
      }

      out.push({
        id: 'unique-email',
        label: 'Consequence Test: Duplicate email is rejected by DB',
        pass: dupBlocked,
        businessImpact: dupBlocked
          ? 'Duplicate account attempt was blocked automatically by UNIQUE.'
          : 'Danger: Two customers just registered with the exact same email! Add UNIQUE to `email`.',
      })

      out.push({
        id: 'not-null-name',
        label: 'Consequence Test: Blank full_name rejected, blank phone allowed',
        pass: nullNameBlocked && nullPhoneAllowed,
        businessImpact:
          nullNameBlocked && nullPhoneAllowed
            ? 'Blank names are blocked while optional phone numbers are accepted.'
            : !nullNameBlocked
              ? 'Danger: A nameless customer row snuck in! Add NOT NULL to `full_name`.'
              : 'Oops: A customer without a phone number was rejected — keep `phone` nullable!',
      })

      return out
    },
    defenseQuestion: {
      prompt: 'Maya asks: "Why did you add a numeric `id` column instead of just using `email` or `full_name` as the Primary Key?"',
      options: [
        {
          text: 'Names can repeat, and emails can change — a surrogate numeric ID never changes and stays fast to reference in other tables.',
          correct: true,
          feedback: 'Spot on! Stable surrogate PKs prevent cascading updates when a customer changes their email or name.',
        },
        {
          text: 'SQLite does not allow TEXT columns to have UNIQUE constraints.',
          correct: false,
          feedback: 'Not true — TEXT columns can be UNIQUE (and even PKs), but mutable business fields make fragile primary keys.',
        },
        {
          text: 'Because every table in SQL is required to have an integer column named id.',
          correct: false,
          feedback: 'SQL does not require an integer id — it is a deliberate design choice for stability and simplicity.',
        },
      ],
    },
  },

  // =========================================================================
  // SPRINT 2: Orders & Orphan Records (1:N & Foreign Keys)
  // =========================================================================
  {
    id: 'sprint-2',
    number: 2,
    company: 'Harborline Craft Supply',
    title: 'Orders & Ghost Customers',
    subtitle: 'One-to-Many (1:N) & Foreign Keys',
    accent: '#2563eb',
    skills: ['keys'],
    briefing:
      'Your `customers` table is live! Now Operations Manager Devon Ortiz needs to track customer orders. Yesterday an employee typed customer ID #9999 by mistake — creating an "orphan order" nobody could bill. Call Devon, design the `orders` table with a Foreign Key, and watch the Live ERD draw your first 1:N relationship.',
    lesson: {
      why: 'Without a Foreign Key, a database is just disconnected spreadsheets. A Foreign Key links a child row (`orders.customer_id`) to a real parent row (`customers.id`), making orphan records mathematically impossible.',
      concepts: [
        {
          term: 'One-to-Many (1:N)',
          definition: 'One customer can place many orders, but each order belongs to exactly one customer. The Foreign Key always goes on the "Many" side (`orders`).',
          example: 'customer_id INTEGER NOT NULL REFERENCES customers(id)',
        },
        {
          term: 'Referential Integrity',
          definition: 'The guarantee that every Foreign Key value matches an existing Primary Key in the parent table — and prevents accidentally deleting a customer who still has orders.',
          example: 'PRAGMA foreign_keys = ON;',
        },
      ],
      antiPattern:
        'Putting `order_id` on the `customers` table would mean a customer could only ever place ONE order!',
    },
    stakeholder: {
      name: 'Devon Ortiz',
      role: 'Operations Manager',
      avatar: 'DO',
      callBudget: 2,
      greeting:
        'Warehouse floor is loud today — give me your top 2 questions about orders.',
      questions: [
        {
          id: 'q2-card',
          text: 'Can one customer place multiple orders, and can an order ever exist without a customer?',
          quality: 'high',
          tag: 'Cardinality',
          answer:
            'Repeat buyers place dozens of orders! And no — every single order MUST belong to a real customer in our system.',
          unlocksRule: '1:N mandatory relationship: orders.customer_id NOT NULL REFERENCES customers(id).',
        },
        {
          id: 'q2-status',
          text: 'What order statuses do you track, and do we keep cancelled orders?',
          quality: 'high',
          tag: 'Lifecycle',
          answer:
            'We track pending, paid, shipped, and cancelled. Never delete cancelled orders — accounting needs them for history!',
          unlocksRule: 'orders needs a `status` column (defaulting to pending) and `order_date`.',
        },
        {
          id: 'q2-trucks',
          text: 'What brand of delivery vans do you lease?',
          quality: 'low',
          tag: 'Off-topic',
          answer: 'Ford Transits, haha. Not sure why the database needs to know that!',
          unlocksRule: null,
        },
      ],
    },
    initialRequirements: {
      confirmed: ['customers table is already live with 3 seeded customers.'],
      assumptions: ['An order probably belongs to one customer — verify cardinality with Devon.'],
      openQuestions: ['Can an order exist without a customer?', 'What order statuses exist?'],
    },
    seedSql: `CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  city TEXT
);
INSERT INTO customers (id, full_name, email, phone, city) VALUES
  (1, 'Alex Rivera', 'alex.r@studio.co', '555-0101', 'Portland'),
  (2, 'Alex Rivera', 'arivera@north.io', NULL, 'Seattle'),
  (3, 'Priya Patel', 'priya.p@craftmail.com', '555-0199', 'Portland');`,
    starterSql: `-- Sprint 2: Create the orders table linked to customers(id)
-- Columns: id (PK), customer_id (NOT NULL FK -> customers.id), order_date (TEXT NOT NULL), status (TEXT NOT NULL DEFAULT 'pending')

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  -- TODO: add customer_id with NOT NULL and REFERENCES customers(id)
  order_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
);

-- TODO: Insert at least 2 orders for existing customers (e.g. customer_id 1 and 3)
`,
    rescueSql: `CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  order_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
);

INSERT OR IGNORE INTO orders (id, customer_id, order_date, status) VALUES
  (101, 1, '2025-03-01', 'paid'),
  (102, 1, '2025-03-14', 'shipped'),
  (103, 3, '2025-03-18', 'pending');

SELECT o.id AS order_id, c.full_name, o.order_date, o.status
FROM orders o
JOIN customers c ON c.id = o.customer_id;`,
    rescueExplanation:
      'Added `customer_id INTEGER NOT NULL REFERENCES customers(id)` on the "many" side (`orders`). SQLite now automatically blocks any order pointing to a nonexistent customer.',
    checks: async (db) => {
      const schema = introspectSchema(db)
      const ord = findTable(schema, 'orders')
      const out = []

      out.push({
        id: 'orders-table',
        label: 'orders table exists with PK, customer_id, order_date, and status',
        pass: Boolean(
          ord &&
            ord.columns.some((c) => c.pk > 0) &&
            hasCol(ord, 'customer_id') &&
            hasCol(ord, 'order_date') &&
            hasCol(ord, 'status'),
        ),
        businessImpact: ord
          ? 'Orders structure is defined.'
          : 'Create the `orders` table with `id`, `customer_id`, `order_date`, and `status`.',
      })

      const fkPresent = hasFkTo(ord, 'customers')
      out.push({
        id: 'orders-fk',
        label: 'Foreign Key links orders.customer_id → customers.id',
        pass: fkPresent,
        businessImpact: fkPresent
          ? 'The Live ERD now shows a 1:N crow’s-foot line from customers to orders!'
          : 'Add `REFERENCES customers(id)` to `customer_id` so the database enforces the relationship.',
      })

      out.push({
        id: 'orders-rows',
        label: 'Inserted at least 2 valid orders',
        pass: Boolean(ord && ord.rowCount >= 2),
        businessImpact:
          ord && ord.rowCount >= 2
            ? `${ord.rowCount} valid orders recorded.`
            : 'Insert at least 2 orders belonging to customer 1, 2, or 3.',
      })

      // Live Consequence Test: Attempt an orphan order for customer_id = 9999
      let orphanBlocked = false
      let deleteProtected = false
      if (ord && hasCol(ord, 'customer_id')) {
        const copy = await cloneDatabase(db)
        try {
          const rOrphan = runSqlScript(
            copy,
            `INSERT INTO orders (customer_id, order_date, status) VALUES (9999, '2025-04-01', 'pending');`,
          )
          orphanBlocked = !rOrphan.ok

          // Try deleting a customer who has orders
          const hasOrderFor1 = copy.exec('SELECT COUNT(*) FROM orders WHERE customer_id = 1;')[0]
            ?.values?.[0]?.[0]
          if (Number(hasOrderFor1) > 0) {
            const rDel = runSqlScript(copy, 'DELETE FROM customers WHERE id = 1;')
            deleteProtected = !rDel.ok
          } else {
            // Insert an order for customer 1 and test delete protection
            runSqlScript(
              copy,
              `INSERT INTO orders (customer_id, order_date, status) VALUES (1, '2025-04-02', 'paid');`,
            )
            const rDel = runSqlScript(copy, 'DELETE FROM customers WHERE id = 1;')
            deleteProtected = !rDel.ok
          }
        } finally {
          copy.close()
        }
      }

      out.push({
        id: 'orphan-blocked',
        label: 'Consequence Test: Ghost customer #9999 order is blocked',
        pass: orphanBlocked,
        businessImpact: orphanBlocked
          ? 'Ghost Order #9999 was rejected by Referential Integrity!'
          : 'Business Bug: An order for nonexistent Customer #9999 just succeeded! Check your FOREIGN KEY.',
      })

      out.push({
        id: 'delete-protected',
        label: 'Consequence Test: Deleting a customer with active orders is prevented',
        pass: deleteProtected,
        businessImpact: deleteProtected
          ? 'Historical orders are protected from accidental customer deletion.'
          : 'Deleting Customer #1 left orphaned orders behind — make sure FOREIGN KEY is active.',
      })

      return out
    },
    defenseQuestion: {
      prompt: 'Devon asks: "Why did we put `customer_id` inside the `orders` table instead of putting `order_id` inside `customers`?"',
      options: [
        {
          text: 'Because one customer can have many orders — placing the FK on the "Many" side (`orders`) lets unlimited orders point back to one customer.',
          correct: true,
          feedback: 'Exactly! In every 1:N relationship, the Foreign Key lives on the "Many" side.',
        },
        {
          text: 'Because `customers` already has a Primary Key and a table cannot have both a PK and an FK.',
          correct: false,
          feedback: 'Tables routinely have both a PK and multiple FKs (as you will see in Sprint 3!).',
        },
      ],
    },
  },

  // =========================================================================
  // SPRINT 3: Multi-Item Orders -> 1NF & Many-to-Many Junction Table
  // =========================================================================
  {
    id: 'sprint-3',
    number: 3,
    company: 'Harborline Craft Supply',
    title: 'Breaking the Comma Cell (1NF & M:N)',
    subtitle: 'Atomic Values, Products & Junction Tables',
    accent: '#7c3aed',
    skills: ['1nf'],
    briefing:
      'Remember the spreadsheet cell `"Brass Compass x2, Wax Seal x1"`? Warehouse Lead Priya Nair can’t answer a basic question: "How many Brass Compasses did we sell this month?" Packing multiple items into one column violates First Normal Form (1NF). Call Priya, then decompose the many-to-many relationship between Orders and Products using a junction table (`order_items`).',
    lesson: {
      why: 'When an order can have many products AND a product can appear on many orders, that is a Many-to-Many (M:N) relationship. Relational databases cannot store a list inside one cell (violates 1NF), so we introduce a bridge/junction table (`order_items`) that turns M:N into two clean 1:N links.',
      concepts: [
        {
          term: 'First Normal Form (1NF)',
          definition: 'Every cell holds a single atomic value — no comma-separated lists, no repeating columns like `product_1, product_2, product_3`.',
          example: 'One row per item in order_items instead of "Compass x2, Seal x1"',
        },
        {
          term: 'Junction (Bridge) Table',
          definition: 'A table with two Foreign Keys (`order_id` and `product_id`) that resolves an M:N relationship and holds relationship attributes like `quantity` and `unit_price`.',
          example: 'order_items(id, order_id FK, product_id FK, quantity, unit_price)',
        },
      ],
      antiPattern:
        'Adding `product_1`, `product_2`, `product_3` columns fails as soon as a customer buys 4 items and makes SUM/GROUP BY queries a nightmare.',
    },
    stakeholder: {
      name: 'Priya Nair',
      role: 'Warehouse Lead',
      avatar: 'PN',
      callBudget: 2,
      greeting:
        'I’m staring at a pallet of Brass Compasses trying to reconcile stock. Ask me 2 sharp questions!',
      questions: [
        {
          id: 'q3-mn',
          text: 'Can one order include multiple different products, and can the same product be on many orders?',
          quality: 'high',
          tag: 'M:N Cardinality',
          answer:
            'Yes to both! And we need the exact quantity of each product per order so we pick the right count off the shelf.',
          unlocksRule: 'M:N between orders and products → build `order_items` junction table with `quantity`.',
        },
        {
          id: 'q3-sku',
          text: 'How do you uniquely identify each product in the warehouse?',
          quality: 'high',
          tag: 'Unique SKU',
          answer:
            'Every product has a unique SKU barcode like `CMP-01`, a name, a current catalog price, and stock count.',
          unlocksRule: 'products needs `sku` (UNIQUE NOT NULL), `name`, `current_price`, and `stock_qty`.',
        },
        {
          id: 'q3-shift',
          text: 'What time does the warehouse close on Fridays?',
          quality: 'low',
          tag: 'Off-topic',
          answer: '5 PM sharp — not really a schema requirement though!',
          unlocksRule: null,
        },
      ],
    },
    initialRequirements: {
      confirmed: ['customers and orders tables are live.'],
      assumptions: ['Orders probably contain multiple products — confirm M:N and per-line attributes with Priya.'],
      openQuestions: ['How are products uniquely identified?', 'Where does quantity live?'],
    },
    seedSql: `CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  city TEXT
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  order_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
);
INSERT INTO customers VALUES
  (1, 'Alex Rivera', 'alex.r@studio.co', '555-0101', 'Portland'),
  (2, 'Alex Rivera', 'arivera@north.io', NULL, 'Seattle'),
  (3, 'Priya Patel', 'priya.p@craftmail.com', '555-0199', 'Portland');
INSERT INTO orders VALUES
  (101, 1, '2025-03-01', 'paid'),
  (102, 1, '2025-03-14', 'shipped'),
  (103, 3, '2025-03-18', 'pending');`,
    delegateBoilerplate: {
      label: 'Delegate `products` boilerplate',
      requiredSkills: ['keys'],
      description:
        'You already proved PK/UNIQUE skills! Let your assistant generate the `products` table & catalog rows so you can focus 100% on designing the `order_items` M:N junction table.',
      sql: `-- Auto-generated by Apprentice Assistant (you already mastered basic tables!)
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  current_price REAL NOT NULL,
  stock_qty INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO products (id, sku, name, current_price, stock_qty) VALUES
  (1, 'CMP-01', 'Brass Compass', 45.00, 30),
  (2, 'WAX-02', 'Wax Seal Kit', 22.50, 50),
  (3, 'JRN-03', 'Linen Journal', 18.00, 80);

-- YOUR TURN: Design the M:N junction table \`order_items\` below!
-- Needs: id (PK), order_id (FK -> orders.id), product_id (FK -> products.id), quantity (NOT NULL), unit_price (NOT NULL)
CREATE TABLE order_items (
  id INTEGER PRIMARY KEY,
  -- TODO: add order_id FK, product_id FK, quantity, unit_price
);

-- TODO: Insert at least 3 order_items so Order 101 has 2 different products!
`,
    },
    starterSql: `-- Sprint 3: Create \`products\` AND the M:N junction table \`order_items\`

CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  current_price REAL NOT NULL,
  stock_qty INTEGER NOT NULL DEFAULT 0
);

-- TODO: Create \`order_items\` with TWO foreign keys (order_id -> orders.id, product_id -> products.id),
-- plus \`quantity INTEGER NOT NULL\` and \`unit_price REAL NOT NULL\`.

-- TODO: Insert at least 3 products and 3 order_items (put 2 different products on order 101!)
`,
    rescueSql: `CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  current_price REAL NOT NULL,
  stock_qty INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL
);

INSERT OR IGNORE INTO products (id, sku, name, current_price, stock_qty) VALUES
  (1, 'CMP-01', 'Brass Compass', 45.00, 30),
  (2, 'WAX-02', 'Wax Seal Kit', 22.50, 50),
  (3, 'JRN-03', 'Linen Journal', 18.00, 80);

INSERT OR IGNORE INTO order_items (id, order_id, product_id, quantity, unit_price) VALUES
  (1, 101, 1, 2, 45.00),
  (2, 101, 2, 1, 22.50),
  (3, 102, 3, 4, 18.00),
  (4, 103, 1, 1, 45.00);

SELECT o.id AS order_id, p.name, oi.quantity, oi.unit_price
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
JOIN products p ON p.id = oi.product_id;`,
    rescueExplanation:
      'Created `products` with a UNIQUE `sku` and `order_items` as the junction table holding two Foreign Keys (`order_id` → `orders`, `product_id` → `products`) plus `quantity` and `unit_price`. Every cell is now atomic (1NF)!',
    checks: async (db) => {
      const schema = introspectSchema(db)
      const prod = findTable(schema, 'products')
      const oi = findTable(schema, 'order_items')
      const out = []

      out.push({
        id: 'products-table',
        label: 'products table exists with PK, unique sku, name, and current_price',
        pass: Boolean(
          prod &&
            prod.columns.some((c) => c.pk > 0) &&
            getCol(prod, 'sku')?.unique &&
            hasCol(prod, 'name') &&
            hasCol(prod, 'current_price'),
        ),
        businessImpact: prod
          ? 'Product catalog is structured with unique SKUs.'
          : 'Create `products` with `id` (PK), `sku` (UNIQUE), `name`, and `current_price`.',
      })

      const oiLinksBoth = Boolean(oi && hasFkTo(oi, 'orders') && hasFkTo(oi, 'products'))
      out.push({
        id: 'junction-fks',
        label: 'order_items junction table links to BOTH orders AND products',
        pass: oiLinksBoth,
        businessImpact: oiLinksBoth
          ? 'M:N relationship cleanly resolved into two 1:N links on the ERD!'
          : '`order_items` must have FOREIGN KEYs to both `orders(id)` and `products(id)`.',
      })

      const oiHasAttrs = Boolean(oi && hasCol(oi, 'quantity') && hasCol(oi, 'unit_price'))
      out.push({
        id: 'junction-attrs',
        label: 'order_items stores atomic quantity and unit_price per line',
        pass: oiHasAttrs,
        businessImpact: oiHasAttrs
          ? 'Every line item is atomic (1NF) and ready for revenue math.'
          : 'Add `quantity` and `unit_price` to `order_items`.',
      })

      let multiItemOrder = false
      let invalidProdBlocked = false
      if (oi && oiLinksBoth) {
        const res = db.exec(
          'SELECT order_id, COUNT(*) AS cnt FROM order_items GROUP BY order_id HAVING cnt >= 2;',
        )
        multiItemOrder = Boolean(res[0]?.values?.length > 0)

        const copy = await cloneDatabase(db)
        try {
          const rBad = runSqlScript(
            copy,
            'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (101, 9999, 1, 10.0);',
          )
          invalidProdBlocked = !rBad.ok
        } finally {
          copy.close()
        }
      }

      out.push({
        id: 'multi-item',
        label: 'At least one order contains 2+ distinct line items',
        pass: multiItemOrder,
        businessImpact: multiItemOrder
          ? 'Multi-product orders now work cleanly without comma-separated lists!'
          : 'Insert at least 2 rows into `order_items` for the same `order_id` (e.g. Order 101).',
      })

      out.push({
        id: 'fk-prod-block',
        label: 'Consequence Test: Nonexistent product #9999 rejected on order_items',
        pass: invalidProdBlocked,
        businessImpact: invalidProdBlocked
          ? 'Warehouse cannot accidentally bill a product that does not exist.'
          : 'Danger: order_items accepted nonexistent product #9999 — check your FK!',
      })

      return out
    },
    defenseQuestion: {
      prompt: 'Priya asks: "Why couldn’t we just put `product_id` directly on the `orders` table?"',
      options: [
        {
          text: 'Because one `product_id` column only allows one product per order — a junction table lets an order have many products AND lets each product appear on many orders.',
          correct: true,
          feedback: 'Exactly right! That is the core pattern for every Many-to-Many relationship.',
        },
        {
          text: 'Because SQL forbids putting two Foreign Keys in the `orders` table.',
          correct: false,
          feedback: 'Tables can have many Foreign Keys — the issue is cardinality (1 item vs many items per order).',
        },
      ],
    },
  },

  // =========================================================================
  // SPRINT 4: The Price-Change & Supplier Incidents (2NF, 3NF & Anomalies)
  // =========================================================================
  {
    id: 'sprint-4',
    number: 4,
    company: 'Harborline Craft Supply',
    title: 'The Price-Change Incident (2NF & 3NF)',
    subtitle: 'Update Anomalies, Transitive Dependencies & Normalization',
    accent: '#d97706',
    skills: ['3nf'],
    briefing:
      'Accounting lead Elena Vance just flagged two emergencies in Harborline’s legacy table (`legacy_products`): (1) Supplier info (`supplier_name`, `supplier_country`) is duplicated on every product row — when "Nordic Forge" moved from Oslo to Bergen, one product got updated and another stayed stale! (2) When a product’s catalog price goes up, old invoices must NEVER change. Run the live Anomaly Experiments below to see the corruption happen, then normalize to Third Normal Form (3NF)!',
    lesson: {
      why: 'Normalization isn’t textbook busywork — it eliminates Update, Insertion, and Deletion Anomalies by ensuring every fact is stored in ONE single source of truth.',
      concepts: [
        {
          term: '2NF (No Partial Dependencies)',
          definition: 'In a table with a composite key, every non-key column must depend on the ENTIRE key, not just half of it. (Using clean single-column PKs + junction tables keeps you in 2NF.)',
          example: 'product_name depends on product_id, NOT on (order_id, product_id).',
        },
        {
          term: '3NF (No Transitive Dependencies)',
          definition: 'A non-key column must not depend on another non-key column ("The key, the whole key, and nothing but the key").',
          example: 'product_id → supplier_name → supplier_country violates 3NF! Extract a `suppliers` table.',
        },
        {
          term: 'Intentional Snapshot (When NOT to Normalize)',
          definition: '`order_items.unit_price` looks like a copy of `products.current_price`, but it is a historical fact (price at time of sale). Normalization is a tool, not a blind rule!',
          example: 'Updating products.current_price must NOT rewrite historical order_items.unit_price.',
        },
      ],
      antiPattern:
        'Storing `supplier_country` inside `products`: if you delete the last product from a supplier, you accidentally lose the supplier’s entire contact record (Deletion Anomaly)!',
    },
    anomalyDemos: [
      {
        id: 'demo-update-anomaly',
        label: 'Trigger Update Anomaly',
        description:
          'Update Nordic Forge’s country on just one product in `legacy_products` — watch the database contradict itself!',
        sql: `UPDATE legacy_products SET supplier_country = 'Sweden' WHERE sku = 'CMP-01';
SELECT sku, name, supplier_name, supplier_country FROM legacy_products WHERE supplier_name = 'Nordic Forge';`,
      },
      {
        id: 'demo-delete-anomaly',
        label: 'Trigger Deletion Anomaly',
        description:
          'Discontinue the only product from "Kyoto Paperworks" — their supplier record vanishes completely!',
        sql: `DELETE FROM legacy_products WHERE sku = 'JRN-03';
SELECT * FROM legacy_products;`,
      },
    ],
    stakeholder: {
      name: 'Elena Vance',
      role: 'Accounting Lead',
      avatar: 'EV',
      callBudget: 2,
      greeting:
        'Audit season is next month and our reports don’t reconcile. What do you need to clarify?',
      questions: [
        {
          id: 'q4-suppliers',
          text: 'Can one supplier provide multiple products, and do we need to keep supplier records even if we stop selling one of their items?',
          quality: 'high',
          tag: '3NF Entity',
          answer:
            'Yes! Nordic Forge supplies both Compasses and Wax Seals. And we MUST keep supplier records independent of products for tax & vendor audits.',
          unlocksRule: 'Extract `suppliers(id, name, country)` and link `products.supplier_id → suppliers(id)` (3NF).',
        },
        {
          id: 'q4-price',
          text: 'When we raise a product’s price today, should past invoices reflect the new price or the old price?',
          quality: 'high',
          tag: 'Historical Snapshot',
          answer:
            'ALWAYS the old price! Changing past invoices is an accounting violation. `order_items.unit_price` must freeze the price at purchase time.',
          unlocksRule: 'Keep `order_items.unit_price` independent from `products.current_price`.',
        },
        {
          id: 'q4-excel',
          text: 'Do you prefer Excel or Google Sheets for your personal budget?',
          quality: 'low',
          tag: 'Off-topic',
          answer: 'Let’s stick to Harborline’s database schema, please!',
          unlocksRule: null,
        },
      ],
    },
    initialRequirements: {
      confirmed: ['`legacy_products` has transitive dependency: sku → supplier_name → supplier_country.'],
      assumptions: ['Suppliers probably supply multiple products — confirm with Elena.'],
      openQuestions: ['Should price hikes change past orders?'],
    },
    seedSql: `CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  city TEXT
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  order_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
);
-- Denormalized legacy table demonstrating 3NF violations (Update & Deletion anomalies)
CREATE TABLE legacy_products (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  current_price REAL NOT NULL,
  supplier_name TEXT NOT NULL,
  supplier_country TEXT NOT NULL
);
INSERT INTO customers VALUES
  (1, 'Alex Rivera', 'alex.r@studio.co', '555-0101', 'Portland'),
  (2, 'Alex Rivera', 'arivera@north.io', NULL, 'Seattle'),
  (3, 'Priya Patel', 'priya.p@craftmail.com', '555-0199', 'Portland');
INSERT INTO orders VALUES
  (101, 1, '2025-03-01', 'paid'),
  (102, 1, '2025-03-14', 'shipped'),
  (103, 3, '2025-03-18', 'paid');
INSERT INTO legacy_products VALUES
  (1, 'CMP-01', 'Brass Compass', 45.00, 'Nordic Forge', 'Norway'),
  (2, 'WAX-02', 'Wax Seal Kit', 22.50, 'Nordic Forge', 'Norway'),
  (3, 'JRN-03', 'Linen Journal', 18.00, 'Kyoto Paperworks', 'Japan');`,
    starterSql: `-- Sprint 4: Normalize \`legacy_products\` to 3NF!
-- 1. Create \`suppliers\` (id PK, name NOT NULL UNIQUE, country NOT NULL)
-- 2. Create normalized \`products\` (id PK, sku UNIQUE, name, current_price, supplier_id FK -> suppliers.id)
-- 3. Create \`order_items\` (id PK, order_id FK, product_id FK, quantity, unit_price)
-- 4. Populate suppliers, products, and order_items (preserving historical unit_price!)

CREATE TABLE suppliers (
  id INTEGER PRIMARY KEY,
  -- TODO: name, country
);

CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  current_price REAL NOT NULL,
  -- TODO: supplier_id FK -> suppliers(id)
);

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL
);

-- TODO: INSERT suppliers, products, and order_items
`,
    rescueSql: `CREATE TABLE IF NOT EXISTS suppliers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  current_price REAL NOT NULL,
  supplier_id INTEGER NOT NULL REFERENCES suppliers(id)
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL
);

INSERT OR IGNORE INTO suppliers (id, name, country) VALUES
  (1, 'Nordic Forge', 'Norway'),
  (2, 'Kyoto Paperworks', 'Japan');

INSERT OR IGNORE INTO products (id, sku, name, current_price, supplier_id) VALUES
  (1, 'CMP-01', 'Brass Compass', 45.00, 1),
  (2, 'WAX-02', 'Wax Seal Kit', 22.50, 1),
  (3, 'JRN-03', 'Linen Journal', 18.00, 2);

INSERT OR IGNORE INTO order_items (id, order_id, product_id, quantity, unit_price) VALUES
  (1, 101, 1, 2, 45.00),
  (2, 101, 2, 1, 22.50),
  (3, 102, 3, 4, 18.00),
  (4, 103, 1, 1, 45.00);

SELECT p.sku, p.name, s.name AS supplier, s.country
FROM products p
JOIN suppliers s ON s.id = p.supplier_id;`,
    rescueExplanation:
      'Extracted `suppliers` into its own table and replaced duplicated `supplier_name`/`supplier_country` columns on `products` with `supplier_id REFERENCES suppliers(id)`. Now updating a supplier’s country happens in exactly 1 row (3NF), while `order_items.unit_price` protects historical invoices.',
    checks: async (db) => {
      const schema = introspectSchema(db)
      const sup = findTable(schema, 'suppliers')
      const prod = findTable(schema, 'products')
      const oi = findTable(schema, 'order_items')
      const out = []

      out.push({
        id: 'suppliers-table',
        label: 'suppliers table exists with PK, name, and country (2+ rows)',
        pass: Boolean(
          sup &&
            sup.columns.some((c) => c.pk > 0) &&
            hasCol(sup, 'name') &&
            hasCol(sup, 'country') &&
            sup.rowCount >= 2,
        ),
        businessImpact: sup
          ? 'Suppliers now live independently — no more Deletion Anomaly!'
          : 'Extract a `suppliers` table (`id`, `name`, `country`) with at least 2 suppliers.',
      })

      const prodClean3nf = Boolean(
        prod &&
          hasFkTo(prod, 'suppliers') &&
          !hasCol(prod, 'supplier_country') &&
          !hasCol(prod, 'supplier_name'),
      )
      out.push({
        id: 'products-3nf',
        label: 'products links to suppliers(id) with NO duplicated supplier_country',
        pass: prodClean3nf,
        businessImpact: prodClean3nf
          ? 'Transitive dependency eliminated — `products` is in Third Normal Form (3NF)!'
          : 'Link `products.supplier_id` to `suppliers(id)` and remove `supplier_name`/`supplier_country` from `products`.',
      })

      // Consequence test: Update supplier country once -> all products reflect it immediately!
      let singleSourceOfTruth = false
      let historicalPriceSafe = false
      if (sup && prod && prodClean3nf && oi && oi.rowCount >= 1) {
        const copy = await cloneDatabase(db)
        try {
          runSqlScript(copy, `UPDATE suppliers SET country = 'Denmark' WHERE id = 1;`)
          const countries = copy.exec(
            `SELECT DISTINCT s.country FROM products p JOIN suppliers s ON s.id = p.supplier_id WHERE s.id = 1;`,
          )
          singleSourceOfTruth =
            countries[0]?.values?.length === 1 && countries[0].values[0][0] === 'Denmark'

          // Consequence test: Raise catalog price -> historical order_items revenue unchanged!
          const revBefore = Number(
            copy.exec(`SELECT SUM(quantity * unit_price) FROM order_items;`)[0]?.values?.[0]?.[0] ??
              0,
          )
          runSqlScript(copy, `UPDATE products SET current_price = current_price + 100;`)
          const revAfter = Number(
            copy.exec(`SELECT SUM(quantity * unit_price) FROM order_items;`)[0]?.values?.[0]?.[0] ??
              0,
          )
          historicalPriceSafe = revBefore > 0 && Math.abs(revBefore - revAfter) < 0.001
        } finally {
          copy.close()
        }
      }

      out.push({
        id: 'update-anomaly-gone',
        label: 'Consequence Test: Updating supplier country in 1 row updates all its products',
        pass: singleSourceOfTruth,
        businessImpact: singleSourceOfTruth
          ? 'Zero Update Anomalies — single source of truth verified!'
          : 'Populate `products` referencing supplier `id = 1` so updating `suppliers` reflects everywhere.',
      })

      out.push({
        id: 'historical-price-safe',
        label: 'Consequence Test: Raising products.current_price leaves past invoice revenue untouched',
        pass: historicalPriceSafe,
        businessImpact: historicalPriceSafe
          ? 'Accounting audit passed — historical `order_items.unit_price` stayed frozen!'
          : 'Populate `order_items` with `unit_price` so catalog price hikes never rewrite past invoices.',
      })

      return out
    },
    defenseQuestion: {
      prompt: 'Elena asks: "Wait — if 3NF says don’t duplicate data, why did you keep `unit_price` on `order_items` when `products` already has `current_price`?"',
      options: [
        {
          text: 'Because `current_price` is today’s catalog price, while `unit_price` is the historical price agreed on that order — they represent two different facts.',
          correct: true,
          feedback: 'Brilliant! Knowing when NOT to over-normalize is what separates textbook theory from real engineering.',
        },
        {
          text: 'Because SQLite cannot JOIN `order_items` to `products` inside a SUM() query.',
          correct: false,
          feedback: 'SQLite joins those tables effortlessly — the reason is business semantics (historical accuracy), not a SQL limitation.',
        },
      ],
    },
  },

  // =========================================================================
  // SPRINT 5: Real Business Reports (INNER JOIN, LEFT JOIN, GROUP BY, HAVING)
  // =========================================================================
  {
    id: 'sprint-5',
    number: 5,
    company: 'Harborline Craft Supply',
    title: 'Executive Reports & SQL Joins',
    subtitle: 'INNER JOIN, LEFT JOIN, Aggregates, GROUP BY & HAVING',
    accent: '#059669',
    skills: ['joins'],
    briefing:
      'Your 3NF Harborline database is now live and populated with a full quarter of orders! Now Maya and Elena need real answers from it. Create two SQL `VIEW`s (reusable saved reports) so the business can inspect (1) total revenue per customer (`customer_revenue`), and (2) dormant customers who have never placed an order (`dormant_customers`).',
    lesson: {
      why: 'Normalized tables split data cleanly — JOINs stitch it back together on demand for any question the business asks. Mastering INNER JOIN vs LEFT JOIN and GROUP BY is 80% of daily SQL at work.',
      concepts: [
        {
          term: 'INNER JOIN vs LEFT JOIN',
          definition: 'INNER JOIN keeps only matching rows in both tables. LEFT JOIN keeps EVERY row from the left table and fills unmatched right columns with NULL — essential for finding "customers with zero orders".',
          example: 'FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL',
        },
        {
          term: 'GROUP BY & Aggregates',
          definition: 'Collapses many rows into one summary row per group using SUM(), COUNT(), AVG(), MIN(), MAX(). Use HAVING (not WHERE) to filter after grouping.',
          example: 'SELECT c.full_name, SUM(oi.quantity * oi.unit_price) AS total_spent ... GROUP BY c.id',
        },
        {
          term: 'SQL Views',
          definition: 'A saved SELECT query that behaves like a virtual table — great for reusable business reports.',
          example: 'CREATE VIEW dormant_customers AS SELECT ...;',
        },
      ],
      antiPattern:
        'Using `INNER JOIN` when looking for customers with zero orders silently drops the exact customers you are looking for!',
    },
    stakeholder: {
      name: 'Maya Chen',
      role: 'Founder & Owner',
      avatar: 'MC',
      callBudget: 2,
      greeting:
        'Love the clean schema! Before you write the two report views, let’s make sure we agree on the exact math.',
      questions: [
        {
          id: 'q5-cancelled',
          text: 'Should cancelled orders count toward a customer’s total revenue?',
          quality: 'high',
          tag: 'Filter Rule',
          answer:
            'Good catch! Exclude orders where `status = \'cancelled\'` from `customer_revenue`. Paid and shipped orders count.',
          unlocksRule: 'Filter `WHERE o.status != \'cancelled\'` in `customer_revenue`.',
        },
        {
          id: 'q5-dormant',
          text: 'For dormant customers, do you want people with zero orders in the database?',
          quality: 'high',
          tag: 'LEFT JOIN',
          answer:
            'Yes — anyone in `customers` who has no rows in `orders` at all so marketing can send them a welcome coupon.',
          unlocksRule: 'Use `LEFT JOIN orders` + `WHERE o.id IS NULL` for `dormant_customers`.',
        },
        {
          id: 'q5-font',
          text: 'Should the report export as PDF or CSV?',
          quality: 'low',
          tag: 'Off-topic',
          answer: 'The dashboard handles export — just give us the SQL views!',
          unlocksRule: null,
        },
      ],
    },
    initialRequirements: {
      confirmed: ['Full 3NF Harborline database is seeded with 4 customers, 4 orders, and 6 line items.'],
      assumptions: ['Cancelled orders probably shouldn’t count in revenue — confirm with Maya!'],
      openQuestions: ['How do we define a dormant customer?'],
    },
    seedSql: `CREATE TABLE suppliers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL
);
CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  city TEXT
);
CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  current_price REAL NOT NULL,
  supplier_id INTEGER NOT NULL REFERENCES suppliers(id)
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  order_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
);
CREATE TABLE order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL
);

INSERT INTO suppliers VALUES (1, 'Nordic Forge', 'Norway'), (2, 'Kyoto Paperworks', 'Japan');
INSERT INTO customers VALUES
  (1, 'Alex Rivera', 'alex.r@studio.co', '555-0101', 'Portland'),
  (2, 'Samira Okafor', 'samira@atelier.io', NULL, 'Seattle'),
  (3, 'Priya Patel', 'priya.p@craftmail.com', '555-0199', 'Portland'),
  (4, 'Liam Brooks', 'liam@makerhub.org', '555-0177', 'Tacoma');
INSERT INTO products VALUES
  (1, 'CMP-01', 'Brass Compass', 45.00, 1),
  (2, 'WAX-02', 'Wax Seal Kit', 22.50, 1),
  (3, 'JRN-03', 'Linen Journal', 18.00, 2);
INSERT INTO orders VALUES
  (101, 1, '2025-03-01', 'paid'),
  (102, 1, '2025-03-14', 'shipped'),
  (103, 3, '2025-03-18', 'paid'),
  (104, 3, '2025-03-22', 'cancelled');
INSERT INTO order_items VALUES
  (1, 101, 1, 2, 45.00),
  (2, 101, 2, 1, 22.50),
  (3, 102, 3, 4, 18.00),
  (4, 103, 1, 1, 45.00),
  (5, 104, 2, 3, 22.50);`,
    starterSql: `-- Sprint 5: Build two reusable report VIEWs!
-- View 1: customer_revenue (columns: customer_id, full_name, total_spent)
--   Include only non-cancelled orders, grouped by customer, ordered highest total_spent first.
-- View 2: dormant_customers (columns: id, full_name, email)
--   Customers with ZERO orders (hint: LEFT JOIN + IS NULL).

CREATE VIEW IF NOT EXISTS customer_revenue AS
SELECT
  c.id AS customer_id,
  c.full_name,
  -- TODO: SUM(oi.quantity * oi.unit_price) AS total_spent
  0 AS total_spent
FROM customers c
-- TODO: JOIN orders and order_items, exclude cancelled orders, GROUP BY c.id
;

CREATE VIEW IF NOT EXISTS dormant_customers AS
SELECT c.id, c.full_name, c.email
FROM customers c
-- TODO: LEFT JOIN orders and filter for rows with no orders
;

SELECT * FROM customer_revenue;
SELECT * FROM dormant_customers;`,
    rescueSql: `DROP VIEW IF EXISTS customer_revenue;
CREATE VIEW customer_revenue AS
SELECT
  c.id AS customer_id,
  c.full_name,
  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS total_spent
FROM customers c
JOIN orders o ON o.customer_id = c.id
JOIN order_items oi ON oi.order_id = o.id
WHERE o.status != 'cancelled'
GROUP BY c.id, c.full_name
ORDER BY total_spent DESC;

DROP VIEW IF EXISTS dormant_customers;
CREATE VIEW dormant_customers AS
SELECT c.id, c.full_name, c.email
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;

SELECT * FROM customer_revenue;
SELECT * FROM dormant_customers;`,
    rescueExplanation:
      'Used multi-table `INNER JOIN` + `WHERE o.status != \'cancelled\'` + `SUM(quantity * unit_price)` + `GROUP BY` for `customer_revenue`, and `LEFT JOIN orders ... WHERE o.id IS NULL` to find customers with zero orders.',
    checks: async (db) => {
      const out = []

      // Check customer_revenue view
      let revOk = false
      let revMsg = 'Create `CREATE VIEW customer_revenue AS ...` returning `customer_id`, `full_name`, and `total_spent`.'
      try {
        const res = db.exec('SELECT customer_id, full_name, total_spent FROM customer_revenue;')
        const rows = res[0]?.values || []
        // Expected: Alex Rivera (id 1) = 90 + 22.5 + 72 = 184.5; Priya Patel (id 3) = 45 (order 104 cancelled!)
        const byId = Object.fromEntries(rows.map((r) => [Number(r[0]), Number(r[2])]))
        if (
          rows.length === 2 &&
          Math.abs((byId[1] || 0) - 184.5) < 0.01 &&
          Math.abs((byId[3] || 0) - 45.0) < 0.01
        ) {
          revOk = true
          revMsg = 'Exact match! Alex Rivera ($184.50) and Priya Patel ($45.00), excluding cancelled Order #104.'
        } else if (Math.abs((byId[3] || 0) - 112.5) < 0.01) {
          revMsg = 'Almost! Priya Patel shows $112.50 because cancelled Order #104 was included — add `WHERE o.status != \'cancelled\'`.'
        } else {
          revMsg = `Got ${rows.length} rows (${JSON.stringify(byId)}). Expected customer 1 = 184.5 and customer 3 = 45.`
        }
      } catch (e) {
        revMsg = `View error: ${e.message}`
      }
      out.push({
        id: 'view-revenue',
        label: 'Report 1: customer_revenue matches accounting totals (excludes cancelled)',
        pass: revOk,
        businessImpact: revMsg,
      })

      // Check dormant_customers view
      let dormOk = false
      let dormMsg = 'Create `CREATE VIEW dormant_customers AS ...` using LEFT JOIN + WHERE o.id IS NULL.'
      try {
        const res = db.exec('SELECT id, full_name FROM dormant_customers ORDER BY id;')
        const ids = (res[0]?.values || []).map((r) => Number(r[0]))
        if (ids.length === 2 && ids[0] === 2 && ids[1] === 4) {
          dormOk = true
          dormMsg = 'Found Samira Okafor (#2) and Liam Brooks (#4) — ready for marketing outreach!'
        } else {
          dormMsg = `Found customer IDs [${ids.join(', ')}]. Expected [2, 4] (Samira & Liam have zero orders).`
        }
      } catch (e) {
        dormMsg = `View error: ${e.message}`
      }
      out.push({
        id: 'view-dormant',
        label: 'Report 2: dormant_customers finds customers with zero orders',
        pass: dormOk,
        businessImpact: dormMsg,
      })

      return out
    },
    defenseQuestion: {
      prompt: 'Elena asks: "Why didn’t `WHERE o.status != \'cancelled\'` work when you put it in a `HAVING` clause without grouping by status?"',
      options: [
        {
          text: 'WHERE filters individual rows BEFORE aggregation; HAVING filters aggregated groups AFTER `GROUP BY` has already run.',
          correct: true,
          feedback: 'Nailed it! Filter row-level conditions in WHERE, and aggregate conditions (like `SUM(...) > 100`) in HAVING.',
        },
        {
          text: 'HAVING only works with `LEFT JOIN`, never `INNER JOIN`.',
          correct: false,
          feedback: 'HAVING works with any JOIN — the difference is timing (before vs after GROUP BY).',
        },
      ],
    },
  },

  // =========================================================================
  // SPRINT 6: Data Integrity, ACID Transactions & Security (SQLi + RBAC)
  // =========================================================================
  {
    id: 'sprint-6',
    number: 6,
    company: 'Harborline Craft Supply',
    title: 'Hardening, ACID & SQL Injection',
    subtitle: 'CHECK Constraints, Transactions, SQLi Defense & RBAC',
    accent: '#dc2626',
    skills: ['integrity', 'security'],
    specialSim: 'acid-security',
    briefing:
      'Harborline is going live! Before launch, a QA test just inserted `-5` for order quantity (giving a customer free money!), a mid-checkout crash left stock deducted with no order created, and a security scan found an injectable search box. Harden `order_items` with `CHECK` constraints in SQLite, then complete the interactive **ACID Transaction Stepper** and **SQLi / RBAC Lab** below.',
    lesson: {
      why: 'A great schema still fails in production if negative numbers sneak in, half-finished writes corrupt inventory, or untrusted user input gets concatenated into SQL strings.',
      concepts: [
        {
          term: 'CHECK Constraints',
          definition: 'Enforce domain rules directly in the table definition (`quantity > 0`, `unit_price >= 0`, `status IN (...)`).',
          example: 'quantity INTEGER NOT NULL CHECK (quantity > 0)',
        },
        {
          term: 'ACID Transactions',
          definition: 'Wrap multi-step writes in `BEGIN ... COMMIT`. If any step fails, `ROLLBACK` undoes everything so the database is never left half-updated (Atomicity).',
          example: 'BEGIN; UPDATE products ...; INSERT INTO orders ...; COMMIT;',
        },
        {
          term: 'Parameterized Queries & Least Privilege',
          definition: 'Never concatenate user input into SQL (`\' OR 1=1 --`). Bind parameters (`?`) so input is treated strictly as data. Grant each role only the permissions it needs (RBAC).',
          example: 'SELECT * FROM customers WHERE email = ? -- safe!',
        },
      ],
      antiPattern:
        'Relying only on frontend form validation — anyone using curl or a buggy script can bypass the UI and write `-100` straight to the database.',
    },
    stakeholder: {
      name: 'Marcus Bell',
      role: 'IT & Security Lead',
      avatar: 'MB',
      callBudget: 2,
      greeting:
        'Security sign-off checklist is on my desk. Ask me 2 questions before we lock down production.',
      questions: [
        {
          id: 'q6-checks',
          text: 'What are the strict valid ranges for `order_items.quantity`, `unit_price`, and `orders.status`?',
          quality: 'high',
          tag: 'Domain Rules',
          answer:
            '`quantity` must be strictly greater than 0, `unit_price` must be >= 0, and `status` can only be pending, paid, shipped, or cancelled.',
          unlocksRule: 'Add CHECK(quantity > 0) and CHECK(unit_price >= 0) on `order_items`.',
        },
        {
          id: 'q6-rbac',
          text: 'Who should have permission to DELETE orders or view customer emails?',
          quality: 'high',
          tag: 'Least Privilege',
          answer:
            'Analysts only need SELECT on report views. Sales clerks can INSERT orders and SELECT products — NEVER DELETE or DROP. Only db_admin gets full schema control.',
          unlocksRule: 'Apply Least Privilege RBAC: read-only analyst, limited sales clerk, restricted admin.',
        },
        {
          id: 'q6-coffee',
          text: 'Which espresso machine is in the break room?',
          quality: 'low',
          tag: 'Off-topic',
          answer: 'A broken one. Back to security!',
          unlocksRule: null,
        },
      ],
    },
    initialRequirements: {
      confirmed: ['QA caught a negative-quantity insert bug in `order_items`.'],
      assumptions: ['We need both DB-level CHECK constraints and parameterized queries.'],
      openQuestions: ['What exact RBAC permissions does each role need?'],
    },
    seedSql: `CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE
);
CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  current_price REAL NOT NULL CHECK (current_price >= 0),
  stock_qty INTEGER NOT NULL CHECK (stock_qty >= 0)
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  order_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'shipped', 'cancelled'))
);
INSERT INTO customers VALUES (1, 'Alex Rivera', 'alex.r@studio.co');
INSERT INTO products VALUES (1, 'CMP-01', 'Brass Compass', 45.00, 10);
INSERT INTO orders VALUES (101, 1, '2025-03-01', 'paid');`,
    starterSql: `-- Sprint 6: Create a hardened \`order_items\` table with CHECK constraints!
-- Must enforce:
--   1. quantity > 0
--   2. unit_price >= 0
--   3. Foreign keys to orders(id) and products(id)

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL, -- TODO: add CHECK (quantity > 0)
  unit_price REAL NOT NULL   -- TODO: add CHECK (unit_price >= 0)
);

-- Insert one valid line item to confirm valid data still passes
INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (101, 1, 2, 45.00);
`,
    rescueSql: `DROP TABLE IF EXISTS order_items;
CREATE TABLE order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price REAL NOT NULL CHECK (unit_price >= 0)
);

INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (101, 1, 2, 45.00);
SELECT * FROM order_items;`,
    rescueExplanation:
      'Added `CHECK (quantity > 0)` and `CHECK (unit_price >= 0)` directly on `order_items` so no buggy client or script can ever inject negative quantities or negative prices.',
    checks: async (db, ctx) => {
      const schema = introspectSchema(db)
      const oi = findTable(schema, 'order_items')
      const out = []

      let negQtyBlocked = false
      let negPriceBlocked = false
      let validAllowed = false
      if (oi) {
        const copy = await cloneDatabase(db)
        try {
          const r1 = runSqlScript(
            copy,
            'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (101, 1, -5, 45.00);',
          )
          negQtyBlocked = !r1.ok

          const r2 = runSqlScript(
            copy,
            'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (101, 1, 1, -10.00);',
          )
          negPriceBlocked = !r2.ok

          const r3 = runSqlScript(
            copy,
            'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (101, 1, 1, 45.00);',
          )
          validAllowed = r3.ok
        } finally {
          copy.close()
        }
      }

      out.push({
        id: 'check-neg-qty',
        label: 'Consequence Test: Negative quantity (-5) is rejected by CHECK constraint',
        pass: negQtyBlocked && validAllowed,
        businessImpact:
          negQtyBlocked && validAllowed
            ? 'Sabotage blocked! Negative quantities can never corrupt revenue.'
            : 'Danger: `quantity = -5` was accepted! Add `CHECK (quantity > 0)`.',
      })

      out.push({
        id: 'check-neg-price',
        label: 'Consequence Test: Negative unit_price (-10.00) is rejected by CHECK constraint',
        pass: negPriceBlocked,
        businessImpact: negPriceBlocked
          ? 'Negative pricing blocked at the database layer.'
          : 'Danger: `unit_price = -10.00` was accepted! Add `CHECK (unit_price >= 0)`.',
      })

      out.push({
        id: 'sim-acid',
        label: 'ACID Simulator: Rolled back a mid-checkout crash cleanly',
        pass: Boolean(ctx.simFlags?.acidPassed),
        businessImpact: ctx.simFlags?.acidPassed
          ? 'You verified atomic ROLLBACK preserving inventory integrity.'
          : 'Open the ACID & Security Simulator tab below and test Atomic Rollback.',
      })

      out.push({
        id: 'sim-security',
        label: 'Security Simulator: Stopped SQL Injection & applied Least Privilege RBAC',
        pass: Boolean(ctx.simFlags?.sqliPassed && ctx.simFlags?.rbacPassed),
        businessImpact:
          ctx.simFlags?.sqliPassed && ctx.simFlags?.rbacPassed
            ? 'Parameterized query + RBAC policy verified!'
            : 'Complete both the SQL Injection defense and RBAC role check in the Simulator tab.',
      })

      return out
    },
    defenseQuestion: {
      prompt: 'Marcus asks: "Why do parameterized queries (`WHERE email = ?`) completely stop SQL injection?"',
      options: [
        {
          text: 'Because the database compiles the SQL structure first and sends user input separately as bound data — so quotes and keywords inside input can never execute as SQL.',
          correct: true,
          feedback: 'Spot on! Code and data stay strictly separated.',
        },
        {
          text: 'Because parameterized queries encrypt the table on disk.',
          correct: false,
          feedback: 'Encryption protects stored data at rest; parameterized queries prevent input from altering SQL syntax.',
        },
      ],
    },
  },

  // =========================================================================
  // SPRINT 7: Independent Final Contract — "PulseFit Physical Therapy Clinic"
  // =========================================================================
  {
    id: 'sprint-7',
    number: 7,
    company: 'PulseFit Clinic (Capstone)',
    title: 'Final Contract: PulseFit Clinic',
    subtitle: 'Independent End-to-End 3NF Design — Training Wheels Off',
    accent: '#0d9488',
    skills: ['requirements', 'keys', '1nf', '3nf', 'joins', 'integrity'],
    briefing:
      'Congratulations — you have been hired for your first solo contract! **PulseFit Physical Therapy Clinic** needs a brand-new relational database from scratch. Review their intake notes, interview Clinic Director Dr. Hannah Cho (tight 3-question budget), then design and build a clean 3NF schema (`patients`, `therapists`, `appointments`, `treatments`, `appointment_treatments`) with constraints, sample data, and a summary view — completely on your own!',
    lesson: {
      why: 'Real competence means taking an unfamiliar business problem and designing a clean, normalized, tested database without step-by-step scaffolding.',
      concepts: [
        {
          term: 'Full Design Checklist',
          definition: '1) Gather rules → 2) Identify Entities → 3) Pick stable PKs → 4) Wire 1:N and M:N FKs → 5) Verify 3NF (no transitive dependencies) → 6) Add CHECK/UNIQUE/NOT NULL → 7) Test with real queries.',
          example: 'patients ──< appointments ──< appointment_treatments >── treatments',
        },
      ],
      antiPattern:
        'Jumping straight into CREATE TABLE before interviewing Dr. Cho — you will miss whether one appointment can include multiple treatments!',
    },
    spreadsheet: {
      filename: 'pulsefit_schedule_march.xlsx',
      headers: ['ApptDate', 'Patient', 'PatientEmail', 'Therapist', 'Specialty', 'Treatments'],
      rows: [
        ['2025-04-02', 'Jordan Lee', 'jordan@mail.com', 'Dr. Ortiz', 'Knee Rehab', 'Ultrasound ($60), Mobility ($90)'],
        ['2025-04-03', 'Jordan Lee', 'jordan@mail.com', 'Dr. Kim', 'Spine', 'Decompression ($110)'],
        ['2025-04-04', 'Mina Sato', 'mina@web.co', 'Dr. Ortiz', 'Knee Rehab', 'Mobility ($90)'],
      ],
      anomalies: [
        { row: 0, col: 5, note: 'Multiple treatments + prices crammed into one cell (1NF violation!).' },
        { row: 2, col: 4, note: 'Therapist specialty repeated on every appointment row (3NF violation!).' },
      ],
    },
    stakeholder: {
      name: 'Dr. Hannah Cho',
      role: 'Clinic Director',
      avatar: 'HC',
      callBudget: 3,
      greeting:
        'Welcome to PulseFit! You’re leading this database design solo. Ask your 3 best questions.',
      questions: [
        {
          id: 'q7-appt',
          text: 'How do patients, therapists, and appointments relate? Can one appointment involve multiple treatments?',
          quality: 'high',
          tag: '1:N & M:N',
          answer:
            'Each appointment has ONE patient and ONE therapist, but can include MULTIPLE treatments (and each treatment type is used across many appointments).',
          unlocksRule: 'appointments links to patients & therapists (1:N); appointment_treatments is an M:N junction to treatments.',
        },
        {
          id: 'q7-fee',
          text: 'Do treatment fees change over time, and can a fee ever be negative?',
          quality: 'high',
          tag: 'Snapshot & CHECK',
          answer:
            'Yes, fees adjust yearly — past appointments must keep the `fee_charged` from that day, and fees must be >= 0.',
          unlocksRule: 'Store `fee_charged CHECK (fee_charged >= 0)` on `appointment_treatments`.',
        },
        {
          id: 'q7-email',
          text: 'Must every patient have a unique email address?',
          quality: 'high',
          tag: 'UNIQUE',
          answer: 'Yes — email is unique per patient for appointment reminders.',
          unlocksRule: 'patients.email must be NOT NULL UNIQUE.',
        },
        {
          id: 'q7-parking',
          text: 'Is parking free outside the clinic?',
          quality: 'low',
          tag: 'Off-topic',
          answer: 'Yes, two-hour validation! Not needed in the database though.',
          unlocksRule: null,
        },
      ],
    },
    initialRequirements: {
      confirmed: ['PulseFit needs to track patients, therapists, appointments, and treatments.'],
      assumptions: ['Verify appointment ↔ treatment cardinality and billing rules with Dr. Cho.'],
      openQuestions: ['Can one appointment include multiple treatments?', 'Do fees change over time?'],
    },
    seedSql: '',
    starterSql: `-- FINAL CONTRACT: Design and build PulseFit Clinic's 3NF database from scratch!
-- Required tables:
--   1. patients (id PK, full_name NOT NULL, email NOT NULL UNIQUE)
--   2. therapists (id PK, full_name NOT NULL, specialty NOT NULL)
--   3. appointments (id PK, patient_id FK, therapist_id FK, appt_date NOT NULL)
--   4. treatments (id PK, name NOT NULL UNIQUE, standard_fee REAL NOT NULL CHECK (standard_fee >= 0))
--   5. appointment_treatments (id PK, appointment_id FK, treatment_id FK, fee_charged REAL NOT NULL CHECK (fee_charged >= 0))
-- Required view:
--   clinic_billing (appointment_id, patient_name, therapist_name, total_fee)
-- Populate sample data so at least one appointment has 2 treatments!

`,
    rescueSql: `CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS therapists (
  id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  specialty TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  therapist_id INTEGER NOT NULL REFERENCES therapists(id),
  appt_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS treatments (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  standard_fee REAL NOT NULL CHECK (standard_fee >= 0)
);

CREATE TABLE IF NOT EXISTS appointment_treatments (
  id INTEGER PRIMARY KEY,
  appointment_id INTEGER NOT NULL REFERENCES appointments(id),
  treatment_id INTEGER NOT NULL REFERENCES treatments(id),
  fee_charged REAL NOT NULL CHECK (fee_charged >= 0)
);

INSERT OR IGNORE INTO patients VALUES
  (1, 'Jordan Lee', 'jordan@mail.com'),
  (2, 'Mina Sato', 'mina@web.co');

INSERT OR IGNORE INTO therapists VALUES
  (1, 'Dr. Ortiz', 'Knee Rehab'),
  (2, 'Dr. Kim', 'Spine');

INSERT OR IGNORE INTO appointments VALUES
  (1, 1, 1, '2025-04-02'),
  (2, 1, 2, '2025-04-03'),
  (3, 2, 1, '2025-04-04');

INSERT OR IGNORE INTO treatments VALUES
  (1, 'Ultrasound', 60.00),
  (2, 'Mobility', 90.00),
  (3, 'Decompression', 110.00);

INSERT OR IGNORE INTO appointment_treatments VALUES
  (1, 1, 1, 60.00),
  (2, 1, 2, 90.00),
  (3, 2, 3, 110.00),
  (4, 3, 2, 90.00);

DROP VIEW IF EXISTS clinic_billing;
CREATE VIEW clinic_billing AS
SELECT
  a.id AS appointment_id,
  p.full_name AS patient_name,
  t.full_name AS therapist_name,
  SUM(at.fee_charged) AS total_fee
FROM appointments a
JOIN patients p ON p.id = a.patient_id
JOIN therapists t ON t.id = a.therapist_id
JOIN appointment_treatments at ON at.appointment_id = a.id
GROUP BY a.id, p.full_name, t.full_name;

SELECT * FROM clinic_billing;`,
    rescueExplanation:
      'Built the full 5-table 3NF schema (`patients`, `therapists`, `appointments`, `treatments`, `appointment_treatments`) with PKs, FKs, UNIQUE emails, non-negative fee CHECKs, historical `fee_charged`, and the `clinic_billing` multi-table JOIN view.',
    checks: async (db) => {
      const schema = introspectSchema(db)
      const pat = findTable(schema, 'patients')
      const ther = findTable(schema, 'therapists')
      const appt = findTable(schema, 'appointments')
      const treat = findTable(schema, 'treatments')
      const at = findTable(schema, 'appointment_treatments')
      const out = []

      const allFive = Boolean(pat && ther && appt && treat && at)
      out.push({
        id: 'cap-tables',
        label: 'All 5 normalized tables exist (patients, therapists, appointments, treatments, appointment_treatments)',
        pass: allFive,
        businessImpact: allFive
          ? 'Complete 3NF entity set created!'
          : 'Create all 5 tables listed in the contract prompt.',
      })

      const fksOk = Boolean(
        appt &&
          hasFkTo(appt, 'patients') &&
          hasFkTo(appt, 'therapists') &&
          at &&
          hasFkTo(at, 'appointments') &&
          hasFkTo(at, 'treatments'),
      )
      out.push({
        id: 'cap-fks',
        label: 'All 4 Foreign Key relationships wired (1:N and M:N)',
        pass: fksOk,
        businessImpact: fksOk
          ? 'Your Live ERD shows a complete, textbook-clean relational model!'
          : 'Verify FKs: `appointments` → `patients` & `therapists`; `appointment_treatments` → `appointments` & `treatments`.',
      })

      let multiTreat = false
      let negFeeBlocked = false
      let viewOk = false
      if (allFive && fksOk) {
        const mt = db.exec(
          'SELECT appointment_id, COUNT(*) c FROM appointment_treatments GROUP BY appointment_id HAVING c >= 2;',
        )
        multiTreat = Boolean(mt[0]?.values?.length > 0)

        const copy = await cloneDatabase(db)
        try {
          const anyAppt = copy.exec('SELECT id FROM appointments LIMIT 1;')[0]?.values?.[0]?.[0]
          const anyTreat = copy.exec('SELECT id FROM treatments LIMIT 1;')[0]?.values?.[0]?.[0]
          if (anyAppt != null && anyTreat != null) {
            const rNeg = runSqlScript(
              copy,
              `INSERT INTO appointment_treatments (appointment_id, treatment_id, fee_charged) VALUES (${anyAppt}, ${anyTreat}, -50);`,
            )
            negFeeBlocked = !rNeg.ok
          }
        } finally {
          copy.close()
        }

        try {
          const v = db.exec(
            'SELECT appointment_id, patient_name, therapist_name, total_fee FROM clinic_billing;',
          )
          viewOk = Boolean(v[0]?.values?.length >= 1 && Number(v[0].values[0][3]) > 0)
        } catch {
          viewOk = false
        }
      }

      out.push({
        id: 'cap-1nf',
        label: 'At least one appointment has 2+ treatments in appointment_treatments',
        pass: multiTreat,
        businessImpact: multiTreat
          ? 'Multi-treatment appointments work cleanly in 1NF.'
          : 'Insert at least 2 treatment rows for the same appointment.',
      })

      out.push({
        id: 'cap-check',
        label: 'Consequence Test: Negative fee_charged (-50) is blocked by CHECK',
        pass: negFeeBlocked,
        businessImpact: negFeeBlocked
          ? 'Billing integrity enforced at the database level.'
          : 'Add `CHECK (fee_charged >= 0)` on `appointment_treatments.fee_charged`.',
      })

      out.push({
        id: 'cap-view',
        label: 'clinic_billing view joins all 4 entities to report total_fee per appointment',
        pass: viewOk,
        businessImpact: viewOk
          ? 'Dr. Cho’s billing report is live — contract approved!'
          : 'Create `CREATE VIEW clinic_billing AS ...` returning `appointment_id, patient_name, therapist_name, total_fee`.',
      })

      return out
    },
    defenseQuestion: {
      prompt: 'Dr. Cho asks during final sign-off: "Why is `specialty` stored on `therapists` instead of on `appointments`?"',
      options: [
        {
          text: 'Because specialty depends on the therapist, not the appointment — keeping it on `therapists` satisfies 3NF and prevents stale copies if a therapist updates their specialty.',
          correct: true,
          feedback: 'Contract signed! You just defended a real 3NF architectural decision like a senior engineer.',
        },
        {
          text: 'Because `appointments` is only allowed to contain date and ID columns.',
          correct: false,
          feedback: 'Appointments can have their own attributes (like `notes` or `status`) — specialty belongs on `therapists` because of functional dependency (3NF).',
        },
      ],
    },
  },
]

export function getSprintById(id) {
  return SPRINTS.find((s) => s.id === id) || SPRINTS[0]
}
