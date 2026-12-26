---
title: 0.2 — How the Shell Finds Programs
runtime: none
experiments: Set a variable, then run the script
teaches: path variable, environment variables, os.environ
uses: terminal, paths
---

### The story so far

Lesson 0.1 made the project folder, `spreadsheet`, with a `playground` folder inside it for experiments. The **terminal** at the bottom of the window runs a **shell** (PowerShell), which runs programs when you type their names. You moved around with `cd`, using **relative paths**, which start from the shell's current folder. And you saw the shell fail: `pyhton --version` gave *the term 'pyhton' is not recognized*, while `python --version` worked.

### What this lesson builds

The answer to "how did the shell know where Python was?", and a way to configure a program without editing it. Two small scripts come out of it:

| script | what it prints | what changes its output |
|---|---|---|
| `greet.py` | `Hello, stranger`, or `Hello, Ada` | the environment variable `GREETING_NAME` |
| `playground/shout.py` (your turn) | `NOTHING TO SHOUT`, or `HELLO` | the environment variable `SHOUT_TEXT` |

"Command not found" is one of the most common problems in a developer's day, and every tool you install in this bootcamp (Node, Git, .NET) depends on the search this lesson explains. **Environment variables**, settings every program you start can read, are how your server will read its secrets later.

## Where is python?

Programs are files. `python` is a file called `python.exe` somewhere on your disk. Ask PowerShell which file it runs:

```powershell
(Get-Command python).Source
```

```text
PS C:\Users\you\Documents\spreadsheet> (Get-Command python).Source
C:\Users\you\AppData\Local\Microsoft\WindowsApps\python.exe
```

Yours may be somewhere else, depending on how Python was installed. `Get-Command` looks a command up without running it, and `.Source` asks for the file it found.

(On macOS: `which python3`. On a Mac, Python is usually `python3`, not `python`.)

## PATH: the list of places to look

The shell doesn't search your whole disk. It looks in a short list of folders, in order, and runs the first matching program it finds. That list is called **PATH**.

```powershell
$env:Path -split ';'
```

PATH is stored as one long piece of text with the folders separated by `;`. `-split ';'` cuts it at each `;` so you get one folder per line. Part of the output looks like this (yours will be different):

```text
C:\Windows\system32
C:\Windows
C:\Windows\System32\WindowsPowerShell\v1.0
C:\Program Files\Git\cmd
C:\Program Files\dotnet
C:\Users\you\AppData\Local\Microsoft\WindowsApps
```

Find the folder from the previous step (the one holding `python.exe`). It's in the list, which is why `python` works. `pyhton` failed because no folder in the list has a `pyhton.exe`.

