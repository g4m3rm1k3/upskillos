---
title: "SOLID, and When Classes Are Wrong"
runtime: none
---

Falling-block games have seven pieces. Blockfall has two, the T and the I, and they take turns for ever. Time to add the other five.

Ask around how to do it, and the answer you'll hear most is "a class for each piece". It sounds like good design. It comes with a diagram. An AI agent will hand you eight files in half a minute, and they'll work.

To judge an answer like that you need questions, and there's a well-known set of five, called **SOLID**. You'll use them on the seven classes, and find that the classes can pass and still be the wrong tool. Then you'll add the five pieces as five lines of data, with one test that checks all seven.

**By the end you can:**

- Ask the five SOLID questions about a design, and say what each one protects you from (U).
- Tell a difference in *behaviour*, which may need classes, from a difference in *values*, which needs a table (A).
- Put data in one table that the code, the tests and the save format all follow (A).
- Turn fields that must agree into one unchangeable value (A).

**You need:** 03-03-01 (inheritance, interfaces, class diagrams), 03-02-01 (`play.js`, the tests page) and 02-08-01 (values and entities). Commands run inside `blockfall`.

## Why seven? {#why-seven}

First, what are we adding? A piece is four squares joined edge to edge. How many different ones are there? You can find them all, and be sure that none is missing, by asking for the longest straight line in the piece:

| Longest line | The pieces | How many |
|---|---|---|
| Four squares | The line itself: **I** | 1 |
| Three squares | The fourth sits beside the line. In the middle: **T**. At one end or the other: **J**, **L** | 3 |
| Two squares | A block: **O**. A step to the right or to the left: **S**, **Z** | 3 |

One and three and three make seven. The letters are what each looks like, more or less.

```predict
question: S and Z are each other's mirror image, and so are J and L. Why do they count as different pieces?
choice: They have different numbers of squares
choice: A player can turn a piece, but can't flip it over
choice: Tradition
answer: A player can turn a piece, but can't flip it over
explain: However often you turn an S, it never becomes a Z. If a piece could be picked up and laid down on its other side, there would be five. So the number depends on what the game allows, which is a rule, and here it's rotated in rules.js.
```

## Add one by hand {#add-one-by-hand}

Blockfall already keeps its shapes in a table, `SHAPES` in `rules.js`. Add the O to it by hand, one line after the I:

```js
  O: [[0, 4], [0, 5], [1, 4], [1, 5]],
```

Now it's in the game. Or is it?

```predict
question: You play ten pieces. How many of them are an O?
answer: 0
explain: Look at nextShape, a few lines further down: return shape === "T" ? "I" : "T". It knows of two shapes, by name. The table grew and this line didn't. Nothing failed, and nothing warned you.
verify: node -e "const s=require('fs').readFileSync('blockfall/rules.js','utf8');console.log(new Function(s+';let x=Object.keys(SHAPES)[0],n=0;for(let i=0;i<10;i++){n+=x===Object.keys(SHAPES)[2]?1:0;x=nextShape(x)}return n')())"
```

Keep that in mind: **the list of shapes is written down twice**, once as a table and once inside an `if`. We'll come back for it.

You can still see the O without waiting for its turn. Open `index.html`, open the browser's console (F12), and ask for one:

```
newPiece("O")
```

Four squares, in rows 0 and 1. The table works.

```check
page blockfall/tests.html "newPiece('O').map((c) => c.row * 10 + c.col).sort((a, b) => a - b)" [4,5,14,15] errors=none -- SHAPES should have an O that covers columns 4 and 5 of rows 0 and 1.
```

## An O that walks {#an-o-that-walks}

There's something else wrong with the O. Turn a square block and it should look the same. Our rule, `rotated`, turns every piece about its *second* square. Work out what that does to an O, with the rule from 01-09-04: a square that is some rows below the middle ends up that many columns left of it, and a square some columns right of the middle ends up that many rows below it.

The O here is in rows 5 and 6, columns 4 and 5. Its second square is (5,5):

| Square | From the middle (5,5) | After a quarter turn |
|---|---|---|
| (5,4) | 1 column left | 1 row above: (4,5) |
| (5,5) | the middle | (5,5) |
| (6,4) | 1 row below, 1 column left | 1 column left, 1 row above: (4,4) |
| (6,5) | 1 row below | 1 column left: (5,4) |

It was in rows 5 and 6. Now it's in rows 4 and 5. It's still a square block, and it has gone *up* a row.

```predict
question: The player presses x four times. What does the O do?
choice: It climbs four rows
choice: It goes round in a small circle, back to where it started
choice: It stays where it is
answer: It goes round in a small circle, back to where it started
explain: Four quarter turns bring any piece back; you have a test for that. On the way the O is up, then up and right, then right. A player could climb over a filled square with it by pressing x. So the O really must be treated differently from the T.
```

"Treated differently" are the words that make people reach for a class.

## A class for each piece {#a-class-for-each}

Here's the proposal, as an agent might draw it. It has seven classes below `Piece`, and three are enough to see the idea:

```figure
name: uml/ClassDiagram
caption: The proposal: each piece is a class. Four more would stand beside these.
props: {"classes":[{"name":"Piece","stereotype":"abstract","fields":["-cells"],"operations":["+moved(…): Piece","+turned(): Piece","+next(): Piece"],"col":1,"row":0},{"name":"TPiece","operations":["+next(): Piece"],"col":0,"row":1},{"name":"IPiece","operations":["+next(): Piece"],"col":1,"row":1},{"name":"OPiece","operations":["+turned(): Piece","+next(): Piece"],"col":2,"row":1}],"lines":[{"from":"TPiece","to":"Piece","kind":"inherits","say":"A TPiece is a Piece, with its own four squares. The rest comes from Piece."},{"from":"IPiece","to":"Piece","kind":"inherits","say":"An IPiece is a Piece, with its own four squares. The rest comes from Piece."},{"from":"OPiece","to":"Piece","kind":"inherits","say":"An OPiece is a Piece, and overrides turned, because an O must not walk."}]}
```

