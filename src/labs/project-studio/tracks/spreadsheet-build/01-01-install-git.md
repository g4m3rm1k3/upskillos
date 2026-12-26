---
title: 1.1 — Install Git and Introduce Yourself
runtime: none
teaches: git, git config, git alias, config files
uses: terminal, path variable
---

### The story so far

Sprint 0 set up the workbench. The project folder, `spreadsheet`, holds four small programs (`hello.py`, `hello.js`, `greet.py` and `exit-code.js`) and a `playground` folder for experiments. You run programs from the terminal, the shell finds them through **PATH**, and every program ends with an **exit code**: `0` for success, anything else for failure. Node is installed, so you can run JavaScript as well as Python.

### What this lesson builds

Git, installed, and told who you are. What you type in this lesson ends up as a small text file of settings, which by the end will hold exactly this (with your own name and email):

```text
[user]
	name = Ada Lovelace
	email = ada@example.com
[init]
	defaultBranch = main
[alias]
	lg = …
```

The last section is your Your turn: a shortcut, `git lg`, that you'll work out yourself and use for the rest of the bootcamp.

### Why Git

Your project folder has four small files in it. Soon it will have dozens, and you'll change them every day. Some changes will break things, and you'll want to know exactly what changed and to get back to the last version that worked.

**Git** does that. It records snapshots of your project, called **commits**, each with a note saying what changed and why. You can compare any two snapshots, go back to an old one, and try an idea on the side without disturbing the version that works. Almost every software team uses it.

This sprint teaches Git from the start, using your own project. In this lesson you install it and tell it who you are.

## Is Git installed?

```powershell
git --version
```

```text
PS C:\Users\you\Documents\spreadsheet> git --version
git version 2.52.0.windows.1
```

