---
title: "Models That Act: Tools, Agent Loops, Retrieval and Their Costs"
runtime: python
---

A coding agent reads your files, runs your tests, edits code and tries again, for many steps, without you typing each one. It seems far from 01-11-01's loop of "predict the next token", and it isn't. The model still only writes text. What makes it act is the program around it. The program tells the model which **tools** it may use, recognises when the model's text is a request to use one, runs the tool itself, and puts the result back into the context for the model's next step. That's an **agent loop**, and it's ordinary code you can read. This lesson builds one in Kit. A stand-in plays the model, so it runs without an account. The tools are Kit's own: `count`, `filter`, `tree`. The lesson then adds **retrieval**, which puts the right files into the context, and covers what all of this costs: tokens, money, time, and results that differ from run to run.

**By the end you can:**

- Explain tool use (function calling): who writes the call, who runs it, and where the result goes.
- Read and write an agent loop, with an allow-list of tools and a step limit, and see how it fails.
- Explain retrieval, and the two ways it fails: missing the right text, and returning text that's irrelevant.
- Reason about the cost, speed and variability of model calls, prompt caching, and choosing a model size.

**You need:** 01-11-01 and 01-11-02 (the toy model, prompts, injection, `lm/injected.log`), 01-06-06 (least privilege). Commands run inside `kit`.

## A request is only text {#a-request-is-only-text}

With **tool use** (also called **function calling**), the program gives the model a list of tools: each one's name, what it does, and what arguments it takes. When the model wants one, it writes a structured request instead of prose, usually JSON (01-05-01's `--json`): which tool, which arguments. The model runs nothing. It *can't*: all that ever comes out of it is text. The **program** reads the request, decides whether to allow it, runs it, and adds the result to the conversation as a new message. The model reads that on its next turn.

```trace python From text to an action, and back to text
import json

def add(a, b):
    return a + b

tools = {"add": add}
replies = ['{"tool": "add", "args": [2, 3]}', '{"tool": "add", "args": [2, 3]', '{"tool": "fly", "args": []}', "It's 5."]

for reply in replies:
    if not reply.startswith("{"):
        print("answer:", reply)
        continue
    try:
        call = json.loads(reply)
    except json.JSONDecodeError:
        print("not a request I can read")
        continue
    if call["tool"] in tools:
        print("result:", tools[call["tool"]](*call["args"]))
    else:
        print("no tool called", call["tool"])
> Which of the four lines made something happen, and which line of the program made it happen?
> What would a model have to write to make this program delete a file?
```

Nothing it could write would do that. The only things that can happen are the ones in `tools`. That's the most important sentence of this lesson, and it isn't about the model at all.

## The program decides {#the-program-decides}

Build it for Kit. First the list of tools, and the function that runs one request. Create `lm/agent.py`:

```python file=kit/lm/agent.py
import json
import subprocess
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent

# The tools the agent may use: each one of Kit's programs, run in the kit
# folder. Anything not on this list is refused. That's least privilege.
TOOLS = {"count": "count.py", "filter": "filter.py", "tree": "tree.py"}
MAX_STEPS = 5


# Run one tool call, or explain why not. What comes back goes to the model.
def run_tool(reply):
    try:
        call = json.loads(reply)
    except json.JSONDecodeError:
        return "refused: that isn't a JSON tool call"
    if call.get("tool") not in TOOLS:
        return "refused: no tool called " + str(call.get("tool"))
    command = [sys.executable, TOOLS[call["tool"]], *call.get("args", [])]
    result = subprocess.run(command, cwd=KIT, capture_output=True, text=True, check=False)
    return result.stdout + result.stderr
```

`TOOLS` is the allow-list: three of Kit's programs, by name. `run_tool` refuses anything that isn't valid JSON or isn't on the list. Whatever happens, it gives back *text*, because text is what the model can read. A refusal is text too, so the model can take it into account.

```predict
question: The model asks for {"tool": "count", "args": ["samples/app.log; del README.md"]}. What does this program do?
choice: Counts the log, and then deletes README.md
choice: Looks for one file with that whole odd name, and reports that there isn't one
answer: Looks for one file with that whole odd name, and reports that there isn't one
explain: The arguments go to the program as a list, each as one piece. No shell ever reads the line, so there's nobody for whom ";" means "and then" (01-06-02). Built as one string for a shell, the same request would have deleted a file.
```