*Abstract* means that nobody makes a plain `Piece`: it's there to be inherited from.

This isn't a silly design. The O has its own `turned`. The caller says `piece.turned()` and needn't ask which piece it is, which is the polymorphism of the last lesson. Nor does the doubling threaten here, since no piece is a T and an O at once.

So "it uses inheritance" is no reason to say no. We need better questions.

## Five questions {#five-questions}

Robert C. Martin collected five principles for classes that can live through years of changes, and someone noticed that their first letters could spell a word. Each is a question, and you've already answered three of them in your own code:

| | The question | What a bad answer costs | Where you met it |
|---|---|---|---|
| **S** Single responsibility | Is there only one reason to change it? | Changes for one purpose break another | `Game` moved out of `game.js` (03-02-01) |
| **O** Open/closed | Can you add a case without editing code that works? | Every addition puts the old cases at risk | below |
| **L** Liskov substitution | Can every kind stand in wherever the general one is used? | Callers must ask "which one are you?" | below |
| **I** Interface segregation | Does a user depend only on the methods it calls? | You must write, or be broken by, things you never use | `IHandler` has one method (03-01-02) |
| **D** Dependency inversion | Do the rules name an interface, and the details fit it? | A new database means new rules | Board's `IIssues`, kept beside the rules (03-02-03) |

Learn the questions, not the names. The names are for talking to people who know them.

```predict
question: An interface IPiece has nine methods, one of them saveToDisk. The function that draws a piece takes an IPiece. Which question does that fail?
choice: O: you can't add a case
choice: I: the drawing depends on methods it never calls
choice: L: one kind can't stand in for another
answer: I: the drawing depends on methods it never calls
explain: To test the drawing with a stand-in piece, you'd have to write saveToDisk for it. And when saveToDisk changes, the drawing is in the list of things to look at. Our draw takes the squares and nothing else. The smallest thing that will do is the best thing to ask for.
```

## Can every kind stand in? {#can-every-kind-stand-in}

The **L** is for Barbara Liskov. Declaring `OPiece` as a kind of `Piece` is a promise to every caller: *whatever you do with a Piece, you may do with me*. The compiler checks that the methods are there. It can't check that they keep the promise.

An O doesn't turn. How would you write that? Here's one way:

```trace python A piece that can't stand in for a piece
class Piece:
    def __init__(self, cells):
        self.cells = cells
    def turned(self):
        row, col = self.cells[1]
        return Piece([(row + c - col, col - (r - row)) for r, c in self.cells])

class OPiece(Piece):
    def turned(self):
        raise NotImplementedError("an O doesn't turn")

def press_x(piece):
    return piece.turned().cells        # written for any Piece

for piece in (Piece([(5, 3), (5, 4), (5, 5), (6, 4)]), OPiece([(5, 4), (5, 5), (6, 4), (6, 5)])):
    try:
        print(press_x(piece))
    except NotImplementedError as problem:
        print("the game stops:", problem)
> Make OPiece.turned return self. What does press_x print now, and did press_x change?
```

"An O doesn't turn" is true, and the game stops. `press_x` was correct for every piece until this one came along.

```predict
question: How would you repair it?
choice: In press_x, ask first whether the piece is an OPiece
choice: In OPiece, return the piece itself, since an O that is turned looks the same
answer: In OPiece, return the piece itself, since an O that is turned looks the same
explain: With the question in press_x, every other caller needs it too, and the polymorphism is gone. The promise of turned is "gives you the piece after a turn", and for an O that's the same piece. An override may do its job in another way. It may not refuse the job.
```

The signs to look for in a proposal: an override that throws "not supported", one that does nothing where callers count on something, and code that asks an object for its class.

## Can you add one without opening the rest? {#add-without-opening}

The **O** is about the next change. **Open** for additions, **closed** to editing: a new case should be new lines, not changed ones. The reason is plain. A line you don't touch can't be broken by you, and doesn't have to be reviewed or tested again.

Suppose an eighth piece comes. Count what must be *edited*:

| Design | New | Edited |
|---|---|---|
| Our `nextShape`, with its `if` | a row in `SHAPES` | `nextShape`, and everything else that names the shapes |
| Seven classes, each naming its `next()` | a class | the class that used to come last, and the loading of a saved game, which must turn the name `"O"` into an `OPiece` |
| One table that everything reads | a row | nothing |

```predict
question: The seven classes are polymorphic, and they still need edits. Where does that come from?
choice: From inheritance as such
choice: From places that still list the pieces by name
answer: From places that still list the pieces by name
explain: Polymorphism takes away the if inside turned. It does nothing about a list of all the pieces, and somewhere there has to be one: to choose the next, and to read a save. If one list has to exist anyway, let it be the only one.
```

Don't make this a rule for all code. You can only be open to the changes you expect. More pieces are a change we *know* about, because five of them are on today's list. Preparing for changes that nobody has asked for has a cost too, and 03-09-01 is about that.

## What really differs? {#what-really-differs}

Now ask what SOLID doesn't: do we need classes at all? A class brings data and code together. Put the seven side by side and see which of the two they need:

| | T | I | O | S, Z, J, L |
|---|---|---|---|---|
| Falling, moving, landing, locking | same | same | same | same |
| The four squares it starts on | its own | its own | its own | their own |
| Turning | yes | yes | **no** | yes |

The first row is nearly all of the *code*, and it's the same for everyone. What differs is four squares, and one yes or no. Those are values.

That gives the test for any family of classes: **write two of them side by side. If they differ only in values, they aren't classes. They're rows in a table.**

