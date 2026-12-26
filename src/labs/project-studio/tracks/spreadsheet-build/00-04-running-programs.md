---
title: 0.4 — Running Programs: Output, Errors and Exit Codes
runtime: none
experiments: When a program fails; The same failure in JavaScript; Stopping a program that doesn't end
teaches: running programs, exit codes, tracebacks, stack traces, ctrl+c, console.log, const
uses: node
---

### The story so far

The shell finds programs through PATH (0.2), and Node is now installed and on it (0.3). You've typed JavaScript into Node's interactive prompt, one line at a time, and seen that it looks a lot like Python, with surprises like `0.1 + 0.2`. Programs so far have been typed straight into a prompt; this lesson puts them in files.

### What this lesson builds

The same small program in Python and in JavaScript, side by side, and then programs that fail on purpose, so you can read what failure looks like. Every program hands the shell a number when it ends, its **exit code**, and by the end you'll have seen all of these:

| you run | it prints | exit code | meaning |
|---|---|---|---|
| `python hello.py` | a greeting | `0` | it worked |
| `python broken.py` | `starting`, then a traceback | `1` | an error stopped it |
| `node broken.js` | `starting`, then a stack trace | `1` | an error stopped it |
| `node ticker.js`, stopped with Ctrl+C | a line a second | `-1073741510` | stopped from outside |
| `node exit-code.js` (your turn) | a message | `3` | a code the program chose |

You'll run thousands of programs from the terminal over this bootcamp: your own code, tests, build tools, servers. Reading what they give back, and stopping the ones that don't end, is everyday work.

## hello.py

This step opens a new file, `hello.py`. Type:

```python file=hello.py
name = "spreadsheet"
print("Hello from Python, building a", name)
```

Then run it in the terminal:

```powershell
python hello.py
```

```text
PS C:\Users\you\Documents\spreadsheet> python hello.py
Hello from Python, building a spreadsheet
```

Nothing new yet. That's the point: the next file does the same in JavaScript.

```check
run "python hello.py" stdout="Hello from Python, building a spreadsheet" os=windows -- Type the code into hello.py, then check again.
run "python3 hello.py" stdout="Hello from Python, building a spreadsheet" os=mac -- Type the code into hello.py, then check again.
run "python3 hello.py" stdout="Hello from Python, building a spreadsheet" os=linux -- Type the code into hello.py, then check again.
```

## hello.js

This step opens `hello.js`. Type:

```javascript file=hello.js
const name = "spreadsheet";
console.log("Hello from Node, building a", name);
```

### Line by line, next to Python

- **`const name = "spreadsheet";`** creates a variable. In Python you'd write `name = "spreadsheet"`. JavaScript wants a keyword in front the first time a variable appears: `const` means this variable will never be given a different value. (Sprint 3 shows `let`, for variables that change.)
- **`console.log(...)`** is JavaScript's `print(...)`. Like `print`, it puts a space between the values you give it.
- **`;`** ends a statement. Python uses the end of the line. JavaScript can usually work out where statements end without them, but the rules for when it can't are tricky, so this series always writes them.

Run it:

```powershell
node hello.js
```

```text
PS C:\Users\you\Documents\spreadsheet> node hello.js
Hello from Node, building a spreadsheet
```

`python` runs Python files, `node` runs JavaScript files. The pattern is the same: the program's name, then the file to give it.

```check
run "node hello.js" stdout="Hello from Node, building a spreadsheet" -- Type the code into hello.js, then check again.
```

## Exit codes

When a program ends, it hands the shell one more thing besides its output: a number called its **exit code**. `0` means "it worked". Anything else means something went wrong. PowerShell keeps the last one in `$LASTEXITCODE`:

```powershell
node hello.js
$LASTEXITCODE
```

```text
PS C:\Users\you\Documents\spreadsheet> $LASTEXITCODE
0
```

(On macOS: `echo $?`.)

```quiz
? A program prints `Saved 12 rows` and ends with exit code 1. Did it work?
- Yes, it says so
  > It printed that line before it ended. Something after it went wrong, and the message can't tell you.
* No, something went wrong
  > Any code but 0 means failure. The output is for people; the exit code is the program's own answer to "did it work?"
? A program prints nothing at all and ends with exit code 0. Did it work?
- No, there is no output
  > Many programs say nothing when all is well, as `Remove-Item` and `cd` do.
* Yes
  > 0 means it worked. It had nothing to tell you.
```

Why is 0 the good one, when 0 usually means "no"? Because there's one way to succeed and there are many ways to fail. With 0 for success, all the other numbers are free to say *which* failure it was.

You never see the exit code unless you ask, but other programs read it all the time. Later in this series, a robot will run your tests every time you push your code, and it will decide "passed" or "failed" from nothing but the test program's exit code.

## When a program fails