If you see a version, Git is installed; skip to **Tell Git who you are**. If you get *The term 'git' is not recognized…*, install it in the next step. (On macOS, typing `git` offers to install Apple's command-line tools, which include Git. Accept, then skip the next step.)

## Install Git for Windows

1. Open **https://git-scm.com** and download Git for Windows.
2. Run the installer. Its pages ask many questions; the defaults are fine except for two:
   - **Choosing the default editor used by Git**: the default is *Vim*, an editor that is hard to use until you learn it, and even hard to quit. Pick **Notepad** from the list instead. (Git sometimes opens an editor for you to type a message in; this decides which one.)
   - **Adjusting the name of the initial branch in new repositories**: choose **Override the default branch name** and leave it as `main`. (Lesson 1.7 explains branches.)
3. When it finishes, press **Restart** above the terminal (lesson 0.2: a new terminal gets the new PATH) and run `git --version` again.

## Tell Git who you are

Every commit records who made it. Git needs your name and email address before it will make one, so set them now. Use your own name and email in place of these:

```powershell
git config --global user.name "Ada Lovelace"
git config --global user.email "ada@example.com"
```

Both commands print nothing when they work. Check what Git stored:

```powershell
git config --global user.name
```

```text
PS C:\Users\you\Documents\spreadsheet> git config --global user.name
Ada Lovelace
```

`git config` reads and changes Git's settings. `--global` means "for every project on this computer", so you only do this once. Given a setting's name and a value it stores the value; given just the name it prints the current value.

Notice what Git did *not* do: it didn't ask for a password, and it didn't check that you're Ada. It can't. Git was built to work with no server at all, so there's nobody to ask. Your name is text that gets written into each commit, nothing more.

```predict
question: Somebody sets user.name to your name on their own computer and makes a commit. What does Git do?
choice: Refuses: the name belongs to somebody else
choice: Records the commit under your name
choice: Records it, but marks it as unverified
answer: Records the commit under your name
explain: The name is a claim, not a proof. When it matters who made a commit, people add a digital signature to it, and GitHub then shows it as Verified. GitHub does check who you are, but only when you push: that's about who may upload, not about whose name is in the commits.
```

**Your name and email become public** in every commit you push to GitHub (lesson 1.8). If you'd rather not publish your email, GitHub gives every account a private address of the form `12345+username@users.noreply.github.com`, shown under *Settings → Emails*. You can use that one here, now or later.

```check
git-config user.name -- Run git config --global user.name "Your Name"
git-config user.email -- Run git config --global user.email "you@example.com"
```

## Name the first branch main

One more setting. When Git starts a new project it creates a first **branch** (a line of work; lesson 1.7). Git for Windows names it `master` unless told otherwise; GitHub and most teams now use `main`. Set the default so your projects match:

```powershell
git config --global init.defaultBranch main
```

```check
run "git config --global init.defaultBranch" stdout="main" label="new repositories start on a branch called main" -- Run git config --global init.defaultBranch main
```

## Two answers to one question {#two-answers}

On Windows, you've just given a second answer to a question that had one already. Ask for all of them:

```powershell
git config --show-scope --get-all init.defaultBranch
```

```text
PS C:\Users\you\Documents\spreadsheet> git config --show-scope --get-all init.defaultBranch
system  master
global  main
```

(If you chose `main` in the installer, both lines say `main`.) Git reads its settings from three places, always in this order:

| scope | whose settings | where |
|---|---|---|
| **system** | everybody on this computer | Git's own installation folder |
| **global** | yours, in every project | your user folder |
| **local** | this one project's | inside the project |

Here's the rule for which answer counts, as a program:

```trace python Which setting wins?
scopes = [
    ("system", {"init.defaultBranch": "master", "core.autocrlf": "true"}),
    ("global", {"init.defaultBranch": "main", "user.name": "Ada Lovelace"}),
    ("local", {"user.name": "Ada at Work"}),
]

def setting(name):
    answer = None
    for scope, values in scopes:
        if name in values:
            answer = values[name]
    return answer

for name in ["init.defaultBranch", "user.name", "core.autocrlf"]:
    print(name, "=", setting(name))
> Turn the list round, so that system is read last. Which answers change?
```

There's no `break` in that loop. That's the whole rule: every file is read, and **the last one that says something wins**.

Why this order, and not the other way round? It goes from the widest to the narrowest. A setting for one project was made by somebody who knew about that project, so it should beat a setting made for all of them. You'll meet the same order again and again: in the CSS of sprint 2, in VS Code's settings, in npm's.

Compare it with PATH in lesson 0.2. That search stops at the **first** hit, because it needs one program to run. This one needs the most particular answer, so it goes on to the end.

```predict
question: At work you need another email address, but only in one project. Which command do you run inside that project?
choice: git config --global user.email "ada@work.example"
choice: git config user.email "ada@work.example"
answer: git config user.email "ada@work.example"
explain: Without --global, Git writes to the project's own file. That file is read last, so it wins there, and every other project keeps your usual address. With --global you'd have changed all of them.
```

## An experiment: where settings live {#where-settings-live}

`git config --global` stored your name somewhere. Before you look, predict:

```predict
question: Where does Git keep the settings you just made?
choice: A plain text file in your home folder
choice: A database inside Git's installation
choice: The Windows registry
answer: A plain text file in your home folder
explain: Git's global settings are a short text file called `.gitconfig`, in your user folder. Most developer tools keep their settings in plain text like this, so they can be read, edited, copied to a new computer, and even kept in Git themselves.
verify: if ((git config --global --list --show-origin | Select-Object -First 1) -match '^file:') { 'A plain text file in your home folder' }
```

Ask Git where it read each setting from:

```powershell
git config --global --list --show-origin
```

```text
file:C:/Users/you/.gitconfig    user.name=Ada Lovelace
file:C:/Users/you/.gitconfig    user.email=ada@example.com
file:C:/Users/you/.gitconfig    init.defaultbranch=main
```

`--show-origin` puts the file each setting came from in front of it. Open that file in Notepad (`notepad $HOME\.gitconfig`) and you'll see your settings as plain text, in sections like `[user]`. Close it without changing anything: `git config` is the safe way to edit it, because it can't leave a typo that breaks every Git command.

## Break it: a setting nobody reads {#break-it}

**Break it.** Misspell a setting's name on purpose:

```powershell
git config --global user.nmae "Ada"
```

```predict
question: There is no setting called user.nmae. What does Git say?
choice: An error: unknown setting
choice: Did you mean user.name?
choice: Nothing at all
answer: Nothing at all
explain: It stores the value and ends with exit code 0, success. No part of Git will ever read it.
```

Look for yourself, then take it out again:

```powershell
git config --global --list
git config --global --unset user.nmae
```

Is that a bug in Git? Think about how it could tell. Other programs keep their settings in this file too, and in the next step you'll make up a name of your own. A program that lets you invent names can't also tell you that you misspelled one. So the check is left to you, and it's cheap: after you set something, **read it back**, as you did with `user.name`.

That's worth remembering for every settings file you'll ever edit. When a setting seems to have no effect, the first question isn't "why is the program ignoring me?" It's "did I spell it the way the program does?"

## Your turn: a shortcut of your own

`git log` (lesson 1.3) shows the history. You'll look at it constantly, and two options make it far more useful:

- `--oneline` shows one line per commit;
- `--graph` draws lines showing how branches split and join (lesson 1.7).

Git lets you name a shortcut for any Git command. It's called an **alias**, and it's a setting like the others:

```text
git config --global alias.<shortcut> "<the rest of a git command>"
```

After that, `git <shortcut>` runs `git <the rest of a git command>`.

What Git does with an alias is a replacement of one word. Here it is with another shortcut, `st`:

```trace python What Git does with an alias
aliases = {"st": "status --short"}

def expand(typed):
    git, first, *rest = typed.split()
    if first in aliases:
        first = aliases[first]
    return " ".join([git, first, *rest])

print(expand("git st"))
print(expand("git st playground"))
print(expand("git status"))
> Why does "playground" end up after --short, and not before it?
```

Whatever you type after the shortcut stays on the end, so an alias can still take a file name or one more option.

Make `git lg` show the log with both options. It won't have any commits to show until lesson 1.3; try it then.

```check
run "git config --global alias.lg" stdout="log" label="git lg is an alias for git log" -- Set alias.lg with git config --global.
run "git config --global alias.lg" stdout="--oneline" label="it uses --oneline"
run "git config --global alias.lg" stdout="--graph" label="it uses --graph"
```

```hints
nudge: The command after the shortcut's name is everything you'd type after `git`.
concept: An alias's value is a Git command without the word `git`, in quotes because it has spaces in it. Options can go in any order.
shape: `git config --global alias.lg "..."`, with `log` and the two options inside the quotes.
answer: ~~~powershell
git config --global alias.lg "log --oneline --graph"
~~~
```
