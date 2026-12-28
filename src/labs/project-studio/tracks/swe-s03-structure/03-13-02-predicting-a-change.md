---
title: "Predicting a Change"
runtime: dotnet
---

"That's quickly done, it's just one function." You've said that, and so has everybody else. Two hours later, nine files are open.

A change is bigger than it looks when you forget who it touches. That can be practised, just like estimating time, and in the same way: **say it first, then do it, then compare.** If you never write down what you expected, you'll never find out how wrong you were, and why.

In this lesson, Blockfall gets a second way to play. Before that you write down which files it will take. At the end you'll look at the list again.

**By the end you can:**

- Predict which files a change will touch, and compare that with the diff (A).
- Work out how far a change can reach (A).
- Turn what you forgot into a recipe that the next person finds (A).
- Open a place for new kinds of things in one commit, and use it in the next (A).

**You need:** 03-13-01 (extension points), 03-02-01 (`jsdeps.py`), 03-05-01 (states). You'll work in `blockfall`, `kit` and `framework`.

## Say it first {#say-it-first}

This is the wish:

> A second mode, "dig". The board begins with eight rows, each with one gap, and every row that you clear is worth twice as much. In the menu, `m` changes the mode.

Look first for what's going to change. Where does the board begin, and where are the points given? In `blockfall`:

```
git grep -n -e "newBoard()" -e "scoreFor(" -- "*.js" ":!*tests.js"
```

Then write your prediction, in the folder above, into `prediction.txt`: one file name on each line, with nothing else. Take five minutes for it. Also think of files that don't have any code in them.

```predict
question: Why should you write it down, if you'll see the right list in an hour anyway?
choice: So that others can check it
choice: Because afterwards everybody believes that they knew it
answer: Because afterwards everybody believes that they knew it
explain: When you see the answer, it seems obvious, and your surprise is forgotten. But the surprise is what's valuable here. A file that you didn't expect shows you a connection that you didn't know about. With an agent it's the same: ask it for the list before it begins. If it then touches other files, you have a question to ask.
```

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib; names = pathlib.Path('../prediction.txt').read_text(encoding='utf-8-sig').split(); print(len(names) >= 2, all('.' in n for n in names))\"" stdout="True True" -- Write prediction.txt next to the projects, with one file name on each line.
```

## How far can it reach? {#how-far-can-it-reach}

A search finds who uses a name directly. But who uses **those**? If `rules.js` changes, `play.js` can feel it, and through `play.js` also somebody who has never heard of `rules.js`.

Kit's `jsdeps.py` knows who uses whom among the scripts. Create `impact.py` in `kit`, which asks further:

```python file=kit/impact.py
"""Whom can a change reach? python impact.py FOLDER FILE, for a folder of classic scripts"""

import pathlib
import sys

from jsdeps import DECLARATION, WORD, code_of
from kitargs import expect, fail


# How far away everybody is who can feel a change: {file: steps}. uses is {file: the files it uses}.
def reach(uses, changed):
    return {}


# Who uses whom in a folder: a file uses another one if it mentions a name that's declared there.
def uses_in(folder):
    texts = {path.name: code_of(path.read_text(encoding="utf-8")) for path in folder.glob("*.js")}
    declared = {name: set(DECLARATION.findall(text)) for name, text in texts.items()}
    words = {name: set(WORD.findall(text)) for name, text in texts.items()}
    return {name: {other for other in texts if other != name and declared[other] & words[name]} for name in texts}


def main():
    folder, changed = expect(sys.argv[1:], 2, "FOLDER FILE")
    uses = uses_in(pathlib.Path(folder))
    if changed not in uses:
        fail(f"there's no {changed} in {folder}")
    for name, steps in sorted(reach(uses, changed).items(), key=lambda item: (item[1], item[0])):
        print(steps, name)


if __name__ == "__main__":
    main()
```

`uses_in` borrows three things from `jsdeps`. A file uses another one if it mentions a name that's declared there. What's missing is `reach`. It needs a loop that finds its own work while it's running:

```trace python A list that grows while you walk along it
users = {"rules": ["play", "save"], "play": ["game"], "save": ["game"], "game": []}

