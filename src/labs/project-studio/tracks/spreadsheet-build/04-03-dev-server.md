---
title: 4.3 — The Development Server
runtime: none
experiments: Edits appear by themselves
teaches: web servers, localhost, ports, hot module replacement
uses: npm scripts, design tokens
---

### The story so far

The project is an npm project (4.2): `package.json` names it, lists Vite as a dev dependency, and gives it two scripts, `npm run dev` and `npm run build`. `node_modules` holds the installed packages and is ignored by Git. The page itself is still broken when opened as a file, because it loads modules (4.1).

### What this lesson builds

A running web server, and the page working again through it:

```text
 browser                                  Vite, in your terminal
 ───────                                  ──────────────────────
 http://localhost:5173/  ──asks for /──▶   sends index.html
                         ──asks for /style.css──▶   sends style.css
                         ──asks for /grid.js──▶     sends grid.js
                         ──asks for /columns.js──▶  sends columns.js
                         ◀── "style.css changed" ──  (when you save)
```

That last line is the bonus: Vite tells the browser when a file changes, so the page updates as you type.

Vite is installed. Start it, and the page that broke in lesson 4.1 works again. You'll also lose a chore you've had since sprint 2: switching to the browser and refreshing after every change.

## Start Vite

```powershell
npm run dev
```

```text
PS C:\Users\you\Documents\spreadsheet> npm run dev

> spreadsheet@0.1.0 dev
> vite


  VITE v8.3.2  ready in 838 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

The two `>` lines are npm saying which script it's running. Then Vite reports that its **server** is ready.

- **`http://localhost:5173/`** is where to find it. **`localhost`** means "this computer": the server isn't on the internet, only reachable from your own machine. **`5173`** is the **port**: one computer can run many servers, and each listens on its own numbered port, like extensions on one phone line.
- **Network: use --host to expose** confirms the server can't be reached from other computers unless you ask.

Unlike every command so far, `npm run dev` doesn't finish. A server waits for requests until it's stopped, like `ticker.js` in lesson 0.4. The terminal is busy while it runs.

```check
page index.html "document.querySelectorAll('tbody td').length" 2600 server=vite errors=none label="through Vite, the grid builds again"
page index.html "document.querySelector('#name-box').textContent" A1 server=vite label="and A1 is selected"
```

## Open it

Type `http://localhost:5173` into your browser's address bar. The full grid is back, selection and formula bar working. The address isn't `file:///` any more, so the module rule from lesson 4.1 is satisfied.

## What a server does {#what-a-server-does}

There's no magic in it. A server waits for a request, looks at the address in it, sends an answer, and waits again. For files, the work in the middle is this:

```trace javascript From an address to a file
const files = ["index.html", "style.css", "grid.js", "columns.js", "playground/site/index.html"];

function answer(address) {
  let name = address.slice(1);
  if (name === "" || name.endsWith("/")) {
    name = name + "index.html";
  }
  if (files.includes(name)) {
    return "200 " + name;
  }
  return "404 " + name;
}

console.log(answer("/"));
console.log(answer("/grid.js"));
console.log(answer("/playground/site/"));
console.log(answer("/grid.jss"));
> Why does "/playground/site" without its last / give a 404 here?
```

The number is the **status**: 200 means *here it is*, and 404 means *there's nothing at that address*. `index.html` is only a custom: it's the file that a server sends when the address names a folder. That's why your page has that name.

The address starts at the **project folder**, not at the top of your disk. The server never looks above it, so `http://localhost:5173/` can't be used to read your documents.

And the port? The number has 16 bits in every message that travels on a network. So how many ports are there?

```predict
question: The lowest port number is 0. What is the highest one that fits in 16 bits?
answer: 65535
explain: 16 bits give 2 to the power 16 = 65,536 different numbers. Counting starts at 0, so the last one is 65,535. Port 80 is the usual one for http and 443 for https, and an address leaves those out. 5173 is Vite's own choice: read 5 as V, 1 as I, 7 as T and 3 as E.
verify: node -e "console.log(2 ** 16 - 1)"
```

One port belongs to one program at a time. Otherwise a request for 5173 would have two programs to go to. Start Vite in two *different* projects, and the second says that 5173 is in use and takes 5174. Start it twice in the *same* project, and a new version of Vite refuses and gives you the address of the one that's running.

## Use a second terminal

The first terminal is busy running Vite, and you still need one for Git. Click **+** above the terminal: a second terminal opens, in the project folder, while Vite keeps running in the first. Switch between them with their tabs.

Professional developers work like this all day: one terminal for the dev server, one or more for everything else.

## Ask the server yourself {#by-hand}

A browser isn't the only program that can send a request. In the second terminal, ask for a file. `curl.exe` prints the answer, and `-i` includes the part that a browser hides:

```powershell
curl.exe -i http://localhost:5173/columns.js
```

```text
HTTP/1.1 200 OK
Content-Type: text/javascript
Cache-Control: no-cache
Content-Length: 1314

export function columnName(index) {
  …
```

(Some lines are left out here, and the size differs.) First the status, then a few **headers**, then an empty line, and then the file. The empty line is how the browser knows where the headers end.

`Content-Type` says what the file **is**. A browser goes by this line and not by the ending `.js`: an address doesn't have to end in anything. If a module arrives with another type, the browser won't run it. Now ask for a file that doesn't exist:

```predict
question: You run curl.exe -i http://localhost:5173/nothing.js. There's no such file. What does Vite send?
choice: 404, and nothing else
choice: 200, and the text of index.html
answer: 200, and the text of index.html
explain: Try it. Many apps have one page that draws every screen, so Vite sends index.html for any address it doesn't know. It's handy for them, and a trap for you: "200 OK" doesn't prove that the file exists. Look at Content-Type, which says text/html.
```

Look at the first lines of that `index.html` too. There's a `<script>` in it that you never wrote: `/@vite/client`. The next step needs it.

## Edits appear by themselves

Arrange the browser where you can see it, then change something in `style.css`: make the `--header-bg` token `#e8f0fe`, a pale blue, instead of `#f3f4f6`.

The browser changes **as you type**, without a refresh. Vite watches your files; when one changes, it tells the browser, which swaps in the new CSS on the spot. This is called **hot module replacement** (HMR). For a change to `grid.js`, Vite reloads the page for you instead.

Vite's terminal reports each one, with the time:

```text
5:20:24 AM [vite] (client) hmr update /style.css?direct
5:20:27 AM [vite] (client) page reload grid.js
```

Change the colour back (or keep it, if you prefer it), and notice that the sprint 2 chore of edit, switch, refresh is gone for good.

## How the page finds out {#push}

A web server only answers. It can't send the page something it didn't ask for. So how does the page hear that you saved a file?

It could ask again and again. Work out what that costs:

```predict
question: A page asks the server twice a second whether something changed. How many requests is that in an hour?
answer: 7200
explain: 2 a second × 60 seconds × 60 minutes = 7,200, and nearly every answer is "no". It's still slow too: a change waits half a second at worst.
verify: node -e "console.log(2 * 60 * 60)"
```

The script that Vite added, `/@vite/client`, does something better. It opens **one connection that stays open** (a *WebSocket*). Either side can send a message on it at any moment. So the server says nothing until you save, and then it says so at once.

Why is a style changed on the spot, while a change to `grid.js` reloads the page? Rules in a stylesheet have no past. Take the old rules away, put the new ones in, and the page looks as if it had always been so. A program does have a past: `grid.js` has built 2,600 cells and remembers which one is selected. What would happen if the new version simply ran as well?

```trace javascript Run the new version on top
let page = [];
let selected = "";

function runGrid(version) {
  page.push("table from " + version);
  selected = "A1";
}

runGrid("old grid.js");
selected = "C3";
runGrid("new grid.js");
console.log(page.join(" + "), selected);

page = [];
runGrid("new grid.js");
console.log(page.join(" + "), selected);
> What would you have to keep, and what to throw away, for C3 to stay selected?
```

Two tables. Starting over with an empty page is the only answer that's always safe.

```predict
question: You type 5 into A1, and then save a change to grid.js. What is in A1?
choice: 5
choice: Nothing
answer: Nothing
explain: The page is loaded again, and the 5 was only in the page. Nothing has stored it yet. Do the same with a change to style.css, and the 5 stays.
```

## Break it: an import that leads nowhere {#break-import}

**Break it.** With the server running, change the first line of `grid.js` to import from `"./colums.js"`, without the n, and save.

This time you don't need the Console. Vite covers the page with a message, and prints the same in its terminal:

```text
Internal server error: Failed to resolve import "./colums.js" from "grid.js". Does the file exist?
  File: C:/Users/you/Documents/spreadsheet/grid.js:1:28
```

It names the file, the line (1) and the character (28). Count to the 28th character of line 1: it's the quote where the wrong address begins. Vite reads your imports before it sends a file, which is why it can tell.

Put the `n` back and save. The message goes away, and the grid returns.

## Stop the server

```predict
question: You stop the server and refresh the page in the browser. What do you see?
choice: The page, as before: the browser keeps a copy
choice: An error page: nothing is answering at that address
answer: An error page: nothing is answering at that address
explain: `localhost:5173` is a program, not a place. Once Vite stops, no program is listening on port 5173, so the browser's request has nowhere to go and it shows an error saying the site can't be reached.
```

Click the first terminal's tab and press **Ctrl+C** (lesson 0.4). The prompt returns, and the browser page can't reach the server any more: refresh it and the browser shows an error page saying the site can't be reached. Start it again with `npm run dev` whenever you work on the project.

## Commit

In your second terminal:

```powershell
git commit -am "Serve the page with Vite"
```

If you didn't change any file in this lesson, Git says *nothing to commit*. That's fine: everything is already committed.

```check
git-clean
```

## Your turn: your portfolio, served

Vite serves **every** file in the project folder, not only `index.html`. Start `npm run dev`, then open your portfolio from the styling section through it: work out its address from where its file is in the project.

With the browser and the editor side by side, change something about the portfolio's look in `playground/site/style.css` (a token's value is enough: a spacing size, the accent colour) and watch it change without a refresh. Keep the change you like, and commit it.

```check
page playground/site/index.html "getComputedStyle(document.body).fontFamily.includes('system-ui')" true server=vite errors=none label="Vite serves the portfolio, styled"
run "git log -1 --name-only --format=" stdout="playground/site/style.css" label="the last commit changed the portfolio's stylesheet" -- Commit your change to playground/site/style.css.
git-clean
```

```hints
nudge: The address of `index.html` at the top of the project is `/`. What's the address of a file two folders down?
concept: A dev server maps addresses onto folders: `http://localhost:5173/playground/site/` serves `playground/site/index.html` (a folder's address serves its `index.html`), and that page's `style.css` link is found next to it.
shape: `npm run dev`; open `http://localhost:5173/playground/site/`; edit a token in `playground/site/style.css`; `git commit -am "…"`.
```
