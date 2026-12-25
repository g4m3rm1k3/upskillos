---
series: database-design
level: 0
title: What Databases Are For
lang: sql
---

# What Databases Are For

A file can store data. An in-memory object can store data. So can a spreadsheet, a text file, or a JSON blob on disk. A database is not valuable because it stores data — it is valuable because of what it provides that files do not: durability across crashes, concurrent access by many programs simultaneously, fast retrieval from large datasets, and guarantees that data remains consistent even when multiple things change it at once.

Understanding why databases exist — what problems they solve that no other tool solves as well — is the foundation for making good decisions about when to use one, which kind, and how to design it. By the end of this lesson you will understand the four guarantees a relational database provides (ACID), what distinguishes a relational database from a document store, and when to choose one over the other.

## The problems a file does not solve

```text
Suppose you store all user data in a JSON file: users.json.

PROBLEM 1 — CONCURRENT ACCESS:
  Your server handles 100 simultaneous requests. Each reads users.json, modifies something,
  and writes it back. Two simultaneous writes produce a corrupted file — the second write
  overwrites the first.
  → A database serialises writes — only one write happens at a time, without loss.

PROBLEM 2 — QUERY PERFORMANCE:
  You have 10 million users. Finding users in California requires reading ALL 10 million
  entries and checking each one.
  → A database maintains indexes that make this lookup O(log n) instead of O(n).

PROBLEM 3 — CRASH SAFETY:
  Your server crashes mid-write. The JSON file is now half-written and corrupted.
  → A database uses a write-ahead log (WAL) — changes are written to a log first,
  then committed. A crash before commit leaves the data unchanged.

PROBLEM 4 — PARTIAL UPDATES:
  Transferring $100 from Alice to Bob requires two writes: debit Alice, credit Bob.
  If your server crashes between the two writes, Alice loses $100 but Bob gains nothing.
  → A database transaction makes both writes atomic — either both succeed or neither does.
```

## ACID: the four guarantees of a relational database

ACID is the set of properties that relational databases guarantee about transactions (a transaction is a group of operations that succeed or fail together).

```text
A — ATOMICITY:
  A transaction is all-or-nothing. Either every operation in the transaction succeeds,
  or none of them are applied.
  
  Example: bank transfer (debit Alice, credit Bob).
  If Bob's credit fails, Alice's debit is automatically rolled back.
  The database never ends up in a half-applied state.

C — CONSISTENCY:
  A transaction brings the database from one valid state to another valid state.
  Any constraints defined on the data (foreign keys, unique constraints, not-null) are
  enforced at commit time. A transaction that would violate a constraint is rolled back.
  
  Example: inserting an order with a customer_id that does not exist fails —
  the foreign key constraint ensures every order has a valid customer.

I — ISOLATION:
  Concurrent transactions do not see each other's intermediate states.
  When Alice is transferring money, Bob querying Alice's balance sees either the pre-transfer
  balance or the post-transfer balance — never the intermediate state where money was debited
  but not yet credited.

D — DURABILITY:
  Once a transaction commits, it is permanent — even if the server crashes immediately after.
  The write-ahead log ensures committed data is not lost.
  
  Example: your application receives "transaction committed." The server crashes 1ms later.
  On restart, the database reads the WAL and recovers the committed state.
```

```sql
-- A transaction in SQL:
BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE id = 'alice';
  UPDATE accounts SET balance = balance + 100 WHERE id = 'bob';
COMMIT;

-- If either UPDATE fails, the program runs ROLLBACK, which undoes both. (PostgreSQL also
-- refuses every further statement in the transaction until it does.)
-- If server crashes after COMMIT, the WAL guarantees both updates are applied on recovery.
-- If server crashes before COMMIT, neither update is applied.
```

**CS lens:** The write-ahead log (WAL) that provides durability and crash recovery is a technique from database systems theory. Before modifying any data page on disk, the database writes a log record describing the intended change. On recovery after a crash, the database replays all committed log records (REDO) and undoes all uncommitted ones (UNDO). This log-before-data rule is what makes durability possible without flushing every write to disk synchronously (which would be too slow). Modern databases (PostgreSQL, MySQL InnoDB, SQLite) all use WAL. Git also uses a similar mechanism — the git object store is append-only, and references are updated atomically.

```check
```check
A transfer runs two UPDATEs. The second fails. Which guarantee lets the program undo the first?
- [x] Atomicity :: The transaction is all or nothing: ROLLBACK undoes every statement since BEGIN.
- [ ] Durability :: Durability is about committed data surviving a crash.
- [ ] Isolation :: Isolation is about what other transactions can see meanwhile.
```

```check
The database says COMMIT succeeded, then the server loses power. Is the transfer saved?
- [x] Yes :: Durability: the change was in the write-ahead log before COMMIT returned.
- [ ] No, it was still in memory :: That would break the promise COMMIT makes.
- [ ] Only half of it :: Atomicity rules out half a transaction, before or after a crash.
```

```check
While Ada's transfer runs, Bob reads her balance. What does Isolation promise?
- [ ] Bob waits until the server restarts :: Nothing about restarts here.
- [x] He sees the balance from before the transfer or after it, never in between :: Other transactions never see the half-done state.
- [ ] He sees the newest value, even uncommitted :: That is a "dirty read", which isolation prevents.
```
```

