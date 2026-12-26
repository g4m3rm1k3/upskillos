---
title: Styling 2 — Which Rule Wins
runtime: none
teaches: css, selectors, cascade, specificity, inheritance
uses: classes, ids
---

### The story so far

Styling 1 wrote the HTML of a portfolio page, `playground/site/index.html`: a header with a nav, a `main` with three sections (intro, projects, about) and a contact section from your Your turn, and a footer. The elements say what each part *is*; nothing says how it looks yet. Some elements carry **classes** (`class="card"`) and **ids** (`id="projects"`), labels for picking them out.

### What this lesson builds

The portfolio's stylesheet, `playground/site/style.css`, with its first three rules, and a lab page where four rules fight over three paragraphs:

| element | after this lesson |
|---|---|
| all text | the system's own font, in a softened black, `#1f2933` |
| links in the page | blue, `#2563eb` |
| links in the nav | dark like the text, no underline, semi-bold |

And the four laws that decide, for any element, which rule's value it gets. Once you know them, CSS stops feeling random: you can say in advance which rule will win, and when a style "doesn't work", you can say why.

CSS (Cascading Style Sheets) is a list of rules, and on any real page several rules want to style the same element. The browser settles every disagreement the same way, with a few simple laws. Once you know them, CSS stops feeling random: you can say in advance which rule will win, and when a style "doesn't work", you can say why.

This lesson starts the portfolio's stylesheet, then runs an experiment on the laws themselves.

## A stylesheet for the portfolio

In `playground/site/index.html`, add this line inside `<head>`, just below the `<title>`:

```html
<link rel="stylesheet" href="style.css">
```

`<link>` connects another file to the page; `rel="stylesheet"` says what kind of file, and `href="style.css"` is a path relative to the page, so `style.css` sits next to `index.html` in `playground/site`.

This step opens that file. Type:

```css file=playground/site/style.css
body {
  font-family: system-ui, sans-serif;
  color: #1f2933;
}
```

A **rule** is a **selector** (which elements), then **declarations** between `{ }`: a property, `:`, a value, `;`.

- `font-family: system-ui, sans-serif` asks for the operating system's own interface font, and falls back to any sans-serif font where that isn't available. It's the simplest way to make a page look at home on every computer.
- `color: #1f2933` is the text colour: a very dark blue-grey, written in hexadecimal (two digits each for red, green and blue, from `00` to `ff`). Pure black (`#000000`) on white is harsher than it needs to be; nearly every well-designed site uses a softened black.

Refresh the page in the browser. The font changes everywhere, not only in `<body>` itself.

```check
contains playground/site/index.html "<link rel=\"stylesheet\" href=\"style.css\">" -- Add the <link> line inside <head>.
page playground/site/index.html "getComputedStyle(document.body).fontFamily.includes('system-ui')" true label="the page uses the system font" -- Is style.css in playground/site, next to index.html?
page playground/site/index.html "getComputedStyle(document.body).color" "rgb(31, 41, 51)" label="the body's text colour is #1f2933"
```

## Inherited, or not

You styled `<body>`, and the paragraphs inside it changed too. Some properties are **inherited**: an element that doesn't set them takes its parent's value, and its parent's parent's, all the way up. Text properties (font, colour, line spacing) inherit. Box properties (borders, padding, background) don't, or every element inside a bordered box would get a border too.

Here's the search for one value. It's the loop that finds a repository (lesson 1.2), going up from parent to parent:

```trace python Which colour does it get?
parent = {"nav a": "nav", "nav": "header", "p": "main", "header": "body", "main": "body"}
own = {"body": "#1f2933", "nav a": "link blue"}

def colour(element):
    while element not in own:
        element = parent[element]
    return own[element]

print("p      ", colour("p"))
print("nav    ", colour("nav"))
print("nav a  ", colour("nav a"))
> Give "main" a colour of its own. Which elements change?
```

An element's own value ends the search at once, however strongly the parent feels about it. (If nobody up to the root has a value, the property's default is used: for `color`, black.)

Predict, then check in the browser:

