## Requirements, then design

The BRD says why. The PRD says what: who uses the system and what they must be able to do, in words a tester can check. Neither says how the software is built, and they shouldn't, because a requirement that names a database or a framework has made a design decision too early.

The design is the how. It answers three questions a builder (a developer or a coding agent) asks before writing code:

1. **What things does the software keep track of, and how are they connected?** That is a **class diagram**.
2. **What are the separate parts of the system, and what does each one do?** That is a **component diagram**.
3. **Does every requirement have a part that serves it?** That is the **traceability** table, which this studio keeps for you.

Each element in a design says which story (US) or requirement (FR) it serves. An element that serves nothing is either missing a link or shouldn't be built. A Must requirement that nothing serves is a hole in the design.

**Link the design to its requirements first:** pick the Requirements Studio project at the top. The studio then knows the requirement ids, warns about the ones nothing serves, and checks your names against the requirements’ glossary.

## Class diagrams

A class is a kind of thing the software keeps track of: a Member, a Loan, a Copy. The diagram shows each class as a box in three parts:

- **The name.** A singular noun, in the business’s own word. If the requirements’ glossary says “Copy”, the class is Copy, not Item or BookInstance. One name everywhere: the requirements, the design, the database and the code.
- **Attributes: what it knows.** `-due: Date` says each Loan knows its due date. The type tells the builder what kind of value it holds. Write the type in plain words (Text, Date, Money) unless the language matters.
- **Operations: what it does.** `+isOverdue(today: Date): Boolean` says a Loan can answer whether it is overdue. Name operations with verbs. Put an operation on the class that has the data it needs: a Loan knows its due date, so a Loan answers “am I overdue?”.

The sign in front is the **visibility**: `+` anyone may use it, `-` only the class itself, `#` the class and its subclasses, `~` its own package. A good default: attributes private (`-`), the operations other classes call public (`+`). Then a Loan’s due date can only change through the Loan’s own rules.

Three special kinds of class:

- An **interface** promises operations without saying how they are done: a Notifier can `remind` a member. EmailNotifier and, later, SmsNotifier each keep the promise their own way. Code that needs reminders depends on the promise, not on email.
- An **abstract class** shares attributes and operations with its subclasses, but is never made on its own.
- An **enumeration** is a fixed list of values: a Copy’s status is Available, OnLoan, Overdue or Lost, and nothing else.

**What to leave out:** screens, buttons, and the database’s own columns such as ids. A class diagram is about the things in the business and their rules. The tables are designed in Schema Studio.

## Relationships

Every line between two classes is a sentence. Select one, and the panel reads it aloud. If the sentence is wrong, the line is wrong.

| Relationship | Reads as | Use it when | Drawn as |
|---|---|---|---|
| Association | Member *holds* Loan | one object keeps a reference to another | a plain line, an arrow showing who knows whom |
| Aggregation | Team *has* Players | a whole and its parts, where a part can exist without the whole | a hollow diamond at the whole |
| Composition | Order *is made of* OrderLines | the whole owns its parts: delete it, and they go too | a filled diamond at the whole |
| Inheritance | Book *is a kind of* Item | the first is a special case of the second, usable wherever it is expected | a hollow triangle at the parent |
| Implements | EmailNotifier *implements* Notifier | a class keeps an interface’s promise | a dashed line, hollow triangle at the interface |
| Dependency | LoanService *uses* Notifier | one needs the other only for a moment, without keeping it | a dashed arrow |

How to choose, in order:

1. Can you say “A is a kind of B” and mean it in every case? **Inheritance.** If only sometimes, it isn’t inheritance.
2. Is B an interface A promises to keep? **Implements.**
3. Is B part of A? If B can’t exist without A, **composition**; if it can, **aggregation**.
4. Does A keep hold of B? **Association**, named with a verb.
5. Does A only use B now and then? **Dependency.**

When unsure between aggregation and association, use association: it says less, so it can’t say something false.

## Multiplicity

Each end of an association says how many: `1` exactly one, `0..1` none or one, `*` or `0..*` any number, `1..*` at least one, `0..5` up to five.

Read the far end: in `Member 1 —— 0..5 Loan`, each Member holds 0 to 5 Loans, and each Loan belongs to exactly one Member. Business rules often live here: the 0..5 *is* RULE-01, “a member holds at most 5 items at once”.

In a composition, the whole’s end is always 1 or 0..1: a part belongs to one whole at a time.

## Component diagrams

A component is a separately built and run part of the system: the desk app, the API, the database, the job that sends reminders. The component diagram is the map a team splits work by, and the first thing a new developer needs.

For each component, write **what it is responsible for, in one sentence**. If it takes an “and” to say, it may be two components. Then its technology, if that is decided.

Kinds of component in this studio:

- **Component:** software you build and run.
- **Data store:** where data is kept (a database, a file store). Its tables are designed in Schema Studio.
- **External system:** run by someone else (an email service, a payment provider). You can’t change it, only use what it offers.
- **Interface:** a named way in, shared by several components.

Two kinds of line: **uses** (a dashed arrow: the first calls the second, so a change to the second can break the first) and **data flow** (a solid arrow: data moves this way). Label each with what passes along it: “HTTPS: lend, return”, “loans due soon”.

A good component diagram has arrows that mostly point one way. A circle of arrows (A uses B uses C uses A) means none of them can change alone.

## Reviewing a design

Open **Checks** to see what a reviewer would raise. Warnings must be fixed; tips are worth a look. The questions behind them:

- Does every Must requirement have an element that serves it?
- Is every element linked to a requirement? If not, why is it there?
- Does every name match the glossary?
- Does every relationship read as a true sentence?
- Is every class something the software must remember, rather than a screen or a table?
- Could someone build each component from its one sentence?

Then walk one story through the design. For “a librarian lends a copy by scanning it”: the Desk app calls the Lending API; the API finds the Member and the Copy, asks the Member whether it can borrow, and makes a Loan due in 21 days. If a step has no class or component to do it, the design has a gap.

## Handing it to a builder

The **Document** view writes the design as Markdown, with each diagram as Mermaid that a developer, a wiki or a coding agent can read. Give a builder the PRD’s build brief and this design together: the brief says what must work and how it is tested; the design says what to build it from. Ask for each class and component to be built as drawn, and for any change to the design to be raised rather than made quietly.
