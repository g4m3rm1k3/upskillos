---
title: 4.4 — Building for Release
runtime: none
experiments: Try the built version
teaches: building, bundling, minifying, content hashes, vite config, base paths
uses: npm scripts, web servers, relative paths
---

### The story so far

The project is an npm project with Vite installed (4.2). `npm run dev` starts Vite's development server at `http://localhost:5173`, which serves the project's files, follows each `import`, and updates the browser as you save (4.3). A second terminal runs Git while the server runs in the first.

### What this lesson builds

The version of the spreadsheet a real website would serve. `npm run build` makes a `dist` folder from your source:

| your source | in `dist` |
|---|---|
| `index.html` | `index.html`, pointing at the built files |
| `grid.js` and `columns.js`, two readable modules | one JavaScript file, minified, named by its content: `assets/index-….js` |
| `style.css` | `assets/index-….css`, minified |

Then a preview server to check it, `.gitignore` keeping `dist` out of the history, and your Your turn: a setting that makes the build work in a subfolder of a website, which the next lesson needs.

The dev server is for you, while you work. When the spreadsheet is put on a real website, there won't be a Vite dev server running: the website just hands out files. **Building** turns your project into those files, ready to publish.

## Build

```powershell
npm run build
```

```text
PS C:\Users\you\Documents\spreadsheet> npm run build

> spreadsheet@0.1.0 build
> vite build

vite v8.3.2 building client environment for production...
✓ 6 modules transformed.
computing gzip size...
dist/index.html                 0.46 kB │ gzip: 0.28 kB
dist/assets/index-BZf2s2lK.css  0.58 kB │ gzip: 0.33 kB
dist/assets/index-CgMwfGAl.js   1.75 kB │ gzip: 0.80 kB

✓ built in 194ms
```

Vite read `index.html`, followed every `<link>`, `<script>` and `import` from it, and wrote the result to a new folder, **`dist`** (short for *distribution*):

- **One JavaScript file** instead of two. `grid.js` and `columns.js` were combined, a step called **bundling**: one request to the server is faster than many. Your modules are still separate in your source code, where they help you; the browser gets the fast version.
- **Smaller files**: the code was **minified**: spaces, line breaks and long names removed, which the browser doesn't need. (`gzip` is the size after the compression web servers apply on the way to the browser.)
- **Names like `index-CgMwfGAl.js`**: the letters are a fingerprint of the file's content. Change the code and the name changes, so a browser that kept an old copy can never mistake it for the new one.

Open `dist/assets/` in the file tree and look at the JavaScript file: one long line, hard to read. It's a product, not source code.

```predict
question: You change one line of `grid.js` and build again. Does the JavaScript file in `dist/assets` keep its name?
choice: Yes: it's still the same file
choice: No: the letters in its name change
answer: No: the letters in its name change
explain: The letters are a fingerprint of the file's content. Different content, different fingerprint, different name, so a browser holding the old file can never mistake it for the new one. `index.html` is rebuilt to point at the new name.
```

```check
run "npm run build" stdout="built in" label="`npm run build` succeeds"
file dist/index.html
```

## Why one file arrives sooner {#bundle}

Your two files are small. Joining them saves almost no bytes, so why bother? Because of **when** the browser finds out what it needs. It can't ask for `columns.js` before it has read `grid.js`, and it can't ask for `grid.js` before it has read the page.

Say that a question and its answer take 50 milliseconds together, a normal distance on the internet:

```trace javascript When does each file arrive?
const needs = {
  "index.html": ["style.css", "grid.js"],
  "grid.js": ["columns.js"],
};
const trip = 50;

function ask(name, time) {
  const arrives = time + trip;
  console.log(name, arrives);
  for (const next of needs[name] || []) {
    ask(next, arrives);
  }
}

ask("index.html", 0);
> Take columns.js away from grid.js, as if they were one file. When is everything there now?
```

The style and `grid.js` are asked for together, so they arrive together. `columns.js` comes a whole trip later. What costs time isn't the number of files but the length of the **chain**.