```predict
question: The rule sets `color` on `body` only. What colour is the text of the links in the nav?
choice: #1f2933, inherited from body like everything else
choice: Still the browser's link blue
answer: Still the browser's link blue
explain: Inheritance only fills in what an element doesn't set for itself. The browser's own stylesheet has a rule for `a` that sets its colour, and a rule aimed straight at an element always beats a value inherited from its parent. Paragraphs have no colour rule of their own, so they inherit.
verify: page playground/site/index.html "getComputedStyle(document.querySelector('nav a')).color === getComputedStyle(document.body).color ? '#1f2933, inherited from body like everything else' : 'Still the browser\\'s link blue'"
```

So links get a colour of their own. Add a rule for `a`:

```css file=playground/site/style.css
body {
  font-family: system-ui, sans-serif;
  color: #1f2933;
}

a {
  color: #2563eb;
}
```

```check
page playground/site/index.html "getComputedStyle(document.querySelector('#about p')).color" "rgb(31, 41, 51)" label="paragraphs inherit the body's colour"
page playground/site/index.html "getComputedStyle(document.querySelector('nav a')).color" "rgb(37, 99, 235)" label="links are #2563eb"
```

## An experiment: four rules, three paragraphs

Now the laws themselves, in a lab page with nothing else on it. It's supplied, because the point is to experiment with it, not to type it: click **Create provided playground/css/which-wins.html**, then read it.

```html file=playground/css/which-wins.html provided
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Which rule wins?</title>
    <style>
      p { color: green; }
      .note { color: orange; }
      #first { color: purple; }
      p { color: red; }
    </style>
  </head>
  <body>
    <p id="first" class="note">First</p>
    <p class="note">Second</p>
    <p>Third</p>
  </body>
</html>
```

A **`<style>`** element holds CSS inside the page itself. It's handy for a one-page experiment like this; real sites keep CSS in files, as the portfolio does.

Every paragraph matches at least two rules. Before you open the page, commit to an answer for each:

```predict
question: What colour is **First**? (It matches `p`, `.note`, `#first` and the second `p`.)
choice: Green
choice: Orange
choice: Purple
choice: Red
answer: Purple
explain: An `id` selector is more **specific** than a class, and a class more than an element name. Specificity decides first; the order rules are written in only matters between rules of equal specificity. So `#first` wins, though two rules come after it.
verify: page playground/css/which-wins.html "({ 'rgb(0, 128, 0)': 'Green', 'rgb(255, 165, 0)': 'Orange', 'rgb(128, 0, 128)': 'Purple', 'rgb(255, 0, 0)': 'Red' })[getComputedStyle(document.querySelector('#first')).color]"
```

```predict
question: What colour is **Second**? (It matches `p`, `.note` and the second `p`.)
choice: Green
choice: Orange
choice: Purple
choice: Red
answer: Orange
explain: `.note` is a class selector, more specific than `p`, so it beats both `p` rules, including the one written after it.
verify: page playground/css/which-wins.html "({ 'rgb(0, 128, 0)': 'Green', 'rgb(255, 165, 0)': 'Orange', 'rgb(128, 0, 128)': 'Purple', 'rgb(255, 0, 0)': 'Red' })[getComputedStyle(document.querySelectorAll('p')[1]).color]"
```

```predict
question: What colour is **Third**? (It matches only the two `p` rules.)
choice: Green
choice: Orange
choice: Purple
choice: Red
answer: Red
explain: The two `p` rules are equally specific, so order breaks the tie: the later rule wins. That's the "cascading" in Cascading Style Sheets.
verify: page playground/css/which-wins.html "({ 'rgb(0, 128, 0)': 'Green', 'rgb(255, 165, 0)': 'Orange', 'rgb(128, 0, 128)': 'Purple', 'rgb(255, 0, 0)': 'Red' })[getComputedStyle(document.querySelectorAll('p')[2]).color]"
```

Open the page (`start playground/css/which-wins.html`) and see how you did. Then open DevTools (**F12**), click each paragraph in the Elements tab, and look at the Styles pane: every rule that matched is listed, most specific first, and the losers are crossed out.

### The laws

1. **Specificity first.** Count a selector's ids, then its classes, then its element names, and compare those counts in that order, like comparing version numbers. `#first` is (1, 0, 0); `.note` is (0, 1, 0); `p` is (0, 0, 1); `nav a` is (0, 0, 2); `p.note` is (0, 1, 1). More ids always wins, however many classes the other selector has.
2. **Order breaks ties.** Between equally specific rules, the one that comes later wins.
3. **Your rules beat the browser's.** Its built-in stylesheet loses to yours whenever both set something.
4. **Inheritance comes last.** A value inherited from a parent loses to any rule that targets the element itself.

