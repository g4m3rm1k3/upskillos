---
series: sql-fundamentals
level: 0
title: What SQL Is
lang: sql
---

# What SQL Is

Instagram has 2 billion user accounts. Amazon has hundreds of millions of products. Every message you send, every order you place, every post you see is stored somewhere and retrieved based on your specific query. The system that stores all that data and answers those queries is a **relational database**. The language for working with it is **SQL**.

SQL (Structured Query Language) has been the standard for relational databases since the 1970s. Every major web backend uses one: PostgreSQL, MySQL, SQLite, SQL Server. The core syntax you learn here works in all of them.

By the end of this lesson you will understand what a relational database is and how it organizes data, be able to describe the four SQL data operations (CRUD), and understand the difference between SQL databases and when to use each.

## What a relational database is

A relational database stores data in **tables** — like spreadsheets, but with strict structure. Each table has **columns** (fields/attributes) and **rows** (records). Tables are linked to each other through **foreign keys**.

```sql
-- A users table
CREATE TABLE users (
  id       INTEGER PRIMARY KEY,
  name     TEXT NOT NULL,
  email    TEXT UNIQUE NOT NULL,
  role     TEXT DEFAULT 'student'
);

-- A courses table
CREATE TABLE courses (
  id          INTEGER PRIMARY KEY,
  title       TEXT NOT NULL,
  author_id   INTEGER REFERENCES users(id),
  created_at  TEXT DEFAULT CURRENT_TIMESTAMP
);
```

```text
-- users table
| id | name    | email              | role    |
|----|---------|-------------------|---------|
| 1  | Alice   | alice@example.com  | admin   |
| 2  | Bob     | bob@example.com    | student |
| 3  | Carol   | carol@example.com  | student |

-- courses table
| id | title              | author_id | created_at  |
|----|--------------------|-----------|-------------|
| 1  | Python Fundamentals | 1        | 2026-01-15  |
| 2  | CSS Mastery         | 1        | 2026-02-10  |
| 3  | JavaScript          | 2        | 2026-03-05  |
```

**CS lens:** A relational database implements the **relational model** — a mathematical model from Edgar Codd (1970) where data is represented as relations (tables), and operations on data are expressed in relational algebra. SQL is a concrete language based on this model. The key idea: data is normalized (stored without redundancy) and relationships are expressed through foreign keys, not by duplicating data.

## SQL statements — the four operations

SQL has four core data operations called **CRUD**: Create (INSERT), Read (SELECT), Update (UPDATE), Delete (DELETE). Plus DDL (Data Definition Language) statements for creating tables.

```sql
-- Setup: create table and seed rows so the examples below can run
CREATE TABLE users (
  id    INTEGER PRIMARY KEY,
  name  TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role  TEXT DEFAULT 'student'
);
INSERT INTO users (name, email, role) VALUES
  ('Alice', 'alice@example.com', 'admin'),
  ('Bob',   'bob@example.com',   'student'),
  ('Carol', 'carol@example.com', 'student');

-- CREATE: add a row
INSERT INTO users (name, email, role)
VALUES ('Diana', 'diana@example.com', 'student');

-- READ: select rows
SELECT name, email FROM users;

-- UPDATE: modify existing rows
UPDATE users SET role = 'admin' WHERE id = 4;

-- DELETE: remove rows
DELETE FROM users WHERE id = 4;
```

```text
-- SELECT name, email FROM users:
| name  | email              |
|-------|--------------------|
| Alice | alice@example.com  |
| Bob   | bob@example.com    |
| Carol | carol@example.com  |
| Diana | diana@example.com  |
```

**SE lens:** Every web API endpoint ultimately maps to one or more SQL operations. `GET /users` → `SELECT`. `POST /users` → `INSERT`. `PATCH /users/1` → `UPDATE`. `DELETE /users/1` → `DELETE`. Understanding SQL is understanding what your backend is actually doing when it "talks to the database." Knowing SQL means you can diagnose performance issues, understand query costs, and design schemas that scale.

