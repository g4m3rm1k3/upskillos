---
series: sql-fundamentals
level: 2
title: Sorting, Limiting, and Distinct
lang: sql
---

# Sorting, Limiting, and Distinct

A SELECT without ORDER BY returns rows in an unspecified order. The database picks whatever is most convenient internally — often insertion order, but that is never guaranteed. For user-facing features (sorted lists, leaderboards, newest-first feeds), you must be explicit about order.

For large tables, returning thousands of rows when the user sees twenty is wasteful. LIMIT is not just a convenience — it is a performance tool.

By the end of this lesson you will be able to sort results with ORDER BY, paginate them with LIMIT/OFFSET, and remove duplicates with DISTINCT.

## ORDER BY

```sql
-- Ascending (default)
SELECT name, email FROM users ORDER BY name;

-- Descending
SELECT title, created_at FROM courses ORDER BY created_at DESC;

-- Multiple columns: primary sort, then secondary
SELECT name, role FROM users ORDER BY role ASC, name ASC;
```

```text
-- ORDER BY name:
| name  | email              |
|-------|--------------------|
| Alice | alice@example.com  |
| Bob   | bob@example.com    |
| Carol | carol@example.com  |

-- ORDER BY created_at DESC (newest first):
| title               | created_at  |
|---------------------|-------------|
| JavaScript          | 2026-03-05  |
| CSS Mastery         | 2026-02-10  |
| Python Fundamentals | 2026-01-15  |
```

## LIMIT and OFFSET — pagination

```sql
-- First 10 courses
SELECT id, title FROM courses ORDER BY id LIMIT 10;

-- Second page (rows 11-20)
SELECT id, title FROM courses ORDER BY id LIMIT 10 OFFSET 10;

-- Third page (rows 21-30)
SELECT id, title FROM courses ORDER BY id LIMIT 10 OFFSET 20;
```

```text
-- Page 1 (LIMIT 10 OFFSET 0):
| id | title               |
|----|---------------------|
| 1  | Python Fundamentals |
| 2  | CSS Mastery         |
| 3  | JavaScript          |
...

-- Always combine LIMIT with ORDER BY. Without ORDER BY, the database returns
-- rows in no guaranteed order — LIMIT returns arbitrary rows, not stable pages.
```

**CS lens:** `LIMIT/OFFSET` pagination is simple but scales poorly. For page 1000 with OFFSET 10000, the database must scan and skip 10000 rows. At scale, use **keyset pagination** (cursor-based): instead of `OFFSET`, add `WHERE id > last_seen_id` — the database uses an index to jump directly to the next page's first row. This is why Twitter's API returns a `next_cursor` token rather than a page number.

```check
A page shows 10 results. Which clause gives page 3?
- [ ] `LIMIT 10 OFFSET 3` :: That skips only 3 rows.
- [x] `LIMIT 10 OFFSET 20` :: Pages 1 and 2 hold the first 20 rows, so skip those.
- [ ] `LIMIT 30` :: That returns pages 1 to 3 together.
```

## DISTINCT — removing duplicates

```sql
-- All unique roles in the users table
SELECT DISTINCT role FROM users;

-- All unique author_id values in courses
SELECT DISTINCT author_id FROM courses;

-- DISTINCT on multiple columns — unique combinations
SELECT DISTINCT role, name FROM users;
```

```text
-- SELECT DISTINCT role FROM users:
| role    |
|---------|
| admin   |
| student |
-- (Even if there are 1000 students, only 'student' appears once)
```

**SE lens:** `DISTINCT` is a set operation — it eliminates duplicate rows. It's useful for finding unique values in a column but can be expensive on large tables because the database must sort or hash the results to find duplicates. If you're using `DISTINCT` frequently, it often signals that your JOINs are creating duplicate rows — a schema or query design issue.

**Common mistakes:**
- `ORDER BY` without `LIMIT` on large tables — returns millions of rows sorted, which is slow and transmits far more data than needed.
- `SELECT DISTINCT *` — almost never what you want. If all columns are selected, DISTINCT only removes rows that are identical in every column, which usually means they're complete duplicates.

**Debug tip:** Add `LIMIT 1` to any unfamiliar query before running it — see what shape the result has before fetching all rows. Remove the limit once you're confident.

**Next:** Aggregates — COUNT, SUM, AVG, MIN, MAX, and GROUP BY for summarizing data.

## Challenge: order_limit

Select `title` from `courses`, ordered alphabetically by title ascending, limited to 5 results. Do not add `OFFSET`.

```challenge sql
-- Your query:
```

Your query is run on a `courses` table of eight courses, then on a second table you can't see, and its rows are compared with the answer's.

```hint
Three clauses, in this order: `SELECT … FROM …`, then `ORDER BY …`, then `LIMIT …`.
---
`ORDER BY title` sorts A to Z on its own; `ASC` is the default, so writing it is optional.
---
`SELECT title FROM courses ORDER BY title LIMIT 5;`
```

```test rows
CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL, author_id INTEGER);
INSERT INTO courses (title, author_id) VALUES
  ('Python Fundamentals', 1), ('CSS Mastery', 1), ('JavaScript', 2), ('SQL Basics', 2),
  ('Go in Practice', 3), ('Algorithms', 1), ('Rust for Beginners', 3), ('Docker', 2);
---
CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL, author_id INTEGER);
INSERT INTO courses (title, author_id) VALUES
  ('Zig', 1), ('Elixir', 2), ('C', 1), ('Haskell', 3), ('Bash', 2), ('Kotlin', 1), ('Ada', 3);
```

```solution
SELECT title FROM courses ORDER BY title LIMIT 5;
```

## Challenge: page_two

The catalogue shows three courses per page, the cheapest first. Return page **2**: the `title` and `price` of the 4th to 6th cheapest courses. When two cost the same, the title decides, A to Z.

Your query runs on the lesson's table, then on a second table you can't see, and what it returns is compared with the answer's: the same columns, the same rows, in the same order when the task asks for one.

```hint
Sort first, then skip and take: `ORDER BY …`, then `LIMIT 3 OFFSET 3`.
---
Two sort keys: `ORDER BY price, title`.
---
`SELECT title, price FROM courses ORDER BY price, title LIMIT 3 OFFSET 3;`
```

```challenge sql
-- Your query:
```

```test rows
CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL, author_id INTEGER, price REAL);
INSERT INTO courses (title, author_id, price) VALUES
  ('Python Fundamentals', 1, 0), ('CSS Mastery', 1, 25), ('JavaScript', 2, 19), ('SQL Basics', 2, 0),
  ('Go in Practice', 3, 35), ('Algorithms', 1, 45), ('Rust for Beginners', 3, 15), ('Docker', 2, 29);
---
CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL, author_id INTEGER, price REAL);
INSERT INTO courses (title, author_id, price) VALUES
  ('Zig', 3, 12), ('Elixir', 2, 40), ('C', 1, 8), ('Haskell', 3, 50), ('Bash', 2, 5), ('Kotlin', 1, 31), ('Ada', 4, 20);
```

```solution
SELECT title, price FROM courses ORDER BY price, title LIMIT 3 OFFSET 3;
```