```predict
question: A page loads a.js, which imports b.js, which imports c.js, and so on: a chain of 10 files after the page. A trip takes 50 ms. After how many milliseconds has the last one arrived?
answer: 550
explain: One trip for the page and 10 for the chain: 11 × 50 = 550. As one bundle it's 2 trips, 100 ms. A faster line doesn't help: the time goes into waiting, not into bytes.
verify: node -e "console.log((1 + 10) * 50)"
```

On your own computer a trip takes less than a millisecond. So the dev server sends the files one by one and saves itself the work of joining them.

## What can be made shorter {#minify}

This is `columnName` from a real build of this project, with a line break added:

```text
function e(e){let t=``;for(;e>=0;)
t=String.fromCharCode(65+e%26)+t,e=Math.floor(e/26)-1;return t}
```

It's your loop. `columnName` became `e`, `index` became `e` too, and `name` became `t`. The brackets around `index % 26` are gone, because `%` goes before `+` anyway.

```predict
question: In the built file, columnName is now e. But textContent and appendChild are still written in full. Why?
choice: They're too short to be worth it
choice: They're names that the browser knows, so they can't change
answer: They're names that the browser knows, so they can't change
explain: A name can be shortened when everyone who uses it is in the bundle and is changed along with it. textContent is a promise between your code and the browser, and only one side of it is in this file.
```

After that comes `gzip`, on the way to the browser. It looks for text that has appeared before, and sends "go back so many characters and copy so many" in its place. This is the receiving side:

```trace javascript Unpack a text
const packed = ["na ", [3, 9], "batman"];
let text = "";

for (const piece of packed) {
  if (typeof piece === "string") {
    text = text + piece;
  } else {
    const back = piece[0];
    const count = piece[1];
    for (let i = 0; i < count; i++) {
      text = text + text[text.length - back];
    }
  }
}
console.log(text);
> It copies 9 characters from a text of only 3. How can that work? Watch text grow.
```

So gzip saves a lot where text repeats, and code repeats all the time: `document.createElement`, `appendChild`, `const`. Where nothing repeats, there's nothing to save. Try both on 1,200 characters:

```powershell
node -e "const z = require('zlib'), c = require('crypto'); console.log(z.gzipSync('spreadsheet '.repeat(100)).length, z.gzipSync(c.randomBytes(1200)).length)"
```

It prints `43 1223`. The repeated word shrinks from 1,200 to 43. The random bytes **grow** a little, because gzip adds a few bytes of its own.

## A name made from the content {#fingerprint}

The letters in `index-CgMwfGAl.js` come from a hash, the same idea as Git's in lesson 1.3. A small one is enough to see it work:

```trace javascript A small fingerprint
function fingerprint(text) {
  let value = 7;
  for (let i = 0; i < text.length; i++) {
    value = (value * 31 + text.charCodeAt(i)) % 1000000;
  }
  return value.toString(36);
}

console.log("index-" + fingerprint("rows = 100") + ".js");
console.log("index-" + fingerprint("rows = 101") + ".js");
console.log("index-" + fingerprint("rows = 100") + ".js");
> Swap two characters of a text. Is the fingerprint the same? Why does it matter that value is multiplied before a character is added?
```

One character makes another name, and the same content always gives the same name. That solves an old problem. A browser wants to **keep** files, because the fastest request is one that's never sent. But for how long? If a name always means the same content, the answer is: for ever. A changed file isn't a new version under an old name. It's another file.

```predict
question: index.html is the only built file without letters in its name. Why?
choice: It never changes
choice: People and links need one fixed address to start from
answer: People and links need one fixed address to start from
explain: Someone has to know where to begin. So index.html keeps its name, a browser has to ask for it again, and it's small. It holds the names of the big files, which can be kept for ever.
```

## Break it: change the product {#edit-dist}

**Break it.** Open `dist/index.html`, change the title to `My sheet`, and save. The built page has your title now. Then build again:

```powershell
npm run build
```

Look at the title in `dist/index.html`. It says `Spreadsheet` again. Vite empties `dist` and writes everything new from the source, so whatever you changed there is gone without a word.

A file that a program makes has one right place for a change: the source it's made from. That's true for `dist`, for `node_modules`, and for every generated file that you'll meet.

## Try the built version

```powershell
npm run preview
```