```predict
question: But the O overrides a method. Isn't that a difference in behaviour?
explain: It looks like one, because in the diagram it's a method. Say it in words, though: "this piece turns" or "this piece doesn't". There are two behaviours, turning and staying, and each piece says which one it has. A yes or no can say that. If each of the seven turned in a way of its own, with its own calculation, then it would be behaviour, and a class or a function for each would be right.
```

A table can do things that seven classes can't. You can loop over it, count it, print it, check every row with the same lines, and read all of it at a glance.

## One table {#one-table}

Write it. In `rules.js`, replace `SHAPES` and its comment with this:

```js
// Every shape a piece can have. squares: what a new piece covers, at the top
// of the board, as [row, column]; the second one is the square it turns
// about (rotated). turns: whether it turns at all. Everything else about
// the shapes is worked out from this table.
const SHAPES = {
  T: { squares: [[0, 3], [0, 4], [0, 5], [1, 4]], turns: true },
  I: { squares: [[0, 3], [0, 4], [0, 5], [0, 6]], turns: true },
  O: { squares: [[0, 4], [0, 5], [1, 4], [1, 5]], turns: false },
  S: { squares: [[0, 5], [0, 4], [1, 4], [1, 3]], turns: true },
  Z: { squares: [[0, 3], [0, 4], [1, 4], [1, 5]], turns: true },
  J: { squares: [[0, 3], [0, 4], [0, 5], [1, 5]], turns: true },
  L: { squares: [[0, 3], [0, 4], [0, 5], [1, 3]], turns: true },
};
```

A row is now an object with two names, so `newPiece` must ask for the squares. In its one line, change `SHAPES[shape].map` to `SHAPES[shape].squares.map`.

And turning must look at `turns`. In `play.js`, in `rotate`, replace the line that starts with `const turned`:

```js
    const turned = SHAPES[this.#shape].turns ? rotated(this.#piece) : this.#piece;
```

For a piece that doesn't turn, the answer is the piece itself. It's the same repair as in `OPiece`, made in the one place where turning happens.

Reload `tests.html`: `36 passed, 0 failed`.

```predict
question: The S lists its squares in an odd order: [0, 5] before [0, 4]. Why?
choice: It's a slip, and makes no difference
choice: The second square is the one it turns about, and that should be one in the middle
answer: The second square is the one it turns about, and that should be one in the middle
explain: With [0, 4] first and [0, 5] second, the S would turn about its tip and swing wide. The order carries a meaning, which is easy to miss, and that's why the comment above the table says it.
```

```check
page blockfall/tests.html "Object.keys(SHAPES).join('')" TIOSZJL errors=none -- SHAPES should have the seven shapes, in the order T, I, O, S, Z, J, L.
page blockfall/tests.html "Object.keys(SHAPES).map((s) => newPiece(s).map((c) => c.row * 10 + c.col))" [[3,4,5,14],[3,4,5,6],[4,5,14,15],[5,4,14,13],[3,4,14,15],[3,4,5,15],[3,4,5,13]] errors=none -- newPiece should read each shape's squares from its row.
page blockfall/tests.html "(() => { const at = (squares) => squares.map(([row, col]) => ({ row: row, col: col })); const after = (shape, squares) => { const g = Game.fromSnapshot({ board: newBoard(), shape: shape, piece: at(squares), held: null, cleared: 0 }); g.rotate(); return JSON.stringify(g.piece()) === JSON.stringify(at(squares)); }; return [after('O', [[5, 4], [5, 5], [6, 4], [6, 5]]), after('S', [[5, 5], [5, 4], [6, 4], [6, 3]])]; })()" [true,false] errors=none -- An O should stay where it is when it's turned, and an S should turn.
```

## One test for seven {#one-test-for-seven}

You typed 28 squares by hand. Is each piece really four squares, joined together? With a table, one test can ask all of them.

"Joined" needs a rule that a program can check. Count the **links**: pairs of squares that share an edge. A straight line of four has 3 links. If the four fall apart, they're either 3 and 1, or 2 and 2. Three squares have at most 2 links, and two pairs have 1 each, so also 2. So four different squares are joined exactly when they have 3 links or more.

```predict
question: How many links does the O have?
answer: 4
explain: Two across and two down. It's the only one of the seven with more than three, because it's the only one that closes a ring.
verify: node -e "const c=[[0,4],[0,5],[1,4],[1,5]];let n=0;for(const a of c)for(const b of c)if(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])===1)n++;console.log(n/2)"
```

Add this at the end of `tests.js`:

```js edit=blockfall/tests.js mode=append

// The table of shapes (rules.js), every row checked by the same lines. The
// two loops meet each pair of squares twice, so 3 links are counted as 6.
test("every shape is four different squares, all joined", () => {
  for (const shape of Object.keys(SHAPES)) {
    const cells = newPiece(shape);
    const places = new Set(cells.map((cell) => cell.row + "," + cell.col));
    let links = 0;
    for (const a of cells) {
      for (const b of cells) {
        if (Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1) {
          links += 1;
        }
      }
    }
    assertEqual([shape, places.size, links >= 6], [shape, 4, true]);
  }
});
```

Two squares share an edge when they're one step apart: one row, or one column, not both. That's what the sum of the two differences says.

Reload `tests.html`: `37 passed, 0 failed`.

**Break it.** In the S, type `[1, 2]` where it says `[1, 3]`, as a tired hand might, and reload:

```
FAIL every shape is four different squares, all joined: expected ["S",4,true], got ["S",4,false]
```

The message names the row. An eighth piece would be tested the moment it's in the table, by a test you've already written. Put the 3 back.

```check
page blockfall/tests.html "[testResults.passed, testResults.failed]" [37,0] errors=none -- All 37 tests should pass, with the S as it was.
page blockfall/tests.html "(() => { const t = TESTS.find((t) => t.name.startsWith('every shape')); const keep = SHAPES.S; SHAPES.S = { squares: [[0, 5], [0, 4], [1, 4], [1, 2]], turns: true }; try { t.fn(); return false; } catch { return true; } finally { SHAPES.S = keep; } })()" true -- The new test should fail when a square of the S is out of place.
```

