# Bench Club · From first shift to technical lead

This is a proposed expansion of the [apprenticeship design](../../apprenticeship-design.md). The [first shift](README.md) is playable manually. The later assignments and mentor behaviour below are a design for Project Studio. No simulated coworker can certify professional seniority.

## Who decides what's next?

Mina recommends one job and tells you why. You can take it, follow a curiosity or ask for a harder version. The mentor remembers what you demonstrated, where you needed help and a question to revisit. No shopping through a catalogue before you can start.

For example, after the room change Mina says, “You found the right file. We still don't know whether the team can reproduce your result. Let's get a second copy running from your notes.” If you already did that independently, she offers the next customer problem instead.

| What happened | Mentor's next move | When to rejoin |
|---|---|---|
| You got stuck before the page loaded | Pair on folders, quotes, PATH and foreground processes. Practise from a folder with spaces. | Start and stop the site from a new terminal. |
| You made the change by following instructions | Ask you to change a second listing with only the customer's message. | Show which listing stayed unchanged. |
| You solved it independently | Hand you a teammate's small change with a wrong time hidden in the diff. | Explain what you'd approve and what you'd ask them to fix. |
| You want to know how it works | Follow the request from browser to socket to file. Open From Codes Up for the network and storage models. | Predict which log will change and test it on the real site. |
| You can explain it but haven't built it | Give you an empty folder and the previous site's acceptance criteria. Let you consult your notes. | Serve a new page and diagnose one deliberately wrong address. |

Record evidence separately for **did with help**, **did alone**, **used in a different setting** and **helped someone else do it**. A correct guess earns a follow-up experiment. A learner can be independent in JavaScript and paired on Git. Skip a walkthrough when the learner can already do the job. Revisit fragile skills during later work.

## The opening week

These are suggested shifts, with room to stay on an interesting problem. Each starts with a human request and ends with something another person can use.

| Incoming message | What you do | What Mina teaches along the way | Evidence |
|---|---|---|---|
| Jo says the room is wrong. | [Run and fix the listing.](README.md) | Shell, process, port, request, response, HTML. | A verified local fix and an accurate handoff. |
| “Can everyone see today's classes in one place?” | Build a separate schedule page from a blank file. Link it and serve it. | Relative links, routes, CSS layout, keyboard navigation, reading server logs. | Someone can get there and back using the keyboard. Unknown paths still fail. |
| “My copy doesn't have your changes.” | Work in a dedicated practice repository. Read a diff, make a small branch and commit, review a teammate's conflicting room edit. | Working tree, snapshot, branch, merge, why a local commit doesn't publish anything. | A second checkout works using only your setup notes. |
| “The poster says B. The site says D.” | Put the schedule in one data file. Serve it as JSON and render it on both pages. | Arrays, identifiers, asynchronous requests, loading, empty and error states. | One edit updates both pages. A failed request gives a useful message. |
| “The projector laptop has no editor. Can we still check the schedule?” | Give support a command that reads the running schedule. Try the equivalent in the other shell when available. | Standard output, objects versus text, pipes, exit status and quoting. | A teammate can identify the room without opening the page. |

**Friday wildcard.** A class is cancelled ten minutes before doors open. Pick the smallest useful intervention. You can change the site, produce a printable sign or give reception a verified list. Explain who still won't hear about it. The next shift starts with the consequence of that choice.

## How responsibility grows

Keep the booking service as a familiar home base. Cross the rows below in different orders when the work permits. Each row includes a new context so familiarity with the codebase can't carry the whole assessment.

