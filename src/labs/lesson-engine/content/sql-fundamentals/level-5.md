---
series: sql-fundamentals
level: 5
title: Subqueries and CTEs
lang: sql
---

# Subqueries and CTEs

Some questions cannot be answered by querying a single table with a single WHERE clause. "Find users who have more enrollments than the average" requires first computing the average, then filtering. "Show admin-authored courses with over 100 enrollments" requires filtering users by role and filtering courses by enrollment count.

**Subqueries** embed one query inside another. **CTEs** (Common Table Expressions, written with the `WITH` keyword) give intermediate query results names, making complex logic readable and reusable.

By the end of this lesson you will be able to write subqueries in WHERE clauses, compose complex queries with named CTEs, and recognize when to use a recursive CTE for hierarchical data.

## Subqueries in WHERE

A subquery in the `WHERE` clause computes a value or set of values that the outer query filters against.

```sql
-- Find courses by admin users (subquery in WHERE)
SELECT title FROM courses
WHERE author_id IN (
  SELECT id FROM users WHERE role = 'admin'
);

-- Find the most recent course
SELECT title, created_at FROM courses
WHERE created_at = (
  SELECT MAX(created_at) FROM courses
);

-- Find users who have NO courses
SELECT name FROM users
WHERE id NOT IN (
  SELECT author_id FROM courses WHERE author_id IS NOT NULL
);
```

```text
-- Results depend on data, but structure:
-- IN subquery: returns a list, outer query checks membership
-- = subquery: subquery must return exactly one row
-- NOT IN: users whose id doesn't appear in courses.author_id
```

## CTEs — WITH clause

A CTE names a subquery so it can be referenced like a table. CTEs make complex queries readable and allow the result to be referenced multiple times.

```sql
WITH admin_users AS (
  SELECT id, name FROM users WHERE role = 'admin'
),
popular_courses AS (
  SELECT course_id, COUNT(*) AS enrollment_count
  FROM enrollments
  GROUP BY course_id
  HAVING COUNT(*) > 100
)
SELECT
  admin_users.name AS author,
  courses.title,
  popular_courses.enrollment_count
FROM courses
INNER JOIN admin_users ON courses.author_id = admin_users.id
INNER JOIN popular_courses ON courses.id = popular_courses.course_id
ORDER BY popular_courses.enrollment_count DESC;
```

```text
-- Step 1 (admin_users): filter to admin users
| id | name  |
|----|-------|
| 1  | Alice |

-- Step 2 (popular_courses): courses with >100 enrollments
| course_id | enrollment_count |
|-----------|-----------------|
| 1         | 450             |
| 3         | 230             |

-- Final join — admin-authored courses that are popular:
| author | title   | enrollment_count |
|--------|---------|-----------------|
| Alice  | Python  | 450             |
```

**CS lens:** CTEs are **named subexpressions** in the query's scope. They implement the same concept as `let` bindings in functional languages: give a complex expression a name and use that name multiple times. Without CTEs, you'd either repeat the subquery (duplicated, error-prone) or nest it deeper and deeper (unreadable). CTEs are the SQL equivalent of extracting a complex expression into a named variable.

```check
Why name a subquery with `WITH` instead of nesting it?
- [ ] It runs faster :: Usually the database plans both the same way.
- [x] The query reads top to bottom, and the named result can be used more than once :: That is what a CTE is for: readability and reuse.
- [ ] Nested subqueries aren't allowed in WHERE :: They are; level 5 starts with them.
```

## Recursive CTEs

Recursive CTEs can query hierarchical data (trees, graphs) without knowing the depth in advance.

```sql
-- Traverse a category hierarchy (parent_id → id)
WITH RECURSIVE category_tree AS (
  -- Base case: start at root categories
  SELECT id, name, parent_id, 0 AS depth
  FROM categories
  WHERE parent_id IS NULL

  UNION ALL

  -- Recursive case: add children
  SELECT c.id, c.name, c.parent_id, ct.depth + 1
  FROM categories c
  INNER JOIN category_tree ct ON c.parent_id = ct.id
)
SELECT name, depth FROM category_tree ORDER BY depth, name;
```

```text
-- Example output for a course category tree:
| name              | depth |
|-------------------|-------|
| Programming       | 0     |
|   Frontend        | 1     |
|     CSS           | 2     |
|     JavaScript    | 2     |
|   Backend         | 1     |
|     Python        | 2     |
|     SQL           | 2     |
```

