# Software engineering apprenticeship: design

Status: **proposal, 2026-12-05.** Nothing here is built. Section 9 lists the decisions the owner has to make before any lesson is written.

## 1. What this course is

A course that takes someone who taught themselves to code and makes them a software engineer, by having them work as one. The learner is hired as a trainee at a small software company, gets a mentor and a team, and is promoted, stage by stage, until they are doing an architect's work.

The workplace is the setting, not the curriculum. Every assignment follows one sequence:

**Learn → study a worked example → practise with guidance → contribute independently → receive review → show understanding.**

The company, teammates, tickets and promotions give each lesson a reason and a place to apply it. "Complete tickets in a pretend company" without that sequence would not teach; it would only test.

### How it differs from the other two courses

| Course | Organised around | Teaches |
|---|---|---|
| `swe` (Project Studio, [software-engineering-curriculum.md](software-engineering-curriculum.md)) | Computer science concepts, stage by stage, across ten projects | How things work: representation, state, tests, algorithms, systems |
| SIMPLE7 (outside this repository) | Building one product, a CNC simulator | The practices that product needs, when it needs them |
| **This course** | The responsibilities of a working engineer, junior to architect | How engineering work is done: tickets, code reading, Git with a team, review, testing, design, incidents, architecture decisions |

It assumes the learner can already write small programs. It does not teach a language's syntax; where a tool or idiom is new, it is taught at the point of use, as the `swe` course does.

## 2. The learning sequence, step by step

One assignment, whatever its stage, has these parts. Each maps onto Project Studio steps (`##` headings) and fences that exist today, or onto the platform additions in section 7.

| Part | What happens | Evidence |
|---|---|---|
| 1. The concept | The idea, taught with a concrete problem first: why it exists, when it is overkill | A `predict` the learner answers before the explanation resolves it |
| 2. The system | A diagram of the part of the codebase involved; the learner traces a real path through the code | A question about the trace, with a `verify:` |
| 3. A worked example | The mentor makes a similar change, explaining each decision, in the real codebase | The learner runs it and reads the result |
| 4. The assignment | A ticket: context, acceptance criteria, constraints, and the contract to meet | — |
| 5. The plan | The learner names the affected components and updates the diagram before writing code | A structural check on the diagram file |
| 6. The work | Code and tests, on a branch | `check` fence: tests pass, the boundary holds, Git state is right |
| 7. Review | Authored review comments, each triggered by a specific detected problem, with its hint and explanation | Review rules (section 6) |
| 8. Transfer | A later assignment, in a different situation, where the learner decides whether the same idea fits | A design question with a rubric, and a check on what they built |

The diagram does two jobs: it teaches the design, then it is the working guide for the change. From the developing-engineer stage on, keeping it accurate is part of every assignment that changes the structure.

Patterns appear because a problem makes their value visible, never as a list to memorise.

## 3. The progression

Four stages. Each stage is a run of sprints; a promotion review closes it.

| Stage | Title in the story | What the learner learns to own |
|---|---|---|
| 1 | Trainee, then junior engineer | Understanding a ticket; finding their way in unfamiliar code; Git on a team (branches, small commits, pull requests, rebasing, conflicts); testing behaviour; explaining a change; taking review |
| 2 | Engineer | Delivering a feature end to end; clarifying requirements before coding; choosing an abstraction that fits; refactoring safely under tests; integrating with other services and teams; estimating |
| 3 | Senior engineer | Resolving ambiguity; assessing risk; planning delivery in slices; reviewing designs and others' code; running an incident and writing its postmortem; supporting a junior |
| 4 | Architect | Defining boundaries; comparing alternatives in writing (decision records); planning migrations; reliability, security and cost; tying technical decisions to the business's needs |

### QA rotations

Testing is taught throughout, in rotations that grow with the learner:

1. **Stage 1:** write tests that would catch a reported bug before fixing it; what makes a test evidence and not a ritual.
2. **Stage 2:** a week on the QA rotation: test someone else's feature against its acceptance criteria and file precise bug reports.
3. **Stage 2 to 3:** test-driven development as a design technique, on a feature where it pays.
4. **Stage 3:** a test strategy for a release: which levels, what to automate, what to accept as risk.

Each rotation has its own preparation and outcomes, like any other assignment.

### What finishing it means