```text
PS C:\Users\you\Documents\spreadsheet> npm run preview

> spreadsheet@0.1.0 preview
> vite preview

  ➜  Local:   http://localhost:4173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

`preview` serves the `dist` folder, the way a real website would. Open `http://localhost:4173` (a different port from the dev server, so both can run at once) and check that the grid works exactly as in development. Stop it with **Ctrl+C**.

## Keep dist out of Git

`dist` is made from your source, as `node_modules` is made from `package.json`. Anything that can be regenerated stays out of the repository. Add it to `.gitignore`:

```text file=.gitignore
.env
*.log
node_modules
dist
```

```check
git-ignored dist -- Add the line dist to .gitignore.
git-ignored node_modules
```

## Where an address leads on a website {#addresses}

You know from lesson 4.1 how a browser follows an address. On a website there's one more kind: an address that starts with `/` begins at the **top of the site**, wherever the page is. For a page at `https://you.github.io/spreadsheet/`:

| the page asks for | the browser fetches |
|---|---|
| `/assets/a.js` | `https://you.github.io/assets/a.js` |
| `./assets/a.js` | `https://you.github.io/spreadsheet/assets/a.js` |

```predict
question: The address in the browser is https://you.github.io/spreadsheet, without the last /. Where does ./assets/a.js lead?
choice: https://you.github.io/spreadsheet/assets/a.js
choice: https://you.github.io/assets/a.js
answer: https://you.github.io/assets/a.js
explain: The browser drops the last part, as if it were a file's name, and spreadsheet is the last part here. It can't know that it's a folder. That's why web servers send you on to the address with the / at the end when it is one.
verify: node -e "console.log(new URL('./assets/a.js', 'https://you.github.io/spreadsheet').href)"
```

## Your turn: a build that works in a subfolder {#base}

There's a problem with the build that you'd only find after publishing it. Look in `dist/index.html`: the script and stylesheet are loaded from `/assets/…`, starting with `/`, which means "from the top of the website". That's fine at `https://example.com/`. But GitHub Pages (the next lesson) publishes a project at `https://you.github.io/spreadsheet/`, **in a subfolder**, and there `/assets/…` points at `https://you.github.io/assets/…`, which doesn't exist. The page would be blank.

Vite reads its settings from a file called **`vite.config.js`** at the top of the project, if there is one: a module that does `export default { … }` with the settings in it. The setting you need is **`base`**: the address the built files are loaded from, which should be `"./"`, meaning "next to the page, wherever the page is".

Create `vite.config.js` with that setting, build again, and check that `dist/index.html` now loads `./assets/…`. Then commit: `git add vite.config.js` (it's new), then `git commit -am "…"`, whose `-a` also takes the `.gitignore` change from the step before.

```check
file vite.config.js -- Create vite.config.js at the top of the project, next to package.json.
run "npm run build" stdout="built in" label="the build still works"
contains dist/index.html "./assets/" label="the built page loads its files relative to itself" -- Set base to "./" in vite.config.js, then build again.
git-tracked vite.config.js -- Commit it: git add vite.config.js, then git commit -am "your message".
git-clean
```

```hints
nudge: The config file is a tiny module: one `export default` and an object with one setting.
concept: `export default` marks the one main thing a module offers; Vite imports it to read your settings. `base: "./"` makes every address in the built page relative, like the `href="style.css"` you wrote in sprint 2.
shape: `export default { base: "./" };` in `vite.config.js`, then `npm run build`.
answer: ~~~javascript
export default {
  base: "./",
};
~~~
```

## Merge the sprint and push

Everything is committed, so bring the branch into `main`:

```powershell
git switch main
git merge modules-and-vite
git push
git branch -d modules-and-vite
```

```check
git-branch main
git-no-branch modules-and-vite -- After merging, delete the branch.
git-tracked columns.js label="main has columns.js"
git-pushed
git-clean
```

## Sprint 4 is done

The code is split into modules, packages come from npm, Vite serves the page while you work and builds it for release. Your project now has the same shape as most JavaScript projects you'll ever open: a `package.json`, a lock file, a `node_modules` that isn't committed, and `dev` and `build` scripts.

First, though, one challenge: putting the spreadsheet on the internet, in lessons 4.5 and 4.6. Then the next sprint deals with the kind of bug you met in sprint 3, where the program runs happily and gives a wrong answer, by adding a tool that reads your code before it runs.