**SE lens:** CTEs have replaced correlated subqueries as the standard way to express complex logic in SQL. Every major analytics framework — dbt (data build tool), Google's BigQuery, Snowflake — treats CTEs as the fundamental unit of query composition. A dbt model is essentially a named CTE that other models can reference. Understanding CTEs means understanding how data pipelines and analytics workflows are structured.

**Common mistakes:**
- Using subqueries where JOINs work — a correlated subquery that references the outer query runs once per outer row. A JOIN (or CTE) runs once total. The correlated pattern is O(n²); the JOIN pattern is O(n log n) with indexes.
- Naming CTEs with generic names like `data` or `result` — CTE names are documentation. `admin_users`, `popular_courses`, `monthly_revenue` communicate intent. `data1`, `cte2` do not.

**Debug tip:** Test each CTE in isolation. Run just `SELECT * FROM ...` inside the CTE body (without the WITH wrapper) to verify it returns what you expect. Then wrap it in the CTE and build the outer query.

**Next:** Schema design and indexes — how table structure and indexes affect query performance and data integrity.

## Challenge: cte_query

Write a CTE named `recent_courses` holding the `id` and `title` of courses created on or after `2026-01-01`. Then select the `title` from `recent_courses`, sorted A to Z.

Your query runs on the lesson's table, then on a second table you can't see, and what it returns is compared with the answer's: the same columns, the same rows, in the same order when the task asks for one.

```hint
`WITH recent_courses AS ( SELECT … ) SELECT … FROM recent_courses …`
---
Dates stored as `YYYY-MM-DD` text sort like dates, so `created_at >= '2026-01-01'` works.
---
`WITH recent_courses AS (SELECT id, title FROM courses WHERE created_at >= '2026-01-01') SELECT title FROM recent_courses ORDER BY title;`
```

```challenge sql
WITH recent_courses AS (
  -- select id and title from courses where created_at >= '2026-01-01'
)
-- select title from recent_courses, ordered by title
```

```test rows
CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL, price REAL, created_at TEXT);
INSERT INTO courses (title, price, created_at) VALUES
  ('Python Fundamentals', 0, '2025-03-01'), ('CSS Mastery', 25, '2026-02-10'), ('JavaScript', 19, '2025-11-30'),
  ('SQL Basics', 10, '2026-01-01'), ('Go in Practice', 35, '2026-05-20'), ('Algorithms', 45, '2024-09-09');
---
CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL, price REAL, created_at TEXT);
INSERT INTO courses (title, price, created_at) VALUES
  ('Zig', 12, '2026-07-01'), ('Elixir', 40, '2025-12-31'), ('C', 8, '2026-03-03'), ('Haskell', 50, '2023-01-01'), ('Kotlin', 25, '2026-04-04');
```

```solution
WITH recent_courses AS (
  SELECT id, title FROM courses WHERE created_at >= '2026-01-01'
)
SELECT title FROM recent_courses ORDER BY title;
```

## Challenge: above_average

List the `title` and `price` of the courses that cost **more than the average price**, most expensive first. Don't type the average in: the second table has a different one.

Your query runs on the lesson's table, then on a second table you can't see, and what it returns is compared with the answer's: the same columns, the same rows, in the same order when the task asks for one.

```hint
A subquery can stand where a value goes: `WHERE price > (SELECT …)`.
---
`(SELECT AVG(price) FROM courses)` is worked out from whatever rows the table has.
---
`SELECT title, price FROM courses WHERE price > (SELECT AVG(price) FROM courses) ORDER BY price DESC;`
```

```challenge sql
-- Your query:
```

```test rows
CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL, price REAL, created_at TEXT);
INSERT INTO courses (title, price, created_at) VALUES
  ('Python Fundamentals', 0, '2025-03-01'), ('CSS Mastery', 25, '2026-02-10'), ('JavaScript', 19, '2025-11-30'),
  ('SQL Basics', 10, '2026-01-01'), ('Go in Practice', 35, '2026-05-20'), ('Algorithms', 45, '2024-09-09');
---
CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL, price REAL, created_at TEXT);
INSERT INTO courses (title, price, created_at) VALUES
  ('Zig', 12, '2026-07-01'), ('Elixir', 40, '2025-12-31'), ('C', 8, '2026-03-03'), ('Haskell', 50, '2023-01-01'), ('Kotlin', 25, '2026-04-04');
```

```solution
SELECT title, price FROM courses WHERE price > (SELECT AVG(price) FROM courses) ORDER BY price DESC;
```
