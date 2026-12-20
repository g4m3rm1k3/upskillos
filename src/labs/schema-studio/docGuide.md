# Database requirements and design template: a learner’s guide

## How to use this guide

This guide teaches every part of a database requirements and design document, so you can fill the template in your own words and reuse it on real projects.

Each part is taught the same way:

- **What it is:** the definition in plain words.
- **Why it matters:** what goes wrong when you skip it.
- **How to write it:** the steps.
- **Example:** the same running scenario every time.
- **Your turn:** the questions you answer in your own words.
- **Watch out:** the usual mistakes.

### The big picture

The work moves from words, to a picture, to tables. Each phase answers one question and produces one thing the next phase uses. Part 0 comes first, because stakeholders shape everything after them.

| Part | Question it answers | What you produce |
| --- | --- | --- |
| 0. Header and stakeholders | Who is this for, and who is involved? | Project header, stakeholder register |
| 1. Requirement gathering | What must the database do, and why? | Purpose, user requirements, business processes and rules, end result |
| 2. Conceptual design | Which things and facts does the business care about? | Modeling choice, entities, attributes |
| 3. Design revision | How do those become tables that work? | ERD with keys, relationships, types; normalization proof |
| 4. Design finalization | Is the final design right, and can I defend it? | Final ERD, process summary, proof it meets the requirements |

It is not a straight line. Normalization in Part 3 often sends you back to change Part 2, and that is normal.

### A suggested order

Go top to bottom once, quickly, then loop back as building teaches you things.

1. **Parts 0 and 1, a rough first draft.** Header and first-guess scope, stakeholders, goals, requirements, roles, processes with the things each step touches (1.3), rules, and the questions the database must answer (1.4). Don’t polish. The questions are your test at the end. 1.4 and 2.2 have **Fill** buttons that start them from what you have already entered.
2. **Scratch tab.** Pull every piece of data out of your requirements and questions, group it, and park what you decide against. Parked items fill 2.2’s “left out” rows. **Send to Scratch** on a 1.3 step, or on the roles in 1.2, puts that data here, each item saying where it came from. Make a table from a group to try it. It starts with an ID column as its primary key (customer_id for a customer table; an id you already listed is used instead), and its items move to **In tables**. Every table keeps its columns in the usual order: primary key first, then the other columns, then foreign keys last, and a foreign key always takes the type of the key it points at. Rename a table and its ID column follows (new_table_id becomes customer_id); a table with no key gets an **Add customer_id as the primary key** button, and if you delete the table they come back to the list.
3. **Diagram and Normalization tabs.** Make the tables, choose keys, record dependencies and split. Sections 2.3 to 4.1 write themselves from the design.
4. **Loop back up** whenever building turns up something new: it becomes a requirement or rule, or goes out of scope on purpose.
5. **Log each decision in 4.2 when you make it,** not at the end, while you still remember why.
6. **Last:** the 4.2 summary, 4.3 traceability, and the export check. A clean export check is “done”.

**Handing it in.** Every export carries the real dependency diagrams (boxes and arrows), one per table in 3NF and the 1NF → 3NF series for a table that was split, each as a figure with a caption under it in 3.5. **Word** puts them inside the document. **Markdown with images** saves a zip of the Markdown and the diagram images it links to: keep them together, or the Markdown shows only the captions.

Your work is saved in this browser as you go, and earlier versions are kept too: open the **Projects** menu and choose **Earlier versions of this project** to open one as a copy. **Take document from…** on the Docs tab copies another project’s document into this one without touching its tables. Still use **Save** now and then to keep a copy as a file: browser storage can be cleared.

### The running example

Every example uses one invented scenario, the same one the **Example** button loads into Schema Studio, so you can open its tables beside the help. Your own scenario replaces it when you fill in the document.

> **Riverbend Vet Clinic.** A small vet clinic with three vets keeps every visit on one wide spreadsheet: a row per treatment given, repeating the pet’s and owner’s details each time. Receptionists book visits and take payment, vets record the treatments, and the practice manager keeps the medical stock and orders it from two suppliers. The owner wants correct invoices and no more running out of vaccines. Rules: every pet has exactly one owner, a visit is for one pet and is seen by one vet, a visit can include several treatments, each stock item comes from one supplier, and stock is reordered when it falls to its reorder level.

Keep this scenario in mind. The visit spreadsheet is the table you will normalize in Part 3; the stock tables are already designed, and show keys, relationships and constraints done well.

## Part 0: Project header and stakeholders

Part 0 records what the project is and who it affects, because every later requirement comes from a person, or from a rule that person cares about.

### 0.1 Project header

**What it is.** A short block of identifying facts at the top of the document: name, version, author, scope and context.

**Why it matters.** Without a scope line, a reader can’t tell what the database is *not* meant to do, and requirements creep. The header also makes the document reusable: an agent or a teammate opening it cold knows what it is.

**How to write it.** Fill one line per field. Keep “out of scope” as important as “in scope”. Your first scope is a guess at the boundary, and that’s fine: as you build, things turn up that could go either way, and each one is decided on purpose (in scope, or out with a reason), not left to drift in. Change the scope and the version when that happens.

The **original request** is optional: whatever the project started from, in the asker’s words (interview or meeting notes, an email, a ticket, a brief). It lets a reader check your requirements against what was actually asked. Leave it blank if there isn’t one.

**Example (Riverbend Vet Clinic):**

| Field | Example |
| --- | --- |
| Project name | Riverbend Vet Clinic Records Database |
| Version and date | v1.0, 2026-12-20 |
| Author | Your name |
| Intended readers | The clinic owner and practice manager, to confirm it; the developer who builds the clinic app |
| In scope | Owners, pets, visits, treatments given, vets, medical stock, suppliers, stock orders |
| Out of scope | Appointment booking, staff payroll, card payments, the clinic website |
| Assumptions | A-1: one clinic, one database. A-2: a treatment’s price is fixed until the clinic changes its price list. A-3: a pet has one owner on record |
| Target DBMS | SQLite for the prototype; PostgreSQL in production |
| Original request | The owner’s description from the first meeting (quoted above) |

**Your turn.**

- What is this project called, and who is it written for?
- What is clearly in scope, and what is clearly not?
- What am I assuming that nobody has confirmed?

**Watch out.** A blank “out of scope” is the most common gap. If the scenario doesn’t say, write your assumption and mark it as one.

### 0.2 Stakeholders

**What it is.** A stakeholder is any person or group who can affect the project or is affected by it. The usual groups are owners and sponsors, people who enter data, people who read reports, administrators who maintain the system, and outsiders such as funders or regulators.

**Why it matters.** Stakeholders are where requirements come from. Miss one, and you miss the requirements they would have given you, usually discovered late and expensive to fix. Requirements are gathered from a project’s owners and stakeholders, so this list is what Part 1.2 is built on.

**How to write it.**

1. Walk the business process step by step. At each step ask who creates the data, who reads it, who approves it, who is affected, and who pays for or maintains it.
2. For each person or group, write their goal, what they do with the data, and what they need from the database.
3. Rate each one’s power (can they change or stop the project?) and interest (how much do the outcomes matter to them?).
4. Decide how you will hear from each: interview, survey, watching them work, or reading their documents.

**Example register:**