## Your turn: the next piece in the table {#write-next-shape}

Play a few pieces: still T, I, T, I. Five rows of the table are never read, because `nextShape` has its own idea of what shapes there are.

`nextShape(shape)` gets the name of a shape and gives back the name of the one that comes after it. The rule we want is *the table's order, and after the last one, the first again*. No chance is involved, for now: `PLAN.md` decided that, so that tests can know what comes.

Say what's right before you write it. In `tests.js`, find the test `pieces take turns: after a T an I, after an I a T`, and replace it, all three lines, with this:

```js
test("pieces come in the table's order, and start again after the last", () => {
  const seen = ["T"];
  for (let i = 0; i < 7; i++) {
    seen.push(nextShape(seen[i]));
  }
  assertEqual(seen.join(" "), "T I O S Z J L T");
});
```

Reload: one test fails, and says what the game does today: `got "T I T I T I T I"`.

You need two pieces of JavaScript for it. `Object.keys(SHAPES)` gives the names as an array, in the order in which the table lists them. And an array can tell you where something is: `["a", "b", "c"].indexOf("b")` is `1`.

Do it by hand first. There are 7 names, at places 0 to 6:

| `shape` | Its place | One further | The place we want | Next |
|---|---|---|---|---|
| `"T"` | 0 | 1 | 1 | `"I"` |
| `"I"` | 1 | 2 | 2 | `"O"` |
| `"J"` | 5 | 6 | 6 | `"L"` |
| `"L"` | 6 | **7** | **0** | `"T"` |

Only the last row needs care: there's no place 7. An arithmetic operation you know turns 7 into 0, and leaves 1 to 6 as they are:

```trace javascript Round and round
const names = ["a", "b", "c"];
let place = 0;
for (let step = 0; step < 7; step++) {
  console.log(step, names[step], "|", step % 3, names[step % 3]);
}
> Which column runs off the end of the array, and what does JavaScript give you there?
```

Now write the body of `nextShape`, and make its comment true again. You're done when all 37 tests pass and the pieces come in seven shapes.

```hints
nudge: You did three things in each row of the table: find the place, go one further, look up the name. Which of them does JavaScript have a method for?
concept: The remainder after dividing by the number of names runs 0, 1, 2 up to the last place, and then starts again at 0. It's what a clock does with hours. And the number of names shouldn't be a 7 in your code, because the array knows how long it is.
shape: Three lines. const names is the keys of SHAPES. const place is where shape is in names. Return the name at (place + 1), taken modulo names.length. Put the brackets round place + 1, since % is worked out before +.
answer: In rules.js:
~~~javascript
// The shape that comes after this one: the next row of SHAPES, and after the
// last row the first again (PLAN.md: no randomness).
function nextShape(shape) {
  const names = Object.keys(SHAPES);
  const place = names.indexOf(shape);
  return names[(place + 1) % names.length];
}
~~~
An if for the last place is just as right. Two slips to look for. Without the % the L is followed by undefined, and that hides: newPiece(undefined) makes a T, because of its default, so the game looks fine while shape() says undefined. And place + 1 % names.length, without brackets, is place + 1 again, since 1 % 7 is 1.
```

```check
page blockfall/tests.html "(() => { const seen = ['T']; for (let i = 0; i < 7; i++) seen.push(nextShape(seen[i])); return seen.join(''); })()" TIOSZJLT errors=none -- nextShape should go through the table in order, and give T after L.
page blockfall/tests.html "(() => { SHAPES.X = { squares: [[0, 3], [0, 4], [0, 5], [0, 6]], turns: true }; return [nextShape('L') === 'X', nextShape('X') === 'T']; })()" [true,true] errors=none -- With an eighth row in SHAPES, nextShape should reach it without being edited: read the names from the table.
page blockfall/tests.html "[testResults.passed, testResults.failed]" [37,0] errors=none -- All 37 tests should pass, with the one about turns replaced by the one about the table's order.
page blockfall/index.html "(() => { const press = (key) => document.dispatchEvent(new KeyboardEvent('keydown', { key: key })); for (const key of ['Enter', 'ArrowUp', ' ', 'ArrowUp', ' ']) press(key); return [game.shape() === 'O', game.pieceCount()]; })()" [true,2] errors=none -- In the game, the third piece should be an O.
```

## Who else knew there were two? {#who-else-knew}

One list was in the table and one was in `nextShape`. Is there a third? Look for what the documents say about it:

```
git grep -n "shape" -- SAVE-FORMAT.md
```

`SAVE-FORMAT.md` says that `shape` is `"T"` or `"I"`. That's no longer true. `save.js` needs no change, because it asks the table: `Object.hasOwn(SHAPES, shape)`.

```predict
question: A save can now say "shape": "O". By the rules in SAVE-FORMAT.md, does the format need a new version?
choice: Yes: there's something in it that wasn't there before
choice: No: the field means what it did, and an older Blockfall refuses an O and says why
answer: No: the field means what it did, and an older Blockfall refuses an O and says why
explain: A version is there to stop a reader from misunderstanding. The old decodeSave checks the shape against its own table, and says: shape "O" isn't one of T, I. It refuses, it gives the reason, and it leaves the save where it is. That's all a version number would have done.
```

In `SAVE-FORMAT.md`, change the line about `shape` to:

```
- `shape`: the falling piece's shape, the name of a row in `SHAPES` (rules.js): T, I, O, S, Z, J or L.
```

Then commit:

```
git add rules.js play.js tests.js SAVE-FORMAT.md
git commit -m "Give the game all seven shapes, as rows of one table"
```

Look at what it took: the table, and three functions that read it, `newPiece`, `rotate` and `nextShape`.