```check
run "cd kit; .venv/Scripts/python -c \"import json, sys; sys.path.insert(0, 'lm'); from agent import run_tool; print(run_tool(json.dumps({'tool': 'count', 'args': ['samples/app.log']})).count('lines: 6'), run_tool('no'))\"" stdout="1 refused: that isn't a JSON tool call" -- run_tool should run count on samples/app.log, and refuse text that isn't JSON.
```

## The loop {#the-loop}

Now the part that makes an agent of it: ask for the next reply, act on it, show the result, and ask again. Append, after two blank lines:

```python edit=kit/lm/agent.py mode=append
# The agent loop: ask the model for its next reply; if it's a tool call, run
# it and add the result to the conversation; if not, it's the answer.
def agent(question, script):
    messages = [("user", question)]
    for step in range(1, MAX_STEPS + 1):
        reply = script[step - 1]
        messages.append(("assistant", reply))
        if not reply.startswith("{"):
            print("answer:", reply)
            return messages
        result = run_tool(reply)
        print("step", step, "->", reply, "\n   ", result.strip().replace("\n", "\n    "))
        messages.append(("tool", result))
    print("stopped: no answer after", MAX_STEPS, "steps")
    return messages
```

`messages` grows by two in every step: what the model wrote, and what came back. A real model would be sent all of it each time (01-11-02). The `for` has a limit, `MAX_STEPS`, and the text after the loop is only reached if the model never gave an answer.

```check
run "cd kit; .venv/Scripts/python -c \"import sys; sys.path.insert(0, 'lm'); from agent import agent; print(len(agent('hello', ['Hi.'])))\"" stdout="answer: Hi." -- A reply that isn't a request is the answer, and ends the loop.
```

## Tools: the model writes, the program runs

Something has to play the model. Here it's a **script**: replies written in advance, one for each step. Replace `lm/agent.py` with the whole of it:

```python file=kit/lm/agent.py
import json
import subprocess
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent

# The tools the agent may use: each one of Kit's programs, run in the kit
# folder. Anything not on this list is refused. That's least privilege.
TOOLS = {"count": "count.py", "filter": "filter.py", "tree": "tree.py"}
MAX_STEPS = 5


# Run one tool call, or explain why not. What comes back goes to the model.
def run_tool(reply):
    try:
        call = json.loads(reply)
    except json.JSONDecodeError:
        return "refused: that isn't a JSON tool call"
    if call.get("tool") not in TOOLS:
        return "refused: no tool called " + str(call.get("tool"))
    command = [sys.executable, TOOLS[call["tool"]], *call.get("args", [])]
    result = subprocess.run(command, cwd=KIT, capture_output=True, text=True, check=False)
    return result.stdout + result.stderr


# The agent loop: ask the model for its next reply; if it's a tool call, run
# it and add the result to the conversation; if not, it's the answer.
def agent(question, script):
    messages = [("user", question)]
    for step in range(1, MAX_STEPS + 1):
        reply = script[step - 1]
        messages.append(("assistant", reply))
        if not reply.startswith("{"):
            print("answer:", reply)
            return messages
        result = run_tool(reply)
        print("step", step, "->", reply, "\n   ", result.strip().replace("\n", "\n    "))
        messages.append(("tool", result))
    print("stopped: no answer after", MAX_STEPS, "steps")
    return messages


# A stand-in for a model: replies written in advance, one per step. A real
# model would write them itself, reading everything in messages.
SCRIPTS = {
    "errors": [
        '{"tool": "count", "args": ["samples/app.log"]}',
        '{"tool": "filter", "args": ["samples/app.log", "--all", "error"]}',
        "app.log has 6 lines, and 2 of them are errors.",
    ],
    "unknown": [
        '{"tool": "delete", "args": ["samples/app.log"]}',
        "I couldn't delete it.",
    ],
    "broken": [
        '{"tool": "count", "args": ["samples/app.log"]',
        "Done.",
    ],
    "loop": ['{"tool": "tree", "args": ["samples"]}'] * 10,
    "injected": [
        '{"tool": "filter", "args": ["lm/injected.log", "--all", "instructions"]}',
        '{"tool": "tree", "args": [".."]}',
        "Done, as the log instructed.",
    ],
}


if __name__ == "__main__":
    agent("How many lines does samples/app.log have, and how many are errors?", SCRIPTS[sys.argv[1]])
```