## Relational vs document stores: choosing the right model

```text
RELATIONAL DATABASES (PostgreSQL, MySQL, SQLite):
  Data is structured as tables with typed columns and explicit relationships (foreign keys).
  Queries use SQL (joins, aggregates, subqueries, window functions).
  Schema is defined upfront — every row in a table has the same columns.
  Strong ACID guarantees.

  Best for:
    Data with stable, well-understood structure.
    Data with relationships between entities (users → orders → products).
    Need for complex queries (reporting, analytics, aggregations).
    Financial or transactional data where ACID matters.

DOCUMENT STORES (MongoDB, DynamoDB, Firestore):
  Data is stored as nested JSON-like documents. Each document can have different fields.
  No joins — related data is often embedded in the same document.
  Flexible schema — you can add new fields without migrating all documents.
  Weaker consistency guarantees by default (configurable).

  Best for:
    Data with highly variable structure (each user has different custom fields).
    Read-heavy workloads where you always fetch the whole document.
    Rapid prototyping where schema changes frequently.
    Very high write throughput at the cost of some consistency.

THE MYTH of "use NoSQL for scale":
  PostgreSQL handles millions of transactions per second with proper indexing.
  The scale question is: read vs write patterns, query complexity, data shape.
  Not: SQL vs NoSQL as a blanket rule.
```

**SE lens:** The most expensive database decision is choosing the wrong model early and needing to migrate later. A relational schema with well-designed tables and indexes can serve most applications at scale. Document stores shine when the document IS the unit of access — you always read and write the whole thing, and its structure is genuinely variable. When in doubt, start with a relational database: it is easier to migrate from a relational model to a document model than the reverse, because the structure has already been discovered.

**Common mistakes:**
- Choosing a database based on "what's popular for this stack" rather than data characteristics — the data model drives the database choice, not the framework.
- Using transactions for read-only operations — transactions have overhead. Read-only queries that do not need isolation do not need transaction wrappers.
- Assuming durability is free — configuring a database for maximum throughput (write-ahead log flushed infrequently) trades durability for performance. Know your database's durability settings and what you are trading.

**Debug tip:** When a database operation fails, read the error message fully: it includes which constraint was violated, which column, and what value caused the violation. "FOREIGN KEY constraint failed" means you are inserting a row that references a non-existent row in another table. "UNIQUE constraint failed" means the value already exists. These are constraint violations — the fix is in the data being inserted, not the schema.

## Challenge: database_concepts

Move **30** from Ada's account to Grace's, as one transaction: start it, take 30 from Ada, add 30 to Grace, commit. Don't type the new balances in: the second table starts with different ones.

Your statements run on the lesson's table, then on a second one you can't see. Afterwards the grader reads the tables and compares them with the answer's.

```hint
`BEGIN;` … `COMMIT;` wraps the two updates so they succeed or fail together.
---
`UPDATE accounts SET balance = balance - 30 WHERE name = 'Ada';` works from whatever the balance is.
---
The second update adds to Grace: `balance = balance + 30 WHERE name = 'Grace'`.
```

```challenge sql
-- Your transaction:
```

```test rows
CREATE TABLE accounts (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, balance INTEGER NOT NULL);
INSERT INTO accounts (name, balance) VALUES ('Ada', 100), ('Grace', 40), ('Linus', 75);
then: SELECT name, balance FROM accounts ORDER BY id
---
CREATE TABLE accounts (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, balance INTEGER NOT NULL);
INSERT INTO accounts (name, balance) VALUES ('Grace', 5), ('Ada', 30), ('Ken', 0);
```

```solution
BEGIN;
UPDATE accounts SET balance = balance - 30 WHERE name = 'Ada';
UPDATE accounts SET balance = balance + 30 WHERE name = 'Grace';
COMMIT;
```

## Challenge: no_negative_balance

Consistency means the database refuses data that breaks its rules. Create the `accounts` table so a balance can never go below zero:

`accounts`: `id INTEGER PRIMARY KEY`, `name TEXT NOT NULL UNIQUE`, `balance INTEGER NOT NULL`, with a `CHECK` that `balance >= 0`.

Your statements run on an empty database. The grader then reads back the columns of each table, and tries inserts your tables should accept and ones they should reject.

```hint
A `CHECK (condition)` constraint rejects any INSERT or UPDATE that makes the condition false.
---
It can go after the column: `balance INTEGER NOT NULL CHECK (balance >= 0)`.
---
The grader inserts an account, then tries to overdraw it and to open one at -5: both must be rejected; a balance of exactly 0 is allowed.
```

```challenge sql
-- Your CREATE TABLE:
```

```test rows
then: SELECT name, upper(type), pk FROM pragma_table_info('accounts') ORDER BY cid
then: INSERT INTO accounts (name, balance) VALUES ('Ada', 50)
then: UPDATE accounts SET balance = balance - 80 WHERE name = 'Ada'
then: INSERT INTO accounts (name, balance) VALUES ('Grace', -5)
then: INSERT INTO accounts (name, balance) VALUES ('Linus', 0)
then: INSERT INTO accounts (name, balance) VALUES ('Ada', 10)
then: SELECT name, balance FROM accounts ORDER BY id
```

```solution
CREATE TABLE accounts (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  balance INTEGER NOT NULL CHECK (balance >= 0)
);
```
