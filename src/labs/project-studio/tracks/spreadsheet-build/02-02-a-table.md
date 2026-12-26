---
title: 2.2 — A Table: the First Grid
runtime: none
experiments: The table
justified: The table
teaches: tables
uses: html, semantic html
---

### The story so far

Lesson 2.1 gave the spreadsheet a page, `index.html`, with a heading and a paragraph, on the `grid-page` branch. Then the styling section (Styling 1–7) taught how to make any page look designed, on a portfolio in the playground: semantic HTML, the cascade, the box model, type and colour, flexbox, grid and responsive design.

### What this lesson builds

The spreadsheet's grid, typed by hand as an HTML table, so the next lessons have something to style:

| | A | B | C | D |
|---|---|---|---|---|
| **1** | Item | Price | Qty | Total |
| **2** | Coffee | 3.50 | 2 | |
| **3** | Bagel | 2.25 | 3 | |
| **4** | | | | |

The letters across the top and the numbers down the side are header cells; the rest is data. The empty Totals are for sprint 7, when `D2` will hold a formula.

Back to the spreadsheet, and the second half of this sprint: putting the styling section to work on a real interface. First the page needs something to style.

A spreadsheet is a grid: columns lettered A, B, C across the top, rows numbered down the side, and cells where they meet. HTML has an element made for grids: the **table**. It's also the right *semantic* choice (Styling 1): a spreadsheet's cells are tabular data, related across rows and down columns, and a screen reader can announce each cell with its row and column headers.

## The header row {#the-header-row}

A table is written row by row: first the row, then the cells in it. There's no element for a column. Replace the paragraph in `index.html` with a table that has only its header:

```html file=index.html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Spreadsheet</title>
  </head>
  <body>
    <h1>Spreadsheet</h1>
    <table>
      <thead>
        <tr>
          <th></th>
          <th>A</th>
          <th>B</th>
          <th>C</th>
          <th>D</th>
        </tr>
      </thead>
    </table>
  </body>
</html>
```

- **`<table>`** contains the whole grid.
- **`<tr>`** is a *table row*. A table is a list of rows; each row is a list of cells.
- **`<th>`** is a *table header* cell. Saying that something is a header lets the browser and screen readers treat it differently. Browsers show headers bold and centred.
- **`<thead>`** holds the header row. The first `<th>` is empty: it's the corner above the row numbers.

```check
page index.html "document.querySelectorAll('thead th').length" 5 label="the header row has a corner and four letters"
```

## The first two rows {#first-two-rows}

The rows with the data go in a second part, `<tbody>`. Each begins with its number, a `<th>`, and then come the ordinary cells, **`<td>`**, *table data*:

```html file=index.html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Spreadsheet</title>
  </head>
  <body>
    <h1>Spreadsheet</h1>
    <table>
      <thead>
        <tr>
          <th></th>
          <th>A</th>
          <th>B</th>
          <th>C</th>
          <th>D</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th>1</th>
          <td>Item</td>
          <td>Price</td>
          <td>Qty</td>
          <td>Total</td>
        </tr>
        <tr>
          <th>2</th>
          <td>Coffee</td>
          <td>3.50</td>
          <td>2</td>
          <td></td>
        </tr>
      </tbody>
    </table>
  </body>
</html>
```

Where does the browser know from that `3.50` belongs under `B`? You never wrote that down. It counts:

```trace python Which column is this cell in?
rows = [
    ["", "A", "B", "C", "D"],
    ["1", "Item", "Price", "Qty", "Total"],
    ["2", "Coffee", "3.50", "2", ""],
]

letters = rows[0]
for row in rows[1:]:
    for place in range(1, len(row)):
        if row[place]:
            print(letters[place] + row[0], "=", row[place])
> Delete the "" at the start of the first row. What are the addresses now?
> Leave out "3.50" in the last row. Which cells have moved?
```

A cell's column is its **position in the row**, nothing else. So an empty cell must still be there: leave one out, and everything after it slides to the left. That's also why the corner needs its empty `<th>`.

```check
page index.html "document.querySelectorAll('tbody tr').length" 2 label="two rows of data"
page index.html "[...document.querySelectorAll('tbody tr')].every((tr) => tr.children.length === 5)" true label="each row has a number and four cells"
```

## The table

Two more rows. Type them, and notice how often you repeat yourself. That feeling is what this lesson is about, and sprint 3 makes it go away.

```html file=index.html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Spreadsheet</title>
  </head>
  <body>
    <h1>Spreadsheet</h1>
    <table>
      <thead>
        <tr>
          <th></th>
          <th>A</th>
          <th>B</th>
          <th>C</th>
          <th>D</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th>1</th>
          <td>Item</td>
          <td>Price</td>
          <td>Qty</td>
          <td>Total</td>
        </tr>
        <tr>
          <th>2</th>
          <td>Coffee</td>
          <td>3.50</td>
          <td>2</td>
          <td></td>
        </tr>
        <tr>
          <th>3</th>
          <td>Bagel</td>
          <td>2.25</td>
          <td>3</td>
          <td></td>
        </tr>
        <tr>
          <th>4</th>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
      </tbody>
    </table>
  </body>
</html>
```

The column letters and the row numbers are headers, not data. `<thead>` and `<tbody>` keep the header row apart from the body rows, and the next lesson styles the two parts differently.

Before you refresh, count:

```predict
question: How many `<td>` cells (not counting the `<th>` headers) does the table have?
answer: 16
explain: Four body rows, each with four data cells (Item, Price, Qty, Total). The column letters and the row numbers are `<th>` elements, so they don't count.
verify: page index.html "document.querySelectorAll('td').length"
```

Refresh the browser (**F5**): a grid of text, without lines yet.