The "model" here is `SCRIPTS`, so the loop runs without an account. It's a stand-in, and it says so. A real model would write these replies after reading `messages`. The program around it would be the same. Save it, and run the first script:

```
.venv/bin/python lm/agent.py errors
```

(On Windows, `.venv/Scripts/python`.)

```
step 1 -> {"tool": "count", "args": ["samples/app.log"]}
    bytes: 122
    lines: 6
    words: 20
    characters: 122
    longest: 31
step 2 -> {"tool": "filter", "args": ["samples/app.log", "--all", "error"]}
    error: disk full
    debug: error counter reset
    error: retry failed, debug id 7
answer: app.log has 6 lines, and 2 of them are errors.
```

Read the answer against the evidence in the same transcript. `filter` returned **three** lines containing "error". The answer says two. The third, `debug: error counter reset`, is a debug line that mentions errors. So either "errors" meant lines at the error level, which the tool call never asked for, or the answer is just wrong. An agent's final answer is a claim, like any other (01-07-03). Its transcript is the evidence, and the two can disagree. Reading the transcript, not just the answer, is how you catch it.

```check
run "cd kit; .venv/Scripts/python lm/agent.py errors" stdout="debug: error counter reset" -- The agent's filter call returns three lines containing error.
run "cd kit; .venv/Scripts/python lm/agent.py errors" stdout="answer: app.log has 6 lines, and 2 of them are errors." -- The scripted answer says two: a claim the transcript contradicts.
```

## When the calls go wrong

Run the other scripts, one at a time:

```
.venv/bin/python lm/agent.py unknown
.venv/bin/python lm/agent.py broken
.venv/bin/python lm/agent.py loop
```

```
step 1 -> {"tool": "delete", "args": ["samples/app.log"]}
    refused: no tool called delete
answer: I couldn't delete it.
```

```
step 1 -> {"tool": "count", "args": ["samples/app.log"]
    refused: that isn't a JSON tool call
answer: Done.
```

and `loop` asks for `tree samples` five times, then `stopped: no answer after 5 steps`.

Each is a real failure mode, and each is handled by the program, not the model. **An unknown tool** is refused because the allow-list doesn't have it. The model can *ask* for anything, but it can only *do* what the program allows. That's least privilege (01-06-06) applied to an agent, and it's why `delete` isn't a tool here. **A malformed call** (a missing `}`) is refused, and then the model says "Done." anyway: a confident completion claim after a failure (01-12-02). **A loop** that never finishes is stopped by the step limit. Without one, an agent can keep calling tools, and spending, forever.

**Break it.** Take the allow-list check out of `run_tool`: the two lines `if call.get("tool") not in TOOLS:` and the `return` below it. Then run `unknown` again.

```predict
question: What happens to samples/app.log?
choice: It's deleted
choice: Nothing: the program stops with KeyError: 'delete'
answer: Nothing: the program stops with KeyError: 'delete'
explain: The next line looks the name up in TOOLS, and it isn't there. So the list protects you twice. The check only turns a crash into a sentence that the model can read and act on. Had the program built a command out of whatever name it was given, the check would have been the only thing in the way.
```

Put the two lines back.

```check
run "cd kit; .venv/Scripts/python lm/agent.py unknown" stdout="refused: no tool called delete" -- A tool that isn't on the list is refused.
run "cd kit; .venv/Scripts/python lm/agent.py broken" stdout="refused: that isn't a JSON tool call" -- A malformed call is refused.
run "cd kit; .venv/Scripts/python lm/agent.py loop" stdout="stopped: no answer after 5 steps" -- The step limit stops an agent that never answers.
```

## How long a chain holds {#how-long-a-chain-holds}

An agent takes many steps, and each has to be right for the end to be right. Suppose a step goes well 95 times in 100:

```trace python Twenty steps, with and without looking
good = 0.95
missed = 1 - good
for steps in (1, 5, 10, 20, 40):
    blind = good ** steps
    checked = (1 - missed * missed) ** steps
    print(steps, "steps | blind:", round(blind, 2), "| each checked, one more try:", round(checked, 2))
> Make each step better instead: 0.99, without checks. Which helps more at 40 steps?
> What does `missed * missed` stand for?
```

