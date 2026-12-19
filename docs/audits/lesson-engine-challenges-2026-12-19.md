# Lesson Engine challenges: does each one actually work? (2026-12-19)

Lesson Engine is the app's most hands-on part: 49 courses, and nearly every level ends with a challenge the learner writes code for, graded by hidden tests. The owner's direction (2026-12-19) is to make Lesson Engine work well in every language and tighten its courses, instead of building paths over the older, passive course lessons.

This audit asks the first question about each challenge: **does its starting code fail its tests?** Starting code that passes means the tests check nothing. A test that cannot run means the challenge cannot be passed at all. The structure test (`src/labs/lesson-engine/content/lessonCorpus.test.ts`, 6,623 checks, all passing) cannot see either problem: it checks that the files are well formed, never that a challenge works.

The second question, **does a correct answer pass?**, needs a stored answer for each challenge. Only WPF Mastery has them (`src/engines/lesson-engine/__fixtures__/wpf-mastery-solutions.json`). Writing them is part of tightening each course.

## How to run it

```bash
npx vite-node scripts/audit-lesson-engine-challenges.ts                  # every course
npx vite-node scripts/audit-lesson-engine-challenges.ts python-fundamentals --out audit.json
```

It uses the engine's own parser, test harness and grader, and runs code the way the desktop app does: JavaScript in the same sandbox as the page, Python, C++, C# and Java through the desktop app's runtime modules on this computer. It never calls the online compilers.

| Verdict | Meaning |
|---|---|
| `starter-fails` | Correct: the starting code fails every check. |
| `starter-partly-passes` | Usually fine: a placeholder return value happens to satisfy one check (for example, a starter returning `0` when one test expects `0`). Worth a look when the course is tightened. |
| `no-assertions-ran` | Either the starting code does not compile or crashes in the test's setup (fine for the learner, but the tests can't be confirmed this way), or the test itself is broken (the challenge can never pass). Read the note. |
| `STARTER-PASSES` | Broken: the tests check nothing. |
| `no-local-runner` | This computer has no runner for the language; not audited. |
| `skipped` | CSS, React, Vue and project (WPF) challenges: they need a browser page, or have their own desktop test. |

## Results (509 challenges)

| | Count |
|---|---|
| Starting code fails, as it should | 175 |
| Partly passes (one placeholder value satisfies a check) | 47 |
| No assertion ran | 67 |
| Starting code passed everything | 1 |
| No local runner (Java, Kotlin) | 58 |
| Skipped (CSS 81, WPF 81) | 162 |

Python Fundamentals (37) and DSA in Python (22) are clean: every starting code fails, every test runs.

## Fixed in this audit

Each was checked both ways afterwards: the starting code fails, and a correct answer passes every check.

- **cs-foundations level 1** (binary and bitwise conversions): the starting code *was* the answer, so every check passed before the learner typed anything. The values are now `null` placeholders.
- **async-programming level 1** and **web-security level 1**: an `assert` sat inside a one-line `try { … } catch (e) { …; assert … }`. The harness turns only lines that *start* with `assert` into checks, so this one stayed as raw text, which is not valid JavaScript: the whole test failed to parse, and **no answer could ever pass**. The `catch` now saves the message and a separate `assert` line checks it.
- **software-construction level 8** (identify the coupling): the code to analyse was live code that imports `stripe` and two files that don't exist, so the challenge crashed before any check ran and **could never pass**. It is now a comment the learner reads; the answers they fill in run as before.

## Tightening a course

A course is tightened when `src/engines/lesson-engine/courseChallenges.desktop.test.ts` covers it. It joins by having `src/engines/lesson-engine/__fixtures__/<course id>-solutions.json`: a correct answer for each challenge, written with only what the lesson has taught. The test then proves, on this computer's toolchains and through the page's own executor and grader, that every example prints the output its lesson shows (a shown line written wholly in parentheses, such as "(a memory address)", describes a line that changes from run to run), that every starting code fails, and that every stored answer passes. Then the lessons are read against the writing standard: nothing used before it is taught, facts correct, cross-references pointing at the right level.

| Course | Answers stored and proven | Read through | Notes |
|---|---|---|---|
| C++ Fundamentals | 8 of 8 (2026-12-19) | yes | See below |
| C# Fundamentals | 26 of 26 (2026-12-19) | searched, not read through | See below |

### C++ Fundamentals (2026-12-19)

Fixed: starting code for levels 2, 3, 5 and 7 now compiles with a placeholder return (before, a function with no `return` only drew a warning and then crashed when run); level 6's empty `Counter` class is left as it was, because writing the class is the exercise. Text: level 3 taught "the name of an array is a pointer" (it converts, or decays, to one; the heading is now "Arrays Decay to Pointers"); level 2 said C++ has "no dynamic dispatch over types"; level 4 used `string` three levels before it is taught; level 1 called `\t` an escape sequence "from Level 0", which never taught one; three cross-references named the wrong level. Four lessons told the learner to "Enable Debug", a switch that only works for Python and JavaScript: C++ examples now have **Trace in CodeLens** on the desktop app, and the lessons point to it (level 0 also claimed the debugger shows a `bool` as `1`; it shows `true`, and `cout` prints `1`).

