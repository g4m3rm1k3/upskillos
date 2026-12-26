---
title: 6.6 — Tidy Up: a src Folder
runtime: none
experiments: Remove the practice files
teaches: project layout, src folders, git rm, readme files
uses: git mv, tsconfig, markdown
---

### The story so far

The page is wired to the model (6.5): `grid.ts` keeps its data in a `Sheet`, passes positions as `Address` objects, and draws each cell from the sheet. Everything is tested (`npm test`) and type-checked (`npm run check`). The project folder has grown file by file since sprint 0, and it shows.

### What this lesson builds

A project laid out the way most real ones are:

```text
before                              after
──────                              ─────
address.test.ts                     src/
address.ts                            address.test.ts
columns.test.ts                       address.ts
columns.ts                            columns.test.ts
exit-code.js       (practice)         columns.ts
greet.py           (practice)         grid.ts
grid.ts                               sheet.test.ts
hello.js           (practice)         sheet.ts
hello.py           (practice)         style.css
index.html                          index.html
package-lock.json                   package-lock.json
package.json                        package.json
sheet.test.ts                       README.md      (your turn)
sheet.ts                            tsconfig.json
style.css                           vite.config.js
tsconfig.json                       playground/
vite.config.js
playground/
```

The top level keeps only what describes the project as a whole; the code is in `src`.

List the project folder (`ls`) and look at the mix: the spreadsheet's source files and their tests, configuration files (`package.json`, `tsconfig.json`, `.gitignore`), generated folders (`node_modules`, `dist`), and four practice files from sprint 0 that have nothing to do with the spreadsheet. It's getting hard to see what the app actually is.

Projects settle this the same way almost everywhere: the source code goes in a folder called **`src`** (*source*), and the top level keeps only the files that describe the project as a whole. Now is the moment, because the problem is real, not because a template said so.

## Remove the practice files

```powershell
git rm hello.py hello.js greet.py exit-code.js
```

```text
PS C:\Users\you\Documents\spreadsheet> git rm hello.py hello.js greet.py exit-code.js
rm 'exit-code.js'
rm 'greet.py'
rm 'hello.js'
rm 'hello.py'
```

**`git rm`** deletes files and stages the deletion in one step. They're gone from your folder, but not from history: any earlier commit still has them. Predict, then try it:

```predict
question: You've just run `git rm hello.py`. What does `git show HEAD:hello.py` print?
choice: An error: the file is gone
choice: The file's old content
answer: The file's old content
explain: `HEAD:hello.py` means "hello.py as it was in the last commit", and the last commit still has it. Deleting a file never deletes its past: every commit that had it still does, which is also why a secret, once committed, has to be treated as leaked.
verify: if (git show HEAD:hello.py) { 'The file''s old content' }
```

```check
missing hello.py
missing hello.js
missing greet.py
missing exit-code.js
```

## Move the source into src

```powershell
mkdir src
git mv address.ts address.test.ts columns.ts columns.test.ts grid.ts sheet.ts sheet.test.ts style.css src
git status
```

`git mv` accepts several files, then the folder to move them into. `git status` shows what you've done:

```text
Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
        deleted:    exit-code.js
        deleted:    greet.py
        deleted:    hello.js
        deleted:    hello.py
        renamed:    address.test.ts -> src/address.test.ts
        renamed:    address.ts -> src/address.ts
        renamed:    columns.test.ts -> src/columns.test.ts
        renamed:    columns.ts -> src/columns.ts
        renamed:    grid.ts -> src/grid.ts
        renamed:    sheet.test.ts -> src/sheet.test.ts
        renamed:    sheet.ts -> src/sheet.ts
        renamed:    style.css -> src/style.css
```

The `import` lines between these files don't change: they all moved together, so `./columns.ts` still means "next to me".

```check
file src/grid.ts -- Move the files with git mv ... src
file src/style.css
missing grid.ts
```

## How Git knows that a file moved {#renames}

`git status` says *renamed*. But a commit is only a list of names with the hash of each content (lesson 1.3), and nowhere in it is there a place for "this was called something else". So how does Git know?

It works it out, each time you ask. A name disappeared, a name appeared, and the contents are alike:

```trace javascript Moved, or new?
function alike(before, after) {
  let same = 0;
  for (const line of before) {
    if (after.includes(line)) {
      same = same + 1;
    }
  }
  return Math.round((100 * same) / Math.max(before.length, after.length));
}

const old = ["import A", "const x = 1", "draw()", "end"];
console.log(alike(old, ["import A", "const x = 1", "draw()", "end"]));
console.log(alike(old, ["import B", "const x = 1", "draw()", "end"]));
console.log(alike(old, ["import B", "const y = 2", "show()", "end"]));
> Git calls it a rename from 50 percent on. Which of the three are renames?
```

(Git compares pieces of the text in a similar way.) The first is a plain move. The second is a move with a small change, which is what you did with `grid.js` in lesson 5.1.

```predict
question: You move a file AND rewrite most of it in one commit. What will the history say?
choice: Renamed: git mv recorded it
choice: One file deleted, and another one added
answer: One file deleted, and another one added
explain: git mv records nothing extra: it's a move and two git adds. With too little in common, Git can't see the connection, and neither can a colleague who reads the change. So move first, commit, and rewrite after that.
```

## Point the page and the compiler at src

`index.html` stays at the top level: it's the front door Vite serves. Its two links change:

```html file=index.html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Spreadsheet</title>
    <link rel="stylesheet" href="/src/style.css">
  </head>
  <body>
    <h1>Spreadsheet</h1>
    <div id="toolbar">
      <div id="name-box"></div>
      <input id="formula-bar" autocomplete="off">
    </div>
    <table id="grid"></table>
    <script type="module" src="/src/grid.ts"></script>
  </body>
</html>
```