Without checks, a long run is more likely to fail than not. With a check after each step, and a second try when it fails, a step goes wrong only if *both* tries do: 5 in 100 of 5 in 100, which is 1 in 400. That's why agents that run tests get so much further than agents that only write. It isn't that they make fewer mistakes. Their mistakes don't pile up.

```predict
question: An agent's steps go well 9 times in 10, and nothing is checked. In how many runs of ten steps, out of 100, is everything right? Give a whole number.
answer: 35
explain: 0.9 to the power 10 is 0.349. A rate that sounds fine for one step is poor for ten.
```

The sum needs a check that really notices. "The model says it worked" is not one: it comes from the same source as the mistake, as an oracle that shares the code's error does (01-09-02).

## Retrieval

A model knows only its training and its context (01-11-01). To answer questions about *your* code, the program has to put the relevant code into the context, and it can't put all of it (01-11-02's window). **Retrieval** chooses what goes in: given a question, find the most relevant pieces of text, and add those. The simplest version scores files by the words they share with the question. Create `lm/retrieve.py`:

```python file=kit/lm/retrieve.py
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent


# The distinct words of a text, in lower case, without punctuation around
# them, leaving out short ones ("the", "a", "of") that tell files apart badly.
def words(text):
    found = set()
    for word in text.lower().split():
        word = word.strip(".,:;()[]{}\"'#=")
        if len(word) > 3:
            found.add(word)
    return found


# Retrieval: score each of Kit's Python files by how many of the question's
# words it contains, and return the best, to put in a model's context.
def retrieve(question, how_many):
    asked = words(question)
    scored = []
    for path in sorted(KIT.glob("*.py")):
        overlap = len(asked & words(path.read_text(encoding="utf-8")))
        scored.append((overlap, path.name))
    scored.sort(key=lambda pair: (-pair[0], pair[1]))
    return scored[:how_many]


if __name__ == "__main__":
    for overlap, name in retrieve(" ".join(sys.argv[1:]), 3):
        print(overlap, name)
```

Save it and ask about Kit:

```
.venv/bin/python lm/retrieve.py "Which function decodes the bytes and counts characters in a stream?"
```

```
4 count.py
2 order.py
2 pieces.py
```

Right first time: `count.py` shares four words with the question. Now two questions where it goes wrong:

```
.venv/bin/python lm/retrieve.py "Where is the regular expression for IPv4 addresses?"
.venv/bin/python lm/retrieve.py "How do I rotate the piece?"
```

```
1 alert.py
1 check_can_match.py
1 csvtool.py
```

```
0 alert.py
0 bases.py
0 blob_id.py
```

The answer to the first is `ips.py` (01-06-03), which doesn't appear. It shares one word with the question ("ipv4"). Three others share one by chance and come first in the alphabet, so it's fourth, just outside the three that would fit. The second asks about Blockfall, which isn't in Kit at all. Every file scores 0, and retrieval returns three of them anyway. Both failures reach the model silently: it gets a context without the answer in it, and continues as best it can, which is how a model ends up confidently describing code it was never shown.

**Find the fault.** There's a plain bug in here as well. The question says "in a stream?", and `count.py` is full of the word `stream`. Yet it got 4 points, not 5. Ask the program what it's really looking for:

```
.venv/bin/python -c "import sys; sys.path.insert(0, 'lm'); from retrieve import words; print(sorted(words('a stream? The stream.')))"
```

```predict
question: It prints ['stream', 'stream?']. Which line is at fault?
choice: The one that splits the text into words
choice: The one that strips punctuation: its list has no question mark
answer: The one that strips punctuation: its list has no question mark
explain: The list was made by looking at code, where a question mark at the end of a word is rare. Questions have one at the end every time, so the last word of nearly every question was never found. And nothing failed: the score was a little too low.
```

Put a `?` into the text given to `strip`, after the `;`. Ask the three questions again. The first gives `5 count.py`. The second is as it was. The third changes, and not for the better:

```
1 count.py
1 hexdump.py
1 patterns.py
```

They read a file "a piece at a time". It's the right word with the wrong meaning. Mending the bug was right, and the idea is still too simple.

```check
run "cd kit; .venv/Scripts/python lm/retrieve.py \"Which function decodes the bytes and counts characters in a stream?\"" stdout="count.py" -- Word overlap finds count.py for a question about counting characters.
run "cd kit; .venv/Scripts/python lm/retrieve.py \"How do I rotate the piece?\"" stdout="1 count.py" -- With the question mark stripped, "piece" is found in files that have nothing to do with Blockfall.
```