| Stakeholder | Type | Goal | What they do with the data | Power | Interest |
| --- | --- | --- | --- | --- | --- |
| Clinic owner | Owner, sponsor | Correct invoices; no stock-outs | Reads reports | High | High |
| Receptionists | Primary user, data entry | Fast check-in and billing | Create owners, pets and visits | Medium | High |
| Vets | Primary user | See a pet’s history; record treatments | Read history, add treatments | Medium | High |
| Practice manager | Owner of stock | Reorder before items run out | Reads stock, creates orders | Medium | High |
| Pet owners | Affected, reader | A correct bill | Read their invoice | Low | High |
| Suppliers | External | Clear orders | Receive orders | Low | Low |
| IT contractor | Maintainer | Backups, accounts | Administers the database | Medium | Medium |

**Prioritizing with the power and interest grid.** The grid sorts stakeholders into four groups, each with a different way of working with them. [Business LibreTexts](https://biz.libretexts.org/Workbench/Business_and_Requirement_Analysis/05%3A_Stakeholders/5.03%3A_Stakeholder_Analysis) covers the grid, and [The Open University](https://www.open.edu/openlearn/digital-computing/successful-it-systems/content-section-4.4) calls it Mendelow’s matrix.

| Power | Interest | Strategy | Riverbend example |
| --- | --- | --- | --- |
| High | High | Manage closely | Clinic owner |
| High | Low | Keep satisfied | (none here; an inspector would be one) |
| Low | High | Keep informed | Pet owners |
| Low | Low | Monitor | Suppliers |

**Questions to ask each stakeholder.**

- Walk me through what you do today, step by step.
- What information do you record or look up?
- What goes wrong or wastes your time today?
- What reports or answers do you need?
- What must never happen? (These answers become business rules.)
- What would success look like for you?
- Who else should I talk to?

**Your turn.**

- List every group who touches or is touched by the database.
- For each: goal, what they do with the data, power, interest.
- Which two or three need to be heard first, and how will you reach them?

**Watch out.**

- Listing only the people who type into the system and forgetting those who only read reports.
- Treating power and interest as the same thing. A funder can have high power and low interest.
- Hiding conflicts. When two stakeholders want opposite things, record both and say who decides.

## Part 1: Requirement gathering

Part 1 turns a scenario’s loose wording into a clear statement of why the database exists, what people need from it, which rules it must obey, and what finished looks like.

### Reading a scenario like an analyst

Before filling anything in, read the scenario three times with a highlighter. Each kind of word feeds a different section.

| Look for | It usually means | Goes into |
| --- | --- | --- |
| Nouns for things the business keeps track of (pet, owner, visit) | Candidate entities | Part 2 |
| Verbs between those nouns (owns, is seen by, supplies) | Candidate relationships and processes | 1.3, Part 3 |
| Words like *wants*, *needs*, *should be able to* | User requirements | 1.2 |
| Numbers and limits (at most one owner, reorder at 10) | Business rules | 1.3 |
| Words like *always*, *never*, *only*, *each*, *every* | Business rules | 1.3 |
| The reason the project exists | Purpose and goals | 1.1 |
| What the owner hopes to have at the end | End result | 1.4 |

### 1.1 Purpose, goals, and objectives

**What it is.** Three levels of “why”, from broad to specific.

| Level | Answers | How to test it | Riverbend example |
| --- | --- | --- | --- |
| Purpose | Why does this database exist? | One sentence, no technology in it | Record every pet’s visits and treatments and the clinic’s medical stock, so the clinic bills correctly and never runs out of supplies |
| Goal | What broad outcome do we want? | Describes a result, not a feature | G1: Replace the visit spreadsheet with one record per owner, pet and visit |
| Objective | What specific, checkable step reaches the goal? | You can say yes or no to it | O1.1: An owner’s phone number is stored once, however many visits their pets have |

**Why it matters.** Everything later traces back to these. In Part 4.3 you will show that your design achieves them, and an entity that supports no goal is a sign you added too much.

**How to write it.**

1. Write the purpose as one sentence: the database exists to *do what* for *whom* so that *benefit*.
2. Write two to four goals. Each is an outcome in plain language.
3. Give each goal one to three objectives. Make them SMART: specific, measurable, achievable, relevant, time-based. [Project Management, 2nd edition (Cleveland State)](https://pressbooks.ulib.csuohio.edu/projectmanagement2ndedition/chapter/4-2-eliciting-requirements/) explains the SMART test.
4. Number everything (G1, O1.1). Numbers let you point to them from later sections.

**Example goals and objectives for Riverbend:**

- G1: Replace the visit spreadsheet with one record per owner, pet and visit.
  - O1.1: An owner’s phone number is stored once, however many visits their pets have.
- G2: Bill every visit correctly.
  - O2.1: A visit’s total is the sum of each treatment’s price times its quantity, from one query.
- G3: Never run out of medical stock.
  - O3.1: The practice manager can list every item at or below its reorder level in one query, every morning.

**Your turn.**

- Finish this sentence: “The database exists to \_\_\_ for \_\_\_ so that \_\_\_.”
- What are the two to four outcomes the owner would name as success?
- For each outcome, what could you check to prove it happened?

**Watch out.** A goal that names a technology (“use PostgreSQL”) is a decision, not a goal. An objective you cannot test (“make it user friendly”) needs a number or a yes/no check.

### 1.2 User requirements

**What it is.** Statements of what each stakeholder needs the database to store, do, or guarantee. There are two kinds. Functional requirements say what the system does. Non-functional requirements say how well, such as speed, security, and availability. [Jama Software](https://www.jamasoftware.com/blog/functional-vs-nonfunctional-requirements-whats-the-difference/) and [Planview](https://success.planview.com/Planview_Portfolios/Best_Practices/8.5.1_Functional_vs._Nonfunctional_Requirements) both explain the split.

**Why it matters.** User requirements are the direct source of your entities and attributes. If a requirement says vets see a pet’s visit history, then Pet and Visit must exist and be linked. They are also what the final design is checked against in Part 4.

**How to write it.**

1. Use the form: *\[Stakeholder\] needs to \[do something with some data\] so that \[reason\].*
2. Cover four angles for functional requirements: data to **store**, changes to **make** (add, edit, remove), questions to **answer** (searches and reports), and who may **access** what.
3. Cover the non-functional prompts: performance, security and privacy, availability and backup, scalability, auditability, retention.
4. Give each requirement an ID, a priority (Must, Should, Could, or Won’t for something asked for but deliberately left out of this version), the stakeholder it came from, and a check that would prove it is met.

**Example requirements.** The numbers are invented for teaching.

| ID | Type | Requirement | Stakeholder | Priority | Check |
| --- | --- | --- | --- | --- | --- |
| UR-01 | Functional | Receptionists register an owner and their pets once, and reuse them at every visit | Receptionists | Must | A second visit needs no owner details retyped |
| UR-02 | Functional | Vets record each treatment given at a visit, with a quantity | Vets | Must | A visit lists its treatments and quantities |
| UR-03 | Functional | Receptionists produce a visit’s invoice total | Receptionists | Must | Query returns price × quantity summed per visit |
| UR-04 | Functional | Vets see a pet’s full visit history | Vets | Should | Query lists every visit of one pet, newest first |
| UR-05 | Functional | The practice manager sees which stock items need reordering | Practice manager | Must | Query lists items where on_hand ≤ reorder_at |
| UR-06 | Functional | The practice manager records an order and the day it arrives | Practice manager | Must | An order row has ordered_on and, later, received_on |
| UR-07 | Non-functional, security | Only staff accounts can read owners’ phone numbers | Clinic owner | Must | A non-staff account is refused |
| UR-08 | Non-functional, availability | The database is backed up nightly and a restore has been tested | IT contractor | Should | Restore succeeds on a test machine |

**Roles and permissions.** A roles table turns “who may do what” into something you can later implement as database privileges. C = create, R = read, U = update, D = delete. Pick who each role is for from your 0.2 stakeholders. If users log in, the roles are data too: **Send roles to Scratch** adds a Role group (role name), and your roles as rows of the Scratch sheet, to try as a table.

| Role | Owners and pets | Visits and treatments given | Treatment price list | Stock, suppliers, orders | Reports |
| --- | --- | --- | --- | --- | --- |
| Receptionist | C R U | C R U | R | R | R |
| Vet | R | C R U | R | R | R |
| Practice manager | R | R | C R U | C R U D | R |
| Clinic owner | R | R | C R U D | R | R |
| IT contractor | all | all | all | all | all |

**Your turn.**

- For each stakeholder: what do they need to store, change, look up, or be told?
- For each need, how would you check it is met?
- Which of these are Must, and which can wait?
- What are the quality needs: speed, privacy, backup, growth?

**Watch out.**

- Writing the solution into the requirement (“add a dropdown”). Say what is needed, not how to build it.
- Vague words such as *fast*, *easy*, *secure*. Replace each with a number or a test.
- Requirements with no stakeholder behind them. If nobody asked, ask why it is there.

### 1.3 Business processes and restrictions

**What it is.** A business process is a repeatable sequence of steps the organization follows, such as recording a visit or reordering stock. A restriction, or business rule, is a statement that limits the data or the process and is always either true or false for a given case.

**Why it matters.** Processes show you *when* data is created and changed, which exposes attributes and relationships you would otherwise miss. Rules become your keys, constraints, and relationships in Part 3. Some rules, such as “reorder when stock falls to its reorder level”, cannot be drawn on a basic ERD. They need a CHECK constraint, a trigger, or application code. The [CUNY chapter](https://academicworks.cuny.edu/cgi/viewcontent.cgi?article=1056&context=ny_oers) makes this point and sorts rules into completeness, integrity, performance, security, and reliability.

**How to write it.**

1. List the processes the scenario describes. Name each with a verb phrase.
2. Write each process as numbered steps. For each step, add the things it touches (Owner, Visit…) and tick C, R, U or D for each. Pick each thing from the list, or choose **New thing…**; if a new name is a letter or two off one you have, it asks “Did you mean…?”. To fix a spelling everywhere, choose **Rename everywhere…** on the thing. Put the details it handles (owner name, phone) under Attributes, not as things, in plain words (“phone number”: it becomes phone_number when it becomes a column). **Send to Scratch** puts those attributes in Scratch, grouped under the thing. The document then shows a table of which process creates, reads, updates or deletes each thing. Checks run as you type: a thing that nothing creates, one that is created but never used, one used before the step that creates it, and a table that no process touches.
3. Collect rules by listening for *always, never, only, at most, at least, each, every, must*.
4. Give each rule an ID and a type. Note where it will be enforced: in the database or in the application. Both columns are lists to choose from, and **Other…** lets you type your own. Rows copied from a spreadsheet or document can be pasted into any cell of this or any other form table: they fill the table from that cell, adding rows, and a first column of IDs (BR-04…) is dropped because the IDs are numbered for you.

| Type | The rule says | Usually enforced by |
|---|---|---|
| Mandatory one-to-many | each B belongs to exactly one A | a NOT NULL foreign key |
| Optional one-to-many | a B may belong to one A, or to none | a foreign key that allows NULL |
| Many-to-many | an A has many B and a B has many A | a junction table |
| One-to-one | an A has at most one B | a UNIQUE foreign key |
| Uniqueness | no two rows share a value | a primary key or a UNIQUE constraint |
| Validation | a value must be in a range, a format, or a list | a CHECK constraint |
| Business process | something the business does, or a time it happens | the application, or a report |
| Security | who may see or change data | the application, or database permissions |

**Example process P1: record a visit.**

1. The receptionist finds the owner, or registers them. *Reads or creates Owner.*
2. The receptionist picks the pet, or registers it. *Reads or creates Pet.*
3. The receptionist opens a visit for that pet, with today’s date and the vet. *Creates Visit.*
4. The vet adds each treatment given, with a quantity. *Creates visit lines; reads Treatment.*
5. The receptionist prints the total. *Reads visit lines and Treatment prices.*

**Example process P2: reorder stock.**

1. The practice manager lists items at or below their reorder level. *Reads Stock item.*
2. They place an order with the item’s supplier. *Reads Supplier; creates Stock order.*
3. When it arrives they record the date and add the quantity to the stock. *Updates Stock order and Stock item.*

**Example rules:**

| ID | Rule | Type | Where it is enforced |
| --- | --- | --- | --- |
| BR-01 | Every pet has exactly one owner on record | Mandatory one-to-many | NOT NULL foreign key pet.owner_id |
| BR-02 | A visit is for one pet and is seen by one vet | Mandatory one-to-many | NOT NULL foreign keys on visit |
| BR-03 | A treatment appears at most once per visit; a quantity says how many | Uniqueness | Primary key (visit_id, treatment_code) |
| BR-04 | A quantity is at least 1, and a price is never negative | Validation | CHECK constraints |
| BR-05 | Each stock item comes from exactly one supplier | Mandatory one-to-many | NOT NULL foreign key stock_item.supplier_id |
| BR-06 | Stock on hand is never negative | Validation | CHECK on_hand >= 0 |
| BR-07 | An order cannot arrive before it was placed | Validation | CHECK received_on >= ordered_on |
| BR-08 | Stock is reordered when it falls to its reorder level | Business process | Application (a daily report), not a constraint |
| BR-09 | Each supplier email is unique | Uniqueness | UNIQUE constraint |

**Your turn.**

- What are the main processes, step by step?
- At each step, which data is read, created, or changed?
- Which limits, “musts”, and “nevers” does the scenario state?
- Which rules does it imply but not state? Write them down as assumptions.

**Watch out.**

- A word like *usually* is not a rule. Ask whether there are exceptions and what happens in them.
- A rule kept only in someone’s head gets forgotten. Write every rule with an ID.
- Do not list a process step that touches no data. This section is about what the database must record and protect.

### 1.4 End result

**What it is.** A description of what exists when the work is done and how you would know it works. It has three pieces: a short description of the finished database, the questions it must be able to answer, and a checklist of success criteria.

**Why it matters.** It is the finish line. In Part 4.3 you must explain how your design achieves the end result, and a clear list of questions and criteria makes that explanation a matter of pointing, not arguing.

**How to write it.**

1. Describe the finished database in two or three sentences: what it holds, who uses it, what it replaces. **Draft from earlier sections** writes a first version from your processes and roles; fill in what it replaces yourself.
2. List five to ten **questions it must answer**, in plain English. Later, each becomes a query you can test against the design. **Where questions hide** lists the steps that read data and the Must requirements; **Start a question** adds a starter such as “Which Customer …? (from P2 step 1: look up customer)”. Rewrite it as a real question with a real value, such as “Has the customer with phone 555-0101 ordered before?”, and delete the “(from …)” part.
3. Turn the goals and Must requirements into a checklist. Each item is something you can mark done. **Fill from earlier sections** adds one item for each objective, Must requirement, rule and question not listed yet.

**Example for Riverbend:**

The finished database holds the clinic’s owners, pets, vets, visits and the treatments given at each, plus the medical stock, its suppliers and every stock order. Receptionists and vets use it at the desk and in the consulting room, the practice manager uses it for stock, and it replaces the visit spreadsheet and the paper stock book.

Questions it must answer:

- Q1: What is the total for visit 103?
- Q2: Which visits has Biscuit had, and what was done at each?
- Q3: Which stock items are at or below their reorder level, and who supplies them?
- Q4: Which orders have been placed but not yet received?
- Q5: How many vaccinations did each vet give this month?

Success checklist:

- [ ] Every Must requirement (UR-01, UR-02, UR-03, UR-05, UR-06, UR-07) is supported by the design.
- [ ] Every rule BR-01 to BR-09 has a stated enforcement point.
- [ ] All five questions can be answered from the tables.

**Your turn.**

- In two sentences, what does the finished database hold and who uses it?
- What five to ten questions must it answer?
- Which checks would convince the owner it is done?

**Watch out.** If a question on your list needs data that no requirement asked for, either add the requirement or drop the question. The two lists must agree.

## Part 2: Conceptual design

Part 2 turns the requirements into a technology-independent picture of the things the business tracks and the facts it keeps about them.

### 2.1 Modeling approaches

**What it is.** A conceptual model describes data the way the business sees it, before any tables, data types, or software are chosen. The [CUNY chapter](https://academicworks.cuny.edu/cgi/viewcontent.cgi?article=1056&context=ny_oers) calls the ERD the first formal model of the user requirements. It also notes the ERD does not show storage details or allowed values.

Several approaches exist. For a relational database you will almost always use the first one, but it is good practice to *assess* them, so know what the others are for.

| Approach | Core idea | Best for | Fit for Riverbend |
| --- | --- | --- | --- |
| Entity-relationship model (ERM) | Things (entities), their properties (attributes), and links (relationships) | Designing relational databases for transactions | Strong fit |
| UML class diagram | Classes with attributes, operations, and associations | Object-oriented software where code and data are designed together | Possible, but it models behavior the database does not need |
| Dimensional model | Facts (measurements) surrounded by dimensions (who, what, when) | Analytics and reporting warehouses | Overkill: the reports are simple totals |
| Object-role modeling | Facts expressed as sentences about roles | Checking requirements in plain language with the business | Useful as a review step, rarely the final diagram |

The ERM also comes in drawing styles. Chen notation draws relationships as diamonds. Crow’s foot notation puts symbols on the line ends and is the most widely used style, as [Sophia’s lesson](https://app.sophia.org/tutorials/entity-relationship-model-2) explains. UML notation is a third option. Pick one style and use it everywhere.

**Why it matters.** The model you choose decides what your diagram can and cannot say. Explaining the choice shows you picked it on purpose.

**How to write it.**

1. Name two or three candidate approaches.
2. Check each against your requirements: Is the target a relational DBMS? Is the work mostly transactions or mostly analysis? Who will read the diagram?
3. Choose one, then state your reason in two or three sentences.
4. Name your notation (for example, crow’s foot).

**Example choice.** *I use an entity-relationship model in crow’s foot notation. The target is a relational DBMS, the work is mostly recording visits and stock movements, and every entity maps directly to a table. I rejected a dimensional model because the owner’s reports are simple totals, and a warehouse would add complexity with no benefit.*

**Your turn.**

- Which approaches did you consider?
- What in your requirements points to the one you chose?
- Which notation will you use, and why?

**Watch out.** Don’t claim an approach is best in general. Say it is best *for these requirements*.

### 2.2 Choosing the ERM: what goes in and what stays out

**What it is.** The set of decisions about which entities and attributes your model includes, and why. These are the building blocks.

| Term | Meaning | Riverbend example |
| --- | --- | --- |
| Entity | A kind of thing the business keeps data about | Pet |
| Attribute | A single fact describing an entity | A pet’s species |
| Identifier | An attribute, or set of them, that tells one instance from another | pet\_id |
| Relationship | An association between entities, named with a verb | Owner *owns* Pet |
| Cardinality | The minimum and maximum number of related instances | An owner has 1 or more pets; a pet has exactly 1 owner |

[freeCodeCamp’s crow’s foot tutorial](https://www.freecodecamp.org/news/crows-foot-notation-relationship-symbols-and-how-to-read-diagrams/) defines entities, attributes, and cardinality the same way. It also recommends singular entity names (user, not users).

**Why it matters.** A good design document explains why some things are in the design and others are left out. A reasoned exclusion is as valuable as an inclusion.

**How to decide.** Take each candidate noun from your requirements and apply these tests, in order.

1. **Is it needed?** Does a requirement, rule, or end-result question depend on it? If not, leave it out.
2. **Is it derived?** Can it be calculated from other data, like a visit’s total or a pet’s age? Leave it out and calculate it when needed.
3. **Is it an entity or an attribute?** Make it an entity if you keep several facts about it, it has its own identity over time, or it relates to several other things. Make it an attribute if it is a single fact about one thing and nothing hangs off it.
4. **Is it in scope?** Check your Part 0 header.

**Fill from 1.3 and Scratch** starts the list for you: each thing your process steps touch, and each Scratch group, as an Entity; each attribute as an Attribute under it; with where each came from as the reason. Then apply the tests above to every row, change what they change, and pick the requirement or rule each row depends on.

**Example decisions:**

| Candidate | Decision | Reason |
| --- | --- | --- |
| Owner | Entity | Own identity and several facts; needed by UR-01 |
| Pet | Entity | Has its own history; one owner, many visits (BR-01) |
| Visit | Entity | One pet, one vet, one date; needed by UR-02, UR-03 |
| Treatment (the price list) and the treatment given at a visit | Two things | The price list is kept once; a visit line records what was given and how many (BR-03) |
| Vet | Entity | Named on visits; needed for Q5 |
| Supplier, Stock item, Stock order | Entities | Needed by UR-05 and UR-06 |
| Species | Attribute of Pet | A single fact; nothing else hangs off it |
| Visit total | Left out | Derived: the sum of price × quantity over the visit’s lines |
| Appointments | Left out | Out of scope in the Part 0 header |

**Your turn.**

- Which nouns from your requirements became entities, and which requirement needs each?
- Which did you leave out, and what is the reason for each?
- Are any “entities” really just attributes of something else?

**Watch out.**

- Modeling a screen or a report instead of the things behind it.
- Adding “just in case” attributes that no requirement mentions.
- Merging the price list into the visit lines. It looks simpler, and then one price change has to be made on every past row.

### 2.3 Data sets: entities and attributes

**What it is.** The complete inventory of your entities, each with its attributes. These are sometimes called the data sets. At this stage you list *what* is kept, not yet *how* (no data types, no keys to other tables).

**Why it matters.** This inventory is the raw material for the ERD in Part 3. Gaps found now cost minutes to fix. Gaps found after normalization cost a redraw.

**How to write it.**

1. Make one entry per entity. For each attribute, record its meaning, an example value, whether it is required, and any note.
2. Mark the **identifier**: the attribute that tells one instance from another.
3. Classify tricky attributes:
   - *Composite:* made of parts, like an address (street, city, postal code). Decide whether to split it.
   - *Multi-valued:* can hold several values, like an owner with two phone numbers. Flag it. It cannot sit in one cell, and it will become its own table.
   - *Derived:* calculated from others. Leave it out, as decided in 2.2.
4. Write the relationships in words, one sentence each. Foreign keys come in Part 3.

**Example inventory for Riverbend** (identifier in bold):

| Entity | Attributes | Needed because of |
| --- | --- | --- |
| Owner | **owner\_id**, owner\_name, owner\_phone | UR-01 |
| Pet | **pet\_id**, pet\_name, species | UR-01, BR-01 |
| Vet | **vet\_id**, vet\_name | BR-02, Q5 |
| Visit | **visit\_id**, visit\_date | UR-02, BR-02 |
| Treatment | **treatment\_code**, treatment\_name, unit\_price | UR-03 |
| Treatment given (visit line) | **visit + treatment**, quantity | UR-02, BR-03 |
| Supplier | **supplier\_id**, name, email | BR-05, BR-09 |
| Stock item | **item\_id**, name, on\_hand, reorder\_at | UR-05, BR-06 |
| Stock order | **order\_id**, quantity, ordered\_on, received\_on | UR-06, BR-07 |

**Relationships in words:**

- An owner owns one or more pets. A pet belongs to exactly one owner.
- A pet has zero or many visits. A visit is for exactly one pet.
- A vet sees zero or many visits. A visit is seen by exactly one vet.
- A visit includes one or more treatments given. Each treatment given belongs to exactly one visit.
- A treatment on the price list is given zero or many times. Each treatment given is of exactly one treatment.
- A supplier supplies zero or many stock items. A stock item comes from exactly one supplier.
- A stock item is ordered zero or many times. A stock order is for exactly one stock item.
- A stock order may replace one earlier order (a correction). An order is replaced by at most one later order.

**Example data dictionary entry (Pet):**

| Attribute | Meaning | Example | Required | Notes |
| --- | --- | --- | --- | --- |
| pet\_id | Number the clinic assigns | 7 | Yes | Identifier |
| pet\_name | The pet’s name | Biscuit | No | Not unique: many pets are called Biscuit |
| species | Kind of animal | Dog | No | Could become a list of allowed values |
| owner\_id | The owner on record | 3 | Yes | Becomes a foreign key in Part 3 |

**Your turn.**

- For each entity, which attributes does it have, and which one is the identifier?
- Which attributes are required, and which are optional?
- Are any multi-valued, composite, or derived?
- What is the one-sentence relationship between each pair of related entities?

**Watch out.**

- Putting a foreign key (such as owner\_id inside Pet) in the attribute list too early. Show it as a relationship now and add the key in Part 3.
- Storing a value that can be calculated, such as a visit’s total.
- Forgetting the optional-versus-required question. It turns into your NULL rules later.

## Part 3: Design revision

Part 3 turns your entity inventory into a drawn ERD with keys, relationships, and data types, then proves each table is in third normal form.

The order below is the order to work in, but expect to loop. Normalization in 3.5 often changes the ERD from 3.1.

### 3.1 The ERD

**What it is.** An entity-relationship diagram: one box per entity with its attributes inside, and a line between boxes for each relationship. The line ends carry symbols that show how many instances can be related. Part 2 gave you the content. Part 3 adds keys, relationship detail, and types to the same diagram.

**Why it matters.** The ERD is the single picture that everything else hangs on, and it is normally produced twice: once now and once after normalization.

**How to write it.**

1. Draw one box per entity from 2.3 and list its attributes.
2. Draw a line for each relationship from the sentences you wrote in 2.3.
3. Add primary and foreign keys (3.2) and cardinality symbols (3.3).
4. Add data types and sizes (3.4).
5. Check it against Part 1: every Must requirement and every end-result question should be answerable from what is on the page.

You can also write it as text. [Aalto University’s database course](https://opencs.aalto.fi/en/courses/databases/part-5/7-entity-relationship-diagrams) uses Mermaid, a text format that renders to a diagram. Text is easy for a program, or an agent, to read and write.

**Example: the conceptual ERD for Riverbend, relationships only.** (In Schema Studio the draft is the visit spreadsheet as the clinic keeps it, beside the stock tables; 3.5 turns it into this.)

```mermaid
erDiagram
    OWNER ||--|{ PET : owns
    PET ||--o{ VISIT : "is brought to"
    VET ||--o{ VISIT : sees
    VISIT ||--|{ VISIT_LINE : includes
    TREATMENT ||--o{ VISIT_LINE : "is given in"
    SUPPLIER ||--o{ STOCK_ITEM : supplies
    STOCK_ITEM ||--o{ STOCK_ORDER : "is ordered in"
    STOCK_ORDER |o--o| STOCK_ORDER : replaces
```

Read each line as two sentences. `OWNER ||--|{ PET` says each owner owns one or more pets, and each pet belongs to exactly one owner.

**Your turn.**

- Which entities are on your diagram, and does each trace to a requirement?
- Can someone who has not read your document read the diagram and say what the business does?
- Which Part 1 question could you *not* answer from this diagram?

**Watch out.** Don’t crowd the diagram. If it needs more than about ten entities, draw an overview and a detail view.

### 3.2 Primary and foreign keys

**What it is.**

- A **primary key (PK)** is the column, or set of columns, that uniquely identifies each row. It is never empty and should never change.
- A **foreign key (FK)** is a column that holds the primary key value of a row in another table. That is how tables link.
- A **candidate key** is any column set that could serve as the PK. You pick one, and the rest stay as UNIQUE.
- A **composite key** uses more than one column. [freeCodeCamp’s normalization article](https://www.freecodecamp.org/news/database-normalization-1nf-2nf-3nf-table-examples/) gives short definitions of foreign and composite keys.
- A **surrogate key** is a meaningless generated number. A **natural key** is a real-world value such as an email or ISBN.

**Why it matters.** Keys are how the database refuses bad data: duplicate rows, and links to rows that do not exist. The [CUNY chapter](https://academicworks.cuny.edu/cgi/viewcontent.cgi?article=1056&context=ny_oers) says referential integrity should be enforced with foreign key constraints, not with triggers.

**How to choose them.**

1. For each entity, list its candidate keys. Pick one as the PK.
2. Prefer a surrogate key when the natural value can change or is long. [Aalto’s keys page](https://opencs.aalto.fi/en/courses/databases/part-5/9-keys-identifiers-and-stability) recommends a surrogate PK plus a UNIQUE constraint on the natural value, and notes that people change their email addresses. Riverbend uses short treatment codes (VAC, XRAY) as a natural key because the clinic already prints them on invoices and never changes them.
3. For a one-to-many relationship, put the FK on the *many* side.
4. For a many-to-many relationship, create a junction table whose PK is usually the two FKs together. [Redgate’s guide to keys](https://www.red-gate.com/simple-talk/databases/the-secret-life-of-database-keys/) describes this pattern.
5. For a one-to-one relationship, put the FK on the optional side and add UNIQUE.
6. Name keys consistently, such as `pet_id`.

**Example keys for Riverbend (after normalization):**

| Table | Primary key | Foreign keys | Other unique columns |
| --- | --- | --- | --- |
| owner | owner\_id | none | none |
| pet | pet\_id | owner\_id to owner | none |
| vet | vet\_id | none | none |
| visit | visit\_id | pet\_id to pet, vet\_id to vet | none |
| treatment | treatment\_code | none | none |
| visit\_sheet (the visit lines) | visit\_id plus treatment\_code | visit\_id to visit, treatment\_code to treatment | none |
| supplier | supplier\_id | none | email |
| stock\_item | item\_id | supplier\_id to supplier | none |
| stock\_order | order\_id | item\_id to stock\_item, replaces\_order\_id to stock\_order | none |

**Your turn.**

- Which candidate keys does each entity have, and which one did you choose as PK?
- Why that one? Could its value ever change?
- Which tables hold the foreign keys, and what do they point to?

**Watch out.**

- Putting the FK on the wrong side. If one owner has many pets, `owner_id` lives in Pet, not `pet_id` in Owner.
- Using a value people can change (email, name, phone) as a primary key.
- Forgetting the junction table for a many-to-many relationship. A relational table cannot hold a list of foreign keys in one cell.

### 3.3 Table relationships

**What it is.** How each pair of related tables connects, described by two things. **Cardinality** is how many instances can be related: one-to-one, one-to-many, or many-to-many. **Optionality** is whether the link is required (the minimum is one) or optional (the minimum is zero).

Crow’s foot symbols combine both. [freeCodeCamp’s tutorial](https://www.freecodecamp.org/news/crows-foot-notation-relationship-symbols-and-how-to-read-diagrams/) explains the symbols: a circle means zero, a bar means one, and the three-pronged foot means many.

**Why it matters.** Relationships decide where foreign keys go and which rules the database can enforce by itself. The relational model captures the structure of a relationship through foreign keys, but not its minimum and maximum counts. Some of those, such as “at least one”, can be enforced with NOT NULL. Others need a trigger or code.

**How to determine them.**

1. Take each related pair and ask the question in **both directions**: “One X relates to how many Y, at least and at most?” Then: “One Y relates to how many X?”
2. Combine the answers into a type: one-to-one, one-to-many, many-to-many.
3. Many-to-many becomes a junction table.
4. Optional means the foreign key may be empty (NULL). Mandatory means NOT NULL.
5. Name the relationship with a verb: *holds*, *makes*, *written by*.

**Example relationships:**

| Relationship | Reading | Type | How it is built |
| --- | --- | --- | --- |
| owner and pet | An owner owns one or more pets. A pet belongs to exactly one owner. | One-to-many, mandatory on the pet side | `pet.owner_id`, NOT NULL, FK |
| pet and visit | A pet has zero or more visits. A visit is for exactly one pet. | One-to-many, mandatory | `visit.pet_id`, NOT NULL, FK |
| vet and visit | A vet sees zero or more visits. A visit is seen by exactly one vet. | One-to-many, mandatory | `visit.vet_id`, NOT NULL, FK |
| visit and treatment | A visit includes one or more treatments; a treatment is given at many visits. | Many-to-many | Junction table visit\_sheet (visit\_id, treatment\_code, quantity) |
| supplier and stock\_item | A supplier supplies zero or more items. An item comes from exactly one supplier. | One-to-many, mandatory | `stock_item.supplier_id`, NOT NULL, FK |
| stock\_item and stock\_order | An item is ordered zero or more times. An order is for exactly one item. | One-to-many, mandatory | `stock_order.item_id`, NOT NULL, FK |
| stock\_order and itself | An order may replace one earlier order. | One-to-many, optional | `stock_order.replaces_order_id`, NULL allowed, FK to the same table |

Rule BR-08 (reorder at the reorder level) appears nowhere in this table. A relationship line cannot say “when it falls to 10”, which is exactly why 1.3 recorded where each rule is enforced.

**Your turn.**

- For each pair of entities, what does the relationship say in both directions?
- Which are many-to-many, and what is each junction table called?
- Which links are optional, and what does your business say should happen when one is missing?

**Watch out.**

- Asking the question in only one direction. Both answers are needed.
- Mixing up *optional* and *many*. A link can be optional and one-to-one, or mandatory and many.
- Leaving a many-to-many unresolved on the final ERD.

### 3.4 Data types and sizes

**What it is.** For each attribute you decide the **type** (what kind of value it holds), the **size** (how long or how precise), whether it may be **empty** (NULL), and any **constraints** (UNIQUE, CHECK, DEFAULT).

**Why it matters.** The type is the first line of defense for valid data. Money stored as a floating-point number picks up rounding errors, and a phone number stored as a number loses its leading zero.

**How to choose them.**

1. Start from the 2.3 data dictionary. For each attribute, ask what kind of value it is.
2. Pick the type from the table below.
3. Size it for the longest realistic value plus some margin. Don’t guess small, because truncation loses data, and don’t guess huge for no reason.
4. Required in 2.3 means NOT NULL. Optional means NULL is allowed, and you should say what NULL means (for example, “not yet returned”).
5. Add constraints that encode your rules: UNIQUE for BR-05, CHECK for value lists and ranges.
6. Write down your DBMS. Type names differ between systems, so check yours. [PostgreSQL’s data type chapter](https://www.postgresql.org/docs/16/datatype.html) is a good reference.

| Kind of value | Typical type | Riverbend use |
| --- | --- | --- |
| Generated identifier | INTEGER or BIGINT, auto-generated | pet\_id, visit\_id |
| Text of varying length | VARCHAR(n) | owner\_name VARCHAR(60) |
| Short code | VARCHAR(n) or CHAR(n) | treatment\_code VARCHAR(10) |
| Exact decimal such as money | DECIMAL / NUMERIC(precision, scale) | unit\_price DECIMAL(8,2) |
| Calendar date | DATE | visit\_date, ordered\_on |
| Exact moment | TIMESTAMP | An audit log entry |
| Whole count | INTEGER with a CHECK | quantity > 0, on\_hand >= 0 |
| Short fixed list of values | VARCHAR plus a CHECK, or an enum type | species |

Three traps worth memorizing: use exact NUMERIC for money; store ISBNs, phone numbers, and postal codes as text because they are labels, not quantities; and give email at least 254 characters, which is the usual maximum.

**Your turn.**

- For each attribute: type, size, required or optional, and any constraint?
- What does NULL mean for each optional attribute?
- Which business rules from 1.3 can a type or constraint enforce?

**Watch out.**

- Using one size for everything, such as VARCHAR(255), without thinking about the real maximum.
- Forgetting that a foreign key must have the same type as the key it points to.
- Using NULL to mean several different things. If a column’s NULL could mean “unknown”, “not applicable”, and “not yet”, split it or document it.

### 3.5 Normalization with dependency diagrams

**What it is.** Normalization reorganizes your tables so that each fact is stored once. It does this by finding **functional dependencies** (FDs) and removing the problem ones. An FD `X → Y` means that if two rows have the same X, they must have the same Y. For example, `pet_id → pet_name`.

For 1NF, 2NF, 3NF and dependency diagrams, see [Redgate’s normalization article](https://www.red-gate.com/blog/normalization-1nf-2nf-3nf/) and the free textbook *Database Design* by Adrienne Watt, chapters [11 (functional dependencies)](https://opentextbc.ca/dbdesign01/chapter/chapter-11-functional-dependencies/) and [12 (normalization)](https://opentextbc.ca/dbdesign01/chapter/chapter-12-normalization/).

**Why it matters.** Without it, tables suffer three kinds of **anomaly**:

- **Update anomaly:** an owner’s phone number is stored on every visit row. Change it on some rows and not others, and the data contradicts itself.
- **Insert anomaly:** you cannot add a new treatment to the price list until a pet has had it, because treatments only exist inside visit rows.
- **Delete anomaly:** deleting a pet’s only visit row also erases the pet and, if it was their only pet, the owner.

**Where the FDs come from.** From your business rules and requirements, not from staring at sample rows. Data can only *disprove* an FD, never prove it. For each pair of columns ask: “If I know this one, is there always exactly one value of that one?”

**The three forms.**

| Form | Rule | Sign of a violation | Fix |
| --- | --- | --- | --- |
| 1NF | Every cell holds one atomic value; no repeating groups; rows are identifiable by a key | A comma-separated list in a cell, or columns like phone1, phone2, phone3 | One value per cell. Move the repeating part to its own table |
| 2NF | In 1NF, and every non-key attribute depends on the *whole* key | A composite key where some attribute depends on only part of it (a **partial dependency**). A table with a single-column key is automatically in 2NF | Move the attribute and the part of the key it depends on to a new table |
| 3NF | In 2NF, and non-key attributes depend on the key and on nothing else | A non-key attribute determines another non-key attribute (a **transitive dependency**: key → A → B) | Move A and B to a new table keyed by A |

A short way to remember it: every non-key attribute must depend on the key (1NF), the whole key (2NF), and nothing but the key (3NF).

**What a dependency diagram is.** A picture of one table: its attributes in a row, with an arrow from each determinant to the attributes it determines. An arrow from the whole key is a normal (full) dependency. An arrow from only *part* of a composite key is a partial dependency. An arrow from a non-key attribute is a transitive dependency.

**How to do it, for every table.**

1. List the attributes and mark the primary key.
2. Write every FD you know from the rules.
3. Draw the dependency diagram.
4. Test 1NF, then 2NF, then 3NF, in that order.
5. If a test fails, split the table. Create one new table per problem determinant, move its dependents there, and keep the determinant in the original table as a foreign key. Then redraw each table.
6. Update your ERD, keys, and types to match.
7. Write the proof: table, key, dependencies, and the verdict for each form.

**Worked example: the visit spreadsheet.** Load the Example and open the Normalization tab to follow along.

`visit_sheet (visit_id, treatment_code, visit_date, pet_id, pet_name, species, owner_id, owner_name, owner_phone, vet_id, vet_name, treatment_name, unit_price, quantity)`, key `(visit_id, treatment_code)`: one row per treatment given at a visit.

Dependencies, from the clinic’s rules:

- `(visit_id, treatment_code) → quantity` (full: needs the whole key)
- `visit_id → visit_date, pet_id, vet_id` (partial: only part of the key)
- `treatment_code → treatment_name, unit_price` (partial)
- `pet_id → pet_name, species, owner_id` (transitive: pet_id isn’t a key)
- `owner_id → owner_name, owner_phone` (transitive, two steps from the key)
- `vet_id → vet_name` (transitive)

Tests: **1NF yes** (one value per cell, and the key identifies each row). **2NF no**: visit and treatment facts depend on only part of the key. **3NF no**: pet, owner and vet facts hang off non-key columns.

Fix, one determinant at a time:

- 2NF: visit (**visit\_id**, visit\_date, pet\_id, vet\_id, …) and treatment (**treatment\_code**, treatment\_name, unit\_price); visit\_sheet keeps (**visit\_id**, **treatment\_code**, quantity).
- 3NF: pet (**pet\_id**, pet\_name, species, owner\_id), owner (**owner\_id**, owner\_name, owner\_phone), vet (**vet\_id**, vet\_name); visit keeps (**visit\_id**, visit\_date, pet\_id, vet\_id).

The split from pet goes two levels deep: owner\_id moves into pet, and then owner’s own details move out of pet. That is why you redraw the diagram after every split.

**A rule can create a hidden dependency.** `treatment_code → unit_price` holds only while prices never change. If the clinic raises the vaccination price, past invoices must not change, so the price *charged* is a fact about the visit line, not the treatment. Riverbend records assumption A-2 (prices fixed until the list changes) and notes it in 4.2; a production design would add `price_charged` to the visit line. Whenever a rule changes which dependencies exist, write down the assumption.

**Your turn.**

- For each table: what is the key, and what are all its dependencies according to your rules?
- Does any non-key attribute depend on part of a composite key? On another non-key attribute?
- If so, how do you split the table, and what does the ERD look like afterward?
- Which assumptions did you make about the rules, and have you recorded them?

**Watch out.**

- Deriving dependencies from sample data alone. A coincidence in five rows is not a rule.
- Normalizing the tables but not updating the ERD, keys, and types to match.
- Stopping after the first split. Redraw the diagram for every new table, because splitting can expose new problems.
- Denormalizing on purpose for speed is legitimate, but do it only after normalizing, and document the reason.

## Part 4: Design finalization

Part 4 presents the final ERD after normalization, explains how you got there, and shows that the design delivers what Part 1 promised.

### 4.1 The final ERD

**What it is.** The ERD as it stands after normalization: every entity and junction table, every key, every relationship, every data type. It replaces the draft from 3.1.

**Why it matters.** This is the diagram a developer would build from. Anything missing from it will be missing from the database.

**How to write it.**

1. Start from the draft ERD and apply every change that 3.5 produced.
2. Replace any many-to-many link with its junction table.
3. Check that each table has a primary key, and that each foreign key points to an existing key of the same type.
4. Make sure every attribute from 2.3 either appears or has a recorded reason for being left out.
5. Make sure every table has a row in your 3.5 proof table.

**Your turn.**

- Is every table from your normalization proof on the diagram, with its keys and types?
- What changed between your first ERD and this one, and why?
- Could a developer build the database from this diagram alone?

**Watch out.** Don’t present the final ERD without saying what changed. The comparison with the draft is how a reader sees that normalization actually did something.

### 4.2 Process summary

**What it is.** A short account of how you developed the design, with the reasons for your decisions, including every adjustment you made after normalization.

**Why it matters.** The ERD shows *what* you decided. This section shows *why*, which is what lets someone else trust it, review it, or change it later. It is also the section a future agent or teammate will read first.

**How to write it.**

1. Tell the story in order: the scenario and stakeholders, the main requirements, the modeling approach, the key include and exclude decisions, keys and relationships and types, what normalization found, and the assumptions you made.
2. Back the story with a decision log. One row per meaningful decision.
3. Keep it to what changed your design. Skip the steps that were routine.

**Example decision log:**

| Decision | Options | Choice | Reason |
| --- | --- | --- | --- |
| The visit spreadsheet | Keep one wide table, or normalize | Split into owner, pet, vet, visit, treatment and visit lines | It broke 2NF and 3NF: an owner’s phone was repeated on every visit row |
| Treatment key | A generated number, or the clinic’s code | treatment\_code | The codes are already printed on invoices and never change |
| Visit total | Store it, or calculate it | Calculate it | It is derived from the lines and prices |
| Price at the time of the visit | Store on each line, or use the price list | Use the price list (assumption A-2) | Prices are fixed for now; revisit before prices change |
| Reorder rule | Constraint, or application | Application report | A constraint can’t act on a level being reached |
| Corrected orders | Overwrite, or link the new order to the old | replaces\_order\_id | Keeps the history of what was ordered |

**Example process paragraph.** *I began by listing the clinic’s stakeholders and took eight requirements and nine rules from the brief. I chose an entity-relationship model because the target is a relational DBMS with transactional work. The visit spreadsheet failed 2NF and 3NF, so I split it into owner, pet, vet, visit, treatment and the visit lines, which resolves the visit–treatment many-to-many. The stock tables were already in 3NF. I assumed prices stay fixed until the price list changes, and recorded that as A-2.*

**Your turn.**

- What were the three or four decisions that most shaped the design?
- What did you change after normalization, and why?
- What did you assume that the scenario did not say?

**Watch out.** Don’t write a diary (“first I did this, then I did that”). Write decisions and reasons.

### 4.3 How the design achieves the end result

**What it is.** An argument, with evidence, that the final design delivers the end result from 1.4 and meets the user requirements, business processes, and restrictions from Part 1.

**Why it matters.** This is the closing proof. It is where a reader checks that you built what was asked for.

**How to write it.**

1. Build a **traceability table**: one row per goal, Must requirement, rule, and end-result question. For each, say which tables and columns satisfy it.
2. For each end-result question, show the path through the tables, as a sentence or a short query.
3. Be honest about what the schema alone does not do. Some requirements need application code or database accounts.
4. Close with remaining risks and next steps.

**Fill from the requirements, rules, questions and tables** adds the missing rows and fills only the empty cells. **Where** gets the tables and columns each item's own words name ("look up a customer by phone" → `customer (phone)`), plus any table whose 2.2 candidate traces to the item. A rule's **How** gets its own *Enforced by* choice. Check each Where: an item that names no table stays empty for you to fill. The rest of **How** is yours to write.

**Example traceability table:**

| Item | How the design meets it | Where |
| --- | --- | --- |
| G1, O1.1, UR-01 | An owner’s details are stored once and every pet points to them | owner; pet.owner\_id |
| UR-02 | Each treatment given is a line with a quantity | visit\_sheet (visit\_id, treatment\_code, quantity) |
| UR-03, Q1 | A visit’s total joins its lines to the price list | visit\_sheet ⋈ treatment, SUM(unit\_price × quantity) |
| UR-05, Q3 | Items at or below their level, with their supplier | stock\_item ⋈ supplier WHERE on\_hand <= reorder\_at |
| UR-07 | Not enforced by the tables. Needs staff-only accounts in the DBMS or the app | Outside the ERD |
| BR-01 | Every pet has an owner | pet.owner\_id, NOT NULL, FK |
| BR-07 | No order arrives before it was placed | CHECK on stock\_order.received\_on |
| BR-08 | Reorder at the level: application report, not a constraint | Daily query on stock\_item |

**Example: showing a question can be answered.** Q1, “What is the total for visit 103?”:

```sql
SELECT v.visit_id, SUM(t.unit_price * l.quantity) AS total
FROM visit v
JOIN visit_sheet l ON l.visit_id = v.visit_id
JOIN treatment t   ON t.treatment_code = l.treatment_code
WHERE v.visit_id = 103
GROUP BY v.visit_id;
```

**Your turn.**

- For each goal, Must requirement, rule, and end-result question: which tables and columns deliver it?
- Which items are delivered by something other than the schema, and what is it?
- What is not covered, and what would you do next?

**Watch out.**

- Saying “the design meets all requirements” without pointing to specifics.
- Skipping the non-functional requirements. They are easy to forget and part of “user requirements”.
- Hiding a gap. Naming it is a sign of good analysis, not weakness.

## Reusing the document for agent prompts

The document already holds what a code-generating agent otherwise has to guess: why the system exists, who it is for, what it must do, which rules it must obey, what data it stores, and how to tell when it is right.

- **Stable IDs.** G1, UR-01, BR-01, Q1. An agent can be told “implement UR-02 and BR-04” and a reviewer can check it.
- **A check on every requirement.** The “Check” column is the acceptance test. Without it, “done” is a matter of opinion.
- **An enforcement point on every rule.** It tells the agent whether a rule belongs in a constraint, a trigger, or application code.
- **Explicit scope and assumptions.** Out-of-scope and assumption lists stop an agent from inventing features or silently filling gaps.
- **What before how.** Parts 1 and 2 say what is needed. Parts 3 and 4 say how it is built.

A prompt skeleton built from the document:

```text
ROLE AND CONTEXT
You are building [project name] for [stakeholders]. Purpose: [1.1 purpose].

SCOPE
In scope: [0.1]. Out of scope: [0.1]. Assumptions: [0.1]. Do not add anything out of scope.

REQUIREMENTS (implement all Musts)
[1.2 table: ID, requirement, priority]

RULES (each must be enforced where stated)
[1.3 rules table]

DATA MODEL (authoritative; do not change it without asking)
[schema.sql from the export (the DDL), or the 4.1 final tables plus the 3.4 types and constraints]

ACCEPTANCE
[1.4 questions, each with its expected query path, plus the success checklist]

OUTPUT
Target DBMS: [0.1]. Produce: [DDL, migrations, seed data, tests].
If anything is ambiguous, list your question instead of guessing.
```

## Sources

The running example, Riverbend Vet Clinic, is invented for this guide and matches the Example design in Schema Studio.

- [Documenting Project Requirements and Designing a Database (dev.to)](https://dev.to/ashikrahman100/documenting-project-requirements-and-designing-a-database-3994)
- [Malyuta and Satyanarayana, Chapter 1: Essential Aspects of Physical Design and Implementation of Relational Databases (CUNY, 2022)](https://academicworks.cuny.edu/cgi/viewcontent.cgi?article=1056&context=ny_oers)
- [Functional vs Nonfunctional Requirements (Jama Software)](https://www.jamasoftware.com/blog/functional-vs-nonfunctional-requirements-whats-the-difference/)
- [Functional vs. Nonfunctional Requirements (Planview)](https://success.planview.com/Planview_Portfolios/Best_Practices/8.5.1_Functional_vs._Nonfunctional_Requirements)
- [Eliciting Requirements, in Project Management 2nd edition (Cleveland State University)](https://pressbooks.ulib.csuohio.edu/projectmanagement2ndedition/chapter/4-2-eliciting-requirements/)
- [Stakeholder Analysis (Business LibreTexts)](https://biz.libretexts.org/Workbench/Business_and_Requirement_Analysis/05%3A_Stakeholders/5.03%3A_Stakeholder_Analysis)
- [Power versus interest, in Successful IT systems (The Open University)](https://www.open.edu/openlearn/digital-computing/successful-it-systems/content-section-4.4)
- [Crow’s Foot Notation: Relationship Symbols and How to Read Diagrams (freeCodeCamp)](https://www.freecodecamp.org/news/crows-foot-notation-relationship-symbols-and-how-to-read-diagrams/)
- [Entity Relationship Model (Sophia)](https://app.sophia.org/tutorials/entity-relationship-model-2)
- [Entity-Relationship Diagrams (Aalto University)](https://opencs.aalto.fi/en/courses/databases/part-5/7-entity-relationship-diagrams)
- [Keys, Identifiers and Stability (Aalto University)](https://opencs.aalto.fi/en/courses/databases/part-5/9-keys-identifiers-and-stability)
- [The secret life of database keys (Redgate Simple Talk)](https://www.red-gate.com/simple-talk/databases/the-secret-life-of-database-keys/)
- [PostgreSQL documentation: Data Types](https://www.postgresql.org/docs/16/datatype.html)
- [Normalization in Relational Databases: 1NF, 2NF, and 3NF (Redgate)](https://www.red-gate.com/blog/normalization-1nf-2nf-3nf/)
- [Chapter 11: Functional Dependencies, in Database Design 2nd edition (Adrienne Watt)](https://opentextbc.ca/dbdesign01/chapter/chapter-11-functional-dependencies/)
- [Chapter 12: Normalization, in Database Design 2nd edition (Adrienne Watt)](https://opentextbc.ca/dbdesign01/chapter/chapter-12-normalization/)
- [Chapter 8: Data Normalisation, with determinacy diagrams (University of Cape Town)](https://www.cs.uct.ac.za/mit_notes/database/pdfs/chp08.pdf)
- [Database Normalization: 1NF, 2NF, and 3NF with table examples (freeCodeCamp)](https://www.freecodecamp.org/news/database-normalization-1nf-2nf-3nf-table-examples/)