waiting = ["rules"]
for name in waiting:
    for user in users[name]:
        waiting.append(user)
    print(name, waiting)
> Why does game stand in the list twice? What would happen if rules also used game?
```

```check
run "cd kit; .venv/Scripts/python impact.py ../blockfall nothing.js" exit=1 stderr="there's no nothing.js" -- Create impact.py in kit.
```

## Your turn: how many steps away? {#how-many-steps-away}

`reach(uses, changed)` says for each file that can feel the change how many steps away it is. By hand:

| Who uses whom | What changes | Result |
|---|---|---|
| `b` uses `a`, `c` uses `b` | `a` | `b` is 1 step away, `c` is 2 |
| the same | `c` | nobody. Uses go in one direction |
| `b` uses `a`, `c` uses `a` and `b` | `a` | `b` 1, `c` 1. The shortest way counts |
| `a` uses `b`, `b` uses `a` | `a` | `b` 1. And `a` itself isn't in it |

Look out for the direction. `uses` says whom a file **uses**. You need those **by whom** it's used.

```hints
nudge: You have the file that changes. Which files are one step away? And if you have those, how do you get the ones that are two steps away?
concept: Go in rings. Those who use the changed file are at 1, those who use one of these are at 2, and so on. If somebody has been found already, their number is the smaller one, so leave them alone. That also stops you from going in a circle.
shape: found = {changed: 0}, waiting = [changed]. For each name in waiting: for each user in uses: if name is in uses[user] and user isn't in found: found[user] = found[name] + 1, and append it to waiting. At the end, take changed out again.
answer: In impact.py:
~~~python
def reach(uses, changed):
    found = {changed: 0}
    waiting = [changed]
    for name in waiting:
        for user in uses:
            if name in uses[user] and user not in found:
                found[user] = found[name] + 1
                waiting.append(user)
    del found[changed]
    return found