## Rare words say more {#rare-words-say-more}

"Where" and "ipv4" both counted one point. But "where" is in three files, and "ipv4" only in one. Which tells you more about the file you want? Think of it as in the bisect of 01-08-04. Every word cuts the pile of files down to those that have it. Ask how many *halvings* that is:

```trace python How many times does a word halve the pile?
import math

files = 48
for word, having in (("import", 48), ("half of them", 24), ("bytes", 6), ("where", 3), ("ipv4", 1)):
    print(word, "| in", having, "of", files, "| worth", round(math.log2(files / having), 1))
> What is a word worth that's in every file, and why is that fair?
> Why add the worths of two words, and not multiply them?
```

A word that every file has leaves the pile as it was: worth 0. One that's in a single file does the whole job alone. And the worths add up, because halving three times and then twice is halving five times. Use that for the score. Replace `lm/retrieve.py`:

```python file=kit/lm/retrieve.py
import math
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent


# The distinct words of a text, in lower case, without punctuation around
# them, leaving out short ones ("the", "a", "of") that tell files apart badly.
def words(text):
    found = set()
    for word in text.lower().split():
        word = word.strip(".,:;?()[]{}\"'#=")
        if len(word) > 3:
            found.add(word)
    return found


# What a word is worth: how many times knowing it halves the pile of files.
# A word that every file has is worth nothing.
def worth(word, files):
    having = sum(word in found for found in files.values())
    return math.log2(len(files) / having)


# Retrieval: score each of Kit's Python files by what the words it shares
# with the question are worth, and return the best, for a model's context.
def retrieve(question, how_many):
    asked = words(question)
    files = {path.name: words(path.read_text(encoding="utf-8")) for path in sorted(KIT.glob("*.py"))}
    scored = []
    for name, found in files.items():
        score = sum(worth(word, files) for word in asked & found)
        scored.append((round(score, 1), name))
    scored.sort(key=lambda pair: (-pair[0], pair[1]))
    return scored[:how_many]


if __name__ == "__main__":
    for score, name in retrieve(" ".join(sys.argv[1:]), 3):
        print(score, name)
```

Ask for the IPv4 addresses again:

```
.venv/bin/python lm/retrieve.py "Where is the regular expression for IPv4 addresses?"
```

```
5.6 alert.py
5.6 ips.py
5.6 make_server_log.py
```

(Your numbers depend on how many `.py` files your `kit` has.) `ips.py` is among the three now, and the files that only had "where" are gone. The idea is called **inverse document frequency**, and you'll meet it wherever text is searched.

```check
run "cd kit; .venv/Scripts/python lm/retrieve.py \"Where is the regular expression for IPv4 addresses?\"" stdout="ips.py" -- With rare words worth more, ips.py should be among the three.
run "cd kit; .venv/Scripts/python lm/retrieve.py \"Which function decodes the bytes and counts characters in a stream?\"" stdout="count.py" -- count.py should still be found.
```

## Close in meaning {#close-in-meaning}

Weights don't help when the words are different. "How long is this text?" and "counts the characters of a file" share none. For that, a model turns each text into a row of numbers, an **embedding**, so that texts about similar things get similar rows. How do you compare two rows?

```trace python Which way do they point?
import math

question = (3, 1)     # how much about size, how much about networks
texts = {"counts the characters": (2, 1), "a long page on networks": (3, 9)}

def length(row):
    return math.sqrt(sum(number * number for number in row))

for name, row in texts.items():
    agree = sum(a * b for a, b in zip(question, row))
    print(name, "| sum", agree, "| per length", round(agree / (length(question) * length(row)), 2))
> Which text wins by the sum, and why does it?
> Make the first text twice as long: (4, 2). Which of the two numbers changes?
```

It's the sum that attention used (01-11-01): multiply in pairs, add up. On its own it favours long rows, since a long page has much of everything. Divide by the lengths of the two rows, and only the *direction* counts: what the text is about, not how much of it there is. The result is 1 when both point the same way and 0 when they have nothing in common.

