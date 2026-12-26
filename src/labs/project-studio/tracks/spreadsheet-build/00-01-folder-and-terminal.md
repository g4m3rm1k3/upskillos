---
title: 0.1 — Your Project Folder and the Terminal
track: Bootcamp 1 · Professional Foundations
trackOrder: 1
runtime: none
experiments: Move around; When the shell doesn't know a command
teaches: terminal, current directory, paths, relative paths, mkdir, cd, ls, remove-item, playground
---

This is the first lesson of a bootcamp: the road from writing scripts that work to building software as a professional does. You'll learn the everyday tools, TypeScript and later C#, testing, databases, security, how software is shipped and run, and how teams work from a client's requirements.

Every subject goes the same way. You **learn** it. You **experiment** with it in a playground folder, where breaking things is the point. Then you **use** it on one project that grows through the whole bootcamp: a spreadsheet, the kind of program Excel is. It needs nearly everything professionals build: an interface, a programming language inside it (formulas), and later a server, a database and accounts.

You know how to write Python scripts. That's all this bootcamp assumes. Everything else is explained when it first appears.

At the top of this window, choose **Lesson + editor**. The **files** of your project are then on the left, the **editor** is in the middle, the **terminal** is a thin bar under it, and this **lesson** is on the right. Choose **Lesson** when you'd rather read at full width; the terminal keeps running behind it.

### What this lesson builds

The project's folder, and a place inside it to experiment. By the end, your Documents folder holds this:

```text
Documents
└── spreadsheet                    the project: everything in the bootcamp lives here
    └── playground                 where you try things out
        └── terminal
            └── deep
                └── deeper         made in the Your turn, by typing, not clicking
```

## Make the project's folder

A program you build is a folder of files. Everything in this series lives in one folder, which you're about to make.