~~~
Because waiting grows at the end, all with 1 have their turn before the first with 2. This way of searching is called breadth-first search. You'll meet it again.
```

Then ask it about both files: `.venv/Scripts/python impact.py ../blockfall rules.js`, and the same with `play.js`.

```predict
question: For rules.js, seven files are one step away, and the eighth is two. What do you do with that?
choice: Be careful, and test everything
choice: Try to make the change without touching rules.js
answer: Try to make the change without touching rules.js
explain: Everybody depends on it, so every change there is expensive. A new mode doesn't change the rules. It only says what's different at the beginning and in counting. That can stand in a file of its own, and nobody uses that yet, so nobody can be hurt. That's the use of such a list. It doesn't only tell you what to test, it also tells you where not to go.
```

`git add impact.py`, `git commit -m "Say whom a change can reach"`. (`TOOLS` finds it by itself, since 03-13-01.)

```check
run "cd kit; .venv/Scripts/python -c \"from impact import reach; print(sorted(reach({'a': set(), 'b': {'a'}, 'c': {'b'}, 'd': {'a', 'c'}, 'e': {'x'}}, 'a').items()))\"" stdout="[('b', 1), ('c', 2), ('d', 1)]" -- Each file that can feel the change, with the smallest number of steps.
run "cd kit; .venv/Scripts/python -c \"from impact import reach; print(reach({'a': {'c'}, 'b': {'a'}, 'c': {'b'}}, 'a'), reach({'a': set(), 'b': {'a'}}, 'b'), reach({'d': {'b', 'c'}, 'b': {'a'}, 'c': {'b'}, 'a': set()}, 'a')['d'])\"" stdout="{'b': 1, 'c': 2} {} 2" timeout=20 -- A circle should come to an end, and the changed file itself isn't in the result.
run "cd kit; .venv/Scripts/python impact.py ../blockfall rules.js" stdout="1 play.js" -- For rules.js it should find play.js one step away.
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_usage.py" stdout="passed" without="failed" timeout=90 -- The tests for all tools should pass.
run "cd kit; git status --porcelain -- impact.py; git log --format=%s -3 -- impact.py" stdout="Say whom a change can reach" without=".py" -- Commit it.
```

## A switch, or a row? {#a-switch-or-a-row}

Now, what will the change look like? The quickest way is a switch: `new Game(true)` for dig, and an `if (this.#dig)` in two places. It works.

```predict
question: Next month there's a third mode, with a time limit. What happens to the switch?
choice: There's a second switch, and in each place another if
choice: Nothing, the third mode is a separate matter
answer: There's a second switch, and in each place another if
explain: With two switches there are four combinations, and one of them, dig together with the time limit, was never meant by anybody. All the places have to know all the modes. If a mode is a row in a table instead, each place asks only the row, and the third mode is a third row.
```

```trace javascript Ask the row
const MODES = {
  classic: { filled: 2, times: 1 },
  dig: { filled: 8, times: 2 },
};

for (const name of Object.keys(MODES)) {
  const mode = MODES[name];
  console.log(name, mode.filled, 100 * mode.times);
}
> Add a third mode in your head. Which lines below the table have to change for it?
```

Last time you looked for several cases that exist already. Here there are two, the old way to play and the new one. That's just enough, since the difference is clear: a beginning, and a value. Create `modes.js`:

```js file=blockfall/modes.js
// The ways to play. Each one says how the board begins, and what the rows
// cleared by one lock are worth. Everything else is the same in all of them.

// Eight rows to dig through, each with one gap.
function deepBoard() {
  const board = new Array(ROWS).fill(0);
  for (let row = ROWS - 8; row < ROWS; row++) {
    board[row] = FULL ^ (1 << (row * 3) % COLS);
  }
  return board;
}

const MODES = {
  classic: { board: newBoard, points: (cleared) => scoreFor(cleared) },
  dig: { board: deepBoard, points: (cleared) => 2 * scoreFor(cleared) },
};

// The mode after this one, and after the last one the first again.
function nextMode(mode) {
  const names = Object.keys(MODES);
  return names[(names.indexOf(mode) + 1) % names.length];
}
```

The arrow in `points: (cleared) => scoreFor(cleared)` isn't superfluous. `contracts.js` wraps `scoreFor` later, and `points: scoreFor` would keep the old one, without the contract.

```check
contains blockfall/modes.js "function deepBoard()" -- Create modes.js in blockfall.
run "cd kit; .venv/Scripts/python impact.py ../blockfall modes.js" stdout="" -- So far, nobody uses it.
```

## The change itself {#the-change-itself}

In `play.js`, a game gets its mode and remembers it:

```js
  #mode;

  constructor(mode = "classic") {
    this.#mode = mode;
    this.#board = MODES[mode].board();
```

```js
  // The way this game is played: a name in MODES.
  mode() {
    return this.#mode;
  }
```

In `lockPiece`, in place of `scoreFor(result.cleared)`: `MODES[this.#mode].points(result.cleared)`.

In `states.js`, two rows go into `TRANSITIONS`. The mode can be changed only when nobody is playing:

```js
  ["menu", "mode", null, "menu"],
  ["over", "mode", null, "menu"],
```

In `game.js`, `eventFor` gets `m`, `handle` gets the event, and the menu says which mode it is:

```js
  if (key === "m" || key === "M") {
    return "mode";
  }
```

```js
  if (event === "start" && from === "over") {
    game = new Game(game.mode());
  } else if (event === "mode") {
    game = new Game(nextMode(game.mode()));
  } else if (event === "lock" && to !== "over") {
```

```js
  menu: `Enter starts, m changes the mode: ${game.mode()}`,
```

And tests, at the end of `tests.js`:

```js
// The modes. A game in classic is what a game always was.
test("a game begins with the board of its mode, and classic is the usual one", () => {
  assertEqual([new Game().mode(), new Game().board()], ["classic", newBoard()]);
  assertEqual([new Game("dig").mode(), new Game("dig").board()], ["dig", deepBoard()]);
});

test("every mode begins with a board that obeys the rules, and has no full row", () => {
  for (const mode of Object.keys(MODES)) {
    const board = MODES[mode].board();
    assertEqual([mode, invariantProblems({ board: board, piece: newPiece() }), clearFullRows(board).cleared], [mode, [], 0]);
  }
});

test("rows are worth twice as much in dig", () => {
  assertEqual([MODES.classic.points(2), MODES.dig.points(2)], [250, 500]);
});
```

Open `index.html`. The board is empty, and the console says `MODES is not defined`. Of course, the page has to load the new file, right after `rules.js`: `<script src="modes.js"></script>`.

```predict
question: How many pages have to load modes.js?
choice: One, index.html
choice: Three
answer: Three
explain: tests.html and replay.html also use play.js, and it now needs MODES. impact.py couldn't tell you that, since it reads only .js files. A tool sees one kind of connection. That's better than nothing, as long as you know which kind.
```

Add it to all three. `index.html` also says which keys there are, `SCORING.md` what rows are worth, and `done.toml` which files mustn't touch the page. Put the mode in there, too. When the tests are green: `git add .`, `git commit -m "Add a second way to play: dig"`.

```check
page blockfall/tests.html "testResults.failed + ' failed, ' + (testResults.passed >= 44)" "0 failed, true" errors=none -- All tests should pass, the three new ones too.
page blockfall/replay.html "document.getElementById('results').textContent" "0 of 200 plays differ from the game" errors=none -- Replay should still do what the game does in classic.
page blockfall/index.html "(() => { localStorage.clear(); const seen = [game.mode()]; handle('mode'); seen.push(game.mode(), state); handle('start'); const deep = game.board()[12]; handle('mode'); seen.push(game.mode(), state, deep !== 0); draw(); return seen.join(', '); })()" "classic, dig, menu, dig, playing, true" errors=none -- In the menu m should change the mode, and while playing it shouldn't.
page blockfall/tests.html "(() => { MODES.probe = { board: () => { const b = new Array(ROWS).fill(0); b[19] = FULL ^ 0b1111000; return b; }, points: (n) => 7 * n }; const g = Game.fromSnapshot({ ...new Game('probe').snapshot(), mode: 'probe' }); const h = new Game('probe'); h.hold(); h.drop(); h.lockPiece(); return [h.mode(), h.score(), h.clearedCount()].join(', '); })()" "probe, 7, 1" -- A third mode should be one more row in MODES, and nothing else.
run "cd kit; .venv/Scripts/python done.py ../blockfall" stdout="yes  modes.js" -- done.toml should watch over modes.js as well.
contains blockfall/SCORING.md "dig" -- SCORING.md should say what a row is worth in dig.
run "cd blockfall; git log --format=%s -3 -- modes.js; git status --porcelain -- modes.js play.js" stdout="Add a second way to play: dig" without=".js" -- Commit it.
```

## What nobody said {#what-nobody-said}

**Break it.** Everything's green. Now play. In the menu press `m`, then Enter, make a few moves, press `s` to save, and load the page again. Your deep board is there. But the menu says: `m changes the mode: classic`.

From now on, each row is worth half of what it was, and nothing says so.

```predict
question: Why did no test find that, although there's one called "a game's state survives a save and a load"?
choice: The test is wrong
choice: The game now remembers more than before, and the test only knows what there was then
answer: The game now remembers more than before, and the test only knows what there was then
explain: Wherever a thing is listed field by field, a new field is missing in silence. Here that's snapshot, fromSnapshot, encodeSave and decodeSave. This kind of connection isn't in any name that a tool could look for. It's only in the meaning: "what a game is" has got bigger. So for every change ask this question too: does something remember more now, and who writes it down?
```

First a test that fails, in `tests.js`:

```js
test("a game that carries on keeps its mode", () => {
  const resumed = Game.fromSnapshot(decodeSave(encodeSave(new Game("dig").snapshot())));
  assertEqual(resumed.mode(), "dig");
});
```

Then the way through, station by station:

1. `play.js`: `snapshot` gets `mode: this.#mode,`, and `fromSnapshot` begins with `new Game(state.mode)`.
2. `save.js`: `encodeSave` gets `mode: state.mode,` after the version. In `decodeSave`, version 2 returns this:

```js
    return { ...checkedState(board, data.shape, data.piece, data.held, data.cleared), mode: checkedMode(data.mode) };
```

```js
// The mode, which is missing in a save from before there were modes.
function checkedMode(mode) {
  if (mode !== undefined && (typeof mode !== "string" || !Object.hasOwn(MODES, mode))) {
    throw new SaveError(`mode ${JSON.stringify(mode)} isn't one of ${Object.keys(MODES).join(", ")}`);
  }
  return mode;
}
```

3. `SAVE-FORMAT.md`: a line for `mode`. The version stays at 2. An old Blockfall doesn't know the field and plays on in classic, which is all it can do.

Commit: `git commit -am "Keep the mode in a saved game"`.

```check
page blockfall/tests.html "testResults.failed + ' failed, ' + (testResults.passed >= 45)" "0 failed, true" errors=none -- All tests should pass, the new one too.
page blockfall/index.html "(() => { localStorage.clear(); handle('mode'); handle('start'); ACTIONS.s(); game = startingGame(); return game.mode() + ', ' + loadProblem; })()" "dig, null" -- After saving and loading, the game should still be dig.
page blockfall/tests.html "(() => { const s = JSON.parse(encodeSave(new Game('dig').snapshot())); const old = { ...s }; delete old.mode; const say = (d) => { try { return Game.fromSnapshot(decodeSave(JSON.stringify(d))).mode(); } catch (e) { return e instanceof SaveError ? 'refused' : 'crashed'; } }; return [s.version, say(s), say(old), say({ ...s, mode: 'nix' }), say({ ...s, mode: 'toString' }), say({ ...s, mode: 5 })].join(', '); })()" "2, dig, classic, refused, refused, refused" -- An old save without a mode should be classic, and a mode that doesn't exist should be refused.
contains blockfall/SAVE-FORMAT.md "`mode`" -- Write the new field down in SAVE-FORMAT.md.
run "cd blockfall; git log --format=%s -3 -- save.js; git status --porcelain -- save.js play.js" stdout="Keep the mode in a saved game" without=".js" -- Commit it.
```

## Look at it again {#look-at-it-again}

Now take `prediction.txt`. What was it really?

```
git diff --stat HEAD~2
```

It's twelve or thirteen files. Make two lists: what you didn't expect, and what you expected but didn't need. The first one is worth more:

| Forgotten by most | Why | Who could say it next time |
|---|---|---|
| `tests.html`, `replay.html` | each page lists its scripts itself | a recipe |
| `save.js`, `SAVE-FORMAT.md` | the game remembers more | a recipe, and a test |
| `states.js` | `m` is an event, and events are in the table | nobody has to, you now know the table |
| `done.toml` | it lists files | a recipe |

A **recipe** says: if you change this, change that too. Put them into `README.md`, before anybody has to find them out again:

```markdown
### If you change this, change that, too