```check
contains blockfall/SAVE-FORMAT.md "T, I, O, S, Z, J or L" -- SAVE-FORMAT.md should name the seven shapes.
page blockfall/tests.html "(() => { const state = { board: newBoard(), shape: 'Z', piece: newPiece('Z'), held: 'O', cleared: 1 }; return JSON.stringify(decodeSave(encodeSave(state))) === JSON.stringify(state); })()" true errors=none -- A game with a Z falling and an O held should survive a save and a load.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../blockfall'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, encoding='utf-8').stdout; print('turns: false' in git('show', 'HEAD:rules.js'), 'S, Z, J or L' in git('show', 'HEAD:SAVE-FORMAT.md'), git('status', '--porcelain').strip() == '')\"" stdout="True True True" -- Commit the table, the tests and the format, with nothing left over.
```

## Two fields that must agree {#two-fields-that-must-agree}

The pieces are data now. What about the one that's *falling*? In `play.js` it's two fields, `#piece` for the squares and `#shape` for the name. Five methods set both. Since `turns` arrived it matters more that they agree: the shape decides whether the squares may turn.

**Break it.** In `undo`, delete the line `this.#shape = saved.shape;` and reload `tests.html`.

```predict
question: What do the 37 tests say?
choice: The undo test fails
choice: Several fail
choice: All 37 pass
answer: All 37 pass
explain: The undo test looks at the board and at the number of pieces, and both are right. Nobody asked for the shape. The game is wrong all the same: lock a T, press z, and a T is falling that is called I. Press c, and the hold slot says "Held: I".
```

You can see how it comes about with two names in place of two fields:

```trace python Half of it comes back
squares, shape = "squares of a T", "T"
saved = squares                          # the lock remembers one...
squares, shape = "squares of an I", "I"
squares = saved                          # ...so undo restores one
print(squares, "| called", shape)

falling = ("T", "squares of a T")
saved = falling                          # one thing to remember
falling = ("I", "squares of an I")
falling = saved
print(falling[1], "| called", falling[0])
> In the second half, is there any line you could forget that would bring back only half?
```

First, a test for what nobody asked. Leave the line deleted, and add this at the end of `tests.js`:

```js edit=blockfall/tests.js mode=append

test("undo brings the piece back with its own shape", () => {
  const game = new Game();
  game.drop();
  game.lockPiece();
  game.undo();
  game.hold();
  assertEqual(game.held(), "T");
});
```

Reload, and the fault has a voice: `expected "T", got "I"`. Put the line back in `undo`: `38 passed, 0 failed`.

```check
page blockfall/tests.html "[testResults.passed, testResults.failed]" [38,0] errors=none -- With undo's line back, all 38 tests should pass.
page blockfall/tests.html "TESTS.some((t) => t.name === 'undo brings the piece back with its own shape')" true -- Add the test about undo and the shape.
```

## One door first {#one-door-first}

The test guards `undo`. The next method that sets one field and forgets the other has no test yet. Better if it *couldn't* forget, because there's only one thing to set.

`#piece` and `#shape` are used all over the class. Changing them all at once is where mistakes are made, so take it in two moves. The first changes nothing that the game does. Every method that *reads* them asks `piece()` and `shape()`, as outsiders do. And moving, dropping and turning, which only change the squares, all go through one small private method, `#putAt`:

```js file=blockfall/play.js
// One game being played: its board, its falling piece, the hold slot, the
// undo history and the score. It follows rules.js, loaded first. Like
// rules.js, nothing here draws, reads keys, keeps time or saves, so the
// tests page can make a Game and try it.

// One game: its board, its falling piece and its undo history. Only the
// game's own methods can change them, and each one checks the rules after.
class Game {
  #board;
  #piece;
  #shape;
  #held;
  #canHold;
  #history;
  #cleared;
  #score;

  constructor() {
    this.#board = newBoard();
    this.#shape = "T";
    this.#piece = newPiece(this.#shape);
    this.#held = null;
    this.#canHold = true;
    this.#history = [];
    this.#cleared = 0;
    this.#score = 0;
  }

  // A copy of the board, so that nobody outside can change the real one.
  board() {
    return this.#board.slice();
  }

  // The falling piece's squares.
  piece() {
    return this.#piece;
  }

  // The falling piece's shape: a name in SHAPES.
  shape() {
    return this.#shape;
  }

  // The shape in the hold slot, or null when it's empty.
  held() {
    return this.#held;
  }

  // Put the falling piece in the hold slot, and bring in the held shape (or,
  // with the slot empty, the next shape in turn) new at the top. Once per
  // piece: after holding, c does nothing until the piece locks. Nor does it
  // when the incoming piece has no room at the top.
  hold() {
    const incoming = this.#held ?? nextShape(this.shape());
    const fits = newPiece(incoming).every((cell) => isFree(this.#board, cell.row, cell.col));
    if (this.#canHold && fits) {
      this.#held = this.shape();
      this.#shape = incoming;
      this.#piece = newPiece(incoming);
      this.#canHold = false;
    }
    this.#check();
  }

  move(dRow, dCol) {
    if (canMove(this.#board, this.piece(), dRow, dCol)) {
      this.#putAt(moved(this.piece(), dRow, dCol));
    }
    this.#check();
  }

  drop() {
    this.#putAt(dropped(this.#board, this.piece()));
    this.#check();
  }

  // Turn the piece a quarter clockwise, if its shape turns and it fits
  // where it would go.
  rotate() {
    const turned = SHAPES[this.shape()].turns ? rotated(this.piece()) : this.piece();
    if (turned.every((cell) => isFree(this.#board, cell.row, cell.col))) {
      this.#putAt(turned);
    }
    this.#check();
  }

  // Lock a landed piece into the board and start a new one.
  lockPiece() {
    if (isLanded(this.#board, this.piece())) {
      this.#history.push({ board: this.#board.slice(), piece: this.#piece, shape: this.#shape, cleared: this.#cleared, score: this.#score });
      lock(this.#board, this.piece());
      const result = clearFullRows(this.#board);
      this.#board = result.board;
      this.#cleared += result.cleared;
      this.#score += scoreFor(result.cleared);
      this.#shape = nextShape(this.shape());
      this.#piece = newPiece(this.#shape);
      this.#canHold = true;
    }
    this.#check();
  }

  // How many pieces are locked in the board: one for each lock that undo
  // could take back.
  pieceCount() {
    return this.#history.length;
  }

  // How many full rows have been cleared since the game began.
  clearedCount() {
    return this.#cleared;
  }

  // The points scored since the game began (SCORING.md).
  score() {
    return this.#score;
  }

  // The game's state as plain values, to be saved. The undo history isn't
  // part of it: a resumed game starts with nothing to undo.
  snapshot() {
    return {
      board: this.#board.slice(),
      shape: this.shape(),
      piece: this.piece(),
      held: this.#held,
      cleared: this.#cleared,
    };
  }

  // A game that carries on from a saved state (decodeSave has checked it).
  // A static method belongs to the class, and can set a new game's fields.
  static fromSnapshot(state) {
    const resumed = new Game();
    resumed.#board = state.board.slice();
    resumed.#shape = state.shape;
    resumed.#piece = state.piece;
    resumed.#held = state.held;
    resumed.#cleared = state.cleared;
    resumed.#check();
    return resumed;
  }

  // Go back to before the last lock, if there was one.
  undo() {
    if (this.#history.length > 0) {
      const saved = this.#history.pop();
      this.#board = saved.board;
      this.#piece = saved.piece;
      this.#shape = saved.shape;
      this.#cleared = saved.cleared;
      this.#score = saved.score;
    }
    this.#check();
  }

  // The same piece, on other squares.
  #putAt(cells) {
    this.#piece = cells;
  }

  #check() {
    const problems = invariantProblems({ board: this.#board, piece: this.piece() });
    if (problems.length > 0) {
      console.error("Broken rules: " + problems.join("; "));
    }
  }
}
```

