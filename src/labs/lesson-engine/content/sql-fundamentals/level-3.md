---
series: sql-fundamentals
level: 3
title: Aggregates and GROUP BY
lang: sql
---

# Aggregates and GROUP BY

Every dashboard, report, and analytics feature relies on aggregate queries. "How many users signed up this month?" "What is the average order value?" "Which course has the most enrollments?" None of these can be answered with a plain SELECT — they need values computed across multiple rows.

**Aggregate functions** reduce a set of rows to a single computed value. **GROUP BY** partitions rows into groups so aggregates are computed per group instead of across all rows at once.

By the end of this lesson you will be able to use COUNT, SUM, AVG, MIN, and MAX, group results with GROUP BY, and filter groups with HAVING.

## Aggregate functions

```sql
-- COUNT: how many rows
SELECT COUNT(*) FROM users;                        -- all rows
SELECT COUNT(email) FROM users;                    -- non-NULL emails only
SELECT COUNT(DISTINCT role) FROM users;            -- unique roles

-- SUM, AVG, MIN, MAX
SELECT SUM(price) FROM orders;
SELECT AVG(price) FROM orders;
SELECT MIN(created_at) FROM courses;
SELECT MAX(created_at) FROM courses;
```

```text
-- Assume: users has 150 rows, 3 unique roles
SELECT COUNT(*) FROM users;         -- 150
SELECT COUNT(DISTINCT role) FROM users;  -- 3

-- Assume: courses has these created_at values: 2026-01-15, 2026-02-10, 2026-03-05
SELECT MIN(created_at) FROM courses;  -- 2026-01-15
SELECT MAX(created_at) FROM courses;  -- 2026-03-05
```

**CS lens:** Aggregate functions implement **reduction** — combining multiple values into one. This is the same as `reduce()` in JavaScript or Python's `functools.reduce()`. `COUNT(*)` is a reduce with `(acc, _) => acc + 1`. `SUM` is `(acc, val) => acc + val`. Understanding this connection helps: SQL aggregates and array reduce are the same abstraction at different levels.

## GROUP BY — aggregating per group

`GROUP BY` splits rows into groups and applies aggregate functions to each group.

```sql
-- How many users have each role?
SELECT role, COUNT(*) AS user_count
FROM users
GROUP BY role;

-- Average price per category
SELECT category, AVG(price) AS avg_price, COUNT(*) AS item_count
FROM products
GROUP BY category
ORDER BY avg_price DESC;
```

```text
-- SELECT role, COUNT(*) FROM users GROUP BY role:
| role    | user_count |
|---------|------------|
| admin   | 3          |
| student | 147        |

-- ORDER tells you: GROUP BY goes before ORDER BY in the SQL clause order:
-- SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT
```

```check
`SELECT role, name, COUNT(*) FROM users GROUP BY role`: what is wrong with `name`?
- [x] Each group has many names, so which one appears isn't defined :: Most databases reject it; SQLite picks one row's name. Select only grouped columns and aggregates.
- [ ] Nothing :: The result looks fine but means nothing: the name is one arbitrary member of the group.
- [ ] `name` must come first :: Column order doesn't matter here.
```

## HAVING — filtering groups

`WHERE` filters individual rows before grouping. `HAVING` filters groups after aggregation.

```sql
-- Only show roles with more than 10 users
SELECT role, COUNT(*) AS user_count
FROM users
GROUP BY role
HAVING COUNT(*) > 10;

-- Only show categories where avg price > 50
SELECT category, AVG(price) AS avg_price
FROM products
GROUP BY category
HAVING AVG(price) > 50
ORDER BY avg_price DESC;
```

```text
-- The clause order matters: WHERE filters rows, then GROUP BY groups them,
-- then HAVING filters the groups, then ORDER BY sorts, then LIMIT caps.

-- Common mistake: WHERE role_count > 10 — 'role_count' doesn't exist yet,
-- because WHERE runs before GROUP BY. Use HAVING for aggregate conditions.
```