Here are the laws deciding **First**'s colour. Every rule that matches it is a candidate:

| rule | specificity (ids, classes, names) | written | result |
|---|---|---|---|
| `p { color: green }` | (0, 0, 1) | 1st | loses: less specific |
| `.note { color: orange }` | (0, 1, 0) | 2nd | loses: less specific |
| `#first { color: purple }` | **(1, 0, 0)** | 3rd | **wins**: the most ids |
| `p { color: red }` | (0, 0, 1) | 4th | loses: written last, but order only breaks ties |
| the body's colour, inherited | (none) | | loses: law 4 |

For **Third**, only the two `p` rules match. Both are (0, 0, 1), a tie, so law 2 decides: the later one, red.

```check
page playground/css/which-wins.html "getComputedStyle(document.querySelectorAll('p')[2]).color" "rgb(255, 0, 0)" label="the lab page is as typed: Third is red"
```

## Try the laws {#try-the-laws}

The same four rules, sorted the way the browser sorts them. Choose an element, then write a selector of your own and see where it lands:

```figure
name: web/Cascade
caption: The rules for one paragraph, the strongest first. Try p.note, body p, and .note.note for your own rule.
props: {"rules": [{"selector": "p", "value": "green"}, {"selector": ".note", "value": "orange"}, {"selector": "#first", "value": "purple"}, {"selector": "p", "value": "red"}], "elements": [{"label": "First", "path": [{"name": "body"}, {"name": "p", "id": "first", "classes": ["note"]}]}, {"label": "Second", "path": [{"name": "body"}, {"name": "p", "classes": ["note"]}]}, {"label": "Third", "path": [{"name": "body"}, {"name": "p"}]}]}
```

Why three separate counts, and not one sum? People do explain it as "an id is worth 100, a class 10, a name 1". Then eleven classes would beat an id, and they don't. Compare it with version numbers, or with words in a dictionary: the first column decides, and the next one is only looked at when the first is equal. Python compares tuples in just this way:

```trace python Column by column
rules = [
    ("p", (0, 0, 1)),
    (".a.b.c.d.e.f.g.h.i.j.k", (0, 11, 0)),
    ("#first", (1, 0, 0)),
    ("main p", (0, 0, 2)),
]

best = None
for place, (selector, weight) in enumerate(rules):
    key = (weight, place)
    if best is None or key > best[0]:
        best = (key, selector)
        print(selector, "takes the lead")
print("winner:", best[1])
> place is the second half of the key. When does it ever decide anything?
```

And why does an id count for more than a class, and a class for more than a name? Because of how many elements each one means. `p` is every paragraph, `.note` some of them, `#first` a single one. The more exactly you say which element you mean, the more you must have meant it. It's the same thought as in lesson 1.1, where the project's setting beats the computer's.

```predict
question: One rule is `main section p` and another is `.card`. Both match the same paragraph and set its colour. Which wins?
choice: main section p: it has three parts
choice: .card: one class beats any number of names
answer: .card: one class beats any number of names
explain: (0, 0, 3) against (0, 1, 0). The first column is equal, the second isn't, and the third is never looked at. Counting the parts of a selector tells you nothing.
```

Two escape hatches exist, and professionals avoid both: a `style="…"` attribute written on an element beats every rule, and `!important` after a value beats everything that isn't also `!important`. They win by skipping the laws, so the next person can't predict the page any more.

The habit that keeps CSS predictable: **style with classes**, and keep selectors short. Ids are for links (`#projects`), not for styling.

## The nav's links

The nav's links shouldn't look like links in a paragraph. Add a rule for them:

```css file=playground/site/style.css
body {
  font-family: system-ui, sans-serif;
  color: #1f2933;
}

a {
  color: #2563eb;
}

nav a {
  color: inherit;
  text-decoration: none;
  font-weight: 600;
}
```