1. Click **Choose folder…** (choose **Lesson + editor** first if you don't see it).
2. In the window that opens, go to your **Documents** folder.
3. Click **New folder**, name it `spreadsheet`, and press Enter.
4. Select the new `spreadsheet` folder and click **Select Folder**.

The folder has an address, called its **path**, that says how to reach it from the top of the drive. On Windows it looks like this, with your own user name in the middle:

```text
C:\Users\you\Documents\spreadsheet
```

Read it left to right: the drive `C:`, then the folder `Users`, then your user's folder, then `Documents`, then `spreadsheet`. Each `\` means "go inside". (On macOS paths use `/` and start with `/`, like `/Users/you/Documents/spreadsheet`.)

```quiz
? In `C:\Users\you\Documents\spreadsheet`, which folder is `spreadsheet` inside?
- `you`
  > `you` is two levels up. It holds `Documents`, and `Documents` holds `spreadsheet`.
* `Documents`
  > Each `\` goes one level in, so the name just before `spreadsheet` is the folder it is inside.
- `C:`
  > `C:` is the drive, the top of the whole path. `spreadsheet` is four levels below it.
```

This folder is yours, not the app's. You can open it in File Explorer or any other editor, and it stays when you close this app.

## Meet the terminal

Click **Terminal** in the thin bar under the editor. The panel that opens is a **terminal**. (Click **Terminal** again to hide it; nothing in it stops.) It runs a **shell**, a program whose whole job is to run other programs when you type their names. On Windows the shell here is **Windows PowerShell**. (On macOS it's **zsh**. Where the two differ, this series says so.)

The text at the start of the line is the **prompt**:

```text
PS C:\Users\you\Documents\spreadsheet>
```

`PS` means PowerShell. The path after it is the shell's **current directory**, the folder that commands act on unless you say otherwise. It starts in your project folder.

Click in the terminal and type this, then press **Enter**:

```powershell
pwd
```

PowerShell answers:

```text
PS C:\Users\you\Documents\spreadsheet> pwd

Path
----
C:\Users\you\Documents\spreadsheet


PS C:\Users\you\Documents\spreadsheet>
```

A new prompt at the end means the shell has finished and is waiting for your next command.

`pwd` stands for "print working directory" (*working directory* is another name for the current directory). It's the same thing Python's `os.getcwd()` tells you.

## Look inside the folder

Type:

```powershell
ls
```

Nothing comes back, and that's the right answer: the folder is empty. `ls` means "list": it shows what's in the current directory, like the file tree on the left does.

In PowerShell, `ls` is a short nickname, called an **alias**, for a longer command named `Get-ChildItem`. `pwd` is an alias for `Get-Location`. The short names exist because they're the names these commands have on macOS and Linux, so the same habits work everywhere.

## Make a folder from the terminal

Type:

```powershell
mkdir scratch
```

```text
PS C:\Users\you\Documents\spreadsheet> mkdir scratch


    Directory: C:\Users\you\Documents\spreadsheet


Mode                 LastWriteTime         Length Name
----                 -------------         ------ ----
d-----         10/2/2026   7:28 PM                scratch
```

`mkdir` means "make directory", and *directory* is another word for folder. PowerShell describes what it made: `Mode` starting with `d` means it's a directory. (On macOS, `mkdir` prints nothing when it works. Silence means success there.)

Look at the files on the left: `scratch` is there. The terminal and the file tree look at the same real folder on your disk.

```check
dir scratch -- Type mkdir scratch in the terminal and press Enter.
```

## Move around

`cd` means "change directory": it moves the shell into another folder. Before you try it, a prediction:

```predict
question: You're about to type `cd scratch`, then `cd ..`. Which folder will `cd ..` take you to?
choice: spreadsheet
choice: Documents
choice: scratch
answer: spreadsheet
explain: `..` always means the parent: the folder the current one is inside. After `cd scratch` you're in `spreadsheet\scratch`, whose parent is `spreadsheet`. (A single `.` means "this folder" itself.)
verify: (Get-Item scratch).Parent.Name
```

Type these three commands one at a time, pressing Enter after each:

```powershell
cd scratch
pwd
cd ..
```

After `cd scratch`, the prompt changes, because the current directory changed:

```text
PS C:\Users\you\Documents\spreadsheet> cd scratch
PS C:\Users\you\Documents\spreadsheet\scratch> pwd

Path
----
C:\Users\you\Documents\spreadsheet\scratch


PS C:\Users\you\Documents\spreadsheet\scratch> cd ..
PS C:\Users\you\Documents\spreadsheet>
```

`..` always means "the folder this one is inside" (its *parent*), so `cd ..` takes you back up to `spreadsheet`.

`scratch` here is a **relative path**: it's looked up starting from the current directory. `C:\Users\you\Documents\spreadsheet\scratch` is an **absolute path**: it starts from the top of the drive, so it means the same folder wherever you are.

**How the shell turns a relative path into a real one.** It starts at the current directory, then follows the path one name at a time: a folder name goes in, `..` comes out. With the shell in `spreadsheet`:

| you type | start | after each part | ends up in |
|---|---|---|---|
| `cd scratch` | `…\spreadsheet` | `scratch`: go in | `…\spreadsheet\scratch` |
| `cd ..` | `…\spreadsheet` | `..`: come out | `…\Documents` |
| `cd ..\spreadsheet\scratch` | `…\spreadsheet` | out to `Documents`, in to `spreadsheet`, in to `scratch` | `…\spreadsheet\scratch` |

The same relative path can mean different folders: `cd ..` from `scratch` lands in `spreadsheet`, and from `spreadsheet` in `Documents`. An absolute path never changes meaning.

Try it on a pretend computer, where nothing you type can do damage. The folder marked *you are here* is the shell's current directory.

```figure
name: shell/Folders
caption: Run the commands on the button one at a time. After each, say where the shell will be before you look. Then type some of your own.
props: {"tree": {"Users": {"you": {"Documents": {"spreadsheet": {"scratch": {}}, "photos": {"2026": {}}}}}}, "commands": ["cd scratch", "cd ..", "cd ..", "cd spreadsheet/scratch", "cd ../../photos"]}
```

```predict
question: The shell is in `spreadsheet\scratch`. You type `mkdir notes`. Where is the new folder?
choice: In spreadsheet
choice: In spreadsheet\scratch
choice: In Documents
answer: In spreadsheet\scratch
explain: `notes` is a relative path with one name in it, so the shell starts at the current directory and makes `notes` there. Every command that takes a path works this way, not only `cd`. A folder that "went missing" was usually made while the shell was somewhere else.
verify: cd scratch; $made = (mkdir notes).Parent; Remove-Item notes; "In $($made.Parent.Name)\$($made.Name)"
```

This explains a Python mystery you may have met already. `open("data.csv")` uses a relative path, so Python looks for `data.csv` in the current directory: the folder the terminal was in when you ran the script, *not* the folder the script is in. Run the same script from a different folder and it "can't find" a file that's sitting right next to it.

```figure
name: shell/Folders
caption: `report.py` does `open("data.csv")`. Look around with `ls` and `cd`.
props: {"tree": {"Users": {"you": {"Documents": {"spreadsheet": {"tools": {"report.py": "", "data.csv": ""}}}}}}, "goal": {"say": "Your task: run cd until the shell is in a folder where open(\"data.csv\") would find the file.", "at": ["Users", "you", "Documents", "spreadsheet", "tools"], "done": "From here the relative path data.csv leads to the file. From spreadsheet, the script would have needed tools/data.csv."}}
```

## Follow a path yourself {#follow-a-path-yourself}

You've followed paths by hand. Here's the rule as a program, short enough to see all of it. The place you're in is a list of names. A name goes on the end, and `..` takes the last one off:

```trace python How a path is followed
def follow(start, path):
    here = start.split("/")
    for name in path.split("/"):
        if name == "..":
            here.pop()
        elif name != ".":
            here.append(name)
        print("  ", name, "->", "/".join(here))
    return "/".join(here)

home = "you/Documents/spreadsheet"
follow(home, "scratch")
follow(home, "../photos/2026")
follow(home, "scratch/../scratch/..")
> Where does the last one end? Which parts of it did nothing?
> Follow a path of your own that starts with ../..
```

So `..` isn't a folder called "two dots". It's an instruction: take one name off. And that gives you a way to count. To come back up from a place, you need one `..` for each name you went down.

```predict
question: The shell is in spreadsheet/app/src/cells. How many .. does the path back to spreadsheet need?
answer: 3
explain: Three names were added after spreadsheet (app, src and cells), so three have to come off again. The names themselves don't matter for the way up, only how many there are.
verify: $n = 0; $p = 'spreadsheet/app/src/cells'; while ($p -ne 'spreadsheet') { $p = $p.Substring(0, $p.LastIndexOf('/')); $n++ }; $n
```

## When the shell doesn't know a command

Type this, misspelled on purpose:

```powershell
pyhton --version
```

```text
PS C:\Users\you\Documents\spreadsheet> pyhton --version
pyhton : The term 'pyhton' is not recognized as the name of a cmdlet, function, script file, or
operable program. Check the spelling of the name, or if a path was included, verify that the path
is correct and try again.
At line:1 char:1
+ pyhton --version
+ ~~~~~~
    + CategoryInfo          : ObjectNotFound: (pyhton:String) [], CommandNotFoundException
    + FullyQualifiedErrorId : CommandNotFoundException
```

Error messages look alarming, but read the first line and most of the answer is there: *the term 'pyhton' is not recognized*. The shell looked for a program called `pyhton` and found none. The `+ ~~~~~~` line underlines the part it didn't understand. The last lines are details for other programs to read; you can usually skip them.

Now spell it correctly:

```powershell
python --version
```

```text
PS C:\Users\you\Documents\spreadsheet> python --version
Python 3.13.14
```

(Your version number may be different.) The shell found the Python you already use to run your scripts. *How* it finds programs by name is the next lesson.

**Break it.** Now two more mistakes, on purpose. Type each one and read its first line:

```powershell
cd scrach
cdscratch
```

They look alike and mean different things. One names a folder that isn't there. The other names a program that isn't there.

```match Match each message to what went wrong
`Cannot find path '…\spreadsheet\scrach' because it does not exist` = `cd` ran, but the folder name is misspelled
`The term 'cdscratch' is not recognized` = The space is missing, so the shell looked for one program with that name
`An item with the specified name …\scratch already exists` = `mkdir` was told to make a folder that is already there
> The first question for any error is: did my command run and fail, or was it never found? "Not recognized" always means never found.
```

## Delete the scratch folder

Type:

```powershell
Remove-Item scratch
```

`Remove-Item` deletes a file or folder (its alias is `rm`). It prints nothing when it works. Check with `ls`: the folder is gone, from the file tree too.

**Deleting from the terminal skips the Recycle Bin.** There's no undo. If the folder still has files in it, PowerShell stops and asks first:

```text
Confirm
The item at C:\Users\you\Documents\spreadsheet\scratch has children and the Recurse parameter was
 not specified. If you continue, all children will be removed with the item. Are you sure you want
to continue?
[Y] Yes  [A] Yes to All  [N] No  [L] No to All  [S] Suspend  [?] Help (default is "Y"):
```

```predict
question: PowerShell is showing that question. You press Enter without typing anything. What happens?
choice: Nothing is deleted, because you didn't say yes
choice: The folder and everything in it are deleted
choice: It asks again
answer: The folder and everything in it are deleted
explain: The end of the message says `(default is "Y")`: Enter on its own means Yes. Typing `n` and Enter cancels. Read a question like this to its end before you press anything.
```

```check
missing scratch -- Type Remove-Item scratch in the terminal and press Enter.
```

You have now used the five commands every later lesson takes for granted:

| command | what it does | Python's version |
|---|---|---|
| `pwd` | shows which folder the shell is in | `os.getcwd()` |
| `ls` | lists what's in it | `os.listdir()` |
| `mkdir name` | makes a folder | `os.mkdir("name")` |
| `cd name` | moves into a folder (`cd ..` moves out) | `os.chdir("name")` |
| `Remove-Item name` | deletes, with no Recycle Bin | `os.remove`, `shutil.rmtree` |

Two habits that save a lot of typing: press **↑** to bring back the previous command, and press **Tab** while typing a file or folder name to have the shell finish it for you.

## Your playground

`scratch` was for one lesson. Now make a folder you'll keep for the whole bootcamp:

```powershell
mkdir playground
```

`playground` is where you **experiment**. Each new subject starts there, with small files you change, run, predict and break on purpose, away from the real project. Once a subject makes sense in the playground, the lessons apply it to the spreadsheet itself, the way it's done in real work.

Nothing in `playground` has to be tidy or finished. It's yours.

```check
dir playground -- Type mkdir playground in the terminal and press Enter.
```

## Your turn: find your way with relative paths

Using only `mkdir` and `cd`, make this folder inside your playground:

```text
playground\terminal\deep\deeper
```

Then `cd` into `deeper`, and come back to the project folder with **one** `cd` command. Run `pwd` to see that you're home.

```check
dir playground/terminal/deep/deeper -- Make the folders inside playground.
missing terminal label="nothing was made outside playground" -- A terminal folder is sitting at the top of the project. Remove it (Remove-Item terminal -Recurse) and make it inside playground instead.
```

The checks see the folders, but they can't see where your terminal is. For the second half, `pwd` is your check.

```hints
nudge: `cd` can take a whole path, not only one folder's name. So can `mkdir`.
concept: In PowerShell, `mkdir` makes every missing folder in a path at once: `mkdir a\b\c` makes all three. (On macOS that needs `mkdir -p a/b/c`.) And `..` can be chained in a path: `..\..` means two folders up.
shape: The path from the project folder down to `deeper` has four folder names in it, so the way back up has four `..` in it.
answer: ~~~powershell
mkdir playground\terminal\deep\deeper
cd playground\terminal\deep\deeper
cd ..\..\..\..
pwd
~~~
```