The leading **`/`** means "from the top of the site": `/src/grid.ts` is the same file whatever page asks for it. (That's a web address, served by Vite, not a path on your disk.)

```check
contains index.html "src=\"/src/grid.ts\"" -- Point the script at /src/grid.ts
contains index.html "href=\"/src/style.css\"" -- Point the stylesheet at /src/style.css
```

## And the compiler

Change the last line of `tsconfig.json`, so `tsc` checks everything in `src`:

```json file=tsconfig.json
{
  "compilerOptions": {
    "target": "es2022",
    "lib": ["es2022", "dom"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

Then make sure everything still works: types, tests, the build, and the page.

```powershell
npm run check
npm test
npm run build
```

```check
contains tsconfig.json "\"include\": [\"src\"]"
run "npm run check" label="the project type-checks"
run "npm test" stdout="16 passed" label="all 16 tests pass from src"
run "npm run build" stdout="built in" label="the build works"
page index.html "(() => { document.querySelectorAll('tbody tr')[2].querySelectorAll('td')[1].click(); return document.querySelector('#name-box').textContent + ' ' + getComputedStyle(document.querySelector('table')).borderCollapse; })()" "B3 collapse" server=vite errors=none label="the page works and is styled, from src"
```

## What moved, and what had to change {#what-changed}

Eight files moved, and only two others had to be edited. Which paths survive a move, and which don't? A path between two files depends on **where the two are to each other**. All the source files moved together, so nothing changed between them. `index.html` stayed, so its paths to them did change.

```trace javascript Which links still lead somewhere?
const files = ["index.html", "src/grid.ts", "src/sheet.ts", "src/style.css"];

function leadsTo(from, path) {
  const folder = from.split("/").slice(0, -1);
  return [...folder, path.replace("./", "")].join("/");
}

const links = [
  ["src/grid.ts", "./sheet.ts"],
  ["index.html", "./grid.ts"],
  ["index.html", "./src/grid.ts"],
];
for (const [from, path] of links) {
  const target = leadsTo(from, path);
  console.log(from, path, files.includes(target) ? "ok" : "BROKEN");
}
> Move sheet.ts to src/model/sheet.ts in the list of files. Which link breaks, and what must it become?
```

```predict
question: Next month you move only sheet.ts into a new folder. How do you find every line that has to change?
choice: Search for sheet.ts by hand
choice: Run npm run check, and read the list
answer: Run npm run check, and read the list
explain: Every import that leads nowhere is a type error, with its file and line. That's another thing you get from the compiler: you can move things about without fear.
```

**Break it.** One path is easy to forget. Put `"include": ["*.ts"]` back into `tsconfig.json` and run `npm run check`:

```text
error TS18003: No inputs were found in config file … Specified 'include' paths were '["*.ts"]'
```

```predict
question: Suppose that one small .ts file had been left at the top. What would npm run check have said?
choice: The same error
choice: Nothing: it would have checked that one file, and passed
answer: Nothing: it would have checked that one file, and passed
explain: That's the dangerous case. A check that looks at almost nothing passes just as quietly as a check that looks at everything. After you've changed what a tool looks at, make one mistake on purpose, and see whether it's found.
```

Change it back to `["src"]`, and run the check once more.

## Merge the sprint and push

```powershell
git commit -am "Move the source into src; remove the sprint 0 practice files"
git switch main
git merge tests-and-model
git push
git branch -d tests-and-model
```

```check
git-branch main
git-no-branch tests-and-model -- After merging, delete the branch.
git-tracked src/sheet.ts label="main has the Sheet, in src"
git-pushed
git-clean
```

## The groundwork is done

Look at what you have:

- The **data** lives in a tested `Sheet`, and the **page** only draws it.
- Positions are `Address` objects, written and read by tested functions.
- `npm test` checks sixteen behaviours in a fraction of a second; `npm run check` checks the types; `npm run build` refuses to build with type errors.
- Everything is in Git, on GitHub, organised the way most real projects are.

That's the foundation the rest is built on. The sprint ends with a challenge on it (6.7), and then sprint 7 starts the part that makes a spreadsheet a spreadsheet: type `=B2*C2` into a cell, and see `7`.

## Your turn: a README for the project

Every real project opens with a `README.md` at the top: what it is, and how to work on it. Someone cloning yours should be able to start from it alone. Write one, in Markdown (lesson 1.2), with:

- a heading with the project's name, and a sentence saying what it is;
- how to **install** what it needs, **run** it while developing, **test** it and **build** it: the exact commands, each in a code block (three backticks on the line before and after the commands);
- what's in `src`, in a sentence or two.

Then look at it on GitHub after pushing: GitHub shows a repository's README on its front page.

```check
matches README.md "^# \\S" label="it has a heading" -- Start with # and the project's name.
contains README.md "npm install" label="it says how to install" -- Someone cloning the project needs npm install first.
contains README.md "npm run dev" label="it says how to run it"
contains README.md "npm test" label="it says how to test it"
contains README.md "npm run build" label="it says how to build it"
git-tracked README.md -- Commit it: git add README.md, then git commit.
git-pushed -- Push it: git push
```

The checks look for the commands. Whether a newcomer could follow it is the real test: read it as if you'd never seen the project.

```hints
nudge: Write down the commands you've typed in sprints 4 to 6, in the order a newcomer would need them.
concept: A Markdown code block is three backticks on a line, the commands, then three backticks again. GitHub shows it in a box, ready to copy.
shape: `# Spreadsheet`, a sentence, `## Getting started` with a code block of `npm install`, `npm run dev`; `## Testing and building` with `npm test`, `npm run check`, `npm run build`; `## The code`, a sentence about `src`.
```