The empty **Total** cells are on purpose. In sprint 7, `D2` will hold a formula, `=B2*C2`, and show `7` by working it out.

```check
page index.html "[...document.querySelectorAll('thead th')].map(th => th.textContent.trim()).join('|')" "|A|B|C|D" label="the header row is: corner, A, B, C, D"
page index.html "[...document.querySelectorAll('tbody tr')].map(tr => tr.querySelector('th')?.textContent.trim()).join('|')" "1|2|3|4" label="the rows are numbered 1 to 4"
page index.html "document.querySelectorAll('tbody td').length" 16 label="there are 16 data cells (4 rows × 4 columns)"
page index.html "[...document.querySelectorAll('tbody tr')[1].querySelectorAll('td')].map(td => td.textContent.trim()).join('|')" "Coffee|3.50|2|" label="row 2 holds Coffee, 3.50, 2 and an empty Total"
```

## Count the cost

Your table has 4 columns and 4 rows: 16 cells, plus headers, and `index.html` grew to 51 lines. A real sheet starts with columns A to Z and 100 rows: 2,600 cells. Typed the same way, that's nearly 3,000 lines of almost identical HTML, and changing the number of rows would mean typing them all again.

How exactly does it grow? Look at one row in your file: `<tr>`, the number, four cells, `</tr>`. That's the number of columns + 3 lines. Then add what's there only once:

```trace python How long is the file?
def lines(rows, columns):
    one_row = 1 + 1 + columns + 1
    header = 1 + one_row + 1
    rest = 8 + 1 + 1 + 1 + 3
    return header + rest + rows * one_row

for rows, columns in [(4, 4), (5, 4), (100, 26), (200, 26)]:
    print(rows, "rows,", columns, "columns:", lines(rows, columns), "lines")
> Which part of the sum hardly matters for a big sheet?
> A program that draws the table needs ten lines. For which of these sizes is that worth it?
```

It's rows × (columns + 3), plus a little that stays the same. Twice the rows are twice the typing. A program has a fixed length, however many rows it draws.

```predict
question: How many lines does one row take in a sheet with columns A to Z?
answer: 29
explain: <tr>, the row number, 26 cells and </tr>: 1 + 1 + 26 + 1 = 29. A hundred of those are the "nearly 3,000 lines".
verify: 1 + 1 + 26 + 1
```

When you notice you're repeating yourself like that, it's a sign the work belongs to a program. In sprint 3, ten lines of JavaScript will build the 2,600 cells for you. For now, a small grid is enough to style.

## Break it: a cell goes missing {#break-it}

**Break it.** In row 3, delete the line `<td>2.25</td>` and refresh.

```predict
question: Row 3 has only three data cells now. What do you see?
choice: An empty cell under Price
choice: The 3 has moved under Price, and there's a hole at the end
choice: An error message
answer: The 3 has moved under Price, and there's a hole at the end
explain: The browser gives the cells their columns by counting. The second cell of the row is now "3", so it's under B. Bagels suddenly cost 3, with no quantity.
```

There's no message, and the page looks fine at first sight. That's the dangerous kind of mistake: the data is wrong, not missing. The same thing happens in every program that finds values by their position, such as one that reads a CSV file. The defence is to check the count: *every row has as many cells as the header*. That's what the check in the step before last does, in one line. Put the cell back.

```predict
question: Which question would find this mistake in a table with 10,000 rows?
choice: Is any cell empty?
choice: Does every row have the same number of cells?
choice: Is the sum of the prices right?
answer: Does every row have the same number of cells?
explain: Empty cells are allowed here, and you don't know the right sum. But the number of cells per row is fixed, whatever the data is. A fact that must always hold is the best thing to test.
```

## Commit

```powershell
git commit -am "Draw a 4 by 4 grid as a table"
```

`-a` works here because `index.html` is already tracked (lesson 1.7).

```check
git-clean -- Commit the table: git commit -am "your message"
run "git log -1 --format=%s" stdout="grid" label="the last commit's message mentions the grid"
```

## Your turn: Tea, and a spare row

Row 4 is empty. Put a third item in it: **Tea**, price **2.75**, quantity **1**, with an empty Total like the others. Then add a **row 5**, empty, so there's always a blank row at the bottom of the sheet, as in a real spreadsheet.

Refresh to check the grid, then commit.

```check
page index.html "[...document.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('th')?.textContent.trim()).join('|')" "1|2|3|4|5" label="the rows are numbered 1 to 5" -- Each row starts with a <th> holding its number.
page index.html "[...document.querySelectorAll('tbody tr')[3].querySelectorAll('td')].map((td) => td.textContent.trim()).join('|')" "Tea|2.75|1|" label="row 4 holds Tea, 2.75, 1 and an empty Total"
page index.html "[...document.querySelectorAll('tbody tr')[4].querySelectorAll('td')].map((td) => td.textContent.trim()).join('|')" "|||" label="row 5 has four empty cells"
page index.html "document.querySelectorAll('tbody td').length" 20 label="20 data cells in all"
git-clean -- Commit it: git commit -am "Add tea, and a spare row"
```

```hints
nudge: Rows 2 and 3 show what a full row looks like; row 4, as it is now, shows an empty one.
concept: Each `<tr>` is one row: a `<th>` with its number, then four `<td>`s. A new row goes after the last `</tr>`, still inside `<tbody>`.
shape: Fill row 4's first three `<td>`s, then copy the whole empty `<tr>…</tr>` below it and change its number.
answer: ~~~html
        <tr>
          <th>4</th>
          <td>Tea</td>
          <td>2.75</td>
          <td>1</td>
          <td></td>
        </tr>
        <tr>
          <th>5</th>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
~~~
```