**SE lens:** The `GROUP BY → HAVING` pattern is the foundation of every analytics query you'll write. "Users who enrolled in more than 3 courses" — GROUP BY user_id, HAVING COUNT(enrollment) > 3. "Products with below-average ratings" — GROUP BY product_id, HAVING AVG(rating) < 3. These patterns are in every dashboard, recommendation engine, and business report. SQL's declarative nature means you state *what* you want; the database engine decides *how* to compute it efficiently.

**Common mistakes:**
- Selecting non-aggregated, non-grouped columns — `SELECT name, COUNT(*)` without `name` in GROUP BY is an error in strict databases (PostgreSQL). SQLite may allow it but returns arbitrary values.
- Confusing WHERE and HAVING — WHERE filters individual rows, HAVING filters groups. `WHERE COUNT(*) > 10` is always wrong. `HAVING COUNT(*) > 10` after GROUP BY is correct.

**Debug tip:** Build GROUP BY queries incrementally. First write the SELECT and FROM. Then add GROUP BY. Then check the result. Then add HAVING. Each step is verifiable — don't write all clauses at once.

**Next:** JOINs — combining data from multiple tables.

## Challenge: group_by

Count the users in each role: return `role` and the count as `user_count`, the biggest group first.

Your query runs on the lesson's table, then on a second table you can't see, and what it returns is compared with the answer's: the same columns, the same rows, in the same order when the task asks for one.

```hint
`GROUP BY role` makes one row per role; `COUNT(*)` counts the rows in each group.
---
Name the count with `AS user_count`, so you can sort by it.
---
`SELECT role, COUNT(*) AS user_count FROM users GROUP BY role ORDER BY user_count DESC;`
```

```challenge sql
-- Your query:
```

```test rows
CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL);
INSERT INTO users (name, role) VALUES
  ('Ada', 'student'), ('Grace', 'admin'), ('Linus', 'student'), ('Margaret', 'teacher'),
  ('Dennis', 'student'), ('Ken', 'teacher'), ('Barbara', 'student');
---
CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL);
INSERT INTO users (name, role) VALUES
  ('Alan', 'teacher'), ('Edsger', 'teacher'), ('Tony', 'teacher'), ('John', 'admin'), ('Niklaus', 'admin'),
  ('Frances', 'student'), ('Donald', 'teacher'), ('Leslie', 'teacher');
```

```solution
SELECT role, COUNT(*) AS user_count FROM users GROUP BY role ORDER BY user_count DESC;
```

## Challenge: big_spenders

Find the customers who have spent **more than 100** in total: return `customer` and their total as `total`, the biggest spender first.

Your query runs on the lesson's table, then on a second table you can't see, and what it returns is compared with the answer's: the same columns, the same rows, in the same order when the task asks for one.

```hint
Total per customer: `SUM(amount) … GROUP BY customer`.
---
`WHERE` filters rows before grouping; a condition on the total needs `HAVING`, which filters groups.
---
`SELECT customer, SUM(amount) AS total FROM orders GROUP BY customer HAVING total > 100 ORDER BY total DESC;`
```

```challenge sql
-- Your query:
```

```test rows
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer TEXT NOT NULL, amount REAL NOT NULL);
INSERT INTO orders (customer, amount) VALUES
  ('Ada', 60), ('Grace', 20), ('Ada', 55), ('Linus', 150), ('Grace', 30), ('Margaret', 99), ('Linus', 10);
---
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer TEXT NOT NULL, amount REAL NOT NULL);
INSERT INTO orders (customer, amount) VALUES
  ('Ken', 101), ('Barbara', 40), ('Barbara', 40), ('Barbara', 40), ('Alan', 100), ('Ken', 5);
```

```solution
SELECT customer, SUM(amount) AS total FROM orders GROUP BY customer HAVING SUM(amount) > 100 ORDER BY total DESC;
```