```check
Which of the four operations is `SELECT`?
- [x] Read :: SELECT reads rows and changes nothing.
- [ ] Create :: Creating rows is INSERT.
- [ ] Update :: Changing rows is UPDATE.
```

## Popular SQL databases

SQL is a standard — the same core syntax works across implementations. The differences are in advanced features, performance, and deployment model.

```text
SQLite   — serverless, single file, no installation. Used in browsers (WebSQL), 
           mobile apps, small projects. The default database in Python, Django.

PostgreSQL — the most feature-rich open-source RDBMS. Used by most production
             web apps. Supports JSON, full-text search, complex queries.

MySQL / MariaDB — widely used, powers much of early web (WordPress, etc.).

SQL Server — Microsoft's RDBMS. Common in enterprise .NET applications.

All of the above accept the SQL you'll learn here. Differences are mostly in
advanced syntax and functions, not in SELECT/FROM/WHERE/JOIN.
```

**Common mistakes:**
- Treating SQL as case-sensitive for keywords — `SELECT`, `select`, and `Select` all work. Convention is to write SQL keywords in uppercase for readability.
- Forgetting `WHERE` in UPDATE or DELETE — `DELETE FROM users` without `WHERE` deletes **every row**. Always test `WHERE` clauses with `SELECT` first.

**Debug tip:** Before running an UPDATE or DELETE, run the equivalent SELECT with the same WHERE clause. If the SELECT returns the right rows, the UPDATE/DELETE will affect the right rows.

**Next:** SELECT and FROM — the core query syntax for reading data from tables.

## Challenge: sql_basics

Retrieve the `name` and `email` of every student whose `active` is `1`, from the `students` table. Name the two columns; don't use `SELECT *`.

Your query runs on the lesson's table, then on a second table you can't see, and what it returns is compared with the answer's: the same columns, the same rows, in the same order when the task asks for one.

```hint
A query reads in this order: `SELECT` the columns, `FROM` the table, `WHERE` the condition.
---
`SELECT *` returns every column (here also `id` and `active`), so the result wouldn't match.
---
`SELECT name, email FROM students WHERE active = 1;`
```

```challenge sql
-- Write your SELECT statement:
```

```test rows
CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT, active INTEGER);
INSERT INTO students (name, email, active) VALUES
  ('Ada', 'ada@example.com', 1), ('Grace', 'grace@example.com', 0), ('Linus', 'linus@example.com', 1),
  ('Margaret', 'margaret@example.com', 1), ('Dennis', 'dennis@example.com', 0);
---
CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT, active INTEGER);
INSERT INTO students (name, email, active) VALUES
  ('Ken', 'ken@example.com', 0), ('Barbara', 'barbara@example.com', 1), ('Alan', 'alan@example.com', 0);
```

```solution
SELECT name, email FROM students WHERE active = 1;
```

## Challenge: inactive_emails

The school wants to email students who stopped coming. Retrieve just the `email` of every student whose `active` is `0`.

Your query runs on the lesson's table, then on a second table you can't see, and what it returns is compared with the answer's: the same columns, the same rows, in the same order when the task asks for one.

```hint
One column this time: `SELECT email`.
---
The condition is the other value: `active = 0`.
---
`SELECT email FROM students WHERE active = 0;`
```

```challenge sql
-- Your query:
```

```test rows
CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT, active INTEGER);
INSERT INTO students (name, email, active) VALUES
  ('Ada', 'ada@example.com', 1), ('Grace', 'grace@example.com', 0), ('Linus', 'linus@example.com', 1),
  ('Margaret', 'margaret@example.com', 1), ('Dennis', 'dennis@example.com', 0);
---
CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT, active INTEGER);
INSERT INTO students (name, email, active) VALUES
  ('Ken', 'ken@example.com', 0), ('Barbara', 'barbara@example.com', 1), ('Alan', 'alan@example.com', 0);
```

```solution
SELECT email FROM students WHERE active = 0;
```
