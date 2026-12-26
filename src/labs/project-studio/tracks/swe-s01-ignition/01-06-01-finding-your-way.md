---
title: Finding Your Way: Folders, Paths, Permissions and Help
runtime: python
---

Since the first lesson you've typed `cd kit` and `.venv/bin/python count.py samples/hello.txt` without anyone explaining what those words do to the computer. They work, as long as you're in the right folder. Run the same command one folder up, and `samples/hello.txt` doesn't exist. This lesson starts module 1.6, on the tools around your code, with the one every other tool runs inside: the **shell**, the program in your terminal that reads commands and runs them. It explains the idea that makes "the right folder" matter, how paths are written and looked up, who may read and change a file, and how to ask any command how to use it, which Kit's own tools can't yet answer.

**By the end you can:**

- Say what a program's working folder is, and predict where a relative path leads from it.
- Move around and make, copy and move files from a terminal, in PowerShell on Windows and in zsh or bash on macOS and Linux.
- Read Unix permissions (`rwxr-xr-x`), relate them to 01-03-02's permission bits, and say what Windows does instead.
- Find and read a command's usage line, and give Kit's tools a `--help` that follows the conventions.

**You need:** Kit as module 1.5 left it, including `kitargs.py` (01-05-01) and `tree.py` (01-05-02). Commands run inside `kit` unless a step says otherwise.

## Where am I?

Every running program has a **working folder** (also called the current directory). It's where the program was started from, not where its file is. Any path that doesn't start from the top of the file system, such as `samples/hello.txt`, is a **relative path**: it's looked up starting from the working folder. A path that does start from the top, such as `C:\Users\you\swe\kit\samples\hello.txt` on Windows or `/Users/you/swe/kit/samples/hello.txt` on macOS, is an **absolute path**, and means the same file from anywhere.

```predict
question: Which of these means the same file wherever you run the command from?
choice: samples/hello.txt
choice: /Users/you/swe/kit/samples/hello.txt
choice: ./hello.txt
answer: /Users/you/swe/kit/samples/hello.txt
explain: It starts from the top, so nothing is left to be filled in. The other two are finished by the working folder. In the last one, . means the working folder itself.
```

**Why have a working folder at all?** The system could insist on the whole path every time. Two things would go wrong. You'd type `C:\Users\you\swe\kit\samples\hello.txt` forty times a day. And every command in this course would be wrong on every computer but one, because nobody else has your folders. `samples/hello.txt` works on any machine that has a `kit`, wherever it was put. A relative path is an address with the common part left out, and the working folder is where the common part is kept.

It belongs to the *program*, not to the computer. Two terminals can be in two different folders, and a program you start gets its own copy of the folder you were in.

```figure
name: shell/Folders
caption: Before each command, say where you'll be. Then use what you see to get from blockfall to the notes folder in one cd.
props: {"tree": {"Users": {"you": {"swe": {"kit": {"count.py": "", "where.py": "", "samples": {"hello.txt": "", "app.log": ""}, "notes": {}}, "blockfall": {"index.html": "", "game.js": ""}}}}}, "start": ["Users", "you", "swe", "kit"], "root": ["Users", "you", "swe"], "commands": ["cd samples", "cd ..", "cd ../blockfall", "cd ../kit/samples", "cd ../../blockfall"]}
```

This script asks both questions: where am I working, and where is this script? `os.getcwd()` is the working folder ("get current working directory"); `__file__` is the path of the script being run; `os.path.abspath(path)` turns any path into an absolute one, by looking it up from the working folder.

```python file=kit/where.py
import os

# Where am I? Two different questions, with two different answers.
print("working folder:", os.getcwd())
print("this script:   ", os.path.abspath(__file__))

# A relative path is looked up from the working folder, not from the script.
name = "samples/hello.txt"
print(name, "found:", os.path.exists(name), "->", os.path.abspath(name))
```

Save it and run it from `kit`, as usual: `.venv/bin/python where.py` (Windows: `.venv\Scripts\python where.py`). It prints three absolute paths, which differ from machine to machine. On one Windows machine:

```
working folder: C:\Users\…\swe\kit
this script:    C:\Users\…\swe\kit\where.py
samples/hello.txt found: True -> C:\Users\…\swe\kit\samples\hello.txt
```