Reload `tests.html`: still `38 passed`. That's the point of a move like this, and the reason to make it on its own. If something breaks now, it's a slip of the hand, and not the new idea.

```check
page blockfall/tests.html "[testResults.passed, testResults.failed]" [38,0] errors=none -- All 38 tests should still pass.
contains blockfall/play.js "#putAt(cells)" -- play.js should have the private method putAt.
```

## Keep together what belongs together {#keep-together}

The second move. A function `falling` makes one frozen object with both parts, and `Game` keeps one field, `#falling`. Only the places that touched the fields change:

```js file=blockfall/play.js
// One game being played: its board, its falling piece, the hold slot, the
// undo history and the score. It follows rules.js, loaded first. Like
// rules.js, nothing here draws, reads keys, keeps time or saves, so the
// tests page can make a Game and try it.

// The falling piece: its shape's name and the squares it covers, kept
// together because each is wrong without the other. It's a value: frozen,
// and replaced by another one when the piece moves.
function falling(shape, cells = newPiece(shape)) {
  return Object.freeze({ shape: shape, cells: cells });
}

// One game: its board, its falling piece and its undo history. Only the
// game's own methods can change them, and each one checks the rules after.
class Game {
  #board;
  #falling;
  #held;
  #canHold;
  #history;
  #cleared;
  #score;

  constructor() {
    this.#board = newBoard();
    this.#falling = falling("T");
    this.#held = null;
    this.#canHold = true;
    this.#history = [];
    this.#cleared = 0;
    this.#score = 0;
  }

  // A copy of the board, so that nobody outside can change the real one.
  board() {
    return this.#board.slice();
  }

  // The falling piece's squares.
  piece() {
    return this.#falling.cells;
  }

  // The falling piece's shape: a name in SHAPES.
  shape() {
    return this.#falling.shape;
  }

  // The shape in the hold slot, or null when it's empty.
  held() {
    return this.#held;
  }

  // Put the falling piece in the hold slot, and bring in the held shape (or,
  // with the slot empty, the next shape in turn) new at the top. Once per
  // piece: after holding, c does nothing until the piece locks. Nor does it
  // when the incoming piece has no room at the top.
  hold() {
    const incoming = falling(this.#held ?? nextShape(this.shape()));
    const fits = incoming.cells.every((cell) => isFree(this.#board, cell.row, cell.col));
    if (this.#canHold && fits) {
      this.#held = this.shape();
      this.#falling = incoming;
      this.#canHold = false;
    }
    this.#check();
  }

  move(dRow, dCol) {
    if (canMove(this.#board, this.piece(), dRow, dCol)) {
      this.#putAt(moved(this.piece(), dRow, dCol));
    }
    this.#check();
  }

  drop() {
    this.#putAt(dropped(this.#board, this.piece()));
    this.#check();
  }

  // Turn the piece a quarter clockwise, if its shape turns and it fits
  // where it would go.
  rotate() {
    const turned = SHAPES[this.shape()].turns ? rotated(this.piece()) : this.piece();
    if (turned.every((cell) => isFree(this.#board, cell.row, cell.col))) {
      this.#putAt(turned);
    }
    this.#check();
  }

  // Lock a landed piece into the board and start a new one.
  lockPiece() {
    if (isLanded(this.#board, this.piece())) {
      this.#history.push({ board: this.#board.slice(), falling: this.#falling, cleared: this.#cleared, score: this.#score });
      lock(this.#board, this.piece());
      const result = clearFullRows(this.#board);
      this.#board = result.board;
      this.#cleared += result.cleared;
      this.#score += scoreFor(result.cleared);
      this.#falling = falling(nextShape(this.shape()));
      this.#canHold = true;
    }
    this.#check();
  }

  // How many pieces are locked in the board: one for each lock that undo
  // could take back.
  pieceCount() {
    return this.#history.length;
  }

  // How many full rows have been cleared since the game began.
  clearedCount() {
    return this.#cleared;
  }

  // The points scored since the game began (SCORING.md).
  score() {
    return this.#score;
  }

  // The game's state as plain values, to be saved. The undo history isn't
  // part of it: a resumed game starts with nothing to undo.
  snapshot() {
    return {
      board: this.#board.slice(),
      shape: this.shape(),
      piece: this.piece(),
      held: this.#held,
      cleared: this.#cleared,
    };
  }

  // A game that carries on from a saved state (decodeSave has checked it).
  // A static method belongs to the class, and can set a new game's fields.
  static fromSnapshot(state) {
    const resumed = new Game();
    resumed.#board = state.board.slice();
    resumed.#falling = falling(state.shape, state.piece);
    resumed.#held = state.held;
    resumed.#cleared = state.cleared;
    resumed.#check();
    return resumed;
  }

  // Go back to before the last lock, if there was one.
  undo() {
    if (this.#history.length > 0) {
      const saved = this.#history.pop();
      this.#board = saved.board;
      this.#falling = saved.falling;
      this.#cleared = saved.cleared;
      this.#score = saved.score;
    }
    this.#check();
  }

  // The same piece, on other squares.
  #putAt(cells) {
    this.#falling = falling(this.shape(), cells);
  }

  #check() {
    const problems = invariantProblems({ board: this.#board, piece: this.piece() });
    if (problems.length > 0) {
      console.error("Broken rules: " + problems.join("; "));
    }
  }
}
```

