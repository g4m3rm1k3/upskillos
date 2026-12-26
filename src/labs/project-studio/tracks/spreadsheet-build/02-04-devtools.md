---
title: 2.4 — The Browser's Developer Tools
runtime: none
experiments: Change a style live
teaches: devtools
uses: css, selectors
---

### The story so far

The spreadsheet's page has a table (2.2): column letters in a `<thead>`, numbered rows in a `<tbody>`, and a few cells of data. Lesson 2.3 styled it with `style.css`: collapsed borders in a quiet grid colour, shaded header cells, sticky column letters, and the three colours as tokens on `:root`. The styling section showed DevTools' Styles pane in passing; this lesson tours it properly.

### What this lesson builds

One rule in `style.css`, and the habit of finding it in the browser first:

| | before | after |
|---|---|---|
| column letters (`thead th`) | centred | centred |
| row numbers (`tbody th`) | centred | right-aligned, like numbers in every spreadsheet |

On the way: the Elements tab (the page's tree, live), the Styles pane (every rule that applies, and which one won), and changing styles in the browser to try them before typing them into the file.

Every browser has a set of tools built in for people who build web pages: the **developer tools**, usually called **DevTools**. They show the page as the browser understands it, let you change styles and see the result instantly, and show the errors a page produces. You'll have them open for the rest of the series.

## Open DevTools

In your browser, with the spreadsheet page showing, press **F12**. (Or right-click a cell and choose **Inspect**. On macOS: **Cmd+Option+I**.)

A panel opens, usually docked to the side or bottom of the page. The tabs along its top include **Elements** and **Console**. (Names here are Chrome's and Edge's; Firefox calls the first one *Inspector*.)

## Elements: the page as the browser sees it

The **Elements** tab shows your HTML as a tree you can fold and unfold, the same nesting you typed. Hover over a line and its element lights up on the page. Click **Coffee**'s `<td>`.

One thing is easy to miss: this isn't your file. It's the tree the browser made of it (lesson 2.1), as it is at this moment.

```predict
question: Your file has a mistake: one </td> is missing. What does the Elements tab show?
choice: The same mistake, as in the file
choice: A complete tree, with that </td> in place
choice: Nothing, until the mistake is fixed
answer: A complete tree, with that </td> in place
explain: The browser closed the cell by itself when the next one began, and the tab shows the result. To see what's really in the file, use Ctrl+U, "view page source". When the two differ, the browser repaired something, or a program changed it.
```

On the right (or below), the **Styles** pane lists every CSS rule that applies to that cell, with the file and line each came from: your `th, td` rule from `style.css`, and above it any rules from the browser's own default styles. A rule that lost to a later one is shown crossed out. When a style doesn't do what you expect, this is where you find out why.

Try to read it before you look. These are the rules that could apply to a column letter:

```figure
name: web/Cascade
caption: The background of a header cell and of a data cell. Which rules match, and who wins? Then try tr th as your own.
props: {"property": "background", "rules": [{"selector": "th", "value": "#f3f4f6"}, {"selector": "td", "value": "white"}, {"selector": "thead th", "value": "#e5e7eb"}], "elements": [{"label": "A", "path": [{"name": "table"}, {"name": "thead"}, {"name": "tr"}, {"name": "th"}]}, {"label": "1", "path": [{"name": "table"}, {"name": "tbody"}, {"name": "tr"}, {"name": "th"}]}, {"label": "Coffee", "path": [{"name": "table"}, {"name": "tbody"}, {"name": "tr"}, {"name": "td"}]}]}
```

```predict
question: In the Styles pane, a declaration of yours is crossed out, and there's no warning sign next to it. What does that mean?
choice: It's misspelled
choice: Another rule for the same property won
choice: The browser doesn't know the property
answer: Another rule for the same property won
explain: The rule matched, and the declaration is correct. It lost, by specificity or by order, and the winner is listed above it. A misspelled one has a warning sign too.
```

Scroll the Styles pane to the bottom: a diagram of nested boxes shows the cell's **content**, **padding**, **border** and **margin** sizes (the box model from Styling 3).

## Change a style live

In the Styles pane, click the value `#d0d7de` in the `th, td` rule and type `red`. Every grid line turns red. Click `13px` and press the **↑** key a few times: the text grows as you press.

Before you refresh, predict:

```predict
question: You've changed the grid lines to red in DevTools. What happens when you refresh the page?
choice: They stay red
choice: They go back to grey
choice: DevTools asks whether to save the change
answer: They go back to grey
explain: DevTools changed the page in the browser's memory, never your files. A refresh reads `style.css` from disk again, and it still says `#d0d7de`.
```

Now refresh the page. Everything is back as it was. Three copies of the same colour explain why:

```trace python Three copies of a style
file = {"grid-line": "#d0d7de"}

def load():
    return dict(file)

page = load()
page["grid-line"] = "red"
print("in the page:", page["grid-line"], "| on disk:", file["grid-line"])
page = load()
print("after a refresh:", page["grid-line"])
file["grid-line"] = "#aaaaaa"
print("file saved, no refresh yet:", page["grid-line"])
> Which line of the program is F5?
```

The file, and the copy in the page. DevTools changes the second, your editor changes the first, and a refresh copies the first over the second. You had the same picture with Git: folder, box, history. Whenever something "doesn't change", ask **which copy am I looking at, and which one did I edit?**

DevTools changes the page **in the browser's memory**, not your files. It's a place to experiment: try values until it looks right, then copy the value you settled on into `style.css`. Forgetting to copy it back, and losing your perfect value on the next refresh, happens to everyone once.

## Break it: find the fault from the outside {#break-it}

**Find the fault.** A learner sent this stylesheet with the words "the letters should be blue, and nothing happens":

```css
thead th {
  position: sticky;
  top: 0;
}

thead.th {
  color: blue;
}

th {
  color: #57606a;
}
```

You can't see their screen. Work through the three questions from Styling 2 in your head: is the rule there, is it crossed out with a warning, is it crossed out without one?

```predict
question: What would the Styles pane show for a column letter?
choice: The blue rule, crossed out: th comes later
choice: The blue rule, with a warning sign
choice: The blue rule isn't there at all
answer: The blue rule isn't there at all
explain: thead.th means a thead element that has the class th, and there's no such element. A dot where a space should be. The rule is correct CSS, so there's no warning. It just never matches.
```

Now try it for real: click a column letter in the Elements tab, press **Ctrl+F** there and type `thead.th`. It says 0 matches. Type `thead th`, and it finds five. That search box takes selectors, and it's the fastest way to test one.

One more tool while you're here. Click the **Computed** tab next to Styles. Styles shows the rules, with their winners and losers. Computed shows only the final value for each property, in pixels. Ask Styles **why**, and ask Computed **what**.

## Your turn: right-align the row numbers

Numbers in a spreadsheet are right-aligned, and the row numbers should be too. The browser centres `th` text by default.

Write a rule in `style.css` that right-aligns the row numbers (the `th` cells in the body), **without** changing the column letters (which stay centred).

Everything you need is from the styling section: a selector for "`th` inside `tbody`", and the property **`text-align`** (the footer used `center`; the values include `left`, `center` and `right`).

Try values in DevTools first, then put the rule in `style.css` and refresh.

```check
page index.html "getComputedStyle(document.querySelector('tbody th')).textAlign" right label="row numbers are right-aligned" -- Add a rule for th elements inside tbody, with text-align: right;
page index.html "getComputedStyle(document.querySelector('thead th:nth-child(2)')).textAlign" center label="column letters are still centred" -- Your rule should only select the th cells inside tbody.
page index.html "getComputedStyle(document.querySelector('td')).textAlign" start label="data cells are unchanged" -- Don't change the alignment of the td cells.
```

```hints
nudge: Find the row numbers in the Elements tab. What are they, and what are they inside?
concept: A space in a selector means "inside" (Styling 2): `thead th` selects the column letters, so `tbody th` selects the row numbers. Data cells are `td`s, so a rule for `tbody th` can't touch them.
shape: One new rule, at the end of `style.css`, with one declaration.
answer: ~~~css
tbody th {
  text-align: right;
}
~~~
```

## Merge the sprint and push

The page looks like a spreadsheet. Commit your Your turn, bring the branch into `main` (lesson 1.7), and back it up on GitHub (lesson 1.8):

```powershell
git commit -am "Right-align row numbers"
git switch main
git merge grid-page
git push
git branch -d grid-page
```

Plain `git push` works because `main` has known its partner, `origin/main`, since lesson 1.8.

```check
git-branch main -- git switch main
contains style.css "text-align" label="main has the challenge" -- Merge the branch: git merge grid-page (while on main).
git-no-branch grid-page -- After merging, delete the branch: git branch -d grid-page
git-pushed -- git push
git-clean
```

The spreadsheet's part of sprint 2 is done. The sprint ends with a challenge (2.5): a page built from a designer's brief, using everything in the styling section. After that, sprint 3: the grid stops being typed by hand, JavaScript builds it, and it starts responding when you click.