This step opens `broken.py`. Type it exactly, mistake included:

```python file=broken.py
print("starting")
print(1 / 0)
print("never printed")
```

Before running it, predict:

```predict
question: What exit code will `python broken.py` end with?
answer: 1
explain: Any uncaught error ends a Python program with exit code 1. The `starting` line has already been printed by then, so output and failure can both happen in one run: the exit code, not the output, says whether it worked.
verify: node -e "console.log(require('child_process').spawnSync('python', ['broken.py']).status)"
```

Run it, then ask for the exit code:

```powershell
python broken.py
$LASTEXITCODE
```

```text
PS C:\Users\you\Documents\spreadsheet> python broken.py
starting
Traceback (most recent call last):
  File "C:\Users\you\Documents\spreadsheet\broken.py", line 2, in <module>
    print(1 / 0)
          ~~^~~
ZeroDivisionError: division by zero
PS C:\Users\you\Documents\spreadsheet> $LASTEXITCODE
1
```

You've probably seen a traceback like this. Read it from the **bottom**: the last line says what went wrong (`ZeroDivisionError`). The lines above it say where: the file, line 2, and the code on that line, with `~~^~~` pointing at the exact operation. The program stopped there, so `never printed` never was, and the exit code is `1`.

Real failures are rarely on the line that caused them. Step through this one:

```trace python The line that fails, and the line at fault
total = 30
count = 0
print("starting")
average = total / count
print("average:", average)
> Which line does the error name? Which line would you change?
> Change that line so that the program finishes.
```

```check
file broken.py
run "python broken.py" exit=1 stderr="ZeroDivisionError" os=windows label="broken.py fails with ZeroDivisionError"
run "python3 broken.py" exit=1 stderr="ZeroDivisionError" os=mac label="broken.py fails with ZeroDivisionError"
run "python3 broken.py" exit=1 stderr="ZeroDivisionError" os=linux label="broken.py fails with ZeroDivisionError"
```

## The same failure in JavaScript

This step opens `broken.js`. It uses a variable that doesn't exist:

```javascript file=broken.js
console.log("starting");
console.log(missingName);
console.log("never printed");
```

```powershell
node broken.js
$LASTEXITCODE
```

```text
PS C:\Users\you\Documents\spreadsheet> node broken.js
starting
C:\Users\you\Documents\spreadsheet\broken.js:2
console.log(missingName);
            ^

ReferenceError: missingName is not defined
    at Object.<anonymous> (C:\Users\you\Documents\spreadsheet\broken.js:2:13)
    at Module._compile (node:internal/modules/cjs/loader:1761:14)
    at Object..js (node:internal/modules/cjs/loader:1893:10)
    at Module.load (node:internal/modules/cjs/loader:1481:32)
    at Module._load (node:internal/modules/cjs/loader:1300:12)
    at TracingChannel.traceSync (node:diagnostics_channel:328:14)
    at wrapModuleLoad (node:internal/modules/cjs/loader:245:24)
    at Module.executeUserEntryPoint [as runMain] (node:internal/modules/run_main:154:5)
    at node:internal/main/run_main_module:33:47

Node.js v24.12.0
PS C:\Users\you\Documents\spreadsheet> $LASTEXITCODE
1
```

Node prints the same information in a different order. **Read from the top** this time:

1. `broken.js:2`: the file and line.
2. The line itself, with `^` under the problem.
3. `ReferenceError: missingName is not defined`: what went wrong. In Python this would be a `NameError`.
4. The `at ...` lines are the **stack trace**: which function was running, and which function called that one, and so on. The first `at` line is your file again, `broken.js:2:13` (line 2, column 13). Every line after it starts with `node:internal`: that's Node's own machinery that loaded and ran your file. You can skip those.

The habit that matters: find the line that names **your** file, and look there first.

A stack trace gets longer when functions call functions. Here is one in Python, which you can read. Step until it fails, and watch which calls are still unfinished at that moment:

```trace python A call inside a call
def price(cells):
    return cells * rate

def order(cells):
    return price(cells) + 5

print(order(3))
> Two functions were still running when it failed. In what order were they called?
> Add `rate = 2` as the first line. What does it print?
```

**Break it.** Open `hello.js` again and add a third line, `name = "budget";`. In Python, giving a variable a new value is fine.

```predict
question: `name` was made with `const`. What does `node hello.js` do now?
choice: Prints the greeting and ends normally
choice: Prints the greeting, then stops with an error
choice: Stops with an error before printing anything
answer: Prints the greeting, then stops with an error
explain: `const` means this variable never gets another value, so line 3 fails with `TypeError: Assignment to constant variable.` Lines 1 and 2 had already run, as in broken.js.
```

Run it and find the line of the error that names your file. Then delete the third line, and run it once more to see that it's repaired.