| Responsibility | Assignment at Bench Club | Transfer challenge and evidence |
|---|---|---|
| Work independently on a computer | Set up a clean copy, find logs, inspect environment settings, locate a port conflict and document recovery. | Help a colleague on the other OS by asking for observations, without taking their keyboard. |
| Contribute safely | Reproduce a date bug, write a failing test, fix it and respond to review. | In an unfamiliar small repository, trace an entry point, change one behaviour and explain the diff. |
| Own a feature | Take reservations end to end. Start with a form and a server, add persistent storage, then handle two people claiming the last seat. | Build a tool-lending checkout. Demonstrate that competing requests cannot both succeed for one tool. |
| Operate a service | Move from localhost to a disposable Linux practice host. Start a service, configure its environment, inspect logs, deploy a version, check health and roll back. | Recover a broken staging release using evidence. Explain the boundaries between DNS, TLS, proxy, process and database. |
| Design a change | Add a second notification channel using the [existing pilot](../../apprenticeship-design.md#8-one-complete-assignment-as-a-pilot). Compare a function with a larger abstraction. | A provider times out after accepting a message. Design a retry policy and show how duplicate sends are handled. |
| Own an ambiguous outcome | “Bookings are slow.” Clarify who is affected, measure latency, compare query and network costs and choose a reversible improvement. | Review another team's proposed rewrite. Recommend an experiment that could change your mind. |
| Act as senior engineer | Lead an incident when bookings succeed but confirmations lag. Assign investigation, keep support informed and coach a junior through a regression test. | Produce a timeline, an impact estimate, a recovery check and follow-up owners. Check later whether the fix worked. |
| Lead a team | Open a second venue while the first stays live. Negotiate scope, sequence a data migration, divide ownership and set rollback criteria. | Hand the rollout to a teammate. They must be able to pause it without you. Replan when the date moves and a teammate becomes unavailable. |

### A lead-level decision to practise

> “We promised the second venue Friday. Existing bookings don't have a venue field. Support can handle manual changes for one afternoon. What can we safely release?”

First ask which bookings are unambiguous and what a wrong assignment costs. Request a data sample. Choose a scope, name what waits and give each teammate a deliverable plus a decision they own. Brief support in plain language. Halfway through, learn that a historical import mixed both venues.

Review the response against observable outcomes. Can old clients still book? Are ambiguous records held for review? Does someone know when to stop the rollout? Can the team explain the revised promise to customers? A smaller release can score better than a clever migration. Find a real peer to challenge the plan when possible.

## What the mentor leaves behind

Each shift adds a short entry to a searchable notebook. Keep the learner's words alongside the mentor's example. A command entry includes the shell, starting folder, purpose, expected signal, common failure and how to undo or stop it. Keep credentials and personal data out of saved examples.

**Example entry — “The site won't open”**

1. Check the address and the port printed by the server. Watch the terminal while reloading.
2. A 404 means an HTTP server answered. Check its route and whether it was the intended server. A refused connection sends me to the listener first.
3. Use the [port and request commands](README.md#minas-pocket-notes). Look for the process I started. Stop only my own foreground copy with Ctrl+C.
4. Next time, try diagnosing a successful page request with a failed data request. Which entry in Network matters?

## What to reuse and what to build

| Existing resource | Use in the shift |
|---|---|
| [Junior to senior](../../../src/paths/catalog/junior-to-senior.js) and [Build a web app](../../../src/paths/catalog/build-for-the-web.js) | Index of explanations and exercises. Return to the exact work item after a detour. |
| [Project Studio](../../../src/labs/project-studio/meta.js) | Real project files, diffs and checks on desktop. Use a separate disposable project per learner. Keep a readable manual route for web users. |
| [From Codes Up](../../../src/labs/from-codes-up/curriculum.js) | Explore mechanisms underneath today's problem. Label where the teaching machine differs from the real one. |
| [Terminal Hub](../../../src/tools/terminal-hub/TerminalHub.jsx) | Existing language and Git practice. Add separate guided PowerShell and zsh practice with real-terminal handoffs. |
| [Data concurrency](../../../src/labs/project-studio/tracks/data-concurrency/) and [migrations](../../../src/labs/project-studio/tracks/data-migrations/) | Reuse database exercises when the last seat or second venue makes them relevant. |

**First implementation target.** Put the first shift and its alternatives in Project Studio. Detect a correct room, an accidental time change and an unknown route that incorrectly succeeds. Show different mentor feedback for each. Save the command note and the learner's preferred shell. On return, offer a specific next assignment based on the evidence. Test whether a new learner can diagnose a different missing page without repeating the walkthrough before expanding the company simulation.