```predict
question: Now cd samples and run the same script from there, as ../.venv/bin/python ../where.py. Will it find samples/hello.txt?
choice: Yes: the script is in kit, and samples is in kit
choice: No: the path is looked up from the new working folder
answer: No: the path is looked up from the new working folder
explain: The script hasn't moved, but the working folder has: it's now kit/samples. The relative path samples/hello.txt is looked up from there, as kit/samples/samples/hello.txt, which doesn't exist. A relative path in a program means "from wherever the program was started", which is why every command in this course says to run it inside kit.
```

Try it: `cd samples`, then `../.venv/bin/python ../where.py` (Windows: `..\.venv\Scripts\python ..\where.py`). The working folder line ends in `samples`, the script's line is unchanged, and the last line says `found: False`, pointing at a `samples` folder inside `samples`. `..` means "the folder above", so `../where.py` is `where.py` one level up. Go back with `cd ..`.

Programs that must find their own files, wherever they're run from, build the path from `__file__` instead of the working folder: `os.path.join(os.path.dirname(os.path.abspath(__file__)), "samples", "hello.txt")`. Kit's tools take paths from the user, and those should be relative to where the user is, so they rightly use the working folder.

```check
run "cd kit; .venv/Scripts/python where.py" stdout="samples/hello.txt found: True" -- Run from kit, the relative path samples/hello.txt leads to the file.
run "cd kit; .venv/Scripts/python -c \"import os, runpy; os.chdir('samples'); runpy.run_path('../where.py')\"" stdout="samples/hello.txt found: False" -- Run from kit/samples, the same relative path leads nowhere.
```

## How a path is followed {#how-a-path-is-followed}

A path isn't the name of a file. It's a set of directions: start here, go into this folder, then this one. The system follows them one name at a time. There are only four rules:

