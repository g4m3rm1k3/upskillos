// Zero-prerequisite guided lessons for each sprint.
// Written for someone who has NEVER worked with a database or written a line of SQL.

export const LESSONS = {
  'sprint-1': {
    goal: 'Understand what a relational database actually is, how to ask stakeholders the right questions, and how tables, rows, columns, and Primary Keys stop messy data.',
    defaultBuildMode: 'visual',
    analogy: {
      title: 'A Spreadsheet is a Whiteboard. A Database is a Filing Cabinet with Rules.',
      body: 'In a spreadsheet, anyone can type "Alex" in one row, leave a name blank in the next, or paste two different customers with the same email. The spreadsheet never complains. A relational database refuses bad data at the door using strict rules called constraints.',
    },
    sections: [
      {
        heading: '1. Start with the Business, Not the Code',
        body: 'Before creating a single table, a database designer investigates how the business actually works. You look at their messy spreadsheets and ask stakeholders targeted questions (like "Can two customers share an email?" or "Is a phone number required?"). Every answer becomes a rule your database will enforce.',
      },
      {
        heading: '2. Tables, Rows, and Columns (Zero Jargon)',
        body: 'Each real-world thing a business tracks (like Customers, Orders, or Products) is called an Entity and gets its own Table. Inside a table: every Row is one specific customer, and every Column is one fact about them (name, email, phone, city).',
        comparison: {
          badTitle: 'Messy Spreadsheet (No Rules)',
          badLines: [
            'Alex Rivera | alex.r@studio.co  | 555-0101',
            'Alex Rivera | arivera@north.io  | (blank)',
            'Priya Patel | alex.r@studio.co  | 555-0199  ← DUPLICATE EMAIL!',
            '(blank!)    | ghost@unknown.com | 555-0144  ← MISSING NAME!',
          ],
          goodTitle: 'Database Table (Enforced Rules)',
          goodLines: [
            'id=1 (PK) | Alex Rivera | alex.r@studio.co  | 555-0101',
            'id=2 (PK) | Alex Rivera | arivera@north.io  | NULL (allowed)',
            'id=3 (PK) | Priya Patel | priya.p@craft.com | 555-0199',
            '✖ Blank name or duplicate email is BLOCKED automatically!',
          ],
        },
      },
      {
        heading: '3. Three Rules You Will Use Today',
        body: 'A Primary Key (PK) is like a student ID or license plate — a permanent unique number for every row so two people named "Alex Rivera" never get mixed up. NOT NULL means "this field cannot be left blank." UNIQUE means "no two rows may share this value."',
      },
    ],
    sqlAnatomy: {
      intro: 'You can design your first table visually with clicks — and as you click, the lab writes SQL (Structured Query Language) for you. Here is how to read every piece of a CREATE TABLE statement:',
      lines: [
        { code: 'CREATE TABLE customers (', meaning: 'Create a new table (filing drawer) named "customers".' },
        { code: '  id INTEGER PRIMARY KEY,', meaning: 'Every customer gets a unique whole-number ID (1, 2, 3...).' },
        { code: '  full_name TEXT NOT NULL,', meaning: 'Text column that can NEVER be left blank.' },
        { code: '  email TEXT NOT NULL UNIQUE,', meaning: 'Required text that NO two customers can share.' },
        { code: '  phone TEXT,', meaning: 'Optional text — leaving off NOT NULL allows blanks (NULL).' },
        { code: '  city TEXT', meaning: 'Optional text for the customer’s city.' },
        { code: ');', meaning: 'End of the table definition (semicolon finishes a SQL command).' },
      ],
    },
    warmups: [
      {
        id: 'w1-pk',
        prompt: 'Harborline has two different customers named "Alex Rivera". What should be the Primary Key of the `customers` table?',
        options: [
          {
            label: 'full_name — just use their name',
            correct: false,
            explain: 'Two people already share the name "Alex Rivera", so a Primary Key on full_name would reject the second Alex!',
          },
          {
            label: 'A numeric `id` column (1, 2, 3...) set as PRIMARY KEY',
            correct: true,
            explain: 'Correct! A dedicated ID number never repeats and never changes even if someone changes their name or email.',
          },
        ],
      },
      {
        id: 'w1-null',
        prompt: 'Maya says: "Every customer MUST give an email, and no two customers can share one — but phone number is optional." Which rules match?',
        options: [
          {
            label: 'email: NOT NULL + UNIQUE; phone: nullable (no NOT NULL)',
            correct: true,
            explain: 'Exactly right! NOT NULL prevents blank emails, UNIQUE prevents duplicates, and omitting NOT NULL lets phone be optional.',
          },
          {
            label: 'email: UNIQUE only; phone: NOT NULL',
            correct: false,
            explain: 'Not quite — phone is optional (so it should NOT be NOT NULL), and email is required (so it needs NOT NULL + UNIQUE).',
          },
        ],
      },
    ],
    buildGuide: [
      'First, finish Step 2 (Investigate): inspect the full-size Messy Workbook and call Maya Chen to confirm the rules.',
      'In Step 3 (Design & Build), use the Visual Table Builder to create the `customers` table with `id` (PK), `full_name` (NN), `email` (NN + UQ), `phone`, and `city` — watch the SQL appear automatically!',
      'Switch to SQL Console (or use the quick "Insert 3 Sample Customers" helper) to add 3 customers, then head to Step 4 to test your table against real business bugs!',
    ],
  },

  'sprint-2': {
    goal: 'Learn how to connect two tables using a One-to-Many (1:N) relationship and a Foreign Key so "orphan orders" can never happen.',
    defaultBuildMode: 'visual',
    analogy: {
      title: 'A Foreign Key is a Verified Badge Linking Two Tables.',
      body: 'Imagine writing an order slip that says "Customer #9999" when you only have 3 customers. Paper lets you write anything. A Foreign Key checks the `customers` table first — if Customer #9999 doesn’t exist, the database slams the brakes and rejects the order.',
    },
    sections: [
      {
        heading: '1. What is an ERD (Entity Relationship Diagram)?',
        body: 'An ERD is a visual map of your tables and how they connect. A line with a single tick on one end and a 3-prong "crow’s foot" on the other (`1 ──< ∞`) means One-to-Many: ONE customer can place MANY orders, while each order belongs to ONE customer.',
        comparison: {
          badTitle: 'Putting order_id inside customers (WRONG)',
          badLines: [
            'customers(id, full_name, order_id)',
            '→ Each customer could only ever place ONE order!',
          ],
          goodTitle: 'Putting customer_id inside orders (RIGHT)',
          goodLines: [
            'customers(id PK, full_name, ...)',
            'orders(id PK, customer_id FK → customers.id, order_date, status)',
            '→ Unlimited orders can point back to Customer #1!',
          ],
        },
      },
      {
        heading: '2. The Golden Rule of 1:N Relationships',
        body: 'Always put the Foreign Key on the "Many" side! Because one customer has many orders, `customer_id` belongs inside the `orders` table, pointing to `customers(id)`.',
      },
    ],
    sqlAnatomy: {
      intro: 'Here is how a Foreign Key looks in SQL — you can also wire it visually using the FK dropdown in the Visual Table Builder:',
      lines: [
        { code: 'CREATE TABLE orders (', meaning: 'Create the child table on the "Many" side.' },
        { code: '  id INTEGER PRIMARY KEY,', meaning: 'Unique ID for each order.' },
        { code: '  customer_id INTEGER NOT NULL REFERENCES customers(id),', meaning: 'FOREIGN KEY: must match an existing id in the customers table!' },
        { code: '  order_date TEXT NOT NULL,', meaning: 'Required date the order was placed.' },
        { code: "  status TEXT NOT NULL DEFAULT 'pending'", meaning: 'Defaults to "pending" if no status is provided.' },
        { code: ');', meaning: 'End of statement.' },
      ],
    },
    warmups: [
      {
        id: 'w2-fk-side',
        prompt: 'One Customer can place many Orders. Which table gets the Foreign Key column?',
        options: [
          {
            label: 'The `orders` table gets `customer_id` (the "Many" side)',
            correct: true,
            explain: 'Spot on! Every order row points back to its single customer.',
          },
          {
            label: 'The `customers` table gets `order_id` (the "One" side)',
            correct: false,
            explain: 'If `customers` held a single `order_id`, a customer could never place a second order!',
          },
        ],
      },
    ],
    buildGuide: [
      'Call Operations Manager Devon Ortiz in Step 2 to confirm whether an order can exist without a customer.',
      'In Step 3, open the Visual Table Builder (or SQL Console) to create `orders` with `customer_id` linked via FK → `customers(id)`.',
      'Watch the Live ERD automatically draw the `1 ──< ∞` crow’s-foot line, insert 2+ valid orders, and run the Ghost Customer #9999 test in Step 4!',
    ],
  },

  'sprint-3': {
    goal: 'Understand First Normal Form (1NF) and how a Junction Table solves Many-to-Many (M:N) relationships like Orders ↔ Products.',
    defaultBuildMode: 'visual',
    analogy: {
      title: 'Never Stuff a Shopping Bag into One Cell.',
      body: 'Putting `"Brass Compass x2, Wax Seal x1"` in a single cell makes it impossible for the database to sum how many Brass Compasses were sold. First Normal Form (1NF) simply means: one value per cell, no lists.',
    },
    sections: [
      {
        heading: '1. Why Orders ↔ Products is Many-to-Many (M:N)',
        body: 'One Order can contain MANY Products, AND one Product can appear on MANY Orders. Neither table can hold a single Foreign Key to the other.',
        comparison: {
          badTitle: 'Violates 1NF (Comma List in One Cell)',
          badLines: [
            'Order 101 | "Brass Compass x2, Wax Seal x1"',
            '✖ Cannot SUM quantities or join to product prices!',
          ],
          goodTitle: '1NF with Junction Table `order_items`',
          goodLines: [
            'orders (1) ──< (∞) order_items (∞) >── (1) products',
            'Row 1: order_id=101 | product_id=1 (Compass) | qty=2 | unit_price=45',
            'Row 2: order_id=101 | product_id=2 (Wax Seal) | qty=1 | unit_price=22.5',
          ],
        },
      },
      {
        heading: '2. The Junction (Bridge) Table Pattern',
        body: 'Whenever you spot a Many-to-Many relationship, create a middle table (`order_items`) that has TWO Foreign Keys (`order_id` and `product_id`) plus any facts about that specific pairing (`quantity`, `unit_price`).',
      },
    ],
    sqlAnatomy: {
      intro: 'Notice how `order_items` has TWO `REFERENCES` clauses — turning one M:N problem into two clean 1:N links:',
      lines: [
        { code: 'CREATE TABLE order_items (', meaning: 'The junction table connecting orders and products.' },
        { code: '  id INTEGER PRIMARY KEY,', meaning: 'Unique ID for each line item.' },
        { code: '  order_id INTEGER NOT NULL REFERENCES orders(id),', meaning: 'Links this line item to its order.' },
        { code: '  product_id INTEGER NOT NULL REFERENCES products(id),', meaning: 'Links this line item to its product.' },
        { code: '  quantity INTEGER NOT NULL,', meaning: 'Atomic count of how many units were bought.' },
        { code: '  unit_price REAL NOT NULL', meaning: 'Price per unit at the time of this order.' },
        { code: ');', meaning: 'End of statement.' },
      ],
    },
    warmups: [
      {
        id: 'w3-1nf',
        prompt: 'Which table design follows First Normal Form (1NF) for multi-item orders?',
        options: [
          {
            label: 'A separate `order_items` row for each product on an order',
            correct: true,
            explain: 'Yes! Every cell holds one atomic value, and an order can have 1 item or 1,000 items.',
          },
          {
            label: 'Columns named `item_1`, `item_2`, `item_3` inside `orders`',
            correct: false,
            explain: 'Repeating column groups violate 1NF and break the moment someone buys 4 items.',
          },
        ],
      },
    ],
    buildGuide: [
      'Call Warehouse Lead Priya Nair in Step 2 to confirm SKU uniqueness and line-item quantities.',
      'In Step 3, create `products` (or click "Delegate `products` boilerplate" if you already mastered PK/FK!) and build the `order_items` junction table with two Foreign Keys.',
      'Insert at least 2 items on Order 101, check your Live ERD, and run Step 4 tests.',
    ],
  },

  'sprint-4': {
    goal: 'See Update & Deletion Anomalies happen live, then fix them with Second & Third Normal Form (2NF & 3NF) — and learn when NOT to normalize.',
    defaultBuildMode: 'visual',
    analogy: {
      title: 'Store Every Fact in ONE Place ("Single Source of Truth").',
      body: 'If you write your supplier’s country on 50 different product rows and they move, you have to update 50 rows — miss even one and your database contradicts itself. Normalization moves each fact to its own home table.',
    },
    sections: [
      {
        heading: '1. What is Third Normal Form (3NF)?',
        body: 'In plain English: every column in a table should describe the table’s Primary Key directly — NOT some other non-key column. Inside `legacy_products`, `supplier_country` describes the *supplier*, not the *product*. That chain (`product → supplier → supplier_country`) is a Transitive Dependency, and it violates 3NF.',
        comparison: {
          badTitle: 'Unnormalized `legacy_products` (Violates 3NF)',
          badLines: [
            'CMP-01 | Brass Compass | Nordic Forge | Norway',
            'WAX-02 | Wax Seal Kit  | Nordic Forge | Sweden  ← CONTRADICTION!',
            'Delete JRN-03 → Kyoto Paperworks vanishes!      ← DELETION ANOMALY!',
          ],
          goodTitle: 'Normalized to 3NF (`suppliers` + `products`)',
          goodLines: [
            'suppliers: (1, Nordic Forge, Norway), (2, Kyoto Paperworks, Japan)',
            'products:  (1, CMP-01, ..., supplier_id=1)',
            '✓ Update Nordic Forge once → every product stays consistent!',
          ],
        },
      },
      {
        heading: '2. When NOT to Normalize (Historical Snapshots)',
        body: 'Normalization is a design tool, not a blind rule. `order_items.unit_price` looks similar to `products.current_price`, but they are DIFFERENT facts: one is today’s catalog price, the other is what the customer actually paid last month!',
      },
    ],
    sqlAnatomy: {
      intro: 'Decomposing to 3NF simply means creating a `suppliers` table and replacing duplicated text columns with one `supplier_id` Foreign Key:',
      lines: [
        { code: 'CREATE TABLE suppliers (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, country TEXT NOT NULL);', meaning: 'Single source of truth for every supplier.' },
        { code: '  supplier_id INTEGER NOT NULL REFERENCES suppliers(id)', meaning: 'Replaces duplicated supplier_name + supplier_country on products.' },
      ],
    },
    warmups: [
      {
        id: 'w4-3nf',
        prompt: 'In `legacy_products(id, sku, name, supplier_name, supplier_country)`, why does `supplier_country` violate 3NF?',
        options: [
          {
            label: 'Because `supplier_country` depends on `supplier_name` (another non-key column), not directly on the product’s Primary Key',
            correct: true,
            explain: 'Exact definition of a transitive dependency! Extracting a `suppliers` table fixes it cleanly.',
          },
          {
            label: 'Because country names cannot be stored as TEXT in SQLite',
            correct: false,
            explain: 'TEXT is totally fine — the problem is duplicating supplier facts across product rows.',
          },
        ],
      },
    ],
    buildGuide: [
      'In Step 2, call Accounting Lead Elena Vance AND click the red "Live Anomaly Lab" buttons to watch `legacy_products` corrupt itself in real time!',
      'In Step 3, extract `suppliers`, create normalized `products` with `supplier_id`, and link `order_items` with historical `unit_price`.',
      'In Step 4, verify that updating a supplier’s country once updates all products AND raising catalog prices never changes past invoices.',
    ],
  },

  'sprint-5': {
    goal: 'Learn how to stitch normalized tables back together with INNER JOIN, LEFT JOIN, GROUP BY, and saved SQL VIEWs to answer real business questions.',
    defaultBuildMode: 'sql',
    analogy: {
      title: 'Normalization Splits Data Cleanly; JOINs Reassemble It On Demand.',
      body: 'Think of normalized tables like LEGO bricks sorted by color. A `JOIN` snaps matching bricks together by matching a Foreign Key (`orders.customer_id`) to its Primary Key (`customers.id`).',
    },
    sections: [
      {
        heading: '1. INNER JOIN vs. LEFT JOIN',
        body: 'An `INNER JOIN` only keeps customers who HAVE orders. A `LEFT JOIN` keeps EVERY customer — and puts `NULL` in the order columns for customers who have never ordered. Checking `WHERE o.id IS NULL` after a `LEFT JOIN` is the classic SQL pattern for finding "missing" records.',
        comparison: {
          badTitle: 'INNER JOIN (Drops Dormant Customers)',
          badLines: [
            'Alex Rivera  | Order #101',
            'Priya Patel  | Order #103',
            '(Samira & Liam silently disappear!)',
          ],
          goodTitle: 'LEFT JOIN + WHERE o.id IS NULL',
          goodLines: [
            'Samira Okafor | o.id IS NULL  ← Found!',
            'Liam Brooks   | o.id IS NULL  ← Found!',
          ],
        },
      },
      {
        heading: '2. Summarizing with GROUP BY & SUM()',
        body: 'To calculate total revenue per customer, `GROUP BY c.id` collapses all of a customer’s line items into one row, and `SUM(oi.quantity * oi.unit_price)` adds them up. Use `WHERE` to filter rows *before* summing (like excluding cancelled orders).',
      },
    ],
    sqlAnatomy: {
      intro: 'Every business report query follows the same readable blueprint:',
      lines: [
        { code: 'CREATE VIEW customer_revenue AS', meaning: 'Save this query as a reusable virtual table.' },
        { code: 'SELECT c.id AS customer_id, c.full_name, SUM(oi.quantity * oi.unit_price) AS total_spent', meaning: 'Pick the columns and compute total revenue.' },
        { code: 'FROM customers c JOIN orders o ON o.customer_id = c.id', meaning: 'Match each customer to their orders (c and o are short aliases).' },
        { code: 'JOIN order_items oi ON oi.order_id = o.id', meaning: 'Match each order to its line items.' },
        { code: "WHERE o.status != 'cancelled'", meaning: 'Ignore cancelled orders before summing.' },
        { code: 'GROUP BY c.id, c.full_name ORDER BY total_spent DESC;', meaning: 'One summary row per customer, highest spend first.' },
      ],
    },
    warmups: [
      {
        id: 'w5-join',
        prompt: 'Maya wants a list of customers who have ZERO orders. Which JOIN must you use?',
        options: [
          {
            label: 'LEFT JOIN orders ... WHERE o.id IS NULL',
            correct: true,
            explain: 'Yes! LEFT JOIN keeps customers with no matching orders so you can spot where `o.id IS NULL`.',
          },
          {
            label: 'INNER JOIN orders ... WHERE o.id IS NULL',
            correct: false,
            explain: 'INNER JOIN discards unmatched customers before WHERE ever runs, so it always returns 0 rows.',
          },
        ],
      },
    ],
    buildGuide: [
      'Call Maya Chen in Step 2 to confirm whether cancelled orders count toward revenue.',
      'In Step 3 (SQL Console), complete the two `CREATE VIEW` queries: `customer_revenue` and `dormant_customers`.',
      'Run Step 4 to verify your numbers match Accounting down to the penny.',
    ],
  },

  'sprint-6': {
    goal: 'Protect a production database with CHECK constraints, Atomic Transactions (ACID), Parameterized Queries (stopping SQL Injection), and Least-Privilege RBAC.',
    defaultBuildMode: 'sql',
    analogy: {
      title: 'A Bank Transfer Must Either Complete Both Sides or Undo Both Sides.',
      body: 'If checkout subtracts 3 Brass Compasses from inventory and then crashes before saving the order, 3 items vanish into thin air. Wrapping both writes in a Transaction (`BEGIN ... COMMIT / ROLLBACK`) makes them all-or-nothing (Atomicity).',
    },
    sections: [
      {
        heading: '1. CHECK Constraints (Database Guardrails)',
        body: 'Adding `CHECK (quantity > 0)` directly on the table guarantees that even if a buggy web form sends `-5`, the database refuses it.',
      },
      {
        heading: '2. SQL Injection & Least Privilege (RBAC)',
        body: "Never glue user input directly into a SQL string (`WHERE email = '<user_input>'`). An attacker typing `' OR '1'='1` turns your query into \"return every user.\" Parameterized queries (`WHERE email = ?`) keep data strictly separate from SQL code. Meanwhile, RBAC ensures analysts only get `SELECT`, never `DELETE` or `DROP`.",
      },
    ],
    sqlAnatomy: {
      intro: 'Two tiny clauses add huge production safety:',
      lines: [
        { code: 'quantity INTEGER NOT NULL CHECK (quantity > 0),', meaning: 'Rejects 0 or negative quantities automatically.' },
        { code: 'unit_price REAL NOT NULL CHECK (unit_price >= 0)', meaning: 'Rejects negative prices automatically.' },
      ],
    },
    warmups: [
      {
        id: 'w6-acid',
        prompt: 'What happens if a crash occurs halfway through a `BEGIN ... COMMIT` transaction?',
        options: [
          {
            label: 'ROLLBACK undoes every partial write so the database returns to its clean state before the transaction',
            correct: true,
            explain: 'That is Atomicity — the "A" in ACID!',
          },
          {
            label: 'Half the changes stay saved and half are skipped',
            correct: false,
            explain: 'That is what happens WITHOUT a transaction — transactions exist specifically to prevent half-finished writes.',
          },
        ],
      },
    ],
    buildGuide: [
      'Call IT Lead Marcus Bell in Step 2 to confirm allowed ranges and role permissions.',
      'In Step 3, add CHECK constraints to `order_items` in the SQL Console, then open the **ACID & Security Sim** tab to test Atomic Rollback, stop a SQL Injection attack, and audit RBAC roles.',
      'Run Step 4 to get Marcus’s production sign-off!',
    ],
  },

  'sprint-7': {
    goal: 'Put everything together on a brand-new business (PulseFit Clinic) — from messy spreadsheet and stakeholder call to a complete 3NF database and billing view.',
    defaultBuildMode: 'visual',
    analogy: {
      title: 'Solo Consulting Contract — Training Wheels Off.',
      body: 'Every skill you built across Sprints 1–6 (requirements, PKs, 1:N, M:N junction tables, 3NF, CHECK constraints, and JOIN views) applies identically to any industry — healthcare, retail, finance, or gaming.',
    },
    sections: [
      {
        heading: 'Your 5-Step Consulting Playbook',
        body: '1) Inspect the clinic’s messy spreadsheet and call Dr. Hannah Cho. 2) List the 4 core entities (`patients`, `therapists`, `appointments`, `treatments`) plus the M:N junction (`appointment_treatments`). 3) Wire the 4 Foreign Keys. 4) Add UNIQUE emails and non-negative fee CHECKs. 5) Build the `clinic_billing` JOIN view and defend your design!',
      },
    ],
    sqlAnatomy: {
      intro: 'Schema blueprint you are aiming for on the Live ERD:',
      lines: [
        { code: 'patients (1) ──< (∞) appointments (∞) >── (1) therapists', meaning: 'Each appointment belongs to one patient and one therapist.' },
        { code: 'appointments (1) ──< (∞) appointment_treatments (∞) >── (1) treatments', meaning: 'M:N junction table storing historical `fee_charged` per treatment.' },
      ],
    },
    warmups: [],
    buildGuide: [
      'Inspect PulseFit’s full-size Messy Workbook and interview Dr. Hannah Cho in Step 2.',
      'Use either the Visual Table Builder or SQL Console in Step 3 to build all 5 tables, insert sample appointments, and create the `clinic_billing` view.',
      'Pass all 5 audit tests and defend your 3NF design in Step 4!',
    ],
  },
}