| This | That |
|---|---|
| what a game remembers | `save.js`, `SAVE-FORMAT.md`, and a test that saves and loads it |
| which scripts there are | `index.html`, `tests.html`, `replay.html` and `done.toml` |
| a rule in `play.js` | `replay.js` has it, too. `replay.html` compares the two |
| how a game begins, or what rows are worth | only `modes.js` |
```

```predict
question: A recipe is a sentence that somebody can forget. In 03-11-02 you had a better place for such things. Which one, and for which row would it be possible?
choice: A check. The third row has one already
choice: The commit message
answer: A check. The third row has one already
explain: replay.html plays 200 games and says if replay and the game differ. So nobody has to remember that row. They'll notice. For the scripts, a small check could compare the three pages. A recipe is a good beginning. If it's forgotten a second time, make a check out of it, or see to it that there's only one place left.
```

Commit it: `git commit -am "Say what belongs together when you change something"`.

```check
run "cd kit; .venv/Scripts/python doccheck.py ../blockfall/README.md" stdout="0 problems" without="isn't there" -- All files in the recipes should be there.
contains blockfall/README.md "`replay.html` and `done.toml`" -- Put the table into Blockfall's README.
run "cd blockfall; git log --format=%s -1 -- README.md" stdout="Say what belongs together when you change something" -- Commit it.
```

## The wrong place {#the-wrong-place}

It could also have turned out badly. Suppose someone had foreseen last year that there would be modes one day, and had built a place for them: a mode can choose its **shapes** and its **speed**. Now dig comes, and it needs a different beginning and different points. Neither fits. So what do people do? They don't tear the place down. They extend it, with "extra options", and each mode brings along what the others need.

That's the cost of the wrong abstraction. It doesn't stop with what it cost to build. Everyone who comes later has to go through it.

```predict
question: You find such a place. Five kinds go through it, and it has nine switches. What's the first step out?
choice: Add a tenth switch, and clean up later
choice: Put the code back into each of the five places, without the switches they don't need, and then look at what's really the same
answer: Put the code back into each of the five places, without the switches they don't need, and then look at what's really the same
explain: It feels like a step backwards, because there will be copies again. But each copy becomes short, since it keeps only its own case. After that you see which lines are the same in all five, and that's the right place. It's rarely where the old one was. Sandi Metz put it this way: duplication is far cheaper than the wrong abstraction.
```

So predict which files a change will touch, but be careful when you predict which changes will come.

## Your turn: a new kind of route {#a-new-kind-of-route}

Framework's `Router` knows only exact paths. Board will need `/issues/7` and `/issues/8`, and so on. So there's to be a route with a place in it: `/books/{id}`. The handler gets what stands there.

Do it in two commits. Kent Beck's advice: **first make the change easy, then make the easy change.**

1. Write a new `prediction.txt`: which files will the second commit touch?
2. **Make it easy.** Today, `Router` asks each `Route` with `Matches`. Make an interface `IRoute` with `IHandler? HandlerFor(Request request)`, which gives a handler or null. `Route` becomes one of these, and `Router` keeps a list of them, with a public method `Add(IRoute route)`. `Map` stays as it is for all who use it. No test may change. Commit: "Let a route be anything that knows its requests".
3. **The easy change.** `OneValueRoute(string method, string pattern, Func<string, IHandler> handlerWith)`:

| Pattern | Path | Result |
|---|---|---|
| `/books/{id}` | `/books/7` | the handler made with `7` |
| `/books/{id}` | `/books/` | null, there's nothing in the place |
| `/books/{id}` | `/books/7/pages` | null. One place is one part of the path, so no `/` in it |
| `/books/{id}/pages` | `/books/7/pages` | the handler made with `7` |

4. Tests for it, and a page `/books/{id}` in the demo that answers `book 7`. Commit: "Add a route with one value". `Router.cs` isn't in this commit.

```hints
nudge: For the first commit, ask what Router really needs from a route. It doesn't need to know if it matches, and it doesn't need its path. What does it want in the end?
concept: A handler, or nothing. If the route itself decides that, Router no longer has to know any kind of route. For the pattern: what's before { and what's after } are fixed. The path has to begin with the one and end with the other, and what's in between is the value.
shape: In Router.Handle: foreach (var route in routes) if (route.HandlerFor(request) is { } handler) return handler.Handle(request); and then otherwise. In OneValueRoute: before = pattern[..pattern.IndexOf('{')], after = pattern[(pattern.IndexOf('}') + 1)..], and the value is path[before.Length..^after.Length]. First make sure that the path is longer than both together.
answer: src/Framework.Routing/IRoute.cs:
~~~csharp
using Framework.Core;