`nav a` selects every `a` **inside** a `nav` (a space means "somewhere inside"). Its specificity is (0, 0, 2), more than `a`'s (0, 0, 1), so it wins wherever both match. `color: inherit` asks for the parent's colour on purpose, which brings back the body's dark text. `text-decoration: none` removes the underline; `font-weight: 600` makes it semi-bold.

```check
page playground/site/index.html "getComputedStyle(document.querySelector('nav a')).color" "rgb(31, 41, 51)" label="nav links take the body's colour"
page playground/site/index.html "getComputedStyle(document.querySelector('nav a')).textDecorationLine" none label="nav links aren't underlined"
page playground/site/index.html "getComputedStyle(document.querySelector('#contact a')).color" "rgb(37, 99, 235)" label="other links are still blue"
```

## Break it: one missing semicolon {#break-it}

**Break it.** In `style.css`, delete the semicolon after `color: inherit` in the `nav a` rule:

```css
nav a {
  color: inherit
  text-decoration: none;
  font-weight: 600;
}
```

```predict
question: What do the nav's links look like now?
choice: Nothing works: the browser rejects the stylesheet
choice: Only the colour is wrong
choice: Blue and underlined, but still semi-bold
answer: Blue and underlined, but still semi-bold
explain: A value goes on until the next semicolon, wherever the lines end. So the browser reads one declaration: color, with the value "inherit text-decoration: none". That isn't a colour, so it's thrown away, and two of your lines are gone. The next declaration is fine again.
```

Refresh, and then look at the rule in the **Styles** pane (F12). The broken declaration is crossed out, with a warning sign. That's the only place where the browser says anything.

CSS skips what it doesn't understand and carries on. That's on purpose, and it's useful: an old browser that has never heard of a new property ignores that one line and shows the rest. But it means a misspelled property fails without a word. So when a style "doesn't work", ask in this order:

1. Is the rule in the Styles pane at all? If not, the selector doesn't match, or the file isn't loaded.
2. Is the declaration crossed out with a warning? Then it's misspelled.
3. Is it crossed out without a warning? Then another rule won, and it's listed above.

Put the semicolon back.

## Commit

```powershell
git add playground
git commit -m "Style the portfolio's text and links; a lab for the cascade"
```

```check
git-tracked playground/site/style.css
git-tracked playground/css/which-wins.html
git-clean
```

## Your turn: make Second blue

In `which-wins.html`, make **Second** blue (`color: blue`), while First stays purple and Third stays red.

The rules of the game:

- don't change or delete any of the four existing rules;
- don't add an `id` or a `style="…"` attribute to the HTML;
- no `!important`.

Predict which selector will win **before** you refresh.

```check
page playground/css/which-wins.html "getComputedStyle(document.querySelectorAll('p')[1]).color" "rgb(0, 0, 255)" label="Second is blue"
page playground/css/which-wins.html "getComputedStyle(document.querySelector('#first')).color" "rgb(128, 0, 128)" label="First is still purple"
page playground/css/which-wins.html "getComputedStyle(document.querySelectorAll('p')[2]).color" "rgb(255, 0, 0)" label="Third is still red"
page playground/css/which-wins.html "document.querySelectorAll('[id]').length === 1 && document.querySelectorAll('[style]').length === 0 && ![...document.styleSheets[0].cssRules].some((r) => r.cssText.includes('!important'))" true label="no new id, no style attribute, no !important"
git-clean -- Commit it: git commit -am "Make Second blue"
```

```hints
nudge: Which rule does Second obey right now, and what would it take to beat it, by the laws above?
concept: Second obeys `.note`, specificity (0, 1, 0). A new rule wins if it's more specific, or if it's equally specific and comes later. But First is a `.note` too: whatever you write must not beat `#first`.
shape: One new rule at the end of the `<style>` element, with a selector at least as specific as `.note`.
answer: ~~~css
p.note { color: blue; }
~~~
`p.note` is (0, 1, 1): it beats `.note`, and loses to `#first`, so First stays purple. A second `.note { color: blue; }` after the first one works too, by the tie-breaking law.
```