Still to do: the course is correct but thin and fairly passive. Each example's output is printed straight beneath it, so there is no moment to predict; there is one challenge per level, at the end; and it stops at `std::vector`, before multiple files and headers, `new`/`delete`, RAII, smart pointers and exceptions.

### C# Fundamentals (2026-12-19)

Fixed: the 20 challenges whose starting code didn't compile (a method with no `return`) now throw `NotImplementedException` after the `// TODO`; the six where writing a class is the exercise (levels 7, 11, 12, 20, 21, 25) keep an empty starting class. All 26 answers are stored and pass; every starting code fails. Examples: level 12 printed `×` in a string, which the Windows console turns into `x`, so the lesson now uses `x`. The course test's example pattern also ran from an example with no output block into the next one; it now stops at the first closing fence. Text, found by searching rather than reading every lesson: references to a "Level 6a of the WPF curriculum" (level 18), a "Level 1b struct lab" (level 5) and an `Account` example level 7 doesn't have (level 10); level 25 called custom exceptions "inheritance-free" and claimed every level was "verified by real, live-run C# code".

Still to do: a full read against the writing standard. Known weak spots: levels 5 and 6 grade a lookup of keywords (`DescribeType("struct")`, `CanAccess("protected", ...)`) rather than the behaviour the level shows; level 12's `Describe` returns `"(3.14, True)"`, which depends on the machine's culture for the decimal point. Like C++, outputs are printed straight under each example, as `text` blocks, not hidden for prediction. Rewrite prompts for web Claude are in the owner's drafts folder (`lesson-drafts/csharp-fundamentals`, outside the repository).

## Open findings

In rough order of how much they affect a learner.

1. ~~**C# starting code doesn't compile.**~~ Fixed for C++ and C# (above): starting code compiles and fails each check, and the correct answers are stored and proven.
2. **Java and Kotlin run only on online compilers.** The desktop app already has a Java runtime (`desktop/app/runtimes/java.cjs`), but it only looks for a JDK the app installed itself, not the learner's own (this computer has JDK 23 on its PATH), and Lesson Engine never routes Java to the desktop at all (`src/utils/desktopCodeRunner.js` lists only Python, C++ and C#). Kotlin has no local runner. Those online services are slow and have already disappeared once (Scala, and Kotlin's first service). Fix: use the learner's JDK, route Java through the desktop, add Kotlin the same way.
3. **The Rust, Go, React and Vue courses contain no code in their own language.** Every challenge is JavaScript that simulates the idea (the Rust course has the learner build a borrow-checker object in JavaScript). Either rewrite them in their languages (Rust and Go can run on the desktop like C++; React and Vue through the JSX runner) or rename them for what they are: the ideas behind each language, practised in JavaScript.
4. **SQL challenges check the query's text, not its result.** Already flagged on 2026-10-03 and still open: `runSqlTests` binds the query string and the tests look for substrings, so a query that looks right but returns the wrong rows passes. The app already has SQLite (`src/utils/sqlite.js`): run the query against a small fixed database and compare rows.
5. **Many concept courses grade keywords in written answers** (git, devops, architecture, professional engineering, the coupling challenge above): fill in strings, and the test looks for words like `"global"` or `"database"`. That rewards guessing the keyword rather than doing the thing. Where a course teaches a tool, the challenge should use the tool (the Git and command-line lessons elsewhere in the app already have a tested shell and Git engine).
6. **The inline debugger covers only Python and JavaScript**, but Backend Fundamentals (4 lessons) also tells learners to "Enable Debug". C++ now opens in CodeLens instead; check what those lessons' languages need.
7. **Python test blocks can't contain indented code.** Already flagged on 2026-10-03: `buildPythonHarness` trims every test line, so a test with a loop or a helper function breaks. No current lesson needs one; it limits what new challenges can test.
8. **Browser-only challenges are not covered by this audit.** CSS (81) and the DOM ones in HTML & DOM (10) and Browser APIs (1) need a real page. Extending the audit means running them in a headless browser, the way the browser probes in `docs/cleanup/README.md` do.

## Verification

- `npx vite-node scripts/audit-lesson-engine-challenges.ts` over all courses: the results above.
- After the fixes, the same command on `cs-foundations async-programming web-security software-construction`: 33 challenges; none of the four fixed ones flagged; the remaining two `no-assertions-ran` are starting code that returns nothing (it fails, as it should).
- Each fixed challenge, starting code and a written correct answer through the engine's grader: starting code 0 of 4, 0 of 5, 0 of 5 and 0 of 5 checks passed; the answers 4 of 4, 5 of 5, 5 of 5 and 5 of 5.
- `npx vitest run src/labs/lesson-engine/content/lessonCorpus.test.ts`: 6,623 passed.
