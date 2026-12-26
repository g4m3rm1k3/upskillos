---
title: 10.6 — Estimates, a Plan, and Done
runtime: none
experiments: How good are estimates?
teaches: estimating, sprint goals, sprint planning, definition of done, spikes, toFixed
uses: user stories, acceptance criteria, acceptance tests, destructuring, comparison functions, markdown, git switch, git commit, playground
---

### The story so far

Lessons 10.1 to 10.5 turned Crumb & Co.'s brief into requirements you can build from: questions and answers, a glossary, five user stories in `docs/backlog.md` with acceptance criteria, and those criteria as acceptance tests in `src/acceptance/crumb.test.ts`. S2 passes already; S1 is skipped until `ROUNDUP` exists; the rest are todos.

### What this lesson builds

The last three things a team settles before writing code, and the branch to write it on:

```text
 docs/
 ├── definition-of-done.md    when is a story finished? the same answer for every story
 └── plan.md                  this sprint: its goal, which stories, how long each might take

 git switch -c s1-scaling     the branch for the first story
```

## How good are estimates? {#experiment}

Before you estimate anything, look at how estimates usually turn out. Here are a team's last eight tasks, what they guessed, and what each really took. This step opens `playground/requirements/estimates.mjs`:

```javascript file=playground/requirements/estimates.mjs
// A team's last eight tasks: [name, estimated hours, actual hours].
const tasks = [
  ["lexer", 2, 3], ["parser", 4, 7], ["errors", 1, 1.5], ["graph", 3, 5],
  ["cache", 8, 13], ["grid", 2, 2], ["ranges", 3, 4.5], ["IF", 2, 5],
];

const ratios = tasks.map(([, estimate, actual]) => actual / estimate).sort((a, b) => a - b);
const middle = ratios.length / 2;
const median = (ratios[middle - 1] + ratios[middle]) / 2;
console.log(ratios.map((ratio) => ratio.toFixed(2)).join(" "));
console.log(median.toFixed(2));
```

