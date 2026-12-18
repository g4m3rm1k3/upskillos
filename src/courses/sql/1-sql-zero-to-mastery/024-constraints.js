const lesson = {
  id: "sql-0-026",
  slug: "constraints",
  chapter: "sql-0",
  order: 24,
  title: "Constraints",
  subtitle: "Let the database enforce your data rules",
  tags: [
    "sql",
    "constraints",
    "unique",
    "check",
    "default",
    "not null",
    "foreign key",
    "data integrity",
  ],
  aliases: [
    "sql constraints",
    "unique constraint sql",
    "check constraint sql",
    "default sql",
    "not null constraint",
  ],

  hook: `Your application code validates input — but what if someone bypasses the API?
What if a bug inserts a negative price, or two records with the same email?
Database constraints enforce rules at the data layer itself.
No matter how data enters the database, the constraints hold.`,

  mentalModel: [
    "NOT NULL prevents missing values. UNIQUE prevents duplicates. DEFAULT provides fallback values.",
    "CHECK constraints enforce arbitrary conditions on values being inserted or updated.",
    "FOREIGN KEY constraints ensure referential integrity across related tables.",
    "Constraints are enforced at the database level, independent of application code.",
  ],

  intuition: {
    prose: [
      "**Constraints are rules enforced by the database engine.** They apply to every INSERT and UPDATE, regardless of where it comes from — application code, direct SQL, scripts, or migrations. This is defense in depth: even if your application has a bug, the database won't accept invalid data.",
      "**NOT NULL: required values.** Columns marked `NOT NULL` cannot hold NULL. This is the most basic constraint. Use it for any column where a missing value makes no business sense: a user must have an email, a product must have a price. `name TEXT NOT NULL`.",
      "**UNIQUE: no duplicate values.** `UNIQUE` ensures no two rows in the same column (or set of columns) have the same value. Perfect for email addresses, usernames, and SKUs. Unlike PRIMARY KEY, UNIQUE columns can hold NULL (each NULL is considered distinct from others). You can have multiple UNIQUE constraints on different columns.",
      "**DEFAULT: fallback values.** When an INSERT doesn't specify a column's value, the DEFAULT is used. `status TEXT NOT NULL DEFAULT 'pending'` — if status isn't provided at insert time, it becomes 'pending'. The default can be a fixed value, or an expression in parentheses such as `DEFAULT (date('now'))`, which is worked out for each new row.",
      "**CHECK: custom validation rules.** `CHECK (price > 0)` ensures no negative or zero prices ever enter the database. `CHECK (status IN ('pending', 'active', 'closed'))` limits the column to a fixed set of values. CHECK constraints can reference multiple columns: `CHECK (end_date >= start_date)`.",
      "**FOREIGN KEY: referential integrity.** As covered in the relational design lesson, FOREIGN KEY ensures that every value in a FK column exists in the referenced table. In SQLite, this requires `PRAGMA foreign_keys = ON`. Violation raises an error: you can't insert an order for a non-existent customer.",
    ],
    callouts: [
      {
        type: "definition",
        title: "Constraint placement",
        body: "**Column-level (inline):** `price REAL NOT NULL CHECK (price > 0) DEFAULT 0`  \n**Table-level (after columns):** `CONSTRAINT chk_dates CHECK (end_date >= start_date)`  \n\nTable-level constraints are required when the constraint references multiple columns. Both styles are equivalent for single-column constraints.",
      },
      {
        type: "warning",
        title: "SQLite CHECK constraints: some limitations",
        body: "A CHECK can look only at the row being written, so it can't contain a subquery. A row whose CHECK gives NULL is accepted, so add NOT NULL when the value is required. SQLite also doesn't enforce foreign keys until you run `PRAGMA foreign_keys = ON`.",
      },
    ],
    visualizations: [
      {
        id: "SQLNotebook",
        props: {
          initialCells: [
            {
              id: "setup",
              label: "Products table with all constraint types",
              setup: true,
              sql: `PRAGMA foreign_keys = ON;

CREATE TABLE categories (
  category_id INTEGER PRIMARY KEY,
  name        TEXT    NOT NULL UNIQUE   -- can't have two categories with same name
);

CREATE TABLE products (
  product_id  INTEGER PRIMARY KEY,
  sku         TEXT    NOT NULL UNIQUE,          -- no duplicate SKUs
  name        TEXT    NOT NULL,
  category_id INTEGER NOT NULL
    REFERENCES categories(category_id),         -- FK constraint
  price       REAL    NOT NULL
    CHECK (price > 0),                          -- must be positive
  stock       INTEGER NOT NULL DEFAULT 0        -- defaults to 0
    CHECK (stock >= 0),                         -- can't have negative stock
  status      TEXT    NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','discontinued','out_of_stock')),
  created_at  TEXT    NOT NULL DEFAULT (date('now')),
  CONSTRAINT chk_sku_format CHECK (LENGTH(sku) >= 4)  -- table-level check
);

INSERT INTO categories VALUES (1, 'Electronics'), (2, 'Peripherals');
INSERT INTO products (product_id, sku, name, category_id, price, stock)
VALUES
  (1, 'ELEC001', 'Laptop Pro',     1, 1299.00, 5),
  (2, 'PERI001', 'Wireless Mouse', 2,   34.99, 20);

SELECT * FROM products;`,
            },
            {
              id: "q1",
              label: "NOT NULL violation",
              expectsError: true,
              sql: `-- Try to insert without a required name
INSERT INTO products (product_id, sku, category_id, price) VALUES (3, 'PERI002', 2, 19.99);
-- Error: NOT NULL constraint failed: products.name`,
            },
            {
              id: "q2",
              label: "UNIQUE violation",
              expectsError: true,
              sql: `-- Try to insert a duplicate SKU
INSERT INTO products (product_id, sku, name, category_id, price)
VALUES (4, 'ELEC001', 'Another Laptop', 1, 999.00);
-- Error: UNIQUE constraint failed: products.sku`,
            },
            {
              id: "q3",
              label: "CHECK constraint violation",
              expectsError: true,
              sql: `-- Try to insert a negative price
INSERT INTO products (product_id, sku, name, category_id, price)
VALUES (5, 'ELEC002', 'Budget Laptop', 1, -50.00);
-- Error: CHECK constraint failed: price > 0`,
            },
            {
              id: "q4",
              label: "DEFAULT in action",
              sql: `-- Insert without specifying stock, status, or created_at
INSERT INTO products (product_id, sku, name, category_id, price)
VALUES (6, 'PERI002', 'USB Hub', 2, 24.99);

-- Verify defaults were applied
SELECT product_id, sku, stock, status, created_at FROM products WHERE product_id = 6;`,
            },
            {
              id: "q5",
              label: "Valid status values only",
              expectsError: true,
              sql: `-- A status from the list is accepted
UPDATE products SET status = 'discontinued' WHERE product_id = 1;
SELECT product_id, sku, status FROM products;

-- Any other status is refused
UPDATE products SET status = 'retired' WHERE product_id = 1;
-- Error: CHECK constraint failed: status IN (...)`,
            },
            {
              id: "q6",
              label: "Add constraints to existing table",
              expectsError: true,
              sql: `-- You can't add CHECK or NOT NULL constraints to existing SQLite tables
-- via ALTER TABLE (SQLite limitation).
-- The standard approach: create new table, copy data, rename.
-- Or plan constraints ahead at CREATE TABLE time.

-- However, you CAN add a UNIQUE index (which acts like a UNIQUE constraint):
CREATE UNIQUE INDEX idx_products_name ON products (name);

-- Now duplicate names are blocked:
INSERT INTO products (product_id, sku, name, category_id, price)
VALUES (7, 'ELEC003', 'Laptop Pro', 1, 899.00);
-- Error: UNIQUE constraint failed (name already exists)`,
            },
            {
              id: "challenge",
              type: "challenge",
              label: "Coupons that make sense",
              task: `Create a table \`coupons\`:

- \`code\`: text, required, and no two coupons share one
- \`percent\`: a whole number, required, from 1 to 90
- \`active\`: a whole number that is 1 when nobody gives one

The check inserts good and bad coupons and looks at which ones got in.`,
              sql: `-- Write your CREATE TABLE here
`,
              solution: `CREATE TABLE coupons (
  code    TEXT    NOT NULL UNIQUE,
  percent INTEGER NOT NULL CHECK (percent BETWEEN 1 AND 90),
  active  INTEGER NOT NULL DEFAULT 1
);`,
              verify: `INSERT OR IGNORE INTO coupons (code, percent) VALUES ('SAVE10', 10), ('SAVE10', 20), ('BIG', 95), ('ZERO', 0), (NULL, 5), ('HALF', 50), ('TOP', 90), ('EMPTY', NULL);
SELECT code, percent, active FROM coupons ORDER BY code;`,
            },
            {
              id: "challenge-2",
              type: "challenge",
              label: "Stay within the rules",
              task: `Two changes to the \`products\` table:

1. Add the product \`USB-C Hub\` with \`product_id\` 3, the sku \`PERI003\`, the category Peripherals (\`category_id\` 2) and the price 49.99. Leave the other columns to their defaults.
2. Set the Laptop Pro (\`product_id\` 1) to a stock of 0, with the status that the table allows for that.`,
              sql: `-- Write your SQL here
`,
              solution: `INSERT INTO products (product_id, sku, name, category_id, price)
VALUES (3, 'PERI003', 'USB-C Hub', 2, 49.99);

UPDATE products
SET stock = 0, status = 'out_of_stock'
WHERE product_id = 1;`,
              verify: "SELECT product_id, sku, name, category_id, price, stock, status FROM products ORDER BY product_id;",
            },
          ],
        },
      },
    ],
  },

  rigor: {
    prose: [
      "**Constraint names enable specific error handling.** Naming constraints with `CONSTRAINT constraint_name` lets you identify which constraint failed from the error message. Without names, you get generic messages. In application code, you can parse the constraint name to return a user-friendly error: 'That email address is already registered.'",
      "**Deferred constraints in transactions.** Normally a constraint is checked as each statement runs. One that is declared `DEFERRABLE INITIALLY DEFERRED` is checked at COMMIT, so it may be broken in the middle of a transaction as long as it holds at the end. In SQLite only foreign keys can be deferred, for example to insert two rows that refer to each other. PostgreSQL can defer UNIQUE and PRIMARY KEY as well.",
    ],
    callouts: [
      {
        type: "insight",
        title: "Constraints vs. application validation",
        body: "Always validate in your application code for user experience (show friendly errors before hitting the database). But ALSO enforce constraints at the database level for data integrity. The database is the single source of truth — it may be written to by multiple applications, scripts, or direct SQL. Application code can be bypassed; database constraints cannot.",
      },
    ],
  },

  examples: [
    {
      title: "Multi-column UNIQUE constraint",
      language: 'sql',
      code: `-- A student can enroll in a course only once
CREATE TABLE enrollments (
  student_id INTEGER,
  course_id  INTEGER,
  enrolled_on TEXT NOT NULL DEFAULT (date('now')),
  PRIMARY KEY (student_id, course_id),  -- composite PK is also a UNIQUE constraint
  FOREIGN KEY (student_id) REFERENCES students(id),
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

-- Or use a separate UNIQUE constraint:
-- UNIQUE (student_id, course_id)`,
    },
  ],

  assessment: {
    questions: [
      {
        id: "sql0-026-q1",
        type: "choice",
        text: "What is the key advantage of database constraints over application-level validation?",
        options: [
          "Database constraints are faster to evaluate",
          "Database constraints enforce rules regardless of how data enters the database",
          "Application-level validation only works with web forms",
          "Database constraints are easier to update than application code",
        ],
        answer:
          "Database constraints enforce rules regardless of how data enters the database",
      },
      {
        id: "sql0-026-q2",
        type: "choice",
        text: "What happens when you insert a row without specifying a column that has a DEFAULT value?",
        options: [
          "An error is raised",
          "NULL is stored in the column",
          "The DEFAULT value is used for that column",
          "The row is rejected unless all columns are specified",
        ],
        answer: "The DEFAULT value is used for that column",
      },
      {
        id: "sql0-026-q3",
        type: "choice",
        text: "A CHECK constraint CHECK (status IN ('open', 'closed')) rejects which value?",
        options: ["'open'", "'closed'", "'pending'", "NULL"],
        answer: "'pending'",
      },
    ],
  },

  quiz: [
    {
      id: "sql-0-026-quiz-1",
      type: "choice",
      text: "A column is `age INTEGER CHECK (age >= 18)`. Which insert is accepted?",
      options: [
        "One where age is NULL",
        "One where age is 17",
        "One where age is -1",
        "None of them",
      ],
      answer: "One where age is NULL",
      hints: ["What is the condition worth for each?"],
      explanation: "`NULL >= 18` is NULL, and a `CHECK` refuses a row only when it is false. Add `NOT NULL` if an age is required.",
      reviewSection: "intuition",
    },
    {
      id: "sql-0-026-quiz-2",
      type: "choice",
      text: "The app already checks that a price is positive. Why also write `CHECK (price > 0)`?",
      options: [
        "Scripts, imports and bugs can write to the database without going through that check",
        "The app's check stops working with many users",
        "It makes queries faster",
        "The database can't store a price without it",
      ],
      answer: "Scripts, imports and bugs can write to the database without going through that check",
      hints: ["Who else can write to the database?"],
      explanation: "The app gives the person a friendly message. The database makes sure that the rule holds whoever is writing.",
      reviewSection: "rigor",
    },
    {
      id: "sql-0-026-quiz-3",
      type: "choice",
      text: "How do a PRIMARY KEY and a UNIQUE column differ?",
      options: [
        "A table has one primary key, and may have several UNIQUE columns",
        "UNIQUE allows repeated values",
        "A primary key can't be a number",
        "Only UNIQUE is checked on UPDATE",
      ],
      answer: "A table has one primary key, and may have several UNIQUE columns",
      hints: ["How many of each can a table have?"],
      explanation: "Both refuse repeats. The primary key is the one that names the row and that other tables refer to.",
      reviewSection: "intuition",
    },
    {
      id: "sql-0-026-quiz-4",
      type: "choice",
      text: "A booking needs `end_date` to be on or after `start_date`. Which rule does that?",
      options: [
        "`CHECK (end_date >= start_date)`",
        "`end_date TEXT NOT NULL`",
        "`UNIQUE (start_date, end_date)`",
        "`end_date TEXT DEFAULT start_date`",
      ],
      answer: "`CHECK (end_date >= start_date)`",
      hints: ["Which rule can look at two columns?"],
      explanation: "A `CHECK` on the table can compare columns of the same row. Dates in the form YYYY-MM-DD compare correctly as text.",
      reviewSection: "intuition",
    },
  ],
};

export default lesson;
