const lesson = {
  id: "sql-0-006",
  slug: "acid-transactions",
  chapter: "sql-0",
  order: 26,
  title: "ACID & Transactions",
  subtitle: 'What "safe" means in databases — and how to guarantee it',
  tags: ["sql", "acid", "transactions", "rollback", "commit", "consistency"],
  aliases: [
    "database transactions",
    "acid properties",
    "commit rollback",
    "data integrity",
  ],

  hook: `You're transferring money: debit Alice $100, credit Bob $100.
What happens if the server crashes between the two statements?
Alice lost $100 and Bob received nothing. That's a data integrity disaster.
Transactions exist to make sure that never happens.`,

  intuition: {
    prose: [
      "**A transaction is an atomic unit of work.** Either all statements in the transaction succeed (COMMIT), or none of them do (ROLLBACK). You can't end up with 'Alice debited but Bob not credited' — the database guarantees the operation is all-or-nothing.",
      "**ACID stands for Atomicity, Consistency, Isolation, Durability.** Atomicity: all-or-nothing. Consistency: all constraints are checked, and a statement that breaks one is refused. What happens to the statements before it depends on the database. SQLite undoes only the failed one and leaves the transaction open, so your program must run ROLLBACK. PostgreSQL refuses everything else until you do. Isolation: concurrent transactions don't see each other's in-progress work. Durability: a committed transaction survives crashes — written to persistent storage via write-ahead logging.",
      "**Syntax: BEGIN / COMMIT / ROLLBACK.** Every statement you run is automatically in a transaction (autocommit). To group multiple statements: `BEGIN;` ... your statements ... `COMMIT;`. If anything goes wrong: `ROLLBACK;` undoes everything since BEGIN. This is also a major performance technique: 1000 individual INSERTs each flush to disk. One BEGIN+COMMIT flushes once.",
    ],
    visualizations: [
      {
        id: "SQLNotebook",
        props: {
          initialCells: [
            {
              id: "setup",
              label: "Schema setup — bank accounts",
              setup: true,
              sql: `CREATE TABLE accounts (
  account_id  INTEGER PRIMARY KEY,
  owner       TEXT    NOT NULL,
  balance     REAL    NOT NULL CHECK(balance >= 0)  -- constraint: no negative balances
);

CREATE TABLE transfers (
  transfer_id  INTEGER PRIMARY KEY,
  from_account INTEGER NOT NULL REFERENCES accounts(account_id),
  to_account   INTEGER NOT NULL REFERENCES accounts(account_id),
  amount       REAL    NOT NULL CHECK(amount > 0),
  ts           TEXT    NOT NULL DEFAULT(datetime('now'))
);

INSERT INTO accounts VALUES
  (1, 'Alice',   1000.00),
  (2, 'Bob',      500.00),
  (3, 'Charlie',  250.00);`,
            },
            {
              id: "q1",
              label: "See starting balances",
              sql: `SELECT * FROM accounts;`,
            },
            {
              id: "q2",
              label: "Successful transfer — both updates in one transaction",
              sql: `BEGIN;
  UPDATE accounts SET balance = balance - 200 WHERE account_id = 1;  -- debit Alice
  UPDATE accounts SET balance = balance + 200 WHERE account_id = 2;  -- credit Bob
  INSERT INTO transfers(from_account, to_account, amount)
    VALUES (1, 2, 200);
COMMIT;

-- Check the result
SELECT * FROM accounts;`,
            },
            {
              id: "q3",
              label: "ROLLBACK: change your mind",
              sql: `-- Predict both balances before you run this.
BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE account_id = 3;
  SELECT owner, balance AS balance_inside FROM accounts WHERE account_id = 3;
ROLLBACK;  -- undo everything since BEGIN

SELECT owner, balance AS balance_after FROM accounts WHERE account_id = 3;`,
            },
            {
              id: "q4",
              label: "An error in the middle of a transaction",
              expectsError: true,
              sql: `-- Alice is credited first, and then Bob is asked for money he does not have.
BEGIN;
  UPDATE accounts SET balance = balance + 5000 WHERE account_id = 1;
  UPDATE accounts SET balance = balance - 5000 WHERE account_id = 2;  -- breaks CHECK(balance >= 0)
COMMIT;  -- never reached: the error stops the cell here`,
            },
            {
              id: "q4-undo",
              label: "The transaction is still open: undo it",
              sql: `-- Run the cell above first. Alice has the 5000 that Bob never paid.
SELECT owner, balance AS before_rollback FROM accounts;

ROLLBACK;

SELECT owner, balance AS after_rollback FROM accounts;`,
            },
            {
              id: "q5",
              label: "SAVEPOINT — partial rollback within a transaction",
              sql: `BEGIN;
  UPDATE accounts SET balance = balance - 50 WHERE account_id = 1;  -- debit Alice 50
  SAVEPOINT halfway;
  UPDATE accounts SET balance = balance + 50 WHERE account_id = 3;  -- credit Charlie
  ROLLBACK TO halfway;  -- undo Charlie credit but keep Alice debit
  UPDATE accounts SET balance = balance + 50 WHERE account_id = 2;  -- credit Bob instead
COMMIT;

SELECT * FROM accounts;`,
            },
            {
              id: "q6",
              label: "Transfer audit log — why ACID makes audit logs reliable",
              sql: `-- The transfers table only ever gets rows when the transaction commits
-- If the transfer fails mid-way, no audit record is created
SELECT
  t.transfer_id,
  a.owner     AS from_owner,
  b.owner     AS to_owner,
  t.amount
FROM transfers AS t
JOIN accounts AS a ON t.from_account = a.account_id
JOIN accounts AS b ON t.to_account   = b.account_id;`,
            },
            {
              id: "challenge",
              type: "challenge",
              label: "Move money safely",
              task: `In one transaction, move $100 from Bob (account 2) to Charlie (account 3), and write the transfer in the \`transfers\` table as well. Leave its \`ts\` out.

The check runs on a new database, in which Bob has 500 and Charlie 250.`,
              sql: `-- Write your transaction here
`,
              solution: `BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE account_id = 2;
  UPDATE accounts SET balance = balance + 100 WHERE account_id = 3;
  INSERT INTO transfers (from_account, to_account, amount) VALUES (2, 3, 100);
COMMIT;`,
              verify: `BEGIN;
COMMIT;
SELECT owner AS what, balance AS amount FROM accounts
UNION ALL SELECT 'transfer from ' || from_account || ' to ' || to_account, amount FROM transfers
ORDER BY what;`,
            },
            {
              id: "challenge-2",
              type: "challenge",
              label: "Undo half of it",
              task: `In one transaction:

1. take $50 from Alice (account 1)
2. set a savepoint
3. give the $50 to Bob (account 2)
4. go back to the savepoint, because it was meant for Charlie
5. give the $50 to Charlie (account 3)

Then commit.`,
              sql: `-- Write your transaction here
`,
              solution: `BEGIN;
  UPDATE accounts SET balance = balance - 50 WHERE account_id = 1;
  SAVEPOINT paid;
  UPDATE accounts SET balance = balance + 50 WHERE account_id = 2;
  ROLLBACK TO paid;
  UPDATE accounts SET balance = balance + 50 WHERE account_id = 3;
COMMIT;`,
              verify: `BEGIN;
COMMIT;
SELECT owner, balance FROM accounts ORDER BY account_id;`,
            },
          ],
        },
      },
    ],
  },

  rigor: {
    prose: [
      "**Atomicity needs a second file.** SQLite's default is a rollback journal: it copies the old pages there before it changes the database file, and after a crash it copies them back. With a write-ahead log (WAL), the changes go to the log first and the database file is left alone. After a crash, the parts of the log that were never committed are ignored.",
      "**Isolation levels are a spectrum.** Read Uncommitted (dirty reads allowed) → Read Committed (no dirty reads) → Repeatable Read (same row value if read twice) → Serializable (full isolation, transactions appear serial). Higher isolation = more safety, more locking overhead. SQLite uses serializable isolation by default.",
      "**Deadlock.** Two transactions each hold a lock the other needs. Databases detect this cycle and automatically abort one transaction. The aborted transaction can be retried.",
    ],
  },

  examples: [
    {
      title: "Why BEGIN … COMMIT matters for performance too",
      body: `SQLite runs every statement in its own automatic transaction by default (autocommit mode).
For 1000 individual INSERTs, that's 1000 transactions — each flushing to disk.
Wrapping them in a single BEGIN…COMMIT flushes once: 50x–100x faster.
Batching writes in transactions is a standard performance technique.`,
    },
    {
      title: "The double-spend problem",
      body: `Without ACID, two requests arriving simultaneously could both read balance = $100,
both check "can we debit $80?", both say "yes", and both hand over $80.
Each then writes the balance it worked out, 100 - 80 = $20. The customer has spent $160 and the account shows $20.
Isolation prevents this: the result is as if one had finished before the other began, so the second sees $20 and says no.`,
    },
  ],

  assessment: {
    questions: [
      {
        id: "sql0-006-q1",
        type: "choice",
        text: "What does Atomicity guarantee?",
        options: [
          "Each statement runs as fast as possible",
          "The entire transaction succeeds or none of it does",
          "Transactions run in alphabetical order",
          "Data is written to disk immediately",
        ],
        answer: "The entire transaction succeeds or none of it does",
      },
      {
        id: "sql0-006-q2",
        type: "choice",
        text: "You run BEGIN, update two rows, then the server crashes before COMMIT. What happens on restart?",
        options: [
          "Both updates are kept",
          "The first update is kept, the second is lost",
          "Both updates are rolled back automatically",
          "The database is corrupted",
        ],
        answer: "Both updates are rolled back automatically",
      },
      {
        id: "sql0-006-q3",
        type: "choice",
        text: "What is the purpose of a write-ahead log (WAL)?",
        options: [
          "To cache frequently read rows in memory",
          "To record changes before applying them so the DB can recover after a crash",
          "To compress data on disk",
          "To enforce foreign key constraints",
        ],
        answer:
          "To record changes before applying them so the DB can recover after a crash",
      },
    ],
  },

  mentalModel: [
    "BEGIN groups statements; COMMIT makes them permanent; ROLLBACK undoes them entirely",
    "Atomicity: the whole transaction succeeds or none of it does — no partial state ever persists",
    "Consistency: every constraint is enforced. After an error in a transaction, run ROLLBACK to undo the rest of it",
    "Durability: committed data survives a crash via write-ahead logging (WAL)",
  ],

  quiz: [
    {
      id: "sql-0-006-quiz-1",
      type: "choice",
      text: "A program runs `BEGIN`, takes $100 from Alice, and the computer loses power before `COMMIT`. What is Alice's balance after the restart?",
      options: [
        "What it was before the transaction",
        "$100 less",
        "0",
        "It can't be known",
      ],
      answer: "What it was before the transaction",
      hints: ["Was it ever committed?"],
      explanation: "Nothing in the transaction was committed, so the database brings back the state from before `BEGIN`.",
      reviewSection: "intuition",
    },
    {
      id: "sql-0-006-quiz-2",
      type: "choice",
      text: "In SQLite, the second UPDATE in a transaction breaks a CHECK. What has happened to the first UPDATE?",
      options: [
        "It is still there, waiting for a COMMIT or a ROLLBACK",
        "It was undone with the second one",
        "It was committed",
        "It is run again",
      ],
      answer: "It is still there, waiting for a COMMIT or a ROLLBACK",
      hints: ["Cell \"An error in the middle of a transaction\" shows it."],
      explanation: "SQLite undoes the statement that failed and keeps the transaction open. A program should catch the error and run `ROLLBACK`, or a later `COMMIT` would save half a transfer.",
      reviewSection: "intuition",
    },
    {
      id: "sql-0-006-quiz-3",
      type: "choice",
      text: "Why is putting 1000 INSERTs in one transaction so much faster than running them one by one?",
      options: [
        "The database makes sure the data is safely on disk once, and not 1000 times",
        "The constraints are skipped",
        "The rows are stored in memory only",
        "The INSERTs run at the same time",
      ],
      answer: "The database makes sure the data is safely on disk once, and not 1000 times",
      hints: ["What happens at each COMMIT?"],
      explanation: "Each `COMMIT` waits for the disk. On its own, every statement is a transaction with its own commit.",
      reviewSection: "intuition",
    },
    {
      id: "sql-0-006-quiz-4",
      type: "choice",
      text: "Two people buy the last ticket at the same moment. Which ACID property makes sure that only one gets it?",
      options: [
        "Isolation",
        "Durability",
        "Atomicity",
        "None of them",
      ],
      answer: "Isolation",
      hints: ["Which one is about two transactions at once?"],
      explanation: "Both programs read \"1 left\". With full isolation the result is as if one ran after the other, so the second one sees 0.",
      reviewSection: "rigor",
    },
  ],
};

export default lesson;
