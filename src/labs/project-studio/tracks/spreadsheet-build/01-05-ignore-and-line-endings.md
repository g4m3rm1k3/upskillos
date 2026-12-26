---
title: 1.5 — What Not to Commit, and Line Endings
runtime: none
experiments: .gitignore
teaches: gitignore, secrets, line endings, wildcards
uses: environment variables, git commit
---

### The story so far

Every file in the project is committed (1.4), and `git status` says *working tree clean*: the folder matches the last commit exactly. `git diff` shows what's changed before you commit. One thing has nagged since 1.3: almost every `git add` prints *LF will be replaced by CRLF*, a warning about line endings that hasn't been explained yet.

### What this lesson builds

Two small settings files, committed with the project so that every copy of it behaves the same:

| file | contents | what it does |
|---|---|---|
| `.gitignore` | `.env` | Git never offers to commit the secrets file |
| `.gitattributes` | `* text=auto eol=lf` | every text file is stored with one kind of line ending, and the warnings stop |

Some files must never go into the history. The most important kind is a **secret**: a password, or a key that proves your server is your server. Anything committed stays in the history even after you delete the file, and once it's pushed to GitHub, anyone who can see the repository can find it.

## A file with a secret

Later in the series your server will sign share links with a secret key, read from an environment variable (lesson 0.2). During development those variables usually live in a file called `.env`. This step opens `.env`; type:

```text file=.env
SHARE_LINK_SECRET=not-a-real-secret-yet
```

It isn't a real secret yet, but treat it as one from the start.

Now look at what Git sees:

```powershell
git status
```

```text
PS C:\Users\you\Documents\spreadsheet> git status
On branch main
Untracked files:
  (use "git add <file>..." to include in what will be committed)
        .env

nothing added to commit but untracked files present (use "git add" to track)
```

Git is offering to track `.env`. One careless `git add .` (which stages everything in the folder) and the secret is in your history.

```check
file .env
```

## .gitignore

A file called **`.gitignore`** lists names Git should pretend aren't there. This step opens `.gitignore`; type:

```text file=.gitignore
.env
```

Each line is a name or pattern to ignore.

```predict
question: `.env` is still in the folder. With `.env` written in `.gitignore`, what does `git status` say about `.env` now?
choice: It's listed under Untracked files, as before
choice: Nothing: Git acts as if it isn't there
choice: That it's ignored
answer: Nothing: Git acts as if it isn't there
explain: An ignored file disappears from `git status` and from `git add .`. The file is still on disk; Git just never offers it. To find out whether, and why, a file is ignored, you have to ask (`git check-ignore`, below).
verify: if (-not (git status --porcelain --untracked-files=all | Select-String '\.env$')) { 'Nothing: Git acts as if it isn''t there' }
```

Run `git status` again:

```text
PS C:\Users\you\Documents\spreadsheet> git status
On branch main
Untracked files:
  (use "git add <file>..." to include in what will be committed)
        .gitignore

nothing added to commit but untracked files present (use "git add" to track)
```

`.env` has disappeared from the list. `.gitignore` itself is listed: it's a normal file, and it should be committed, so that every copy of the project ignores the same things.

To ask Git *why* a file is ignored:

```powershell
git check-ignore -v .env
```

```text
PS C:\Users\you\Documents\spreadsheet> git check-ignore -v .env
.gitignore:1:.env       .env
```

That reads: line 1 of `.gitignore`, the pattern `.env`, matches the file `.env`.

Commit `.gitignore`:

```powershell
git add .gitignore
git commit -m "Never commit .env, where secrets will live"
```

(`git add` prints the line-ending warning for `.gitignore` too. That stops in the next step.)

```check
git-ignored .env -- Put the line .env in .gitignore.
git-untracked .env -- .env must never be committed. If you committed it, ask for help before going on: it needs removing from the history.
git-tracked .gitignore -- Commit .gitignore: git add .gitignore, then git commit.
```

## Break it: ignoring too late {#break-it}

**Break it.** What if a file is committed first and ignored afterwards? Try that in a throwaway repository, outside your project. `Push-Location` goes to another folder and remembers the way back:

```powershell
Push-Location $env:TEMP
git init ignore-test
cd ignore-test
Set-Content keys.txt "key=1234"
git add keys.txt
git commit -m "Add keys by accident"
Set-Content .gitignore "keys.txt"
Set-Content keys.txt "key=5678"
git status --short
```

```predict
question: keys.txt is tracked, and now it's also listed in .gitignore. You've just changed it. Does git status show the change?
choice: Yes: Git goes on tracking it
choice: No: it's ignored now
answer: Yes: Git goes on tracking it
explain: .gitignore only answers one question: which untracked files should I keep quiet about? A tracked file was never in that list. So the change shows up as M keys.txt, and the next git commit -a would record the new key as well.
```

To make Git let go of the file but leave it on the disk:

```powershell
git rm --cached keys.txt
git commit -m "Stop tracking keys"
git show HEAD~1:keys.txt
```

`HEAD~1` means "one commit before this one". The last command prints `key=1234`. The file isn't tracked any more, and the key is still there for everybody who has the repository, because a commit is never changed by the ones that follow.

```predict
question: You notice that you pushed a real key to GitHub yesterday. What do you do first?
choice: Delete the file, commit and push
choice: Make the key invalid and create a new one
choice: Make the repository private
answer: Make the key invalid and create a new one
explain: Programs search GitHub for keys all day long and find a new one within minutes. You can't take back what others may have copied, but you can make it worthless. Cleaning the history comes afterwards, if at all.
```

Go back to your project, and delete the throwaway:

```powershell
Pop-Location
Remove-Item -Recurse -Force $env:TEMP\ignore-test
```

## Line endings, settled

**What a line ending is.** A text file is a row of bytes, one number per character, and "the end of a line" is one or two of those numbers. A file holding the two lines `hi` and `ok` is stored as:

| kind | the bytes, in hexadecimal | `\r` and `\n` |
|---|---|---|
| Windows (CRLF) | `68 69 0D 0A 6F 6B 0D 0A` | `h i \r \n o k \r \n` |
| macOS, Linux (LF) | `68 69 0A 6F 6B 0A` | `h i \n o k \n` |

`0A` is **LF**, *line feed*, written `\n` in Python and JavaScript strings. `0D` is **CR**, *carriage return*, `\r`, left over from typewriters, which needed two moves to start a line. The same two lines are 8 bytes one way and 6 the other. To Git, those are two different files, and a project edited on both kinds of computer would show every line as changed. You can see a file's bytes in PowerShell with `Format-Hex hello.js`.

Why two characters each? A byte is a number from 0 to 255, which makes 256 values. Hexadecimal has 16 digits, `0` to `F`, and 16 × 16 = 256: two digits cover a byte exactly, with nothing left over. `0A` is 0 × 16 + 10 = 10, and `0D` is 13.

Now count what the difference costs:

```trace python The same two lines, two files
text = ["hi", "ok"]

def stored(lines, ending):
    data = b""
    for line in lines:
        data += line.encode() + ending
    return data

windows = stored(text, b"\r\n")
linux = stored(text, b"\n")
print(len(windows), windows.hex(" "))
print(len(linux), linux.hex(" "))
print([a == b for a, b in zip(windows.split(b"\n"), linux.split(b"\n"))])
> Add a third line. By how much do the two sizes differ now?
```

The last line is the point: cut both files at `\n`, as a comparison of lines does, and **no line is equal** to its partner, because each Windows line still has a `\r` on its end. (The final `True` is the empty rest after the last ending.) Think of the diff in lesson 1.4: nothing kept, everything deleted and written again. A one-word fix would be buried in a thousand changed lines.

```predict
question: hello.js was 78 bytes long with LF endings and had 2 lines. How long would it be with CRLF?
answer: 80
explain: One extra byte for each line ending, and there are 2 of them. That also tells you how to recognise the case: if a file grew by exactly its number of lines, its endings were converted.
verify: python -c "text = (b'x' * 38 + b'\n') * 2; print(len(text.replace(b'\n', b'\r\n')))"
```