Reload `tests.html`: `38 passed, 0 failed`. Then find these three places in the file:

- `undo` has one line where it had two. The line you deleted doesn't exist any more.
- `#putAt` makes a *new* falling piece with the old shape. Nothing is changed in place.
- `lockPiece` stores `this.#falling` in the history without copying it, while the board beside it needs `slice()`.

```predict
question: Why is it safe to keep the falling piece in the history without a copy, and not the board?
choice: The piece is smaller
choice: The piece is frozen, so nobody can change it later; lock changes the board in place
answer: The piece is frozen, so nobody can change it later; lock changes the board in place
explain: You met this in 01-04-03, where undo gave back a board that had been changed since. What can't change can be shared by anyone, for as long as they like. This is what immutability buys: a whole kind of fault can't happen.
```

The falling piece is a **value** (02-08-01): two T's on the same squares are the same piece for every purpose, and moving gives another value. The `Game` is an **entity**: it's *this* game, and it stays this game while its board and score change.

Commit:

```
git add play.js tests.js
git commit -m "Keep the falling piece's shape and squares together, as one value"
```

```check
page blockfall/tests.html "[testResults.passed, testResults.failed]" [38,0] errors=none -- All 38 tests should pass.
page blockfall/index.html "(() => { const press = (key) => document.dispatchEvent(new KeyboardEvent('keydown', { key: key })); for (const key of ['Enter', 'ArrowUp', ' ', 'z', 'c']) press(key); return [game.held() === 'T', game.shape() === 'I']; })()" [true,true] errors=none -- In the game: drop, lock, undo and hold should put a T in the slot.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../blockfall'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, encoding='utf-8').stdout; print('saved.falling' in git('show', 'HEAD:play.js'), 'its own shape' in git('show', 'HEAD:tests.js'), git('status', '--porcelain').strip() == '')\"" stdout="True True True" -- Commit play.js and the new test, with nothing left over.
```

## When a class earns its place {#when-a-class-earns-its-place}

`Piece` was the wrong class. `Game` is a good one, and so were `HeadAsGet` and `CatchErrors`. What's the difference?

| Ask | `Game` | `CatchErrors` | `TPiece` … `LPiece` |
|---|---|---|---|
| Does it keep something that *changes*, and guard a rule about it? | Yes: the board and the piece never overlap | No | No: a moved piece is a new one |
| Are there several, with really different *code* behind one name? | No | Yes: every handler | No: same code, other values |
| So it's | a class | a class behind an interface | rows in a table |

One yes is enough. With two noes, there's something simpler:

- **Only values that belong together:** a small frozen object, as `falling` makes. In C# that's a `record`, in Python a frozen dataclass.
- **Only code, with nothing to remember:** a function. `rules.js` is a file of them.
- **Several of a kind that differ in values:** a table.

```predict
question: An agent adds class ScoreCalculator, with no fields and one method, calculate(cleared). You have scoreFor(cleared). What do you say?
choice: Good: scoring now has a single responsibility
choice: It's a function in disguise: it keeps nothing, so making one first is a step for nothing
answer: It's a function in disguise: it keeps nothing, so making one first is a step for nothing
explain: scoreFor has one responsibility already. SOLID asks questions of the classes you need, and never says that you need one. In C# and Java a function has to live in some class, so there you'd see a static method, and that's fine: it's the language's way of writing a function.
```

**What else, and why not.** You could keep the seven classes, with `next()` read from a list and `turned` done right. They'd pass all five questions, and there would be eight classes to read where there's now a table of seven lines. In a game where every piece had a power of its own, such as one that melts and one that explodes, they'd win. You could put a function in the row instead of a yes or no, `turned: stays`, which is a good step in between when a few rows need their own code. You could also put the table in a JSON file. Then it could be changed without touching the code, and it would have to be checked when it's read, like any data from outside. Nobody has asked for that.

## Your turn: a colour for each piece {#a-colour-for-each}

Seven pieces, all blue. Players tell pieces apart by colour long before they see the shape. Give each its own.

- Each of the seven falls in a colour of its own, and none of them is the orange `#fa4`.
- A piece that has landed is still orange, whatever it is.
- A shape that has no colour yet, such as an eighth one, falls in today's blue, `#4af`.
- `rules.js` stays as it is.
- It's committed.