namespace Framework.Routing;

/// <summary>
/// Knows which requests are its own. For one of those it gives the handler
/// that answers it, and for every other request null.
/// </summary>
public interface IRoute
{
    IHandler? HandlerFor(Request request);
}
~~~
Route.cs:
~~~csharp
using Framework.Core;

namespace Framework.Routing;

// One method and one path, exactly. internal: only this project can name it,
// so the way routes are kept can change without breaking anyone.
internal sealed record Route(string Method, string Path, IHandler Handler) : IRoute
{
    public IHandler? HandlerFor(Request request) =>
        request.Method == Method && request.Path == Path ? Handler : null;
}
~~~
Router.cs:
~~~csharp
using Framework.Core;

namespace Framework.Routing;

/// <summary>
/// Sends each request to the handler of the first route that knows it, and a
/// request that no route knows, to the handler given as otherwise.
/// </summary>
public sealed class Router : IHandler
{
    private readonly List<IRoute> routes = [];
    private readonly IHandler otherwise;

    public Router(IHandler otherwise)
    {
        this.otherwise = otherwise;
    }

    public void Add(IRoute route) => routes.Add(route);

    public void Map(string method, string path, IHandler handler) => Add(new Route(method, path, handler));

    public Response Handle(Request request)
    {
        foreach (var route in routes)
            if (route.HandlerFor(request) is { } handler)
                return handler.Handle(request);
        return otherwise.Handle(request);
    }
}
~~~
That's the first commit. Then OneValueRoute.cs:
~~~csharp
using Framework.Core;

