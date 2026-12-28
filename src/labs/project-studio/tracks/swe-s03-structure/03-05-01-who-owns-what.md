---
title: "Who Owns What"
runtime: dotnet
---

Board can open and close issues. Now several people are going to use it, and the next wish is short: "An issue can be given to somebody, and we can see who has what."

You could start typing. Add a name to the issue, add a method, done. It would work today, and in a month there would be two answers to "who has the broken door?".

This lesson comes before the typing. For each thing that Board knows, you decide who owns it: who decides about it, who may only look, and who shouldn't even know that it exists. Those decisions fit on one page. You write the page first, and then the code that follows from it.

**By the end you can:**

- Give every fact one owner, and say when a copy of it is right and when it's a fault (A).
- Find who *can* change something, compare it with who *should*, and let the compiler close the difference (A).
- Write an ownership table for a small system before its code exists (A).
- Decide which future changes a design prepares for, and give a reason for leaving the others out (A).

**You need:** 03-02-03 (Board's domain and its port `IIssues`) and 02-09-01 (from a domain to its modules). Commands run inside `board`.

## Two names for one person {#two-names-for-one-person}

An agent was asked for the wish above, and wrote the name into the issue. Then Ada Byron married and changed her name. The program below shows what's on the board afterwards, with that design and with another one:

```trace python One rename, two designs
people = {1: "Ada Byron", 2: "Sam"}

with_names = [["The door sticks", "Ada Byron"], ["No milk", "Ada Byron"]]
with_numbers = [["The door sticks", 1], ["No milk", 1]]

people[1] = "Ada Lovelace"
with_names.append(["The lamp hums", people[1]])
with_numbers.append(["The lamp hums", 1])

print([title for title, name in with_names if name == people[1]])
print([title for title, number in with_numbers if people[number] == people[1]])
> Repair the first design: change its issues when the name changes. What else would have to be changed in a program with invoices, comments and a search?
```

In the first design, "what is this person called?" is answered in every issue. A rename has to find all the answers, and it missed two. In the second it's answered in one place, and everybody else holds a number that points there.

That's the rule: **a fact has one home**. Others refer to it by something that never changes. A number is good for that, because it means nothing, and so nobody will ever want to correct it.

```predict
question: An invoice from March shows the customer's address as it was in March. Since then the customer has moved. Should the invoice hold a number and look the address up?
choice: Yes: a fact has one home
choice: No: where the invoice was sent is a different fact from where the customer lives
answer: No: where the invoice was sent is a different fact from where the customer lives
explain: The first is about a day in March and will never change. Ask "if the original changes, must this change too?" If yes, refer to it. If no, then the copy is a fact of its own, and copying is right.
```

## Who can change an issue? {#who-can-change-an-issue}

A home is no use if anybody can walk in and move the furniture. The rules about issues are in `Tracker`: numbers go up by one, there's a title, an issue is closed once. Who else could change an issue? Look for the one method that does it:

```
git grep -n "Save(" -- src
```

```
src/Board.Domain/IIssues.cs:11:    void Save(Issue issue);
src/Board.Domain/Tracker.cs:15:        issues.Save(issue);
src/Board.Domain/Tracker.cs:26:        issues.Save(closed);
src/Board.Storage/FileIssues.cs:12:    public void Save(Issue issue)
```

Only `Tracker` calls it, today. But the question was who *could*. Create `tests/Board.Domain.Tests/BackDoorTests.cs`, an experiment that you'll delete soon:

```csharp file=board/tests/Board.Domain.Tests/BackDoorTests.cs
namespace Board.Domain.Tests;

public class BackDoorTests
{
    [Fact]
    public void An_issue_without_a_title_gets_in()
    {
        var issues = new MemoryIssues();
        var tracker = new Tracker(issues, new HandClock());
        issues.Save(new Issue(7, "", DateTimeOffset.MinValue));
        Assert.Equal("", issues.All()[0].Title);
        Assert.Equal(8, tracker.Open("No milk").Number);
    }
}
```

```
dotnet test tests/Board.Domain.Tests --filter BackDoorTests
```

```predict
question: The test puts in an issue 7 with no title, past the Tracker. Does it pass?
choice: Yes
choice: No: Tracker refuses an empty title
answer: Yes
explain: Tracker was never asked. "Every issue has a title" is a rule of Tracker, and not of Board, as long as there's a second way in. And whoever wants to show the issues on a page needs an IIssues to read them, so the page will hold the key to that way.
```

```check
run "cd board; dotnet test tests/Board.Domain.Tests --filter BackDoorTests" stdout="Passed:     1" -- The experiment should pass, which shows that there is a way past Tracker.
```

## Looking isn't changing {#looking-isnt-changing}

Reading and changing are two abilities, and `IIssues` hands out both together. Take them apart. Replace `src/Board.Domain/IIssues.cs`:

```csharp file=board/src/Board.Domain/IIssues.cs
namespace Board.Domain;

/// <summary>
/// The issues, for whoever wants to look. The contract: All returns every
/// issue, lowest number first.
/// </summary>
public interface IIssueList
{
    IReadOnlyList<Issue> All();
}

/// <summary>
/// Where the issues are kept: the domain's port. Only Tracker is given this
/// one. The contract: Save keeps an issue, in place of the one with the same
/// number if there is one.
/// </summary>
public interface IIssues : IIssueList
{
    void Save(Issue issue);
}
```

`IIssues : IIssueList` means that whoever has an `IIssues` has an `IIssueList` too. So `Tracker`, `FileIssues` and `MemoryIssues` stay exactly as they are.

It's the I in SOLID, from 03-03-02: nobody should depend on methods that they don't use. There it saved work. Here it does more, since the method that a reader doesn't get is the one that could do damage.

```predict
question: A page is given a FileIssues, and its constructor asks for an IIssueList. Can the page's code call Save?
choice: Yes, because the object has the method
choice: No, the compiler goes by the type that the page asked for
answer: No, the compiler goes by the type that the page asked for
explain: The object can do it, but the page's code only knows an IIssueList, and that has no Save. What a part asks for in its constructor is a promise about what it can do. You can read it without reading the rest of the class.
```

```check
contains board/src/Board.Domain/IIssues.cs "public interface IIssues : IIssueList" -- Split the port in two, one for looking and one that can also save.
run "cd board; dotnet test tests/Board.Domain.Tests" stdout="Passed!" -- Everything should still build and pass, with no other file changed.
```

## Try the door {#try-the-door}

**Break it.** Be the page. In `BackDoorTests.cs`, replace the line with `issues.Save(…)` by these two, and run the tests:

```csharp
        IIssueList looking = issues;
        looking.Save(new Issue(7, "", DateTimeOffset.MinValue));
```

```
error CS1061: 'IIssueList' does not contain a definition for 'Save' …
```

The way past the rules is now a program that doesn't build. No reviewer has to notice it.

It isn't a lock, though. `((IIssues)looking).Save(…)` says "treat it as an `IIssues` anyway", and that builds and works. The split stops slips, and makes the rest visible: a cast like that is easy to find in a review, and has no innocent explanation.

Delete `BackDoorTests.cs`. It has shown what it was for:

```
rm tests/Board.Domain.Tests/BackDoorTests.cs
```

```check
missing board/tests/Board.Domain.Tests/BackDoorTests.cs -- Delete the experiment, BackDoorTests.cs.
run "cd board; dotnet test tests/Board.Domain.Tests" stdout="Passed:     4" -- The four tests of Tracker should pass.
```

## The page before the code {#the-page-before-the-code}

Now the wish, and still no code for it. Go through it noun by noun and ask four questions about each: Who decides about it? Where is it kept? Who may look? How does somebody else ask for a change?

Create `OWNERS.md`:

```markdown file=board/OWNERS.md
# Who owns what in Board

| Fact | Who decides | Kept through | Who may look | How to ask for a change |
|---|---|---|---|---|
| an issue: number, title, opened, closed, who has it | Tracker | IIssues | anyone, through IIssueList | Open, Close, Assign |
| a person: number, name | Members | IPeople | anyone, through IPeopleList | Join, Rename |
| what the board shows | Overview | nowhere: worked out each time | anyone | change an issue or a person |

### What may know what

- Board.Domain knows no other project.
- Only Tracker is given an IIssues, and only Members an IPeople.
- An issue holds a person's number, never the name.
- Tracker is given a Person. It doesn't know where people are kept.
- Overview looks at issues and people, and changes neither.
```

Half of these classes don't exist yet. That's the point: moving a row costs a minute now, and a week when three classes rely on it.

The third row deserves a second look. "Ada has two open issues" is a fact as well, but it follows from the others. If it were stored, it would be a copy that somebody has to keep right. So it has an owner and no home.

```predict
question: "Who has the door?" has something to do with an issue and with a person. Why does the table give it to the issue?
choice: Because Tracker is the bigger class
choice: Because the rules about it are about issues: a closed one can't be given to anybody
answer: Because the rules about it are about issues: a closed one can't be given to anybody
explain: When a fact touches two things, ask which rules could be broken by changing it, and who can check them. Whether an issue is open is something only Tracker knows. A person's name and number play no part in it.
```

```check
contains board/OWNERS.md "| a person: number, name | Members |" -- OWNERS.md should say who decides about people.
contains board/OWNERS.md "An issue holds a person's number, never the name." -- OWNERS.md should say what an issue holds.
```

## What needn't know {#what-neednt-know}

The second half of the page lists who may know whom. Some arrows are **necessary**: `Tracker` can't do its job without issues. The others are worth forbidding while there's nothing to repair:

```figure
name: uml/ClassDiagram
caption: Board's domain as planned. An arrow means "knows". Press a button to read a line as a sentence.
props: {"classes":[{"name":"Tracker","operations":["+Open(title)","+Close(number)","+Assign(number, Person)"],"col":0,"row":0},{"name":"Overview","operations":["+Open()"],"col":1,"row":0},{"name":"Members","operations":["+Join(name)","+Rename(number, name)","+Find(number)"],"col":2,"row":0},{"name":"IIssueList","stereotype":"interface","operations":["+All()"],"col":0,"row":2},{"name":"IPeopleList","stereotype":"interface","operations":["+All()"],"col":2,"row":2},{"name":"IIssues","stereotype":"interface","operations":["+Save(Issue)"],"col":0,"row":1},{"name":"IPeople","stereotype":"interface","operations":["+Save(Person)"],"col":2,"row":1}],"lines":[{"from":"Tracker","to":"IIssues","kind":"keeps","say":"Tracker is the only one that is given an IIssues, so the only one that can save an issue."},{"from":"Members","to":"IPeople","kind":"keeps","say":"Members is the only one that is given an IPeople, so the only one that can save a person."},{"from":"IIssues","to":"IIssueList","kind":"implements","say":"Whoever has an IIssues can look at the issues as well."},{"from":"IPeople","to":"IPeopleList","kind":"implements","say":"Whoever has an IPeople can look at the people as well."},{"from":"Overview","to":"IIssueList","kind":"keeps","say":"Overview looks at the issues. It has no way to change them."},{"from":"Overview","to":"IPeopleList","kind":"keeps","say":"Overview looks at the people. It has no way to change them."}]}
```

Look for the arrow that isn't there: from `Tracker` to anything about people. But shouldn't `Assign` check that the person exists?

```predict
question: Assign could take a number and look the person up, or take a Person. What does taking a Person save Tracker from?
choice: From having to know where people are kept
choice: From having to check whether the issue is open
answer: From having to know where people are kept
explain: Whoever calls Assign gets the Person from Members.Find, which refuses a number that nobody has. The question is answered before Tracker is called, by the one who owns the answer. Tracker and its tests need no list of people.
```

This is how to argue about any arrow. Ask what the part would do with the knowledge, and whether it could be *given* the answer instead. Each arrow you save is one reason less for the part to change, and one thing less to set up in its tests.

## Somebody who uses Board {#somebody-who-uses-board}

The page is written, and now the code follows it row by row. Create `src/Board.Domain/Person.cs`:

```csharp file=board/src/Board.Domain/Person.cs
namespace Board.Domain;

/// <summary>Somebody who uses Board. The number never changes, the name can.</summary>
public sealed record Person(int Number, string Name);

/// <summary>The people, for whoever wants to look: lowest number first.</summary>
public interface IPeopleList
{
    IReadOnlyList<Person> All();
}

/// <summary>
/// Where the people are kept. Only Members is given this one. Save keeps a
/// person, in place of the one with the same number if there is one.
/// </summary>
public interface IPeople : IPeopleList
{
    void Save(Person person);
}
```

```check
contains board/src/Board.Domain/Person.cs "public interface IPeople : IPeopleList" -- People need a port for looking and one that can also save.
run "cd board; dotnet build src/Board.Domain" stdout="0 Error(s)" -- Board.Domain should build with Person.cs.
```

## The rules about people {#the-rules-about-people}

Everybody has a name, and no two have the same one. Joining and renaming can both break that. Create `src/Board.Domain/Members.cs`:

```csharp file=board/src/Board.Domain/Members.cs
namespace Board.Domain;

/// <summary>The rules about people: everybody has a name, and no two have the same.</summary>
public sealed class Members(IPeople people)
{
    public Person Join(string name) => Keep(new Person((people.All().LastOrDefault()?.Number ?? 0) + 1, name));

    public Person Rename(int number, string name) => Keep(Find(number) with { Name = name });

    public Person Find(int number) => people.All().FirstOrDefault(person => person.Number == number)
        ?? throw new ArgumentException($"there is no person {number}", nameof(number));

    // The only place that saves, so the only place that has to check.
    private Person Keep(Person person)
    {
        if (string.IsNullOrWhiteSpace(person.Name))
            throw new ArgumentException("a person needs a name", nameof(person));
        if (people.All().Any(other => other.Name == person.Name && other.Number != person.Number))
            throw new ArgumentException($"the name {person.Name} is taken", nameof(person));
        people.Save(person);
        return person;
    }
}
```

The class does on a small scale what the table does on a large one: two ways in, `Join` and `Rename`, and one door to the storage. A third way, say an import, would go through `Keep` as well and couldn't forget the rules.

```predict
question: What is "other.Number != person.Number" for?
choice: Without it, two people could have the same name
choice: Without it, Rename(1, "Ada") would be refused for the person 1 who is called Ada
answer: Without it, Rename(1, "Ada") would be refused for the person 1 who is called Ada
explain: She'd be found in the list with her own name, and told that it's taken. Pressing "Save" on a form without changing anything does just that, so it's worth allowing.
```

```check
contains board/src/Board.Domain/Members.cs "public sealed class Members(IPeople people)" -- Members should be given the people.
run "cd board; dotnet build src/Board.Domain" stdout="0 Error(s)" -- Board.Domain should build with Members.cs.
```

## A new name, the same number {#a-new-name-the-same-number}

Test the row of the table: the name changes, the number stays, and the rules hold. Create `tests/Board.Domain.Tests/MembersTests.cs`:

```csharp file=board/tests/Board.Domain.Tests/MembersTests.cs
namespace Board.Domain.Tests;

public class MemoryPeople : IPeople
{
    private readonly SortedDictionary<int, Person> kept = [];
    public IReadOnlyList<Person> All() => [.. kept.Values];
    public void Save(Person person) => kept[person.Number] = person;
}

public class MembersTests
{
    private readonly Members members = new(new MemoryPeople());
    public MembersTests() => members.Join("Ada");

    [Fact]
    public void A_new_name_keeps_the_number()
    {
        Assert.Equal(new Person(1, "Ada Lovelace"), members.Rename(1, "Ada Lovelace"));
        Assert.Equal("Ada Lovelace", members.Find(1).Name);
    }

    [Theory]
    [InlineData("Ada")]
    [InlineData(" ")]
    public void A_name_that_is_taken_or_empty_is_refused(string name) =>
        Assert.Throws<ArgumentException>(() => members.Join(name));
}
```

```check
run "cd board; dotnet test tests/Board.Domain.Tests --filter MembersTests" stdout="Passed:     3" -- The three tests of Members should pass.
```

## A place for a person {#a-place-for-a-person}

An issue holds the number of the person who has it, or nothing while nobody does. Replace `src/Board.Domain/Issue.cs`:

```csharp file=board/src/Board.Domain/Issue.cs
namespace Board.Domain;

/// <summary>
/// Something to be done, as the people using Board see it. ClosedAt is null
/// while the issue is open. Assignee is a person's number, or null while
/// nobody has it.
/// </summary>
public sealed record Issue(int Number, string Title, DateTimeOffset OpenedAt, DateTimeOffset? ClosedAt = null, int? Assignee = null);
```

And in `Tracker.cs`, below `Close`, a method that finds the issue and does nothing with it yet:

```csharp
    public Issue Assign(int number, Person person) =>
        issues.All().First(issue => issue.Number == number);
```

```predict
question: On somebody's disk is a file of issues that was written before Assignee existed. What does FileIssues make of it now?
choice: An error, because a value is missing
choice: Issues that nobody has
answer: Issues that nobody has
explain: The = null at the end is used when a value isn't there, for the JSON reader as well. A new fact that may be missing is a gentle change. If you had written int Assignee without a default, every old issue would belong to person 0, whom nobody knows.
```

```check
contains board/src/Board.Domain/Tracker.cs "public Issue Assign(int number, Person person)" -- Tracker should have an Assign that takes a Person.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, tempfile; p = pathlib.Path('../board/src/Board.Storage/Board.Storage.csproj').resolve().as_posix(); d = pathlib.Path(tempfile.mkdtemp()); (d / 'old.json').write_text('[{~Number~:1,~Title~:~door~,~OpenedAt~:~2026-12-26T09:00:00+00:00~,~ClosedAt~:null}]'.replace('~', chr(34))); f = d / 'probe.cs'; code = 'using Board.Storage; var i = new FileIssues(args[0]).All()[0]; Console.WriteLine(i.Title + ~ ~ + (i.Assignee is null));'; f.write_text('#:property PublishAot=false' + chr(10) + '#:project ' + p + chr(10) + code.replace('~', chr(34)), encoding='utf-8'); r = subprocess.run(['dotnet', 'run', str(f), str(d / 'old.json')], capture_output=True, text=True); print(r.stdout.strip() or r.stderr.strip()[-400:])\"" stdout="door True" -- A file from before should still be read, with issues that nobody has.
```

## What assigning must do {#what-assigning-must-do}

Before you write it, say when it's right. Create `tests/Board.Domain.Tests/AssignTests.cs`:

```csharp file=board/tests/Board.Domain.Tests/AssignTests.cs
namespace Board.Domain.Tests;

public class AssignTests
{
    private readonly MemoryIssues issues = new();
    private readonly HandClock clock = new();
    private readonly Tracker tracker;
    private readonly Person ada = new(4, "Ada");
    public AssignTests() => tracker = new Tracker(issues, clock);

    [Fact]
    public void An_assigned_issue_is_kept_with_the_persons_number()
    {
        var opened = tracker.Open("The door sticks");
        clock.Now += TimeSpan.FromDays(1);
        Assert.Equal(opened with { Assignee = 4 }, tracker.Assign(1, ada));
        Assert.Equal(4, issues.All()[0].Assignee);
    }

    [Fact]
    public void A_closed_issue_is_given_to_nobody()
    {
        tracker.Open("The door sticks");
        tracker.Close(1);
        Assert.Throws<InvalidOperationException>(() => tracker.Assign(1, ada));
    }
}
```

There are no people in these tests, only a `Person` made on the spot. That's the arrow you saved.

```check
run "cd board; dotnet test tests/Board.Domain.Tests --filter AssignTests" exit=1 stdout="Failed:     2" -- Both tests should fail for now, because Assign does nothing yet.
```

## Your turn: give it to somebody {#give-it-to-somebody}

Work out by hand what `Assign(number, ada)` has to do. Ada is person 4:

| Issue | Its state | Answer | What's kept afterwards |
|---|---|---|---|
| 1 | open, nobody has it | issue 1 with assignee 4 | the same |
| 2 | open, person 2 has it | issue 2 with assignee 4 | the same |
| 3 | closed | refuses: `InvalidOperationException` | unchanged |
| 9 | doesn't exist | refuses: `ArgumentException` | unchanged |

Compare the last two rows with what `Close` does at its start. They're the same questions, with the same answers. You could copy those five lines, and then "find an open issue, or refuse" would have two homes. Give it one, a private method that both use.

Write `Assign` in `Tracker.cs`, and change `Close` so that it shares what they have in common. The tests of `Close` tell you if you broke it.

```hints
nudge: Read Close line by line. Which lines are about closing, and which would be word for word the same in Assign?
concept: Everything up to the change is the same: find the issue, refuse if there's none, refuse if it's closed. The change itself is one "with". Saving and returning is the same again.
shape: private Issue StillOpen(int number) finds the issue and refuses twice. Close and Assign each take StillOpen(number) with { … }, save it and return it. For Assign it's Assignee = person.Number.
answer: In Tracker.cs, replace Close and Assign with:
~~~csharp
    public Issue Close(int number) => Keep(StillOpen(number) with { ClosedAt = clock.GetUtcNow() });

    public Issue Assign(int number, Person person) => Keep(StillOpen(number) with { Assignee = person.Number });

    private Issue StillOpen(int number)
    {
        var issue = issues.All().FirstOrDefault(issue => issue.Number == number)
            ?? throw new ArgumentException($"there is no issue {number}", nameof(number));
        if (issue.ClosedAt is not null)
            throw new InvalidOperationException($"issue {number} is already closed");
        return issue;
    }

    private Issue Keep(Issue issue)
    {
        issues.Save(issue);
        return issue;
    }
~~~
The slips to look for: returning the changed issue without saving it, which looks right until the page is loaded again. And new Issue(…) in place of with, which loses the day on which it was opened.
```

```check
run "cd board; dotnet test tests/Board.Domain.Tests" stdout="Passed:     9" -- The tests of Assign should pass, and those of Close and Members still.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, tempfile; p = pathlib.Path('../board/src/Board.Storage/Board.Storage.csproj').resolve().as_posix(); f = pathlib.Path(tempfile.mkdtemp()) / 'probe.cs'; code = 'using Board.Domain; using Board.Storage; var p = Path.Combine(Path.GetTempPath(), Path.GetRandomFileName()); var t = new Tracker(new FileIssues(p), TimeProvider.System); t.Open(~door~); t.Open(~milk~); t.Close(1); t.Assign(2, new Person(2, ~Sam~)); t.Assign(2, new Person(4, ~Ada~)); foreach (var n in new[] { 1, 9 }) try { t.Assign(n, new Person(4, ~Ada~)); } catch (Exception e) { Console.Write(e.GetType().Name + ~ ~); } Console.WriteLine(string.Join(~,~, new FileIssues(p).All().Select(i => i.Title + i.Assignee))); File.Delete(p);'; f.write_text('#:property PublishAot=false' + chr(10) + '#:project ' + p + chr(10) + code.replace('~', chr(34)), encoding='utf-8'); r = subprocess.run(['dotnet', 'run', str(f)], capture_output=True, text=True); print(r.stdout.strip() or r.stderr.strip()[-400:])\"" stdout="InvalidOperationException ArgumentException door,milk4" -- Assign should do what the table says for all four rows, and keep it.
```

## Which changes to prepare for {#which-changes-to-prepare-for}

A design makes some changes easy, and others hard. You can't make them all easy, because every preparation is code that has to be read, tested and carried along. So which ones?

Say a change would take 2 days to prepare for now, and 6 days if you wait until somebody asks. Waiting costs 6 days only if they do ask. If the chance is 20%, then in ten such cases you pay 6 days twice, which is 12 for ten, or 1.2 days on average:

```trace python Prepare, or wait?
now, later = 2, 6

for chance in (10, 20, 30, 40, 50):
    waiting = later * chance / 100
    print(chance, "% ->", waiting, "prepare" if now < waiting else "wait")
> Change later to 20, as for a file format that thousands of people already have on their disks. From which chance on is it worth preparing?
```

Preparing wins when `now < later × chance`, which is the same as `chance > now ÷ later`. Here that's 2 ÷ 6, a third. The numbers are guesses, but the rule tells you which guess matters: what will it cost *later*? For most code, not much more than now. For stored data, and for whatever other people build on, a lot more.

Waiting has one more advantage that isn't in the sum. When somebody does ask, you know what they want.

```predict
question: Board will surely have to store its issues in a database one day. Board has been ready for that since 03-02-03. What did the preparation cost?
choice: One interface, IIssues, which the tests needed anyway
choice: A database
answer: One interface, IIssues, which the tests needed anyway
explain: That's the best kind: nearly free now, very likely, and dear later, when file access is spread over the whole code. The chance is far above now ÷ later.
```

Add what you've decided at the end of `OWNERS.md`:

```text

### Changes

| Change | What it should touch |
|---|---|
| the issues move to a database | a new class in Board.Storage |
| show since when an issue is open | Overview |
| an issue gets a priority | Issue, Tracker, Overview |

Not prepared for, on purpose: several boards. Issue numbers would no longer be enough to find an issue, so it would touch nearly everything. We'll do it when somebody has a second board.
```

The last paragraph is the useful one. It tells the next reader that this was a decision, and it tells an agent not to "helpfully" add a `BoardId` everywhere.

```check
contains board/OWNERS.md "### Changes" -- OWNERS.md should say which changes the design prepares for.
contains board/OWNERS.md "Not prepared for, on purpose" -- OWNERS.md should say what was left out on purpose.
```

## Your turn: who has what {#who-has-what}

The last row of the table is `Overview`. It shows the open issues, and who has each of them:

```
1 The door sticks (Ada Lovelace)
2 No milk (nobody)
```

- `Overview` is a class in `Board.Domain` with one method, `Open()`. It returns an `IReadOnlyList<string>`, one line for each open issue, lowest number first, exactly as above.
- Its constructor asks for what the table allows it, in the order issues, people, and for nothing more.
- After somebody is renamed, the same `Overview` shows the new name.
- A test in `tests/Board.Domain.Tests/OverviewTests.cs` has a person renamed *after* the issue was given to them.
- Everything is committed, `OWNERS.md` too.

```predict
question: You could read the names once, in the constructor, and keep them. What would go wrong?
choice: Nothing, it would only be faster
choice: The names would have a second home, and a rename wouldn't reach it
answer: The names would have a second home, and a rename wouldn't reach it
explain: A cache is a copy. It can be worth it, but then somebody must own the question of when it's out of date. The table says "worked out each time", which has no such question.
```

```hints
nudge: Which row of the table is Overview, and what does it say about looking and about keeping?
concept: Two lists come in, issues with numbers and people with names. For each open issue, find the name that belongs to its number. Do both reads inside Open, so that every call sees what's true now.
shape: public sealed class Overview(IIssueList issues, IPeopleList people). In Open: a dictionary from number to name, with people.All().ToDictionary(p => p.Number, p => p.Name). Then issues.All(), Where ClosedAt is null, Select a line. For the assignee: issue.Assignee is int number ? names[number] : "nobody".
answer: src/Board.Domain/Overview.cs:
~~~csharp
namespace Board.Domain;

/// <summary>
/// What's to be done and who has it, for a page or a printout. It only looks:
/// names are read when they're shown, and never kept.
/// </summary>
public sealed class Overview(IIssueList issues, IPeopleList people)
{
    public IReadOnlyList<string> Open()
    {
        var names = people.All().ToDictionary(person => person.Number, person => person.Name);
        return [.. issues.All()
            .Where(issue => issue.ClosedAt is null)
            .Select(issue => $"{issue.Number} {issue.Title} ({(issue.Assignee is int number ? names[number] : "nobody")})")];
    }
}
~~~
tests/Board.Domain.Tests/OverviewTests.cs:
~~~csharp
namespace Board.Domain.Tests;

public class OverviewTests
{
    [Fact]
    public void A_new_name_is_shown_on_issues_from_before_it()
    {
        var (issues, people) = (new MemoryIssues(), new MemoryPeople());
        var (tracker, members) = (new Tracker(issues, new HandClock()), new Members(people));
        tracker.Open("The door sticks");
        tracker.Open("No milk");
        tracker.Open("The lamp hums");
        tracker.Close(3);
        tracker.Assign(1, members.Join("Ada"));
        members.Rename(1, "Ada Lovelace");
        Assert.Equal(["1 The door sticks (Ada Lovelace)", "2 No milk (nobody)"], new Overview(issues, people).Open());
    }
}
~~~
Then git add OWNERS.md src tests and git commit -m "Give issues to people, and show who has what". The slip to look for is asking for an IIssues out of habit. It works, and hands Overview a key it has no use for.
```

```check
run "cd board; dotnet test tests/Board.Domain.Tests --filter OverviewTests" stdout="Passed!" -- Overview should have a test in OverviewTests, and it should pass.
run "cd board; dotnet test" stdout="Passed!" without="Failed!" -- Every test should pass, those of Board.Storage too.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, tempfile; p = pathlib.Path('../board/src/Board.Domain/Board.Domain.csproj').resolve().as_posix(); f = pathlib.Path(tempfile.mkdtemp()) / 'probe.cs'; code = 'using Board.Domain; var i = new Issues(); var p = new People(); var o = new Overview(new Looking(i), new Seeing(p)); var t = new Tracker(i, TimeProvider.System); var m = new Members(p); t.Open(~door~); t.Open(~milk~); t.Open(~lamp~); t.Close(2); m.Join(~Sam~); t.Assign(3, m.Join(~Ada~)); Console.Write(string.Join(~|~, o.Open())); m.Rename(2, ~Eve~); Console.WriteLine(~ then ~ + string.Join(~|~, o.Open())); class Issues : IIssues { SortedDictionary<int, Issue> k = new(); public IReadOnlyList<Issue> All() => k.Values.ToList(); public void Save(Issue i) => k[i.Number] = i; } class People : IPeople { SortedDictionary<int, Person> k = new(); public IReadOnlyList<Person> All() => k.Values.ToList(); public void Save(Person x) => k[x.Number] = x; } class Looking(IIssues x) : IIssueList { public IReadOnlyList<Issue> All() => x.All(); } class Seeing(IPeople x) : IPeopleList { public IReadOnlyList<Person> All() => x.All(); }'; f.write_text('#:project ' + p + chr(10) + code.replace('~', chr(34)), encoding='utf-8'); r = subprocess.run(['dotnet', 'run', str(f)], capture_output=True, text=True); print(r.stdout.strip() or r.stderr.strip()[-400:])\"" stdout="1 door (nobody)|3 lamp (Ada) then 1 door (nobody)|3 lamp (Eve)" -- Given only an IIssueList and an IPeopleList, one Overview should list the open issues, and show a new name as soon as there is one.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../board'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print(all(f in files for f in ('OWNERS.md', 'Overview.cs', 'Members.cs', 'OverviewTests.cs')), git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit OWNERS.md, the new classes and their tests, with nothing left over.
```

**What these checks establish, and what they don't.** They run your classes, and give `Overview` nothing but the right to look. They don't check that `OWNERS.md` is true. Somebody can still give an `IIssues` to a page, and the page of decisions will go on saying that nobody does. 03-06-01 makes a program read such rules, and fail when the code breaks them. People are only kept in memory so far, too. They get a home on the disk together with the issues, in Board's database.

Now see what the design has saved. The issue has got a new field, and it's kept in a file. Which files of `Board.Storage` did you have to change?

```
git diff --stat HEAD~1 -- src/Board.Storage
```

It prints nothing.

```predict
question: An agent adds Members.Leave(number), which deletes a person who no longer uses Board. All tests pass. What would you ask?
explain: Ask what happens to the issues that hold that number. Overview looks it up, finds nothing and fails, so the whole board is gone because one person left. The delete crossed a line in the table: the person belongs to Members, and "who has it" to Tracker. Then ask what the wish really is. Perhaps the person's open issues should be given to somebody else first, and perhaps nobody should be deleted at all, only marked as gone, so that old issues still show who did the work. Those are decisions about the domain, and OWNERS.md is the place where their absence shows.
```

## What you can do now

- **A fact has one home**, and others point to it with something that never changes. A copy is right when it's a fact of its own: how things were on that day.
- **Ask who *can* change it, and not only who does.** An interface for looking and one for changing let the compiler answer.
- **Four questions make the table:** who decides, where is it kept, who may look, how does somebody else ask?
- **An arrow is saved when a part is given the answer** in place of the means to find it. `Assign` takes a `Person`, and `Tracker` needs no people.
- **Prepare for a change when its chance is above now ÷ later.** Write down what you left out on purpose.

**Next:** 03-05-02 follows one request through all these parts, with four kinds of diagram, and asks at every arrow: what if the other side doesn't answer?