```predict
question: Why shouldn't the colour be a third entry in each row of SHAPES?
choice: The rows would get too long
choice: rules.js would then have two reasons to change: the rules, and how things look
answer: rules.js would then have two reasons to change: the rules, and how things look
explain: It's the S of SOLID, and it's why SIZE moved out of rules.js in 03-02-01. The tests page and the save format use SHAPES, and neither has a screen. There's a price, and you should know it: an eighth piece now has two tables to be added to. That's why the third point asks for a colour to fall back on.
```

```hints
nudge: Which file draws? Find the place in draw where the piece gets its blue, and see what it knows there about the piece.
concept: Another table, from a shape's name to a colour, in the file whose job is the screen. draw looks up the colour of the shape that's falling. For a name that isn't in a table, JavaScript gives undefined, and you've seen the operator that puts something else in its place.
shape: const COLORS = { T: "#...", and six more }, near SIZE in game.js. In draw, the line that sets color to "#4af" becomes COLORS at game.shape(), then ?? and the blue. The lines about isLanded stay below it.
answer: In game.js, after SIZE:
~~~javascript
// What colour each shape falls in. A shape that isn't here falls in blue.
const COLORS = { T: "#b7f", I: "#4dd", O: "#fe5", S: "#6d6", Z: "#f66", J: "#66f", L: "#f7b" };
~~~
and in draw, in place of let color = "#4af";
~~~javascript
  let color = COLORS[game.shape()] ?? "#4af";
~~~
Then git add game.js and git commit -m "Give each shape its own colour". If you leave out the ?? part, an eighth piece doesn't cause an error: the canvas ignores a colour that is undefined and goes on with the last one it had, so the piece comes out in the grey of the board.
```

```check
page blockfall/index.html "(() => { const seen = new Set(['255,170,68,255']); for (const shape of ['T', 'I', 'O', 'S', 'Z', 'J', 'L']) { game = Game.fromSnapshot({ board: newBoard(), shape: shape, piece: newPiece(shape), held: null, cleared: 0 }); draw(); const c = newPiece(shape)[1]; seen.add(context.getImageData(c.col * 30 + 14, c.row * 30 + 14, 1, 1).data.join()); } return seen.size; })()" 8 errors=none -- The seven shapes should fall in seven different colours, none of them the orange of a landed piece.
page blockfall/index.html "(() => { const seen = new Set(); for (const shape of ['T', 'O', 'L']) { const down = dropped(newBoard(), newPiece(shape)); game = Game.fromSnapshot({ board: newBoard(), shape: shape, piece: down, held: null, cleared: 0 }); draw(); seen.add(context.getImageData(down[1].col * 30 + 14, down[1].row * 30 + 14, 1, 1).data.join()); } return [...seen].join(' ') === '255,170,68,255'; })()" true errors=none -- A piece that has landed should still be orange.
page blockfall/index.html "(() => { SHAPES.X = { squares: [[0, 3], [0, 4], [0, 5], [0, 6]], turns: true }; game = Game.fromSnapshot({ board: newBoard(), shape: 'X', piece: newPiece('X'), held: null, cleared: 0 }); draw(); return context.getImageData(4 * 30 + 14, 14, 1, 1).data.join() === '68,170,255,255'; })()" true errors=none -- A shape without a colour of its own should fall in the blue it has today.
page blockfall/tests.html "[Object.values(SHAPES).every((s) => Object.keys(s).sort().join() === 'squares,turns'), testResults.passed, testResults.failed]" [true,38,0] errors=none -- SHAPES should still hold only squares and turns, and all 38 tests should pass.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../blockfall'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, encoding='utf-8').stdout; print('colo' in git('show', 'HEAD:rules.js').lower(), 'rules.js' in git('log', '-1', '--name-only', '--format='), 'game.js' in git('log', '-1', '--name-only', '--format='), git('status', '--porcelain').strip() == '')\"" stdout="False False True True" -- Commit the colours, in game.js and not in rules.js, with nothing left over.
```

**What these checks establish, and what they don't.** They read the colour of a pixel in the middle of a piece, for each shape. So any table and any seven colours will pass. They can't tell whether *you* can tell the colours apart, or whether someone who confuses red and green can, as about one man in twelve does. That takes a look at the screen, and perhaps a better choice than ours. The test of the table knows that each piece is joined. It doesn't know that the row called S is an S. If you swap the names S and Z, all 38 pass.

```predict
question: An agent was asked for "discounts: 10% for students, 15% for seniors, 20% for staff". It delivers an abstract class Discount, three subclasses, a DiscountFactory and an interface IDiscount, and says it follows SOLID. What do you write back?
explain: Put the three subclasses side by side: they differ in a number. So ask for a table with three rows, student 0.10, senior 0.15, staff 0.20, and one function that looks a discount up and says what happens for a name that isn't there. Say when you'd accept classes: if one discount needed its own calculation, such as "every third ticket free". And say how you'll check it: a fourth discount must be one new line and no edited one. "It follows SOLID" isn't evidence. The question is what the next change costs.
```

## What you can do now {#what-you-can-do-now}

- **SOLID is five questions.** One reason to change? Can I add without editing? Can every kind stand in? Do users depend only on what they call? Do the rules name the interface, and the details fit it?
- **An override may do the job in another way. It may not refuse it.** An O that is turned is the same O, not an error.
- **If two classes differ only in values, they're rows in a table.** One loop then tests them all, and a new one is a new line.
- **A list written down twice will disagree one day.** `nextShape` had its own list, and the O never came.
- **Fields that must agree belong in one value.** Freeze it, replace it whole, and nobody can bring back half of it.
- **A class earns its place** by guarding something that changes, or by hiding different code behind one name. Otherwise a function, a small frozen object or a table is less to read.

**Next:** 03-04-01 starts on the design patterns: arrangements of objects that so many programmers arrived at that they have names. For each you'll ask what it solves, what it hides, what it costs, and when to leave it alone.
