# BRD and PRD: a learner’s guide

## How to use this guide

A BRD says why the business needs a change and what it must achieve. A PRD says what the product will do for its users to get there. Write the BRD first when money or approval is at stake. A small team improving an existing product can often start with the PRD.

| Question | BRD (business requirements document) | PRD (product requirements document) |
| --- | --- | --- |
| Answers | Why do this, and is it worth it? | What are we building, for whom, and how will we know it works? |
| Readers | Sponsor, owners, funders, department leads | Product, design, engineering, testing |
| Usual author | Business analyst or project lead | Product manager or product owner |
| Written in | Business language, no solution design | User language: stories, behavior, quality targets |
| Success means | A business outcome, such as fewer overdue books | Users can do the task, measurably |
| Changes | Rarely, through formal approval | Often, as the team learns |

Companies use these names loosely. Agree with your readers on what each document must contain before you write it.

Every part is taught the same way: **What it is**, **Why it matters**, **How to write it**, **Example**, **Your turn** and **Watch out**.

The point of both documents is to have something to build to, whether the builder is a developer or a coding agent. The studio writes the BRD, the PRD, and a build brief from what you fill in.

### Industry standards worth knowing

No single official template exists for a BRD or a PRD as this guide uses the terms. These references give you the vocabulary and quality bar that reviewers recognize.