namespace Framework.Routing;

/// <summary>
/// Knows paths with one part that's different each time, such as
/// "/books/{id}". The handler is made with what stands in that place.
/// </summary>
public sealed class OneValueRoute(string method, string pattern, Func<string, IHandler> handlerWith) : IRoute
{
    private readonly string before = pattern[..pattern.IndexOf('{')];
    private readonly string after = pattern[(pattern.IndexOf('}') + 1)..];

    public IHandler? HandlerFor(Request request)
    {
        var path = request.Path;
        if (request.Method != method || path.Length <= before.Length + after.Length)
            return null;
        if (!path.StartsWith(before, StringComparison.Ordinal) || !path.EndsWith(after, StringComparison.Ordinal))
            return null;
        var value = path[before.Length..^after.Length];
        return value.Contains('/') ? null : handlerWith(value);
    }
}
~~~
tests/Framework.Routing.Tests/OneValueRouteTests.cs:
~~~csharp
using Framework.Core;

namespace Framework.Routing.Tests;

public class OneValueRouteTests
{
    [Theory]
    [InlineData("GET", "/books/7", "book 7")]
    [InlineData("GET", "/books/", "otherwise")]
    [InlineData("GET", "/books/7/pages", "otherwise")]
    [InlineData("POST", "/books/7", "otherwise")]
    [InlineData("GET", "/authors/7", "otherwise")]
    public void The_handler_gets_what_stands_in_the_place(string method, string path, string words)
    {
        var router = new Router(new Says("otherwise"));
        router.Add(new OneValueRoute("GET", "/books/{id}", id => new Says($"book {id}")));
        Assert.Equal(Response.Text(words), router.Handle(new Request(method, path)));
    }