**The search, one folder at a time.** When you type `python`, the shell goes down the list in order, and in each folder asks "is there a program called `python` here?" (On Windows, a program file ends in `.exe`, so it's looking for `python.exe`.) Be the shell:

```figure
name: shell/PathSearch
caption: Search for `python`, then `pyhton`, then `node`. A ticked folder is on PATH.
props: {"command": "python"}
```

```predict
question: Two folders on PATH each hold a `python.exe`. You type `python`. Which one runs?
choice: The newer version
choice: The one in the folder nearer the top of the list
choice: Neither: the shell reports a conflict
answer: The one in the folder nearer the top of the list
explain: The shell stops at the first match and never looks at the rest, so it doesn't know there is a second one. That is how you can install a new Python and still run the old one. In the figure, move `C:\Python39` to the top with its arrow and search again.
```

Two consequences you'll meet: **the order matters**, and **a folder that isn't in the list is never searched**, however many programs it holds. For `pyhton`, no folder says yes, the list runs out, and the shell gives up with *not recognized*.

This is what *installing a command-line tool* means: the installer copies the program somewhere and adds that folder to PATH. When a tutorial says a tool "isn't on your PATH", it means the program exists but its folder isn't in this list.

## The search as a program {#the-search-as-a-program}

The list is one text, cut at each `;`. The search is a loop that stops at its first hit:

```trace python Which python runs?
disk = {
    r"C:\Windows": ["notepad.exe"],
    r"C:\Python39": ["python.exe"],
    r"C:\Python313": ["python.exe", "pip.exe"],
}
PATH = r"C:\Windows;C:\Python39;C:\Python313"

def find(command):
    for folder in PATH.split(";"):
        if command + ".exe" in disk[folder]:
            return folder
    return "not recognized"

for command in ["python", "pip", "pyhton"]:
    print(command, "->", find(command))
> python and pip come from two different folders. What could go wrong when you run pip install?
> Change the order in PATH so that they come from the same one.
```

The output shows a real trap: `python` is one version, and `pip` belongs to another. You install a library, and your script still can't find it. Both commands worked. They just weren't about the same Python. (`python -m pip install …` avoids it: it asks *this* Python for *its* pip.)

Why `;` and not a comma or a space? The separator must be something that doesn't turn up inside a folder's name. `C:\Program Files` has a space in it. macOS uses `:`, and Windows can't, since every one of its paths has a `:` after the drive letter.

```predict
question: You write a program tool.exe and stand in its folder. In PowerShell you type tool. What happens?
choice: It runs, because it's right there
choice: Not recognized: this folder isn't on PATH
answer: Not recognized: this folder isn't on PATH
explain: PowerShell doesn't look in the current folder, and says so in its message. You have to write .\tool, a path. That's a protection: otherwise somebody could put a harmful program called git.exe into a folder you downloaded, and it would run when you typed git there.
```

## Environment variables

PATH is one **environment variable**: a named piece of text that the shell keeps and hands to every program it starts. There are many others. Try one:

```powershell
$env:USERNAME
```

```text
PS C:\Users\you\Documents\spreadsheet> $env:USERNAME
you
```

In PowerShell, `$env:` followed by a name reads that environment variable. (On macOS it's `$` followed by the name: `echo $USER`.)

Programs read these too. Your Python scripts can, with `os.environ`. This step has opened a new file, `greet.py`, in the editor. It doesn't exist on disk yet; it appears (and shows up in the file tree) as soon as you start typing. Type this into it:

```python file=greet.py
import os

name = os.environ.get("GREETING_NAME", "stranger")
print("Hello,", name)
```

### What it does

`os.environ` is a dictionary of the environment variables Python was given. `.get("GREETING_NAME", "stranger")` reads the variable `GREETING_NAME`, or gives `"stranger"` if there isn't one, exactly like `.get` on any Python dictionary.

The editor saves as you type: there's no Save button to remember, and the file on disk is always what you see.

```check
file greet.py -- Type the code into greet.py in the editor; the file is created when you start typing.
contains greet.py "os.environ.get(\"GREETING_NAME\"" -- Type the code into greet.py exactly as shown.
run "python greet.py" stdout="Hello, stranger" os=windows
run "python3 greet.py" stdout="Hello, stranger" os=mac
run "python3 greet.py" stdout="Hello, stranger" os=linux
```

## Set a variable, then run the script

Run the script, set a variable, and run it again:

```powershell
python greet.py
$env:GREETING_NAME = "Ada"
python greet.py
```

```text
PS C:\Users\you\Documents\spreadsheet> python greet.py
Hello, stranger
PS C:\Users\you\Documents\spreadsheet> $env:GREETING_NAME = "Ada"
PS C:\Users\you\Documents\spreadsheet> python greet.py
Hello, Ada
```

The script didn't change, but its output did, because Python received a different environment. (On macOS: `export GREETING_NAME="Ada"`, then `python3 greet.py`.)

A variable set this way lives in this terminal's shell. Before you press **Restart** above the terminal, which starts a new shell, predict:

```predict
question: You set `GREETING_NAME` to `Ada` in this terminal. After **Restart**, what does `python greet.py` print?
choice: Hello, Ada
choice: Hello, stranger
choice: An error, because the variable was deleted
answer: Hello, stranger
explain: Each new shell starts with a fresh copy of the environment it was given when it started. `$env:GREETING_NAME = "Ada"` changed only the old shell's copy, which ended with it. The script's `.get(..., "stranger")` then supplies the default, so there's no error.
verify: python greet.py
```

Press **Restart** and run `python greet.py` again: it's back to `Hello, stranger`.

Who holds which copy is the whole story, so play it through:

```figure
name: shell/EnvironmentCopies
caption: Set it, run the script, then restart the terminal and run it again. How could a new terminal ever have the variable? Use the button that saves it.
props: {"saved": true}
```

That's also why, after you install a new tool, an old terminal can't find it: it's still using the PATH it was given when it started. Opening a new terminal (here: **Restart**) fixes it. You'll need that in the next lesson.

**Break it.** PATH is a variable like any other, and this terminal has its own copy. So you can empty it and do no lasting harm:

```powershell
$env:Path = ""
python --version
pwd
```

(On macOS: `PATH=""`.)

```predict
question: With PATH empty, which of the two commands still works?
choice: Both
choice: python --version
choice: pwd
choice: Neither
answer: pwd
explain: `python` is a file on the disk, and the shell now has no folders to look in, so it's *not recognized*, though Python is still installed. `pwd` isn't a separate program. It's built into the shell, so there's nothing to search for.
```

Now repair it. You don't need to type the old list back in: press **Restart**. The new shell gets a fresh copy of the computer's PATH, and `python --version` works again.

```check
run "$env:GREETING_NAME = 'Ada'; python greet.py" stdout="Hello, Ada" os=windows label="greet.py reads GREETING_NAME"
run "GREETING_NAME=Ada python3 greet.py" stdout="Hello, Ada" os=mac label="greet.py reads GREETING_NAME"
run "GREETING_NAME=Ada python3 greet.py" stdout="Hello, Ada" os=linux label="greet.py reads GREETING_NAME"
```

## Why programs use environment variables

Later in this series your server will need a secret: a key for signing links that only the server should know. You'll never write that secret into a source file, because source files get shared and pushed to GitHub. The server will read it from an environment variable, set on the computer it runs on.

The same script, configured from outside without editing it: that's what environment variables are for.

```quiz
? You run `$env:API_KEY = "abc"` in one terminal. A server that was already running in another terminal reads `API_KEY`. What does it find?
- abc
  > That would need all programs to share one set of variables. Each has its own copy.
* Whatever it was given when it started
  > Its copy was made when it started, from its own terminal's copy. Nothing you set later, anywhere, reaches it.
- An error, because two terminals can't use the same name
  > Names can repeat freely. The two copies have nothing to do with each other.
> So after changing a server's settings, you restart the server.
```

## Your turn: a script configured from outside

Write `playground/shout.py`. It reads an environment variable called `SHOUT_TEXT` and prints it in capital letters. When `SHOUT_TEXT` isn't set, it prints `NOTHING TO SHOUT`.

Try it both ways in the terminal: once as it is, and once after setting `$env:SHOUT_TEXT = "hello"`.

```check
file playground/shout.py -- Create shout.py inside the playground folder (the New file button above the files, or right-click playground).
run "python playground/shout.py" stdout="NOTHING TO SHOUT" os=windows label="with SHOUT_TEXT unset, it prints NOTHING TO SHOUT"
run "python3 playground/shout.py" stdout="NOTHING TO SHOUT" os=mac label="with SHOUT_TEXT unset, it prints NOTHING TO SHOUT"
run "python3 playground/shout.py" stdout="NOTHING TO SHOUT" os=linux label="with SHOUT_TEXT unset, it prints NOTHING TO SHOUT"
run "$env:SHOUT_TEXT = 'hello'; python playground/shout.py" stdout="HELLO" os=windows label="with SHOUT_TEXT=hello, it prints HELLO"
run "SHOUT_TEXT=hello python3 playground/shout.py" stdout="HELLO" os=mac label="with SHOUT_TEXT=hello, it prints HELLO"
run "SHOUT_TEXT=hello python3 playground/shout.py" stdout="HELLO" os=linux label="with SHOUT_TEXT=hello, it prints HELLO"
```

The checks try one word. Try a sentence of your own too: `$env:SHOUT_TEXT = "build it, then break it"`.

```hints
nudge: `greet.py` already reads a variable with a default. Start from what it does.
concept: Python strings have `.upper()`, which gives a capital-letter copy: `"hello".upper()` is `"HELLO"`. The default in `.get(name, default)` is used exactly when the variable isn't set.
shape: One line reads the variable, giving the default text when it's missing. One line prints that value in capitals. (If the default is already in capitals, `.upper()` leaves it alone.)
answer: ~~~python
import os

text = os.environ.get("SHOUT_TEXT", "nothing to shout")
print(text.upper())
~~~
```