```check
file broken.js
run "node broken.js" exit=1 stderr="ReferenceError: missingName is not defined" label="broken.js fails with a ReferenceError"
run "node hello.js" exit=0 stdout="Hello from Node, building a spreadsheet" label="hello.js is repaired" -- Delete the third line you added to hello.js.
```

## Stopping a program that doesn't end

Some programs run until you stop them: a server waits for visitors forever. This step opens `ticker.js`, which prints once a second and never finishes:

```javascript file=ticker.js
let seconds = 0;
setInterval(() => {
  seconds = seconds + 1;
  console.log("still running:", seconds, "seconds");
}, 1000);
```

You'll learn every part of that in sprint 3. For now: `setInterval` asks Node to call a function every 1000 milliseconds, forever.

Run it, watch a few lines appear, then press **Ctrl+C**:

```powershell
node ticker.js
```

```text
PS C:\Users\you\Documents\spreadsheet> node ticker.js
still running: 1 seconds
still running: 2 seconds
still running: 3 seconds
PS C:\Users\you\Documents\spreadsheet> $LASTEXITCODE
-1073741510
```

**Ctrl+C** in a terminal means "stop the program that's running", not "copy". (To copy text from the terminal, select it with the mouse first.) The prompt comes back, and the strange exit code is Windows' code for "stopped by Ctrl+C". It isn't 0, because the program didn't finish its work.

While a program runs, the shell is busy and there's no prompt. If you ever type a command and nothing happens, check whether the last program is still running.

```match Match each ending to its exit code
`node hello.js` prints its greeting and finishes = `0`
`python broken.py` divides by zero = `1`
`node ticker.js` is stopped with Ctrl+C on Windows = `-1073741510`
> 0 is the only code that means "it worked". What the others mean is up to each program, and the last one comes from Windows.
```

```check
file ticker.js
```

## Where -1073741510 comes from {#where-that-number-comes-from}

That number looks like garbage. It isn't. Windows keeps an exit code in 32 bits, and gives this ending the code `C000013A`, written in **hexadecimal**: base 16, where the digits go on after 9 with A to F, so one digit stands for exactly 4 bits. The same 32 bits can be read as a number in two ways:

```trace python One pattern, two numbers
code = 0xC000013A
print("the bits:       ", f"{code:032b}")
print("read as it is:  ", code)

largest = 2**31 - 1
print("biggest signed: ", largest)
if code > largest:
    print("read as signed: ", code - 2**32)
> The first bit is 1. What would the signed number be if it were 0?
> What do 32 ones in a row mean, read each way?
```

To have negative numbers too, half of the 2³² patterns are given to them: those that start with a 1. The rule is to subtract 2³². PowerShell shows the code the signed way, so you see −1073741510. Look the number up as `0xC000013A`, and you find its name: `STATUS_CONTROL_C_EXIT`.

```predict
question: A program on Windows ends with -1. Its 32 bits, read as a number without a sign, are 4294967296 minus how much?
answer: 1
explain: -1 is the pattern p with p - 4294967296 = -1, so p is 4294967295: 32 ones in a row. When you see 4294967295 somewhere, it's nearly always a -1 that was read the wrong way.
verify: 4294967296 - [BitConverter]::ToUInt32([BitConverter]::GetBytes([int]-1), 0)
```

(On macOS, `echo $?` shows 130 after Ctrl+C: 128, plus 2, the number of the signal that Ctrl+C sends.)

## Your turn: choose your own exit code

Write a program `exit-code.js` that prints `checking the spreadsheet...` and then ends with exit code **3**.

You need one thing you haven't seen: `process.exit(3)` ends a Node program immediately with exit code 3. (In Python it's `sys.exit(3)`.)

Run it, and confirm with `$LASTEXITCODE` that the shell got 3.

```check
file exit-code.js -- Create a file named exit-code.js (use the New file button above the files).
run "node exit-code.js" exit=3 stdout="checking the spreadsheet..." label="`node exit-code.js` prints the message and exits with code 3"
```

```hints
nudge: Two lines: one from `hello.js`, one from the sentence above.
concept: `process.exit` ends the program **immediately**: nothing after it runs. So the order of the two lines matters.
shape: Print first, then exit.
answer: ~~~javascript
console.log("checking the spreadsheet...");
process.exit(3);
~~~
```

## Clean up

Delete the two broken files and the ticker; they were only for this lesson. Keep `hello.py`, `hello.js`, `greet.py` and `exit-code.js`: the next lesson puts them into Git.

```powershell
Remove-Item broken.py, broken.js, ticker.js
```

`Remove-Item` accepts several names, separated by commas. (On macOS: `rm broken.py broken.js ticker.js`.)

```check
missing broken.py
missing broken.js
missing ticker.js
file hello.js -- Keep hello.js: the next lesson uses it.
```