- A path that begins at the top (`/`, or `C:\`) starts from the top. Any other starts from the working folder.
- A name means "go into that".
- `..` means "come out one level".
- `.` means "stay here".

Here are the rules as code. `here` is the list of folders you're inside, outermost first:

```trace python Following a path
here = ["swe", "kit", "samples"]
path = "../../blockfall/./game.js"

for part in path.split("/"):
    if part == "..":
        here.pop()
    elif part != ".":
        here.append(part)
    print(part, "->", "/".join(here))
> Change the path to `../samples/../samples`. Where does it end? Why is that not an error?
> Put enough `..` in to go past the top. The real system stays at the top instead of failing. Which line would you change?
```

It's a stack (01-05-02): going in pushes a name, and coming out pops one. So `..` never needs to be told *which* folder is above. There's only one: the last name pushed.

```predict
question: You're in swe/blockfall. Which path leads to swe/kit/samples/hello.txt?
choice: kit/samples/hello.txt
choice: ../kit/samples/hello.txt
choice: ../../kit/samples/hello.txt
choice: ./kit/samples/hello.txt
answer: ../kit/samples/hello.txt
explain: Come out of blockfall once, and you're in swe. From there, kit, samples, hello.txt. Two ..s would come out of swe as well. With none, or with ., the path looks for a kit inside blockfall.
```

**Why is a dot needed to run a program here?** You type `./script.sh`, or `.venv/bin/python`, and never just the program's bare name from the current folder. A bare name isn't a path at all: the shell looks it up in the folders of `PATH` (01-06-02), and the working folder isn't one of them. That's for safety. Suppose it were searched, and somebody left a program called `ls` in a folder you visit. You'd go in, type `ls` to look around, and run theirs. With `./` in front it's a path, and you've said exactly which file you mean.

## Moving around

The commands you need every day, in the shells you're likely to have. PowerShell (on Windows, and the app's terminal there) provides the Unix names as **aliases**, short names for its own longer commands, so most of these work everywhere:

| What | PowerShell (Windows) | zsh or bash (macOS, Linux) |
|---|---|---|
| Show the working folder | `pwd` (`Get-Location`) | `pwd` |
| Go into a folder | `cd samples` | `cd samples` |
| Go up one level | `cd ..` | `cd ..` |
| Go to your home folder | `cd ~` | `cd ~`, or just `cd` |
| List a folder | `ls` (`Get-ChildItem`) | `ls`, and `ls -l` for details |
| Make a folder | `mkdir notes` | `mkdir notes` |
| Copy a file | `cp samples/hello.txt notes/` | `cp samples/hello.txt notes/` |
| Move or rename | `mv old.txt new.txt` | `mv old.txt new.txt` |
| Show a text file | `cat notes.txt` | `cat notes.txt` |
| Delete a file | `rm notes.txt` | `rm notes.txt` |

```predict
question: There are two different files, a.txt and b.txt. You run cp a.txt b.txt. What happens to what was in b.txt?
choice: It's gone: b.txt is now a copy of a.txt
choice: The shell asks before it replaces it
choice: The new text is added at the end
answer: It's gone: b.txt is now a copy of a.txt
explain: Nothing is asked and nothing is kept. These commands were made to be run from scripts, where there's nobody to answer. mv does the same in a Unix shell; in PowerShell, mv refuses if the name is taken.
```

Some rules that save time and mistakes:

- **`.` is the folder you're in, and `..` the one above it.** `cd ../blockfall` goes up and into `blockfall` in one step.
- **The aliases aren't the same commands.** PowerShell's `ls` is `Get-ChildItem`, which has its own options: `ls -l` fails in Windows PowerShell 5.1 with `Missing an argument for parameter 'LiteralPath'`, because `-l` is taken as the start of `-LiteralPath`. When an option from a tutorial fails, check which shell the tutorial was written for.
- **Separators.** Windows writes paths with `\`, Unix with `/`. PowerShell, and Python, accept `/` on Windows too, which is why this course writes `/` almost everywhere.
- **Spaces need quotes.** `cd My Documents` is two arguments; `cd "My Documents"` is one.
- **Press Tab.** Every one of these shells completes a half-typed file or folder name when you press Tab, which is faster than typing it and catches spelling mistakes before they happen.
- **`rm` doesn't ask and there's no bin.** A file deleted from a terminal is gone. 01-06-06 is about working safely; for now, read an `rm` command twice before pressing Enter.

Try it. Inside `kit`, make a folder for notes and copy a sample into it:

```
mkdir notes
cp samples/hello.txt notes/
ls notes
```

`ls notes` lists one file, `hello.txt`. Then go down and back up, and check where you are: `cd notes`, `cd ..`, `pwd`. You're in `kit` again.

```check
file kit/notes/hello.txt -- Make kit/notes with mkdir, and copy samples/hello.txt into it with cp.
run "cd kit; cd notes; cd ..; .venv/Scripts/python -c \"import os; print(os.path.basename(os.getcwd()))\"" stdout="kit" -- cd notes then cd .. should bring you back to kit.
```

## Who may do what

A file has an owner, and the system decides who may read it, change it, and run it. On macOS and Linux, `ls -l` shows the decision at the start of each line, as ten characters:

```
-rwxr-xr-x  1 you  staff  1234 Nov 14 09:00 count.py
```

The first character is the kind (`-` a file, `d` a folder). Then three groups of three: what the **owner** may do, what the file's **group** may do, and what **everyone else** may do. In each group, `r` is read, `w` is write and `x` is execute (for a folder, `x` means "may go into it"); `-` means not allowed. So `rwxr-xr-x` is: the owner may do anything, and everyone else may read and run it but not change it.

```predict
question: A file's mode shows as -rw-r-----. Which of these is true?
choice: Everyone can read it
choice: The owner can read and write it, its group can read it, and nobody else can do anything
choice: Its group can change it
answer: The owner can read and write it, its group can read it, and nobody else can do anything
explain: Take off the first character, the kind, then cut the rest into threes: rw- for the owner, r-- for the group, --- for everyone else.
```

These are 01-03-02's permission bits. Each group is three bits, read as one octal digit: `rwx` is 4 + 2 + 1 = 7, `r-x` is 5, `r--` is 4. So `rwxr-xr-x` is `0o755`, and `rw-r--r--`, the usual for a file you made, is `0o644`. `chmod` changes them: `chmod 644 notes.txt` sets them exactly, and `chmod +x script.py` adds execute for everyone. A file with execute permission can be run by name (`./script.py`) if its first line, the **shebang**, says what runs it: `#!/usr/bin/env python3`.

Windows does it differently. It keeps a list of who may do what for each file (an access control list, changed with the `icacls` command or a file's Properties window), and one simple flag: **read-only**. It has no execute bit; whether a file runs is decided by its extension (`.exe`, `.ps1`). Python's `os.chmod` can still change that one flag on Windows. This script makes a file read-only, tries to write it, and gives write permission back. `os.stat(path).st_mode & 0o777` is the file's permission bits as Python sees them.

```python file=kit/readonly.py
import os

# Make a file, take away permission to write it, and try to write it.
with open("locked.txt", "w") as file:
    file.write("first version\n")
os.chmod("locked.txt", 0o444)
print("mode:", oct(os.stat("locked.txt").st_mode & 0o777))
try:
    with open("locked.txt", "w") as file:
        file.write("second version\n")
except PermissionError as error:
    print("refused:", error.strerror)

# Give write permission back, so the file can be changed or deleted again.
os.chmod("locked.txt", 0o644)
print("mode:", oct(os.stat("locked.txt").st_mode & 0o777))
```

```predict
question: The script sets the mode to 0o444 (read-only for everyone), then opens the file for writing. What happens?
choice: The write succeeds: you made the file, so you can always write it
choice: The write is refused with a PermissionError
choice: Python changes the mode back to let the write happen
answer: The write is refused with a PermissionError
explain: 0o444 is r--r--r--: nobody, the owner included, may write. Opening the file for writing asks the operating system for write access, and it says no, which Python raises as PermissionError. The owner can still change the permissions back (that's what owning it means), which is what the script does next. The same happens on Windows, where 0o444 sets the read-only flag.
```

Save it and run `.venv/bin/python readonly.py`. On Windows:

```
mode: 0o444
refused: Permission denied
mode: 0o666
```

On macOS or Linux the last line is `mode: 0o644`, exactly what the script set. On Windows it's `0o666`, because Windows keeps only the read-only flag, and Python reports it as `444` (read-only) or `666` (not). It can't store the difference between owner, group and others, since Windows doesn't work that way. Whichever system you're on, a "Permission denied" error means the same thing: the system refused, and the fix is permissions (or the right user), never "try again".

```check
run "cd kit; .venv/Scripts/python readonly.py" stdout="refused: Permission denied" -- A file without write permission can't be opened for writing, even by its owner.
run "cd kit; .venv/Scripts/python readonly.py" stdout="mode: 0o444" -- chmod 0o444 takes write permission away.
run "cd kit; .venv/Scripts/python readonly.py" stdout="mode: 0o6" -- Write permission should come back at the end (0o644, or 0o666 on Windows).
```

## Why 755 and 644 {#why-755-and-644}

People learn `755` and `644` like phone numbers. You can work them out.

**Why three bits?** Read, write and execute are three separate questions, each answered yes or no. Any answer can go with any other, so three questions have 2 × 2 × 2 = 8 possible sets of answers. **Why one octal digit?** An octal digit has exactly eight values, 0 to 7. So each digit *is* one set of answers, and no digit is wasted. That's the reason permissions are written in octal, when almost nothing else is: in decimal, `rwxr-xr-x` would be 493, and you couldn't see any of the three groups in it.

**Why 4, 2 and 1?** They're the values of the three places (01-03-01). Adding them can't be ambiguous: 5 can only be 4 + 1, so it can only mean `r-x`.

```trace python A mode, taken apart
mode = 0o750

for who, shift in (("owner", 6), ("group", 3), ("others", 0)):
    bits = (mode >> shift) & 0b111
    text = ""
    for letter, value in (("r", 4), ("w", 2), ("x", 1)):
        text += letter if bits & value else "-"
    print(who, bits, text)
> Predict `0o644` and `0o600` before you run them.
> Why shift by 6, 3 and 0, and not by 2, 1 and 0?
```

Now the two famous numbers answer themselves:

- **644** is `rw-r--r--`. A document: you change it, others may read it, and nobody runs it.
- **755** is `rwxr-xr-x`. A program or a folder: the same, plus everyone may run it, or go into it.

```predict
question: You keep a private key in a file. Only you may read it or change it, and it isn't a program. What are the three digits?
answer: 600
explain: You: read 4 + write 2 = 6. Your group: nothing, 0. Everyone else: 0. SSH insists on this. It refuses to use a private key that other people can read (01-06-06).
```

**What does `x` mean on a folder?** You can't run a folder, so the bit was given another job. A folder is a list of names, each with where to find that thing. `r` lets you read the list. `x` lets you go *through* it to something inside. They really are separate: with `--x` you can open a file in there if you already know its name, but you can't see what else there is.

And `w` on a folder lets you change the list. Think about what that means:

```predict
question: On macOS or Linux, notes.txt is r--r--r--, so you may not write it. The folder it's in is yours, rwxr-xr-x. Does rm notes.txt work?
choice: No: the file is read-only
choice: Yes: deleting changes the folder, not the file
answer: Yes: deleting changes the folder, not the file
explain: Deleting takes a name out of the folder's list, so it's the folder's w that matters. Nobody writes to the file. (rm asks first when a file is read-only, to be kind, but that's rm being polite, not the system refusing.) Windows made the other choice: there, Python's os.remove refuses to delete a read-only file.
```

## Asking a command how to use it

Nobody remembers every option of every command. Every well-made command line program will tell you how to use it. By convention, `--help` (often also `-h`) prints a **usage line** and a list of options, then exits with status 0. Try `.venv/bin/python --help`. Its first line is:

```
usage: python [option] ... [-c cmd | -m mod | file | -] [arg] ...
```

(Python prints its own full path where this shows `python`.) Usage lines have a grammar:

- Words in plain text are typed as they are: `-c`.
- `[ … ]` is optional.
- `a | b` means one or the other.
- `...` means "more of the same, if you like".
- Capitals or `<angle brackets>` name something you supply: `FILE`, `<path>`.

```predict
question: A tool's usage line is: usage: pack [-v] (FILE... | -). Which command does NOT fit it?
choice: pack -v a.txt b.txt
choice: pack -
choice: pack -v
choice: pack a.txt
answer: pack -v
explain: -v is in square brackets, so it's optional. The round brackets only group the choice, one or more files, or a single dash, and nothing makes that choice optional. pack -v gives neither.
```

So Python's line says: any number of options, then optionally one of `-c` with a command, `-m` with a module, a file, or `-` for standard input, then any arguments. That's every way you've run Python in this course.

`git --help` prints Git's usage, and `git status -h` the short usage of one Git command. For the full manual: `man ls` on macOS and Linux opens a command's **man page** (manual page; press `q` to leave it, `/word` to search). PowerShell's equivalent is `Get-Help Get-ChildItem`, which shows at least the syntax; `Get-Help` can download the full text with `Update-Help` (as administrator). The internet has the same pages; check that the one you're reading matches your version (01-07-01 is about that).

Now ask Kit. `filter.py` with no arguments prints a usage line: `usage: filter.py FILE [--all TERM ...] [--any TERM ...] [--none TERM ...]`, with status 1, because running it wrongly is an error. But `.venv/bin/python count.py --help` fails: `FileNotFoundError: [Errno 2] No such file or directory: '--help'`. `count` takes `--help` for the name of a file.

```check
run "cd kit; .venv/Scripts/python --help" stdout="[-c cmd | -m mod | file | -]" -- python --help prints a usage line: options, then a command, a module, a file or standard input.
run "cd kit; .venv/Scripts/python filter.py" exit=1 stderr="usage: filter.py FILE" -- Run with no arguments, filter.py prints its usage line as an error.
```

**What else, and why not.** Ways to get around and find out, and what each costs:

| Way | Cost |
|---|---|
| A file manager window (Explorer, Finder) | Easy to see; can't be repeated, scripted or done over a remote connection, and hides the working-folder idea that every program depends on |
| An editor's built-in terminal (as this app has) | The same shell, opened in your project folder; still the same commands |
| PowerShell's own names (`Set-Location`, `Get-ChildItem -Force`) | Precise and well documented; longer, and Windows-only knowledge |
| A Unix shell on Windows (Git Bash, or WSL, which runs Linux) | The same commands as macOS and Linux tutorials; a second set of paths to keep straight (`/c/Users/…`) |

## Break it: a file called --json {#a-name-or-an-option}

`count.py --json` and `count.py hello.txt` look the same to the computer. The shell hands a program a list of words, and nothing marks which are options and which are names. A leading dash is only a *custom* that programs agree to follow. So what if a file's name begins with a dash?

```
cp samples/hello.txt ./--json
.venv/bin/python count.py --json
```

```predict
question: There is now a file in kit called --json. What does count.py --json do?
choice: Counts the file called --json
choice: Waits for you to type
choice: Prints an error
answer: Waits for you to type
explain: take_flag takes --json out as the option, which leaves no file name, so count reads standard input (01-01-02) and waits for you. It isn't broken. It was told something other than what you meant. Press Ctrl+C.
```

Press Ctrl+C to stop it. The way out is to write the same file's name so that it doesn't begin with a dash. You know a word that means "here" and changes nothing:

```
.venv/bin/python count.py ./--json
```

It prints `bytes: 7`. `./--json` leads to the same file, and can't be mistaken for an option. Many programs also accept `--` alone, meaning "no more options after this".

This is more than a curiosity. In a Unix shell, `rm *` first turns `*` into the names in the folder. If one of those files is called `-rf`, then `rm` receives `-rf` as an option. Careful scripts write `rm ./*`. The general lesson: when instructions and data travel down one road, data can be taken for instructions. You'll meet it again as SQL injection and as prompt injection.

Delete the file, by its safe name: `rm ./--json`.

```check
run "cd kit; .venv/Scripts/python -c \"import os; print(os.path.exists('--json'))\"" stdout="False" -- Delete the file called --json when you have seen what it does: rm ./--json.
```

## Why success is 0 {#why-success-is-0}

Every program ends by handing one whole number, its **exit status**, to whoever started it. 0 means success, and anything else means failure. That looks backwards: in Python, 0 counts as false.

The reason is a count. There's one way for a command to succeed, and there are many ways to fail: no such file, wrong option, no permission. One value is enough for success. All the others are free to say *which* failure it was. `grep` uses this: 0 for "found some", 1 for "looked, and found none", 2 for "couldn't look".

```predict
question: On macOS and Linux the status is kept in one byte. A program tries to be helpful and exits with the number of errors it found. It finds 256. What does the shell see?
answer: 0
explain: One byte holds 0 to 255, and 256 is one more, so it goes round to 0 (01-03-02's wheel). 256 errors, reported as success. Say only whether it failed, with 1, and print the count. (Windows keeps a larger number, so there you'd see 256, and the bug would appear only when somebody ran it elsewhere.)
```

Now you can work out what `--help` should do. You asked for help and you got it: that's success, so 0. The text is what you asked for, so it goes to standard output, where you can pass it to another program. A usage line that you *didn't* ask for means you got something wrong: status 1, on standard error, so that it can't be mistaken for results.

## Your turn: help for Kit's tools

Give `count.py`, `hexdump.py` and `tree.py` a `--help` option, anywhere among their arguments, that prints one usage line to standard output and exits with status 0, doing nothing else:

- `usage: count.py [FILE|-] [ENCODING] [--json]`
- `usage: hexdump.py [FILE|-] [FORMAT] [--json]`
- `usage: tree.py [FOLDER]`

The handling must be written once, in `kitargs.py`, and used by all three. Without `--help`, each tool must behave exactly as before. There's no file to compare with; the checks run the tools.

```hints
nudge: What should happen, step by step, when --help is among the arguments, and at what point in main must the check come so that nothing else runs first? Then: why standard output and status 0, when filter.py's usage goes to standard error with status 1?
concept: A shared function in kitargs takes the arguments and the tool's usage line; if "--help" is among the arguments, it prints the usage and stops the program with sys.exit(0). Each tool calls it first thing in main, before take_flag or open_input can treat --help as a file name. Asking for help is a success, so it goes to standard output with status 0; filter's usage on no arguments is an error message, so it goes to standard error with status 1 (sys.exit("…") does both). tree.py doesn't import kitargs yet: it needs to now.
shape: kitargs.py: def help_if_asked(args, usage): if "--help" in args: print(usage); sys.exit(0). In each tool: USAGE = "usage: …" near the top, from kitargs import help_if_asked (with what it already imports), and help_if_asked(sys.argv[1:], USAGE) as the first line of main.
answer: At the end of kitargs.py:
~~~python
# If --help is among the arguments, print the usage line and stop. Asking
# for help isn't a mistake, so it goes to standard output, with status 0.
def help_if_asked(args, usage):
    if "--help" in args:
        print(usage)
        sys.exit(0)
~~~
In count.py, the import and a constant:
~~~python
from kitargs import help_if_asked, open_input, take_flag

USAGE = "usage: count.py [FILE|-] [ENCODING] [--json]"
~~~
and the first line of main:
~~~python
def main():
    help_if_asked(sys.argv[1:], USAGE)
~~~
hexdump.py the same, with its own USAGE. tree.py adds from kitargs import help_if_asked and USAGE = "usage: tree.py [FOLDER]" after its imports, and the same first line in main. The tempting slips: sys.exit(USAGE), which prints the line to standard error with status 1, treating a request for help as a mistake; printing the usage without stopping, so count then tries to read a file called --help; and putting the check after take_flag, which works only because take_flag leaves --help in place, by luck.
```

```check
run "cd kit; .venv/Scripts/python count.py --help" stdout="usage: count.py [FILE|-] [ENCODING] [--json]" -- count.py --help should print its usage line and exit with status 0.
run "cd kit; .venv/Scripts/python count.py samples/hello.txt --help" stdout="usage: count.py" without="bytes:" -- --help anywhere should print the usage and do nothing else.
run "cd kit; .venv/Scripts/python hexdump.py --json --help" stdout="usage: hexdump.py [FILE|-] [FORMAT] [--json]" -- hexdump.py --help should print its usage line, whatever else is given.
run "cd kit; .venv/Scripts/python tree.py --help" stdout="usage: tree.py [FOLDER]" -- tree.py --help should print its usage line.
run "cd kit; .venv/Scripts/python -c \"import kitargs, count, hexdump, tree; print(count.help_if_asked is kitargs.help_if_asked, hexdump.help_if_asked is kitargs.help_if_asked, tree.help_if_asked is kitargs.help_if_asked)\"" stdout="True True True" -- The help handling should be written once, in kitargs, and imported by all three.
run "cd kit; .venv/Scripts/python count.py samples/hello.txt" stdout="bytes: 7" -- Without --help, count.py should work as before.
run "cd kit; .venv/Scripts/python tree.py sample_tree" stdout="            logo.txt" -- Without --help, tree.py should work as before.
```

**What these checks establish, and what they don't.** They run each tool with `--help`, in different positions and with other arguments, check that the three share one function, and check that `count` and `tree` still work without it. A `stdout=` check passes when the output *contains* the text, so a tool that printed its usage and then something more would pass all but the second check; the exit status is checked too (0 unless a check says otherwise). They don't check `hexdump`'s plain dump or `filter.py`, which you didn't change (or did you? giving it the same `--help` is a good test of the shared function). And they don't check that the usage lines are true: read each one and make sure it describes what the tool actually accepts.

## What you can do now

- Every program has a **working folder**, where it was started. **Relative paths** are looked up from there; **absolute paths** from the top of the file system. A script's own location is `__file__`, which is something else.
- `cd`, `..`, `.`, `~`, `ls`, `mkdir`, `cp`, `mv`, `cat` and `rm` work in PowerShell and in Unix shells, but PowerShell's are aliases for its own commands, with their own options. Tab completes names; quotes hold paths with spaces; `rm` has no bin.
- Unix **permissions** are read, write and execute for owner, group and others: `rwxr-xr-x` is `0o755`. Windows uses access lists and a read-only flag, and decides what runs by extension.
- Three yes-or-no questions make eight sets of answers, which is one octal digit. On a folder, `x` means you may go through it and `w` means you may add and remove names.
- A program can't tell a file name from an option except by its first character. `./` in front makes any name safe.
- Exit status 0 is success because there is one way to succeed and many to fail.

- **`--help`** prints a usage line to standard output with status 0; a usage *error* goes to standard error with status 1. Usage grammar: `[optional]`, `a | b`, `...`, and names in capitals.

```predict
question: A colleague's script does open("config.json") and works when they run it, but fails with FileNotFoundError when it's run by a scheduled task. config.json is in the same folder as the script. What's the likely cause, and the fix?
explain: The scheduled task starts the script with a different working folder (often the system folder or the user's home), and the relative path config.json is looked up from there. The file is next to the script, not next to wherever the task runs. Fix it by building the path from the script's own location: os.path.join(os.path.dirname(os.path.abspath(__file__)), "config.json"), or by setting the task's working folder explicitly. It's the where.py experiment, outside the course.
```

**Next:** 01-06-02 connects programs to each other. Every program has three streams, standard input, output and error; the shell can redirect them to files and pipe one program's output into another's input, which is how `filter … | count` becomes one command.