- **`([, estimate, actual])`** destructures each task, skipping its name: the empty place before the first comma.
- **`actual / estimate`** is how many times longer than guessed the task took: 1 means the estimate was right.
- **The median** is the middle of the sorted ratios (9.3's Your turn): with eight, the average of the 4th and 5th.
- **`toFixed(2)`** writes a number with exactly two decimal places, as text: `1.5625` becomes `"1.56"`.

Before you run it, predict:

```predict
question: The median task took how many times its estimate? (Give a number, like 1 or 2.5.)
answer: 1.56
tolerance: 0.3
explain: About 1.5: the typical task took half as long again as guessed, and only one of the eight was quicker than or equal to its estimate. That's normal, and has been measured for decades: people estimate the work they can see, and forget the tests, the review, the bug found on the way, and the question that had to go back to the client.
verify: node playground/requirements/estimates.mjs
```

Run it: `node playground/requirements/estimates.mjs`.

```text
1.00 1.50 1.50 1.50 1.63 1.67 1.75 2.50
1.56
```

| what the numbers say | what to do about it |
|---|---|
| almost every ratio is over 1 | estimates are optimistic, consistently, not randomly |
| the median is about 1.5 | multiply your own guesses by your own measured ratio |
| one task took 2.5 times as long (IF) | the unfamiliar task is the one that overruns most |

The numbers are a team's, not yours. Your ratio comes from your own records: write down your estimate before each task, and what it took after.

```check
run "node playground/requirements/estimates.mjs" stdout="1.56" label="the median task took 1.56 times its estimate"
```

## Why overruns don't cancel out {#skew}

You'd think that some tasks take longer and others go quicker, so over a whole sprint it evens out. It doesn't. Look at what can happen to a task that you guess at 2 hours:

- When it goes well, it takes 1 hour. It can't take less than 0, so there's little to win.
- When it goes badly, it takes 4 hours, or 8. Upwards there's no limit.

Say that "half as long" and "twice as long" are equally likely. Then your guess of 2 is as fair as it can be: half the tasks are quicker, half are slower. Now add up three of them, in every way it can happen:

```trace javascript Three fair guesses
const outcomes = [1, 4];
let total = 0;
let cases = 0;
let late = 0;
for (const a of outcomes) {
  for (const b of outcomes) {
    for (const c of outcomes) {
      const hours = a + b + c;
      total += hours;
      cases++;
      if (hours > 6) late++;
    }
  }
}
console.log("planned: 6 hours");
console.log("on average:", total / cases);
console.log("late in", late, "of", cases, "cases");
> One of the three could also take 10 hours. Change the inner list, and look at the average.
```

Every single guess was fair, and the sum is still too small: 7.5 hours on average instead of 6. One task that takes 4 needs **two** that take 1 to make up for it. In the best case you're 3 hours early, in the worst 6 hours late. So over a year of such plans you fall behind, and nobody has to have been lazy or careless.

```predict
question: Each task takes 1 or 4 hours, equally likely. How long does one take on average?
answer: 2.5
explain: (1 + 4) ÷ 2. The guess of 2 is the middle one, the median: as often too high as too low. The average is higher, since the bad cases are further away than the good ones (9.3). For sums, it's the average that counts.
verify: node -e "console.log((1 + 4) / 2)"
```

That's the reason for the factor. It isn't a punishment for bad guessing. It turns "the middle case" into "what to expect when you add them up". For the team in the experiment: 25 hours planned, 41 needed, a factor of 1.64.

## Estimating stories {#estimating}

An estimate is for **deciding**: what fits before the Christmas rush, and what to leave out. It's a range, not a promise. Teams estimate in one of two ways:

| | how | good for |
|---|---|---|
| **hours** | "S1 is about 3 hours" | a single developer, a short sprint |
| **story points** | sizes relative to each other, on a coarse scale (1, 2, 3, 5, 8): "S5 is bigger than S1, about twice" | teams, where hours differ by person; the coarse scale admits that 5 or 8 is a guess |

```predict
question: Why does the scale go 1, 2, 3, 5, 8, and not 6, 7, 8?
choice: Because people can't tell a 7 from an 8, but they can tell a 5 from an 8
choice: Because small numbers are easier to add
answer: Because people can't tell a 7 from an 8, but they can tell a 5 from an 8
explain: The larger something is, the larger a difference must be before anybody can see it. So each step multiplies by about 1.6, and you've met that number: it's the growth of the Fibonacci numbers (8.1). Without the 6 and the 7, nobody argues about differences that no one can see.
```

Some stories can't be estimated at all yet. S3, importing the old files, depends on what's in forty files nobody has seen. The honest estimate is "?", and the plan is a **spike**: a short, fixed time spent finding out (open the files, try reading three), after which the story can be estimated.

## Done means done {#done}

"Done" means different things to different people: the code works on my machine; the tests pass; the client has seen it. A **definition of done** is one list, agreed by the team, that every story must meet before anyone calls it done. It stops half-finished work from looking finished. This step creates `docs/definition-of-done.md`:

```markdown file=docs/definition-of-done.md
# Definition of done

A story is done when every one of these is true. Not most of them.

- Its acceptance tests pass, and none of them is skipped.
- Every new function has unit tests, and all the project's tests pass.
- `npx tsc` reports nothing.
- It's merged into `main` and pushed, and its branch is deleted.
- Its heading in `docs/backlog.md` ends with *(done)*.
- It has been shown to the person who asked for it.
```

Each line can be checked, and most of them by a program: the tests, `tsc`, git. The last line can't, and it's the one teams skip most often.

```check
contains docs/definition-of-done.md "acceptance tests pass"
```

## "Nearly done" is a multiplication {#nearly}

"Not most of them", says the first line of the list. Why so strict? Suppose that for a story, each of the six points is met with 90 percent certainty. That sounds good. How sure can you be that all six are?

```trace javascript Six times ninety percent
let chance = 1;
for (let point = 1; point <= 6; point++) {
  chance = chance * 0.9;
  console.log("points 1 to", point + ":", Math.round(chance * 100) + "%");
}
> What must each point be, so that all six together are at 90%? Try 0.95, 0.98, 0.99.
```

Out of 100 such stories, 90 meet the first point. Of those 90, nine in ten meet the second: 81. And so on, down to 53. Barely more than half. "Done, as good as" is a coin toss.

**Break it.** Take the first point out of your own list, "none of them is skipped", and think of S1: written, merged, pushed, shown to Priya, and its test is still skipped. Every remaining point is met. Next month somebody changes the rounding, and nothing turns red. A point belongs on the list if leaving it out would hurt somebody later. If it wouldn't, take it off: a long list that nobody reads is worse than a short one.

```predict
question: 100 stories, and each of two points is met in 9 of 10. In how many are both met?
answer: 81
explain: 90 meet the first, and nine tenths of those 90 meet the second. That's how it is when the two have nothing to do with each other. In real life they often do: whoever forgets the tests forgets the backlog as well.
verify: node -e "console.log(Math.round(100 * 0.9 * 0.9))"
```

## Your turn: the plan, and the first branch

Write `docs/plan.md`, the plan for this sprint:

- a **goal** in one sentence: what the client will be able to do at the end of it (a goal, not a list of tasks);
- a table of the stories, each with your estimate, the estimate multiplied by a ratio, and whether it's in this sprint, with a reason when it isn't;
- a line saying a story is finished when it meets `docs/definition-of-done.md`.

The answers said recipes matter most, so S1 must be in. Commit, then create the branch for S1, `s1-scaling`:

```powershell
git add docs playground
git commit -m "A plan and a definition of done"
git switch -c s1-scaling
```

```hints
nudge: Start from the client's priorities in `answers.md`. What's the smallest thing Priya could use on Monday morning?
concept: The goal names an outcome for a person: "Priya can scale a recipe…". For each story, guess hours, multiply by the ratio from the experiment, and decide. S2 is nearly free (10.4 showed `IF` already does it); S3 needs a spike before anyone can estimate it; S4 the client said not to let hold anything up.
shape: `# Sprint 1 plan…`, a `**Goal:**` line, a table with columns story, estimate, × ratio, this sprint?, then the definition-of-done line.
answer: ~~~markdown
# Sprint 1 plan: Crumb & Co., release 1

**Goal:** Priya can scale a recipe to the batch she needs, eggs included.

| story | estimate (hours) | × 1.6 | this sprint? |
|---|---|---|---|
| S1: Scale a recipe | 3 | 5 | yes |
| S2: Reorder warnings | 1 | 2 | yes: a sheet set up with `IF`, no new code |
| S3: Import the old stock files | ? | ? | no: first, a day looking at the real files |
| S4: Brand colours | 2 | 3 | no: "don't let them hold anything up" |
| S5: Counts on a phone | 5 | 8 | no |

A story is finished when it meets `docs/definition-of-done.md`.
~~~
```

```check
run "node -e \"const t = require('fs').readFileSync('docs/plan.md', 'utf8'); const missing = ['goal', 's1', 'definition-of-done'].filter((w) => !t.toLowerCase().includes(w)); console.log(missing.length === 0 ? '[a plan]' : '[missing: ' + missing.join(', ') + ']')\"" stdout="[a plan]" label="the plan has a goal, includes S1, and points to the definition of done" -- A **Goal:** line, S1 in the table, and a line naming docs/definition-of-done.md.
git-branch s1-scaling -- After committing, run git switch -c s1-scaling.
git-clean -- Commit it: git add docs playground, then git commit.
```