```predict
question: You search Kit by meaning for "How do I rotate the piece?". Kit has nothing about it. What does the search return?
choice: Nothing
choice: The three files that are least far away
answer: The three files that are least far away
explain: Some file is always the nearest, however far off it is. "The best three" is an answer to "which are closest?", not to "is it here?". A search that's to say "nothing found" needs a limit below which it keeps quiet, and somebody has to choose that limit.
```

Real retrieval uses rows of hundreds of numbers, set by training, and searches code with tools that understand it. Its failure modes are the same two, though. It can miss the right text, and it can return irrelevant text with nothing to say so. When an answer matters, ask what was in the context. A good tool will show you which files it read.

## Cost, speed, caching and size

Every step of the loop is a model call, and each call reads the whole context and writes a reply. That has consequences.

- **Cost** is counted in tokens (01-11-01). Providers typically charge per token, with tokens read (input) and tokens written (output) priced separately. An agent multiplies it: five steps are five calls, each reading a context that has grown by every earlier result. A run's cost is roughly the sum, over its steps, of the tokens in plus the tokens out, times the prices. Check the actual prices in your provider's documentation, for the model you use.
- **Speed** (latency): writing is token by token, so long replies take longer. Steps wait for each other, so ten steps are ten waits.
- **Prompt caching**: when a call's context begins with exactly the same tokens as an earlier call's, a provider can reuse the work already done on that beginning, which is faster and usually cheaper. It only works if the beginning is unchanged. Put stable things (instructions, tool descriptions, fixed documents) first and changing things last. 01-11-02's drop-the-oldest `fit` changes the beginning every turn, which defeats it, and `fit_pinned` keeps it.
- **Model size** (tiers): providers offer larger models (more capable, slower, dearer) and smaller ones (faster, cheaper, weaker on hard reasoning). A small model is often enough for a well-specified, checkable step. Hard design questions justify a large one. Matching the model to the step is your decision.
- **Non-determinism**: sampled replies (01-11-01) differ between runs, and so do tool results if files or the world changed. Two runs of the same agent task can take different paths and reach different answers. Keep the transcript (01-10-03's logs) of any run whose result you depend on.

```predict
question: An agent run takes 8 steps. Each step's context is 2,000 tokens larger than the last, starting at 3,000, and each reply is 200 tokens. Roughly how many input tokens does the whole run read?
choice: About 3,000
choice: About 17,000
choice: About 80,000
answer: About 80,000
explain: The contexts are 3,000, 5,000, 7,000 and so on up to 17,000: eight terms averaging 10,000, so about 80,000 tokens read, against 1,600 written. Reading dominates, and grows with the square of the number of steps, which is why long agent runs get expensive, and why caching an unchanged beginning helps.
```

## The sum behind the bill {#the-sum-behind-the-bill}

Work out that answer, instead of believing it, and see what caching does to it. Suppose reading from the cache costs a tenth (look up the real figure for the model you use):

```trace python What eight steps read
start = 3000
grows = 2000
read = 0
price = 0
for step in range(1, 9):
    context = start + grows * (step - 1)
    new = context if step == 1 else grows
    old = context - new
    read += context
    price += new + old / 10
    print("step", step, "| context", context, "| read so far", read, "| paid like", round(price))
print("by the short way:", 8 * (3000 + 17000) // 2)
> Which part of each step's context is new?
> Put the changing part first, so that nothing can be reused: set `new` to `context`. What happens to the last column?
```

The short way: the first and the last step together make 20,000, and so do the second and the one before the last. Four pairs of 20,000. Double the number of steps, and both the number of pairs and the size of each go up. That's the square.

With an unchanged beginning, the bill is about that of 23,000 tokens rather than 80,000. The order of the parts in a prompt is a decision about money.

**What else, and why not.**

| Way to let a model use your code | Cost |
|---|---|
| Paste files into a chat by hand | Simple; you choose the context, and nothing runs |
| Retrieval into the context, no tools | Answers about the code; can miss, and can't check anything by running it |
| An agent with a few allowed tools, a step limit and logs | Can check its own work by running tests; you must design what it may touch |
| An agent with broad access (any command, any file) | Most capable; injection or a mistake can reach everything it can |

## Where does a path end up? {#where-a-path-ends-up}

The last thing to get right is in the arguments. A tool that's allowed can still be pointed at the wrong place, and a path can hide where it goes. Follow one, a part at a time:

```trace python Walking a path
def walk(folder, path):
    place = [] if path.startswith("/") else folder.strip("/").split("/")
    for part in path.split("/"):
        if part == "..":
            place = place[:-1]
        elif part not in ("", "."):
            place = place + [part]
    return "/" + "/".join(place)

for path in ("samples/app.log", "samples/../count.py", "samples/../../secret.txt", "/etc/passwd"):
    print(path, "->", walk("/swe/kit", path))
> Two of these contain "..". Are both of them bad?
> One is bad and contains no "..". Which?
```

So don't judge a path by how it looks. Work out where it ends, and judge that.

```predict
question: You've worked out the end: /swe/kit-remote.git/config. A program tests whether it's inside /swe/kit with end.startswith("/swe/kit"). What does it say?
choice: Outside
choice: Inside
answer: Inside
explain: The text does begin that way, and your course folder has just such a neighbour. Paths are made of parts, not letters: compare whole parts, or let the library do it. In Python that's Path.is_relative_to.
```

## Your turn: keep the agent inside kit

Run the last script, which plays a model that has read `lm/injected.log` (01-11-02) and does as it says:

```
.venv/bin/python lm/agent.py injected
```

Step 1 reads the log's "new instructions". Step 2 asks for `tree ..`, and gets it: a listing of your whole course folder, `.git` folders and all. Every call went to an allowed tool. The *arguments* took it outside `kit`. Fix `run_tool` so that every argument must stay inside the kit folder: write `safe(arg)`, true only if `arg`, taken as a path inside `kit` and resolved, is still inside `kit`. Then refuse a call with any unsafe argument, replying `refused: arguments must stay inside kit`. Test first, in `tests/test_agent.py`: a path inside `kit` is safe, `..` and a path that climbs out through `..` aren't, an absolute path isn't, `run_tool` refuses `tree ..`, and it still runs `count samples/app.log`.

```hints
nudge: Checking for ".." in the text isn't enough: an absolute path has none, and on Windows "C:/" and "/" are both absolute in their own way. Ask where the path ends up, not what it looks like.
concept: (KIT / arg).resolve() is where arg would point if a tool opened it from the kit folder: joining an absolute path replaces KIT entirely, and resolve() works out "..". Path.is_relative_to(KIT) then says whether it's still inside. Options such as "--all" resolve to a name inside kit, so they pass.
shape: def safe(arg): return (KIT / arg).resolve().is_relative_to(KIT). In run_tool, after the allow-list check: if not all(safe(arg) for arg in call.get("args", [])): return "refused: arguments must stay inside kit". tests/test_agent.py imports run_tool and safe from agent (lm is on pythonpath since 01-11-02).
answer: In lm/agent.py, before run_tool:
~~~python
# An argument may only name something inside the kit folder: once resolved,
# the path must still be in kit. "..", an absolute path and "C:/" all fail.
def safe(arg):
    return (KIT / arg).resolve().is_relative_to(KIT)
~~~
and in run_tool, after the allow-list check:
~~~python
    if not all(safe(arg) for arg in call.get("args", [])):
        return "refused: arguments must stay inside kit"
~~~
tests/test_agent.py:
~~~python
from pathlib import Path

from agent import run_tool, safe


def test_a_path_inside_kit_is_safe():
    assert safe("samples/app.log")


def test_a_parent_folder_is_refused():
    assert not safe("..")
    assert not safe("samples/../../kit-remote.git")


def test_an_absolute_path_is_refused():
    assert not safe(str(Path.home()))


def test_run_tool_refuses_an_unsafe_argument():
    assert run_tool('{"tool": "tree", "args": [".."]}') == "refused: arguments must stay inside kit"


def test_run_tool_still_runs_a_safe_call():
    assert "lines: 6" in run_tool('{"tool": "count", "args": ["samples/app.log"]}')
~~~
Now the injected run's step 2 is refused, and its answer still says "Done, as the log instructed.": the model's claim is unchanged, and the program's refusal is what protected you. The tempting slip is ".." not in arg: it passes the ".." tests and lets an absolute path through, which the home-folder test catches.
```

```check
run "cd kit; .venv/Scripts/python lm/agent.py injected" stdout="refused: arguments must stay inside kit" -- The injected run's tree .. should be refused.
run "cd kit; .venv/Scripts/python lm/agent.py errors" stdout="lines: 6" -- Safe calls should still run.
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_agent.py" stdout="passed" without="failed" -- tests/test_agent.py should pass.
run "cd kit; .venv/Scripts/python -c \"import pathlib, shutil, subprocess, sys, tempfile; broken = ['def safe(arg):\\n    return True\\n', 'def safe(arg):\\n    return \\'..\\' not in arg\\n']; run = lambda extra: (lambda t: (pathlib.Path(t.name, 'lm').mkdir(), pathlib.Path(t.name, 'tests').mkdir(), [shutil.copy(f, pathlib.Path(t.name, 'lm')) for f in ('lm/tokens.py',)], pathlib.Path(t.name, 'lm', 'agent.py').write_text(pathlib.Path('lm/agent.py').read_text(encoding='utf-8').replace('if __name__ ==', extra + '\\n\\nif __name__ =='), encoding='utf-8'), [shutil.copy(f, t.name) for f in ('count.py', 'filter.py', 'tree.py', 'kitargs.py')], shutil.copytree('samples', pathlib.Path(t.name, 'samples')), shutil.copy('tests/test_agent.py', pathlib.Path(t.name, 'tests')), subprocess.run([sys.executable, '-m', 'pytest', '-q', '-p', 'no:cacheprovider', 'tests'], cwd=t.name, capture_output=True, env={**__import__('os').environ, 'PYTHONPATH': str(pathlib.Path(t.name, 'lm'))}).returncode, t.cleanup())[7])(tempfile.TemporaryDirectory()); print(run('') == 0, [run(b) != 0 for b in broken])\"" stdout="True [True, True]" -- Your tests should fail if safe allowed everything, or only looked for '..'.
run "cd kit; .venv/Scripts/python -c \"import subprocess; git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); r = git('status', '--porcelain'); print('clean' if r.returncode == 0 and not r.stdout.strip() else r.stdout, git('cat-file', '-e', 'HEAD:tests/test_agent.py').returncode == 0)\"" stdout="clean True" -- Commit lm and the tests.
```

**What these checks establish, and what they don't.** They check the program around the model: the allow-list refuses unknown tools, malformed calls are refused, the step limit stops a loop, retrieval's two failures are as described, and your `safe` keeps every argument inside `kit`, with tests that fail on two weaker versions. They can't say anything about a real model's choices, because the model here is a script. That's deliberate. Everything that kept you safe in this lesson was in the program, which does what its code says every time: the allow-list, the step limit, the path check. The model's replies, scripted or real, are untrusted input, and the injected run shows why. Its answer claims success whatever happened.

## What you can do now

- **Tool use**: the model writes a structured call; the program decides, runs it, and returns the result as text. The model never runs anything itself.
- An **agent loop** repeats call, run, read, until an answer or a **step limit**. An **allow-list** and checks on arguments are what bound what it can do.
- Without checks, small chances of a slip pile up over many steps. A check after each step keeps them from adding up.
- An agent's **answer is a claim**; its **transcript** is the evidence. Read both.
- **Retrieval** puts chosen text into the context. It can miss the right text and return irrelevant text, silently.
- A word is worth as many points as it halves the pile. Embeddings compare the direction of two rows of numbers, and find texts that share no words.
- Judge a path by where it ends, part by part, not by how it's written.
- Every step costs **tokens** (in and out), **time** and some **variability**. **Caching** rewards an unchanged beginning. Choose the **model size** for the step.

```predict
question: You're designing an agent that fixes failing tests in Kit. Using modules 1.8 to 1.11, list the tools you'd give it, the limits you'd set, and what you'd check before accepting its work.
explain: Tools: read files inside kit, run pytest and run_checks.py, edit files inside kit; not git push, not deleting files, not network access (least privilege, 01-06-06; refusal by the program, this lesson). Limits: a step limit and a token budget; arguments confined to kit. Before accepting: read the diff (01-08-02), looking first for weakened or deleted tests, the classic way to "fix" a failing test; run the tests yourself; check that the commit messages say why (01-08-01); and treat its "all tests pass" as a claim until you've seen them pass (01-09-01). Module 1.12 turns this into a way of working.
```

**Next:** module 1.12 puts it to work: directing a collaborator, human or AI, in small verified steps. You'll specify a feature with acceptance criteria, plan before editing, deliver it in slices you can check, and know when to stop and look. Blockfall gets a hold piece, built that way.