    [Fact]
    public void Something_may_follow_after_the_place()
    {
        var route = new OneValueRoute("GET", "/books/{id}/pages", id => new Says(id));
        Assert.NotNull(route.HandlerFor(new Request("GET", "/books/7/pages")));
        Assert.Null(route.HandlerFor(new Request("GET", "/books/7")));
    }
}
~~~
In samples/Framework.Demo/Program.cs, below the other pages:
~~~csharp
router.Add(new OneValueRoute("GET", "/books/{id}", id => new FunctionHandler(_ => Response.Text($"book {id}"))));
~~~
Without the question about the length, "/books/7" would match "/books/{id}/books/7", where the same characters would be counted twice.
```

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, tempfile; p = pathlib.Path('../framework/src/Framework.Routing/Framework.Routing.csproj').resolve().as_posix(); f = pathlib.Path(tempfile.mkdtemp()) / 'probe.cs'; code = 'using Framework.Core; using Framework.Routing; string Ask(string pattern, string method, string path) { var r = new Router(new Says(~-~)); r.Add(new OneValueRoute(~GET~, pattern, v => new Says(v))); return r.Handle(new Request(method, path)).Body; } Console.WriteLine(string.Join(~ ~, Ask(~/b/{id}~, ~GET~, ~/b/7~), Ask(~/b/{id}~, ~GET~, ~/b/~), Ask(~/b/{id}~, ~GET~, ~/b/7/p~), Ask(~/b/{id}~, ~POST~, ~/b/7~), Ask(~/b/{id}/p~, ~GET~, ~/b/7/p~), Ask(~/b/{id}/p~, ~GET~, ~/b/7~), Ask(~/b/{id}/b~, ~GET~, ~/b/b~), Ask(~/{x}~, ~GET~, ~/a.b~))); var o = new Router(new Says(~-~)); o.Add(new Odd()); o.Map(~GET~, ~/x~, new Says(~mapped~)); Console.WriteLine(o.Handle(new Request(~GET~, ~/x~)).Body + o.Handle(new Request(~GET~, ~/xy~)).Body + o.Handle(new Request(~GET~, ~/xyz~)).Body); class Says(string w) : IHandler { public Response Handle(Request r) => Response.Text(w); } class Odd : IRoute { public IHandler? HandlerFor(Request r) => r.Path.Length == 3 ? new Says(~odd~) : null; }'; f.write_text('#:project ' + p + chr(10) + code.replace('~', chr(34)), encoding='utf-8'); r = subprocess.run(['dotnet', 'run', str(f)], capture_output=True, text=True); print(r.stdout.split() or r.stderr.strip()[-600:])\"" stdout="['7', '-', '-', '-', '7', '-', '-', 'a.b', 'mappedodd-']" timeout=120 -- The rows of the table should be right, and Router should also take a kind of route that you've never seen.
run "cd framework; dotnet test" timeout=300 -- All tests should pass.
run "cd kit; .venv/Scripts/python -c \"import subprocess; r = subprocess.run(['dotnet', 'run', '--project', '../framework/samples/Framework.Demo'], input='GET /books/7\\nGET /books/\\nGET /\\n', capture_output=True, text=True, encoding='utf-8'); print([line for line in r.stdout.splitlines() if line[:3].isdigit()])\"" stdout="['200 book 7', '404 no page at /books', '200 hello']" timeout=120 -- The demo should have a page for each book.
run "cd kit; .venv/Scripts/python -c \"import subprocess; git = lambda *a: subprocess.run(['git', '-C', '../framework', *a], capture_output=True, text=True).stdout; easy = git('show', '--format=', '--name-only', ':/Let a route be anything'); new = git('show', '--format=', '--name-only', ':/Add a route with one value'); print('IRoute.cs' in easy, 'tests/' in easy, 'OneValueRoute.cs' in easy, '|', 'OneValueRoute.cs' in new, 'Router.cs' in new, 'IRoute.cs' in new, repr(git('status', '--porcelain')))\"" stdout="True False False | True False False ''" -- Two commits: the first without tests and without the new route, the second without Router.cs and IRoute.cs.
```