The warning you've seen on every `git add` comes from a setting Git for Windows makes for you (`core.autocrlf`). It converts line endings as files go in and out of the repository. That made sense when Windows tools needed Windows line endings, but today's editors, Node and Python all handle the single-character (LF) endings everywhere.

The professional fix is to decide line endings for the project itself, in a file called **`.gitattributes`** that's committed with the code. Then every computer that checks the project out behaves the same, whatever its settings. This step opens `.gitattributes`; type:

```text file=.gitattributes
* text=auto eol=lf
```

Why must Git detect anything? Because a picture has bytes `0D` and `0A` in it as well, and there they're colours, not line endings. Converting them would destroy the picture. So Git looks for bytes that text doesn't have, above all the byte `00`, and leaves such a file alone.

It reads: for every file (`*`), let Git detect whether it's text (`text=auto`), and give text files LF line endings (`eol=lf`), in the repository and in your folder.

```powershell
git add .gitattributes
git commit -m "Store and check out text files with LF line endings"
```

The editor here writes LF endings, so from now on `git add` has nothing to warn about.

One catch, so it doesn't puzzle you later: PowerShell's own file commands, like `Set-Content`, write Windows line endings. A file made that way gets the opposite warning (`CRLF will be replaced by LF`). That's harmless too: Git stores it with LF either way.

```check
git-tracked .gitattributes -- Commit .gitattributes.
contains .gitattributes "eol=lf"
git-clean -- Commit everything except .env (which is ignored); git status should say the working tree is clean.
```

## How the patterns are read {#how-patterns-are-read}

A `.gitignore` can have many lines, and two of them may disagree. `!` in front of a pattern means "but not this one". Git goes through all the lines, and the last one that fits decides:

```trace python Is this file ignored?
from fnmatch import fnmatch

rules = [".env", "*.tmp", "!keep.tmp"]

def ignored(path):
    name = path.split("/")[-1]
    answer = False
    for rule in rules:
        if fnmatch(name, rule.lstrip("!")):
            answer = not rule.startswith("!")
    return answer

for path in [".env", "a.tmp", "playground/b.tmp", "keep.tmp", "tmp.txt"]:
    print(path, ignored(path))
> Put "!keep.tmp" first in the list. What happens to keep.tmp, and why?
> .env.local isn't ignored yet. Which rule would cover it too, and what else would that rule cover?
```

It's the rule from lesson 1.1 once more: the last word wins. So write the general rule first and the exceptions below it.

A pattern without a `/` is compared with the file's **name**, wherever the file is. That's what the line with `split` does.

```predict
question: The .gitignore has two lines: first !keep.tmp, then *.tmp. Is keep.tmp ignored?
choice: Yes
choice: No
answer: Yes
explain: The first line says "don't ignore it", then the second line fits as well and says "ignore it". The last one that fits decides. The exception has to come after the rule it's an exception to.
```

## Your turn: ignore a whole kind of file

Programs often write **log files**, records of what they did while running, with names like `debug.log` or `server.log`. They change on every run and belong to your computer, not to the project's history.

Make Git ignore **every** file whose name ends in `.log`, in any folder of the project. Prove it: create `playground/debug.log` (anything in it), and check that `git status` doesn't list it. Ask Git why with `git check-ignore -v`. Then commit your change to `.gitignore`.

```check
git-ignored playground/debug.log -- Add a pattern to .gitignore that matches every name ending in .log.
git-ignored server.log label="a .log file at the top of the project is ignored too" -- Your pattern should match any .log file, not just debug.log.
git-ignored .env label=".env is still ignored" -- Keep the .env line in .gitignore.
git-clean -- Commit .gitignore.
```

```hints
nudge: You don't want a line per file name. You want one line that matches them all.
concept: In `.gitignore`, `*` matches any run of characters in a name: `*.tmp` matches `a.tmp`, `notes.tmp` and so on. A pattern without a `/` in it matches in every folder.
shape: One new line in `.gitignore`, under `.env`, then a commit.
answer: ~~~text
.env
*.log
~~~
~~~powershell
git commit -am "Never commit log files"
~~~
```
