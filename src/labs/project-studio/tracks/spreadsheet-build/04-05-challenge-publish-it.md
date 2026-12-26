---
title: 4.5 — Challenge: Publish It
runtime: none
teaches: github pages, reading documentation
uses: building, base paths, branches, git push, npm, supply chain
---

### The story so far

Sprint 4 gave the project its professional shape: modules (4.1), npm and a `package.json` (4.2), Vite's development server (4.3), and `npm run build`, which turns the source into a `dist` folder of bundled, minified files (4.4). Your Your turn in 4.4 set `base: "./"` in `vite.config.js`, so the build loads its files relative to the page, and works in a subfolder of a website. The sprint is merged into `main` and pushed.

So far the spreadsheet runs on your computer only. This challenge puts it on the internet, at an address anyone can open: **`https://<your-user-name>.github.io/spreadsheet/`**. It's how most developers publish a project's front end for free, and it's the kind of task a team hands you with a goal and a couple of pointers, expecting you to read the documentation for the rest.

## The brief

> **Goal:** the built spreadsheet, served by **GitHub Pages** from your repository.
>
> **How GitHub Pages works:** it serves the files of one branch of a repository as a website. By convention that branch is called **`gh-pages`**, and it holds only the built files (what's in `dist`), never the source.
>
> **The tool:** the npm package **`gh-pages`**, version **6.3.0**, publishes a folder to that branch with one command. You don't need to install it: `npx gh-pages@6.3.0 …` downloads that exact version and runs its command (press **y** if it asks to). Its documentation is on its page at npmjs.com, under *Command Line Utility*: read it to find the option that names the folder to publish.
>
> **Requirements:**
>
> 1. GitHub has a `gh-pages` branch containing the build, whose page loads its files relative to itself (lesson 4.4's `base`).
> 2. **Only** the built files are published: no source code, no `node_modules`.
> 3. **No secrets are published.** `.env` must never appear on the website: anything in a public repository's branches can be read by anyone.
> 4. `main` is unchanged: `dist` is still ignored there, and never committed.
> 5. GitHub Pages is switched on for the branch, and the page works at its address.

## What the website will hold {#what-becomes-public}

You work on one branch, and the website shows another:

```trace javascript Two branches, one website
const branches = { main: ["grid.js", "style.css"], "gh-pages": [] };

function website() {
  return branches["gh-pages"].join(", ") || "(empty)";
}

branches.main.push("columns.js");
console.log("after a commit on main: " + website());

const built = ["index.html", "assets/index-A1.js"];
branches["gh-pages"] = built;
console.log("after publishing: " + website());

branches.main.push("sheet.js");
console.log("after another commit: " + website());
> Which line would you have to repeat to bring sheet.js to the website, and what has to happen before it?
```

```predict
question: You push a new feature to main. When does a visitor see it?
choice: At once: the website follows the repository
choice: After you build and publish again
answer: After you build and publish again
explain: The website follows gh-pages, and only publishing changes that branch.
```

A tool publishes whatever folder you name. So choosing the folder is the whole decision:

```trace javascript What each folder would make public
const project = [
  "index.html",
  "grid.js",
  "node_modules/vite/bin/vite.js",
  "dist/index.html",
  "dist/assets/index-A1.js",
];

function published(folder) {
  return project.filter((file) => file.startsWith(folder));
}

console.log(published("").length, published("dist/").length);
for (const file of published("dist/")) {
  console.log(file);
}
> What would a visitor get from published("node_modules/")?
```

## Find the fault: a secret in the page {#secret}

**Find the fault.** A colleague's page needs a password for a price service. They kept it in `.env`, which is never committed. Then they read it during the build, so that `grid.js` could use it. "It's safe," they say. "The code is minified, and nobody can find it in there."

```predict
question: What's wrong?
choice: Nothing: .env isn't published
choice: The password is in the built file, and every visitor receives that file
answer: The password is in the built file, and every visitor receives that file
explain: Shorter names hide nothing, and text in quotes isn't changed at all. Whatever the page can use, a visitor can read: the browser has to have it. A secret belongs on a server that you control, never in a page.
```

```predict
question: The password was public for five minutes, and then the file was replaced. What now?
choice: Nothing: it's gone
choice: Get a new password, and have the old one switched off
answer: Get a new password, and have the old one switched off
explain: Programs search public repositories for secrets all day long, and the old commit may still be readable. You can't take back what others may have copied. You can only make it worthless.
```

You need no secret for the spreadsheet. One more question before you begin:

```predict
question: The page works at http://localhost:4173, but on GitHub Pages it's blank. What is different there?
choice: GitHub runs another version of JavaScript
choice: The page is in a folder of the site, not at the top
answer: The page is in a folder of the site, not at the top
explain: The browser and the files are the same. Only the address changed: /spreadsheet/ instead of /. That's what your base setting from lesson 4.4 is for. When something works in one place and not in another, list what's different first.
```

## Your turn: publish it

When the build is published, switch Pages on: on your repository's page on GitHub, open **Settings → Pages**, choose **Deploy from a branch**, pick **`gh-pages`** and **/ (root)**, and save. After a minute, the address appears at the top of that page. Open it: your spreadsheet, on the internet.

```check
run "git ls-remote --heads origin gh-pages" stdout="gh-pages" label="1. GitHub has a gh-pages branch" -- Build, then publish dist with the gh-pages command.
run "git fetch -q origin gh-pages; git show FETCH_HEAD:index.html" stdout="./assets/" label="1. the published page is the build, loading its files relative to itself"
run "git fetch -q origin gh-pages; git ls-tree -r --name-only FETCH_HEAD" without="grid.js" label="2. no source code was published" -- Publish the dist folder, not the project folder.
run "git fetch -q origin gh-pages; git ls-tree -r --name-only FETCH_HEAD" without="node_modules" label="2. no node_modules were published"
run "git fetch -q origin gh-pages; git ls-tree -r --name-only FETCH_HEAD" without=".env" label="3. no secrets were published"
git-ignored dist label="4. dist is still ignored on main"
git-untracked dist/index.html label="4. the build was never committed to main" -- The build belongs on gh-pages only. Remove it from main: git rm -r --cached dist, then commit.
git-clean
```

The checks look at the `gh-pages` branch on GitHub. They can't see whether Pages is switched on, or open your page on the internet: requirement 5 is yours to confirm, in a browser.

```hints
nudge: Two commands: one makes the files to publish, the other publishes a folder of them to a branch.
concept: `npm run build` puts the site in `dist`. The `gh-pages` command takes the folder to publish as an option, and pushes its contents to the `gh-pages` branch of your repository's `origin`. Publishing `dist` is what keeps the source, `node_modules` and `.env` out.
shape: `npm run build`, then `npx gh-pages@6.3.0` with the option that names a directory, followed by `dist`.
```