**What these checks establish, and what they don't.** They bring along a kind of route that you don't know, and see if your `Router` takes it. That's the test for "without touching the core". They don't check your prediction. Nobody can do that but you. How many files did you guess right for the second commit? And for dig? If the second time was better, it wasn't only because the change was smaller. You had made it so that it *could* be predicted.

```predict
question: You ask an agent for a list of files before it begins, and it says "2 files". Afterwards, the diff has 11. Is that bad?
explain: Not in itself. For dig you'd have been wrong, too. What counts is what happens next. Go through the nine others and sort them: needed but not foreseen (such as the save format), or not needed at all ("while I was at it"). The first kind shows a connection that isn't written down, so write a recipe or a check. The second kind goes back out. It would be better if the agent had stopped at the third file: "I expected 2, and now I need save.js because the game remembers more. Go on?" You can ask for that in the task: "If you need a file that isn't on your list, tell me first why."
```

## What you can do now

- **Say it first, then do it, then compare.** What surprises you is the profit.
- **Ask for names, for who uses whom, and for who remembers something.** No tool sees all three.
- **What you forgot becomes a recipe,** and if it's forgotten again, a check.
- **First make the change easy, then make the easy change,** in two commits.
- **If the abstraction is wrong,** go back to copies, and look again.

**Next:** 03-14-01. You've predicted the files. What if you also write the borders, the types and the failing tests before there's any code?