Finishing shows the learner has practised these responsibilities and can explain their decisions. It does not make anyone a senior engineer or an architect: that also takes real teams, real consequences and time. The course says so, in its first lesson and its last.

## 4. The simulated company

### Continuity and transfer

One small, understandable company product carries the whole course, so the learner builds real familiarity with a codebase as it grows: that is what a job is like. A few assignments, from stage 2 on, drop the learner into an unfamiliar codebase (another team's service, an inherited project) to test that what they learned transfers.

The course is independent of SIMPLE and of the `swe` course's projects. A learner who has finished it is well prepared for either.

### The team

Scripted characters with fixed roles and voices. They act only through authored scenarios (section 5).

| Character | Role | What they do in the course |
|---|---|---|
| The mentor | Senior engineer assigned to the learner | Teaches, demonstrates, assigns work, gives most reviews early on; steps back as the learner grows |
| The tech lead | Owns the team's technical direction | Sets constraints, reviews designs, asks the hard question in a design review |
| The product owner | Represents customers | Writes tickets, sometimes vague; answers clarifying questions; changes priorities |
| A QA engineer | Owns release quality | Files bugs against the learner's work; leads the QA rotation |
| A peer | Another engineer, about the learner's level | Pushes conflicting changes; asks the learner for review later on |
| A new junior (stage 3 on) | Joins the team | The learner mentors them: reviews their pull requests, explains the codebase |

### The work's rhythm

A sprint: a standup (scripted messages, the learner's own update written against a short rubric), one or two tickets, pull requests and review, sometimes a bug report or an incident, a retro. A stage ends in a promotion review that asks the learner to explain past decisions.

## 5. Repeatability

The course must give the same result every time it is run, however a learner moves through it.

- **Versioned starting states.** Every assignment starts from a named state of the company's repository, a Git tag (`a01-03-start`). Reset means "back to that tag, plus the learner's own branch if they want to keep it".
- **Predictable events.** A teammate's commit, a new bug report, a changed requirement: each is an authored event tied to a step. It is applied once. Applying it checks for its own marker first (a commit with a known message on the shared branch, an issue with a known id), so resuming a lesson never duplicates a message or applies a commit twice.
- **Stable checks.** Checks test behaviour and structure, not one exact implementation. Different valid solutions pass.
- **The learner's work is never overwritten** by an event. An event that would conflict with it (a teammate's change to the same file) is the lesson: the learner resolves the conflict.

## 6. Assessment

Tests are evidence about behaviour. They cannot show that a design is sound, so the course uses several kinds of evidence, each for what it can show:

| Kind | Shows | How |
|---|---|---|
| Behaviour | The feature does what the ticket asks | `check` fence: `tests`, `run` |
| Structure | A boundary holds (the domain code doesn't import the provider's library) | A check that reads the import graph, or a small script the lesson ships |
| Git practice | A branch, small commits, a rebased history, a pull request | The existing `git-*` checks |
| Diagrams | The plan names the right components and connections | The diagram is a text file (Mermaid); a check reads its nodes and edges |
| Decisions | The learner chose for a reason, and knows the alternative's cost | A short written answer against an explicit rubric, compared with a worked answer afterwards |
| Review | Common faults in the learner's change | Review rules: each detects one fault (a check that fails) and, when it fires, the reviewer's authored comment appears with a hint and an explanation |

Where no automatic check can judge (a design document's argument), the course says so, gives the rubric, and shows a model answer to compare against. It never pretends a passing test proved a design.

## 7. The platform

### What exists

Project Studio, in this repository, already has most of the lesson mechanics:

- ordered steps from `##` headings, with prose, file targets and diffs (`parseTrack.js`);
- `predict` fences with `verify:` (`predictions.js`), `hints` ladders (`hints.js`), interactive `figure` fences (`figures.js`);
- `check` fences (`checks.js`): files, contents, commands and their output, tests, and Git state: repository, commits, clean tree, tracked and ignored files, branches, merges, remotes, pushes, commit messages, tags;
- one shared course folder for a series (`sharedProject: true`), as the `swe` course uses;
- Delta, the AI tutor panel (`src/components/tutor/TutorPanel.jsx`).

### What this course needs that doesn't exist

| Need | Sketch |
|---|---|
| Scripted messages | A fence for a teammate's message in a step, shown as a chat or email in the lesson panel, with the character's name and role |
| Events | A fence that applies an authored change when a step opens (a teammate's commit, a new issue), idempotent by its marker |
| A board | The sprint's tickets and their states, read from the course's own files |
| Pull requests and review | A pull request view of the learner's branch against the shared branch; review comments from the review rules, attached to lines |
| Diagram checks | A check kind that reads a Mermaid file's nodes and edges |
| Git in the browser | The desktop app runs real Git. The web version needs a Git in the page; an existing library (isomorphic-git) should be tried before anything is written |

Each is a platform change in its own right, built and tested before lessons depend on it.

### The mentor and Delta

They are different things, with separate jobs:

- **The mentor is course material.** Its teaching, assignments, standups, reviews, hints and remediation are authored, versioned and the same for every learner.
- **Delta is the learner's tutor.** It answers questions, explains, discusses what the learner reads. It can be given the current lesson and the learner's files as context.

Requirements, progression and assessment come only from the authored material. Delta can help a learner understand why a review comment was made; it cannot pass a check or change what the course requires.

## 8. One complete assignment, as a pilot

Before designing the whole company, one assignment is built completely: teaching, diagram, scripted interactions, learner work, checks, review rules and reset. It shows whether the design holds.

### The setting

Stage 2 (engineer). The company's product books appointments for small businesses. When a booking is made, the customer gets a confirmation. Today that is email only, sent by code that calls the email provider's library directly from the booking logic.

### The assignment: a second way to notify

1. **The concept.** Dependencies and the direction they point; an interface as a promise the caller relies on; the Adapter: wrapping someone else's API in the shape your code wants. When a plain function is enough instead, and what an interface costs (one more place to look). Predict: if the email provider changes its library, which files change today?
2. **The system.** A component diagram of booking, notification and the email provider. The learner traces one booking from the request to the email being sent, and answers: which module knows the provider's name?
3. **The worked example.** The mentor, in a scripted message and a commit, pulls the email code behind a `Notifier` interface: the booking logic calls `notifier.send(confirmation)`; an `EmailNotifier` adapts the provider. Every decision is explained: why the interface is shaped by what booking needs, not by what email can do.
4. **The ticket.** From the product owner: "Customers who give a phone number should get a text message instead of an email." Acceptance criteria, a constraint from the tech lead (booking code must not import any provider's library), and the `Notifier` contract.
5. **The plan.** The learner updates the diagram file with the new adapter and its edge, before code. A check reads the diagram.
6. **The work.** On a branch: an `SmsNotifier` against a fake SMS provider the repository supplies, the choice of notifier in one place, tests for both paths. Checks: the tests pass; booking imports no provider; the branch exists with small commits.
7. **Review.** Review rules for the faults learners are likely to make: the choice of notifier made inside the booking logic; the SMS provider's error leaking out as its own type; a test that only checks the mock was called. Each, when it fires, posts the tech lead's or mentor's authored comment with a hint.
8. **The teammate's change.** Mid-assignment, the peer merges a change to the confirmation message's format. The learner's branch now conflicts; they rebase and resolve it. (An event, applied once.)
9. **Transfer, a later assignment.** Payments need a second provider. Same pattern? The learner decides, writes three sentences on why, and either builds it or argues for a simpler shape. The rubric credits a reasoned "a function is enough here" as much as an adapter.

### What the pilot proves

Whether the sequence teaches within one assignment; whether scripted messages and events can be made idempotent; whether review rules give useful feedback; whether diagram checks are worth having. Each answer decides how the rest is built.

## 9. Decisions for the owner

1. **The company's product and its stack.** One language for the main codebase keeps the learner on engineering, not syntax. TypeScript on Node is a strong default (a web product, types, wide use); Python is the alternative. Learners who know neither get the idioms inline, as in `swe`.
2. **The course's name and series key.**
3. **Where it lives**: a Project Studio series like `swe`, using the shared course folder, is the natural home.
4. **The pilot assignment**: section 8's, or another of the owner's choosing.
5. **The order of platform work**: scripted messages and events are needed by the pilot; the board, the pull request view and browser Git can follow it.

## 10. Next steps

1. The owner decides section 9.
2. A competency map: every competency of section 3, each with its observable evidence and the stage it is taught in, as the `swe` curriculum has for its modules.
3. The platform changes the pilot needs, built and tested.
4. The pilot assignment, written and verified end to end, then walked through by someone who hasn't seen it.