| Reference | What it gives you | Use it in |
| --- | --- | --- |
| [BABOK Guide (IIBA)](https://www.iiba.org/knowledgehub/the-business-analysis-standard/4-implementing-business-analysis/4-4-understanding-requirements-and-designs/) | Four requirement types: business, stakeholder, solution (functional and non-functional), transition | BRD structure, traceability |
| [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html) | Requirements engineering, including business (BRS), stakeholder, system and software specifications | Wording and quality of requirements |
| [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html) | Nine product quality characteristics | PRD non-functional requirements |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Testable accessibility criteria | Any product with a screen |
| [MoSCoW (Agile Business Consortium)](https://www.agilebusiness.org/?p=1907) | Must, Should, Could, Won’t have this time | Priorities |
| INVEST (Bill Wake) and Given/When/Then | Tests for a good user story and its acceptance criteria | PRD stories |

The 2018 edition of 29148 is still current, but a [new edition is in draft](https://wiestigo.com/en/publications/iso-29148-revision/). Check which edition your organization expects. The ISO texts are paid documents.

## The running example

> **Pinecrest Community Library.** A small public library with two branches wants to replace paper cards and one shared spreadsheet. Librarians check books out to members and track due dates. Late returns earn fines. The director wants reports on the most borrowed books. Members want to see their own loans online. A member may hold at most 5 books, the loan period is 21 days, and each copy belongs to one branch.

The scenario is the same as in the database guide. All baselines, costs and targets are invented for teaching. Open **Example** to see every section filled in.

### 0.1 Header and document control

**What it is.** The facts that identify the document and say who approves it. Both BRDs and PRDs start this way.

**Why it matters.** Without a status and an approver, readers can’t tell a draft from a decision.

**How to write it.** One line per field. Name one person as owner and one as final approver.

**Example:** Title *Pinecrest lending system*, v0.2 draft, owner *Project lead*, approver *Library director*, related documents *PRD, database design*, change log *v0.2: added transition requirements*.

**Your turn.** Who owns this document? Who can approve it? What changed since the last version?

**Watch out.** A list of six approvers usually means nobody decides.

### 0.2 Stakeholders

**What it is.** Everyone who affects the project or is affected by it.

**Why it matters.** Requirements come from people. A missed stakeholder is a missed requirement.

**How to write it.**

1. Walk the process and ask who creates, reads, approves, pays for and maintains.
2. Record each one’s goal, power and interest.
3. Assign one role per key decision: Responsible, Accountable, Consulted or Informed (RACI).

**Example:**

| Stakeholder | Goal | Power | Interest | Scope sign-off |
| --- | --- | --- | --- | --- |
| Library director | Stay in budget, decide purchases | High | High | Accountable |
| Librarians | Fast checkout and returns | Medium | High | Consulted |
| Project lead | Deliver on time | Medium | High | Responsible |
| Members | Know what is due | Low | High | Informed |
| City council | See yearly usage | High | Low | Informed |

**Your turn.** Who touches this today? Whose goals conflict, and who settles it?

**Watch out.** Don’t list only the people who type data in. Readers and funders count too.

### 0.3 Glossary

**What it is.** The words this project uses, and what each one means here.

**Why it matters.** When the director says “item” and the librarian says “copy”, a requirement can mean two things.

**How to write it.** One term per row. Say what it means in this project, and the other names people use for it.

**Example.** *Copy:* one physical item on a shelf; a title can have many copies. Also called *item*.

**Your turn.** Which word do two stakeholders use differently?

**Watch out.** Defining words nobody is confused by.

## Part 1: the BRD

A BRD makes the case for change, then states what the business needs, without designing the solution. Fill it in this order, but write the summary last.

### B1. Executive summary

**What it is.** The whole case in one short paragraph: problem, proposal, cost, benefit, decision needed.

**Why it matters.** Some approvers read nothing else.

**How to write it.** One sentence for each of the five items. Put the decision you want first or last, never buried.

**Example.** *We ask the director to approve building a shared lending system for both branches. Today, paper cards and a spreadsheet cause late returns and two days of work per quarterly report. The system costs about $15,600 over three years. It should save about $33,000 in staff time and halve overdue loans. We need a decision by January 29, 2027.*

**Your turn.** If the approver read only this, could they say yes or no?

**Watch out.** A summary that describes the document instead of the case.

### B2. Problem and current state

**What it is.** What happens today, what it costs, and who feels it.

**Why it matters.** A weak problem statement lets any solution look right.

**How to write it.**

1. Describe today’s process in a few steps.
2. Measure the pain. If you have no number, say how you will get one.
3. Name the cause, not a missing feature.

**Example.** Loans are written on cards, then copied into a spreadsheet. The branches can’t see each other’s copies. About 14% of loans are overdue. A checkout takes 3 minutes. The quarterly report takes 2 days.

**Your turn.** What goes wrong, how often, and what does it cost?

**Watch out.** “We don’t have an app” is a solution in disguise.

### B3. Business objectives and success measures

**What it is.** The measurable outcomes the business wants.

**Why it matters.** Every requirement must trace to one. Anything that doesn’t is extra.

**How to write it.** Make each objective SMART: specific, measurable, achievable, relevant, time-bound. Give a baseline, a target, a date and a source.

| ID | Objective | Baseline | Target | By when | Measured from |
| --- | --- | --- | --- | --- | --- |
| BO-1 | Reduce overdue loans | 14% | 7% | 12 months after launch | Loan records |
| BO-2 | Speed up checkout | 3 min | Under 1 min | 3 months after launch | Timed sample |
| BO-3 | Speed up the quarterly report | 2 days | Under 15 min | First full quarter | Director’s log |

**Your turn.** What number moves if this works?

**Watch out.** “Launch the system” is an activity, not an objective.

### B4. Scope

**What it is.** What this effort includes and excludes.

**Why it matters.** The out-of-scope list is your main defense against scope creep.

**How to write it.** List both sides. Give a reason for each exclusion.

| In scope | Out of scope, and why |
| --- | --- |
| Members, catalog, copies, loans, returns, fines | Online fine payment: needs a payment provider and policy |
| Both branches | Event booking: separate process |
| Member view of own loans | Public website redesign: separate budget |
| Usage reports | Payroll: handled by the city |

**Your turn.** What will someone assume is included that isn’t?

**Watch out.** A blank out-of-scope column.

### B5. Business and stakeholder requirements

**What it is.** Business requirements state what the organization needs. Stakeholder requirements state what particular people need so that happens.

**Why it matters.** This is the bridge from objectives to the PRD.

**How to write it.**

1. Use “The business needs to…” or “\[Role\] needs to…”.
2. Put one need in each row.
3. Add a priority and the objective it serves.
4. Leave out screens, technology and database design.

| ID | Requirement | Priority | Serves |
| --- | --- | --- | --- |
| BR-01 | The business needs one current record of every copy and loan across both branches | Must | BO-1, BO-3 |
| BR-02 | The business needs members to know when items are due | Must | BO-1 |
| SR-01 | Librarians need to lend and return a copy without retyping member details | Must | BO-2 |
| SR-02 | The director needs usage figures by quarter | Should | BO-3 |
| SR-03 | Members need to see their own loans from home | Should | BO-1 |

**Your turn.** For each row, which objective suffers if you delete it?

**Watch out.** “Add a dropdown” is design. State the need behind it.

### B6. Business rules and processes

**What it is.** Policies that stay true whatever software you use, and the future process that follows them.

**Why it matters.** Unwritten rules become defects.

**How to write it.** Listen for *always, never, only, at most, each*. Number each rule and name who can change it.

| ID | Rule | Owner |
| --- | --- | --- |
| RULE-01 | A member holds at most 5 items at once | Director |
| RULE-02 | The loan period is 21 days | Director |
| RULE-03 | Each copy belongs to exactly one branch | Branch managers |

**Future process, borrow a book:** identify the member → scan the copy → check the limit and fines → record the loan → give the due date.

**Your turn.** What happens when a rule is broken? Who may override it?

**Watch out.** The database guide (Schema Studio) uses BR for business rules. Here BR means business requirement, so rules get RULE. The studio converts between the two when it opens or saves a Schema Studio file.

### B7. Transition requirements

**What it is.** Temporary needs for getting from today to the new way, such as data conversion and training.

**Why it matters.** Good software still fails if old data and staff habits are left behind.

**How to write it.** Cover data, training, parallel running, cutover and fallback.

| ID | Requirement | Done when |
| --- | --- | --- |
| TR-01 | Move members and open loans from the spreadsheet and cards | Counts match and 50 sampled records are correct |
| TR-02 | Train all librarians | Each completes a checkout and return unaided |
| TR-03 | Keep cards as fallback for two weeks | Director signs off the switch |

**Your turn.** What must happen once, only because you are changing?

**Watch out.** Budgeting the build and forgetting data cleanup.

### B8. Assumptions, constraints, dependencies and risks

**What it is.** Assumptions are believed but unproven. Constraints are fixed limits. Dependencies are things you wait on. Risks might go wrong.

**Why it matters.** These explain why a sound plan can still miss.

**How to write it.** Give each an owner. Rate risks by likelihood and impact, and write the response.

| Type | Statement | Owner | Response |
| --- | --- | --- | --- |
| Assumption | Both branches have reliable internet | Project lead | Test before design |
| Constraint | Budget is capped at $16,000 over three years | Director | Cut Could items first |
| Dependency | Barcode labels are on every copy before launch | Branch managers | Start labeling early |
| Risk (medium, high) | Only one volunteer can maintain the system | Director | Document it and train a second person |

**Your turn.** Which assumption would sink the project if false?

**Watch out.** A risk with no owner is only a worry.

### B9. Options and cost-benefit

**What it is.** The choices considered, including doing nothing, with cost and benefit for each.

**Why it matters.** Approvers fund a choice, not a single idea.

**How to write it.** Compare over the same period. Show how you got each number.

| Option (3 years) | Cost | Staff time saved | Net | Note |
| --- | --- | --- | --- | --- |
| Do nothing | $0 | $0 | $0 | Problems remain |
| Buy a library package ($5,000 setup, $5,000 a year) | $20,000 | $33,000 | $13,000 | Over budget |
| **Build a small system** ($12,000 setup, $1,200 a year) | $15,600 | $33,000 | $17,400 | Maintenance risk |

The saving assumes 10 hours a week × $22 an hour × 50 weeks, or $11,000 a year.

**Your turn.** What would make you choose a different option?

**Watch out.** Leaving out ongoing costs such as hosting, support and staff time.

## Part 2: the PRD

A PRD turns business needs into behavior a team can build and test. Link to the BRD instead of copying it. [Atlassian’s PRD guidance](https://www.atlassian.com/agile/product-management/requirements) favors a lean page built on goals, assumptions, user stories, design, open questions and what you won’t do.

### P1. Overview and problem

**What it is.** A few sentences on the product, the user problem and why now.

**Why it matters.** Engineers make better choices when they know the point.

**How to write it.** Say who has the problem, what it is, and which business objectives it serves.

**Example.** *A web app for Pinecrest staff to lend and return items at both branches, and for members to check their own loans. Cards and a spreadsheet make desk work slow and due dates easy to forget. Serves BO-1 to BO-3.*

**Your turn.** Explain it to a new developer in three sentences.

**Watch out.** Opening with a feature list.

### P2. Users and personas

**What it is.** Short profiles of the people who use the product, built around what they are trying to do.

**Why it matters.** “The user” hides conflicting needs.

**How to write it.** Base each on interviews or observation. Mark guesses as guesses. Name one primary user.

| Persona | Context | Job to be done | Pain today |
| --- | --- | --- | --- |
| Maya, librarian (primary) | Busy desk, shared computer | Serve a queue quickly | Writes the same details twice |
| Luis, member | Phone, visits twice a month | Avoid fines | Loses the date slip |
| Dana, director | Office, quarterly reporting | Decide what to buy | Counts cards by hand |

**Your turn.** Whose need wins when two conflict?

**Watch out.** Personas with hobbies and ages but no task.

### P3. Goals, non-goals and metrics

**What it is.** What the release should change, what it deliberately won’t do, and the numbers that show it.

**Why it matters.** Non-goals end arguments early.

**How to write it.** Pick one main metric, a few supporting ones, and a guardrail that must not get worse.

| Kind | Metric | Target |
| --- | --- | --- |
| Main | Share of loans overdue | 14% to 7% within 12 months |
| Supporting | Median checkout time | Under 1 minute |
| Supporting | Members who view loans online monthly | 30% of active members |
| Guardrail | Checkout errors needing correction | No higher than today |

**Non-goals for release 1:** online payment, holds and reservations, a native mobile app.

**Your turn.** What result would make you admit the release failed?

**Watch out.** Counting features shipped or page views when the goal is behavior.

### P4. User stories and acceptance criteria

**What it is.** A story states a need from the user’s side. Acceptance criteria state how you will know it works.

**Why it matters.** The criteria become your tests.

**How to write it.**

1. Write: *As a \[role\], I want \[action\] so that \[benefit\].*
2. Check it with INVEST: Independent, Negotiable, Valuable, Estimable, Small, Testable.
3. Add criteria as *Given* a starting state, *When* an action, *Then* a result. Put each extra step on its own line: it becomes an *And*.
4. Cover the normal case, the limits and the errors.

**Example, US-02** (serves SR-01, RULE-01, RULE-02):

*As a librarian, I want to lend a copy by scanning it so that the queue keeps moving.*

```gherkin
Scenario: Successful checkout
  Given a member with 4 open loans and no blocking fine
  When the librarian scans an available copy
  Then a loan is recorded with a due date 21 days from today
  And the copy shows as on loan

Scenario: Loan limit reached
  Given a member with 5 open loans
  When the librarian scans an available copy
  Then no loan is recorded
  And the librarian sees that the limit is 5
```

**Your turn.** For your top story, what are the limit and error cases?

**Watch out.** A story too big to finish in one iteration is an epic. Split it.

### P5. Functional requirements and priority

**What it is.** The behaviors the product must have, each numbered and prioritized.

**Why it matters.** Stories show intent. This list shows full coverage, including behavior no story mentions.

**How to write it.**

1. Write *The system shall…* with one behavior per line. For triggered behavior, *When \[event\], the system shall \[response\]* (the EARS pattern) works well.
2. Prioritize with MoSCoW. DSDM advises keeping Musts to [about 60% of effort](https://digitalcommunications.wp.st-andrews.ac.uk/2016/08/05/moscow-prioritisation-is-on-effort/), not 60% of the item count.

| ID | Requirement | Priority | Traces to | Story |
| --- | --- | --- | --- | --- |
| FR-02 | When a copy is scanned for a member, the system shall record a loan due in 21 days | Must | BR-01, RULE-02 | US-02 |
| FR-03 | If a member has 5 open loans, the system shall refuse another | Must | RULE-01 | US-02 |
| FR-07 | The system shall let members renew online | Won’t (this time) | BO-1 | US-06 |

**Your turn.** Which Musts could you drop and still launch? Those are Shoulds.

**Watch out.** *And* inside a requirement usually means two requirements.

### P6. Non-functional requirements

**What it is.** How well the product must work. [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html) gives nine quality characteristics to use as a checklist.

**Why it matters.** Skipped quality needs surface after launch, when they cost most.

**How to write it.** Visit all nine. Give a number and a test, or write “not applicable” and why.

| Characteristic | Pinecrest requirement | How to test |
| --- | --- | --- |
| Performance efficiency | A scan responds within 2 seconds with 50,000 loans | Load test |
| Interaction capability (usability) | A new librarian completes a checkout after 10 minutes; member pages meet WCAG 2.2 AA | Observed trial, accessibility audit |
| Security | Members see only their own loans | Two-account test |
| Safety | Not applicable: no risk of physical harm | Review |

**Your turn.** Which three matter most here, and what are their numbers?

**Watch out.** *Fast*, *secure* and *easy* with no test.

### P7. Experience and flows

**What it is.** Main user flows and links to sketches or prototypes.

**Why it matters.** A flow exposes missing steps that a list hides.

**How to write it.** Draft one flow per main job, including what happens on failure.

**Example, member checks loans:** open site → sign in → see items with due dates → overdue items listed first with any fine. A failed sign-in offers a reset link.

**Your turn.** What does the user see when there is nothing to show, or something fails?

**Watch out.** Polished screens before the flow is agreed.

### P8. Release plan, dependencies and open questions

**What it is.** What ships when, what it waits on, and what is undecided.

**Why it matters.** Written questions get answered. Silent ones get guessed.

**How to write it.** Give each release an exit test. Give each question an owner and a date. When a question is answered, write the answer in: it moves to *Decisions already made* in the build brief.

| Release | Contents | Target date | Ready when |
| --- | --- | --- | --- |
| Pilot, main branch | FR-01 to FR-03, FR-08, FR-09 | April 2027 | One week with no lost loans |
| Release 1, both branches | FR-04 to FR-06 | June 2027 | All Must criteria pass and TR-02 is done |

**Your turn.** What don’t you know yet, and who does?

**Watch out.** Removing a question without recording the answer.

## Part 3: UML models

UML (the Unified Modeling Language, an [OMG standard](https://www.omg.org/spec/UML/)) draws what the words describe. A drawing shows a missing step, a forgotten actor or a state with no way out faster than a list does. Use the diagrams that answer a question someone has; nobody needs all fourteen kinds.

Two are drawn for you from what you have written. Two you write yourself, in [Mermaid](https://mermaid.js.org/) syntax: plain text that GitHub draws, that sits in the PRD as it is, and that a coding agent reads.

Every diagram goes into the documents with the words. The Documents view draws each one in place; Word and HTML carry them as pictures (HTML prints to PDF); the Markdown keeps them as Mermaid text. **All documents (.zip)** saves the BRD, PRD and build brief in all three forms, every diagram as SVG and PNG, and the project file: keep it beside the code, and save it again as the design changes.

### M1. Use case diagram

**What it is.** Who uses the product (actors) and what each one does with it (use cases), inside the product’s boundary.

**Why it matters.** It shows the scope on one page: an actor with no use case is a missed need, and a use case outside the boundary is someone else’s system.

**How to write it.** You don’t: each story in P4 is a use case, and its role is the actor. A role is matched to a stakeholder (0.2) or persona (P2) by name, so “librarian” is the *Librarians* stakeholder. A stakeholder of type *user* with no story still appears, with nothing attached.

**Your turn.** Does every actor who uses the product have a use case? Is anything inside the boundary that the BRD put out of scope?

**Watch out.** A use case named after a screen (“Loan page”) instead of a goal (“Lend a copy”).

### M2. Activity diagram

**What it is.** The steps of a process, start to finish, in order.

**Why it matters.** Steps in a row expose the one nobody wrote down: who checks the limit, and when?

**How to write it.** You don’t: one is drawn for each future process in B6 and each flow in P7. Write a flow’s steps as *a → b → c*; its failure text is drawn as a note.

**Your turn.** Walk each diagram with the person who does the work today. Which step is missing?

**Watch out.** A process with one step is a requirement, not a process.

### M3. Sequence diagram

**What it is.** Who sends what to whom, in time order, for one story.

**Why it matters.** It turns a story into the messages a developer builds: what the screen asks the system, what comes back, and what happens when it fails.

**How to write it.** One diagram per important story. Name the participants as the document does (stakeholders, personas, glossary terms, *System*): one name everywhere.

```text
sequenceDiagram
  actor Librarian
  participant System
  Librarian->>System: scan the copy
  alt member has 5 loans
    System-->>Librarian: the limit is 5
  else
    System-->>Librarian: the due date
  end
```

`->>` is a call, `-->>` a reply, `-)` a message sent without waiting. `alt … else … end` shows the cases of a story’s scenarios; `opt` one that may not happen; `loop` a repeat. `Note over A,B: text` adds a note.

**Your turn.** Draw the story with the most scenarios. Does each scenario have its branch?

**Watch out.** A diagram of every message in the system. Draw one story, and stop when it answers the question.

### M4. State machine

**What it is.** The states one thing can be in, and the events that move it between them.

**Why it matters.** Status fields cause bugs: an order delivered before it was sent, a loan returned twice. The diagram shows every allowed move, so anything else is a bug.

**How to write it.** Pick a thing with a status (a glossary term, which becomes a table in the database). One line per transition.

```text
stateDiagram-v2
  [*] --> Available
  Available --> OnLoan : lent
  OnLoan --> Available : returned
  OnLoan --> Lost : 60 days overdue
  Lost --> [*]
```

`[*] --> A` is where it starts; `A --> [*]` is an end. State names are one word; give a longer one with `state "On loan" as OnLoan`.

**Your turn.** Which moves are not allowed? Each one is a rule, or a CHECK in the database.

**Watch out.** A state no event reaches, and a state with no way out that isn’t an end.

## Part 4: quality, traceability and sign-off

A document is ready when each requirement is clear, testable and traced to an objective.

### Test each requirement

These checks follow the quality criteria that standards such as 29148 describe. The studio runs the ones a program can: it can’t tell whether a requirement is necessary or feasible, so ask those yourself.

| Check | Ask | Weak | Better |
| --- | --- | --- | --- |
| Necessary | What breaks without it? | Show a library logo animation | Delete it |
| Unambiguous | Could two people read it differently? | Search should be fast | Member search returns within 2 seconds |
| Singular | Is it one need? | Lend and report on books | Two rows |
| Verifiable | What test proves it? | Easy to use | A new librarian checks out after 10 minutes of training |
| Feasible | Can we do it within the limits? | Never any downtime | 99% during opening hours |
| Free of design | Does it dictate how? | Use a popup for the limit | Tell the librarian the limit is reached |

### Traceability

Trace each objective down to a test. A gap means missing work. An orphan means extra work.

**How the studio traces.** A requirement in B5 names the objectives it *serves*. A functional requirement in P5 names what it *traces to* (a need, a rule or an objective) and its *story*. A story's scenarios are its tests.

### Review and sign-off

1. Walk stakeholders through the draft, starting with problem and scope.
2. Ask testers to write one test per Must. Where they can’t, rewrite it.
3. Record each decision with a name and date.
4. Baseline the approved version. Later changes state their effect on cost, date and scope.

**Your turn.** Which objective has no test yet? Which requirement has no objective?

**Watch out.** Sign-off collected by email silence.

### Reusing this with an AI agent

The **Build brief** gathers the PRD sections on goals, non-goals, stories, requirements and open questions, plus the business rules, and adds:

```text
Implement all Must requirements (FR IDs). Do not build non-goals.
Turn each Given/When/Then scenario into an automated test.
Enforce every RULE and say where you enforced it.
If something is ambiguous, list the question instead of guessing.
```

## Sources

Checked on December 21, 2026. The IIBA, Atlassian and 29148 status pages were opened. The others were checked from search excerpts, and the WCAG link comes from general knowledge, so open those before relying on a detail. The nine quality characteristic names and the EARS pattern also come from general knowledge.

- [IIBA: Understanding requirements and designs](https://www.iiba.org/knowledgehub/the-business-analysis-standard/4-implementing-business-analysis/4-4-understanding-requirements-and-designs/)
- [Atlassian: How to create a product requirements document](https://www.atlassian.com/agile/product-management/requirements)
- [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html)
- [Status of the 29148 revision (Wiestigo)](https://wiestigo.com/en/publications/iso-29148-revision/)
- [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html)
- [WCAG 2.2 (W3C)](https://www.w3.org/TR/WCAG22/)
- [Agile Business Consortium: MoSCoW](https://www.agilebusiness.org/?p=1907)
- [MoSCoW prioritisation is on effort (University of St Andrews)](https://digitalcommunications.wp.st-andrews.ac.uk/2016/08/05/moscow-prioritisation-is-on-effort/)
- [INVEST and Given/When/Then examples](https://www.masaischool.com/blog/user-stories-and-acceptance-criteria-examples/)
