// The Python of the part on solving problems. See tasks.js for how a task is made.
const c = (call, expected, why) => ({ call, expected, why })

const DISK = `
HOME = {"photos": {"cat.png": 300, "trip": {"sea.png": 500, "hill.png": 200}}, "notes.txt": 10}

class Watched(list):
    """A list that counts how often somebody looks at an item."""
    looks = 0
    def __getitem__(self, place):
        self.looks = self.looks + 1
        return list.__getitem__(self, place)

def looks_at(function, items, target):
    watched = Watched(items)
    function(watched, target)
    return watched.looks
`

export const SOLVING_TASKS = {
  dump: {
    title: 'A hex dump in four small functions',
    prompt: 'Write the four functions one after the other, and check each with the Run box before you go on.\n\n1. `hex_part(piece)`: the bytes as two hex digits each, with a space between: `"48 69"`.\n2. `text_part(piece)`: a character for each byte from 32 to 126, and a `"."` for all others.\n3. `line(at, piece)`: the place in four digits, the hex, and the text, with two spaces between them: `"0008  48 69  Hi"`.\n4. `dump(data, width)`: a list of lines, one for every `width` bytes.\n\n`" ".join(["a", "b"])` gives `"a b"`, `format(8, "04d")` gives `"0008"`, and `chr(72)` gives `"H"`.',
    starter: `def hex_part(piece):
    parts = []
    for byte in piece:
        parts.append("00")            # two hex digits: format(byte, "02X")
    return " ".join(parts)


def text_part(piece):
    text = ""
    for byte in piece:
        text = text + "."
    return text


def line(at, piece):
    return format(at, "04d")


def dump(data, width):
    lines = []
    lines.append(line(0, data))       # everything in one line: not yet cut
    return lines
`,
    solution: `def hex_part(piece):
    parts = []
    for byte in piece:
        parts.append(format(byte, "02X"))
    return " ".join(parts)


def text_part(piece):
    text = ""
    for byte in piece:
        if 32 <= byte <= 126:
            text = text + chr(byte)
        else:
            text = text + "."
    return text


def line(at, piece):
    return format(at, "04d") + "  " + hex_part(piece) + "  " + text_part(piece)


def dump(data, width):
    lines = []
    for at in range(0, len(data), width):
        lines.append(line(at, data[at:at + width]))
    return lines
`,
    hints: ['`text_part` needs an `if` inside the loop: `if 32 <= byte <= 126`.', '`line` only joins what the other two give: `… + "  " + hex_part(piece) + "  " + text_part(piece)`.', '`range(0, len(data), width)` gives the places where a line begins, and `data[at:at + width]` is its piece. The last one is simply shorter.'],
    cases: [c('hex_part(b"Hi")', '48 69', 'the first piece, alone'), c('hex_part(bytes([5, 255]))', '05 FF', 'always two digits'), c('text_part(bytes([72, 105, 10, 200]))', 'Hi..', 'no character for 10 and 200'), c('line(8, b"Hi")', '0008  48 69  Hi', 'the pieces joined'), c('dump(b"ABCDE", 2)', ['0000  41 42  AB', '0002  43 44  CD', '0004  45  E'], 'the last line is shorter'), c('dump(b"ABCD", 2)', ['0000  41 42  AB', '0002  43 44  CD'], 'no empty line at the end'), c('dump(b"", 8)', [], 'no bytes, no lines')],
  },
  repair: {
    title: 'Three broken programs',
    prompt: 'Each of these is wrong for some input. Find it before you change anything: choose a small input, say what you **expect**, press Run, and compare.\n\n- `total_to(n)`: 1 + 2 + … up to **and with** `n`.\n- `biggest(numbers)`: the biggest number of a list that isn\'t empty.\n- `grade(score)`: `"A"` from 90, `"B"` from 80, `"C"` from 70, otherwise `"keep going"`.\n\nA `print` inside the loop shows the state at every turn.',
    starter: `def total_to(n):
    total = 0
    for i in range(n):
        total = total + i
    return total


def biggest(numbers):
    best = 0
    for n in numbers:
        if n > best:
            best = n
    return best


def grade(score):
    if score >= 70:
        return "C"
    elif score >= 80:
        return "B"
    elif score >= 90:
        return "A"
    else:
        return "keep going"
`,
    solution: `def total_to(n):
    total = 0
    for i in range(n + 1):        # range stops before its end
        total = total + i
    return total


def biggest(numbers):
    best = numbers[0]             # a number from the list, not one we made up
    for n in numbers:
        if n > best:
            best = n
    return best


def grade(score):
    if score >= 90:               # the first true test wins, so the strictest goes first
        return "A"
    elif score >= 80:
        return "B"
    elif score >= 70:
        return "C"
    else:
        return "keep going"
`,
    hints: ['Try `total_to(1)`. You expect 1. Which values does `i` take?', 'Try `biggest([-5, -2])`. Where does the wrong answer come from? It isn\'t even in the list.', 'Try `grade(95)`. The tests are asked from the top, and the first one that is true ends it.'],
    cases: [c('total_to(4)', 10, '1 + 2 + 3 + 4'), c('total_to(1)', 1, 'the smallest useful test'), c('total_to(0)', 0, 'nothing to add'), c('biggest([3, 41, 12])', 41, 'this one worked before'), c('biggest([-5, -2, -9])', -2, 'all below zero'), c('biggest([7])', 7, 'only one'), c('grade(95)', 'A', 'the best'), c('grade(80)', 'B', 'exactly on the line'), c('grade(79)', 'C', 'just below it'), c('grade(12)', 'keep going', 'none of them')],
  },
  holders: {
    title: 'A letter counter and a bracket checker',
    prompt: '- `count(items)`: a dictionary that says how often each item occurs.\n- `most_common(text)`: the character that occurs most often. If several do, the one that comes first in the text. For an empty text, `None`.\n- `balanced(text)`: `True` when every `(`, `[` and `{` is closed by its own partner, in the right order.\n\n`counts.get(item, 0)` gives the count so far, or 0 if the item isn\'t there. `pile.append(x)` puts something on top, `pile.pop()` takes the top one off and gives it to you.',
    starter: `def count(items):
    counts = {}
    for item in items:
        counts[item] = 1               # and if it is there already?
    return counts


def most_common(text):
    return text[0]


PARTNER = {")": "(", "]": "[", "}": "{"}

def balanced(text):
    pile = []
    for character in text:
        if character in "([{":
            pile.append(character)
        elif character in PARTNER:
            pile.pop()                 # whatever is on top?
    return True
`,
    solution: `def count(items):
    counts = {}
    for item in items:
        counts[item] = counts.get(item, 0) + 1
    return counts


def most_common(text):
    counts = count(text)
    best = None
    for character in text:
        if best is None or counts[character] > counts[best]:
            best = character
    return best


PARTNER = {")": "(", "]": "[", "}": "{"}

def balanced(text):
    pile = []
    for character in text:
        if character in "([{":
            pile.append(character)
        elif character in PARTNER:
            if len(pile) == 0:
                return False           # closed, but never opened
            if pile.pop() != PARTNER[character]:
                return False           # the wrong one is on top
    return len(pile) == 0              # anything left was never closed
`,
    hints: ['`counts[item] = counts.get(item, 0) + 1` covers both the first time and all others.', '`most_common`: call `count(text)` once, then go through the text and keep the best so far. Start with `best = None`.', '`balanced` can fail in three ways: the pile is empty when something closes, the wrong bracket is on top, or something is left at the end.'],
    cases: [c('count("banana")', { b: 1, a: 3, n: 2 }, 'six letters, three kinds'), c('count([])', {}, 'nothing to count'), c('count([7, 7, 7])[7]', 3, 'it works for numbers too'), c('most_common("banana")', 'a', 'three times'), c('most_common("xyyx")', 'x', 'both twice, and x comes first'), c('most_common("")', null, 'an empty text has none'), c('balanced("f(a[1], (b))")', true, 'all in order'), c('balanced("(]")', false, 'the wrong partner'), c('balanced("([)]")', false, 'crossed over'), c('balanced(")(")', false, 'closed before it was opened'), c('balanced("((")', false, 'never closed'), c('balanced("")', true, 'nothing is wrong here')],
  },
  search: {
    title: 'Two ways to find a number',
    prelude: DISK,
    prompt: 'Both functions get a list and a number, and give its place, or `None` if it isn\'t there.\n\n- `from_the_front(items, target)` looks at one after the other. The list may be in any order.\n- `by_halving(items, target)` needs a sorted list. It keeps two places, `low` and `high`: the number can only be between them. Look at each item **once** in a turn, by keeping it in a variable.\n\n`looks_at(by_halving, list(range(1000)), 777)` is the lab\'s helper. It counts how often your function looks into the list.',
    call: 'looks_at(by_halving, list(range(1000)), 777)',
    starter: `def from_the_front(items, target):
    for place in range(len(items)):
        if items[place] == target:
            return place
    return None


def by_halving(items, target):
    low = 0
    high = len(items) - 1
    while low <= high:
        middle = (low + high) // 2
        value = items[middle]
        if value == target:
            return middle
        return None                    # not here. Is it to the left, or to the right?
    return None
`,
    solution: `def from_the_front(items, target):
    for place in range(len(items)):
        if items[place] == target:
            return place
    return None


def by_halving(items, target):
    low = 0
    high = len(items) - 1
    while low <= high:
        middle = (low + high) // 2
        value = items[middle]
        if value == target:
            return middle
        if value < target:
            low = middle + 1           # too small: everything up to the middle is out
        else:
            high = middle - 1          # too big: the middle and all after it are out
    return None                        # low has passed high, so nothing is left
`,
    hints: ['If the value in the middle is too small, the target can only be to the right: `low = middle + 1`.', 'If it is too big, `high = middle - 1`.', 'The `+ 1` and `- 1` matter: the middle has been looked at. Without them the loop may never end.'],
    cases: [c('from_the_front([8, 3, 9, 5], 9)', 2, 'any order will do'), c('by_halving([2, 5, 8, 12, 16, 23, 38], 23)', 5, 'the lesson\'s list'), c('by_halving([2, 5, 8, 12, 16, 23, 38], 2)', 0, 'the first'), c('by_halving([2, 5, 8, 12, 16, 23, 38], 38)', 6, 'the last'), c('by_halving([2, 5, 8], 6)', null, 'not in the list'), c('by_halving([], 6)', null, 'an empty list'), c('looks_at(from_the_front, list(range(100000)), 99999)', 100000, 'one look for each'), c('looks_at(by_halving, list(range(100000)), 99999)', 17, 'seventeen looks')],
  },
  folders: {
    title: 'Folders in folders',
    prelude: DISK,
    call: 'size(HOME)',
    prompt: 'A folder is a dictionary. Each name leads either to a number, the size of a **file**, or to another dictionary, a **folder**.\n\n- `countdown(n)`: the list `[n, n - 1, …, 1]`, made by a function that calls itself.\n- `size(folder)`: the size of all the files in it, at every depth.\n- `depth(folder)`: 1 for a folder with only files, and one more for each folder inside another.\n\n`isinstance(value, dict)` tells you whether it is a folder. `HOME` is the folder from the picture above.',
    starter: `def countdown(n):
    if n == 0:
        return []                      # the case where it stops
    return [n]                         # and the smaller problem?


def size(folder):
    total = 0
    for name, value in folder.items():
        if isinstance(value, dict):
            pass                       # a folder: the same question again
        else:
            total = total + value
    return total


def depth(folder):
    return 1
`,
    solution: `def countdown(n):
    if n == 0:
        return []
    return [n] + countdown(n - 1)


def size(folder):
    total = 0
    for name, value in folder.items():
        if isinstance(value, dict):
            total = total + size(value)
        else:
            total = total + value
    return total


def depth(folder):
    deepest = 0
    for name, value in folder.items():
        if isinstance(value, dict):
            deepest = max(deepest, depth(value))
    return 1 + deepest
`,
    hints: ['`countdown(3)` is `[3]` and then `countdown(2)`.', 'Trust the function: `size(value)` gives the size of the folder inside. Add it to `total`.', '`depth`: the deepest folder inside, plus 1 for this one. With no folder inside, the deepest is 0.'],
    cases: [c('countdown(3)', [3, 2, 1], 'three calls and one that stops'), c('countdown(0)', [], 'stops at once'), c('size(HOME)', 1010, '300 + 500 + 200 + 10'), c('size({})', 0, 'an empty folder'), c('size({"a": {"b": {"c": {"d": 5}}}})', 5, 'four deep'), c('depth({"a.txt": 1})', 1, 'only files'), c('depth(HOME)', 3, 'home, photos, trip'), c('depth({"a": {}, "b": {"c": {}}})', 3, 'the deepest one counts')],
  },
  sorting: {
    title: 'Sort, and count the work',
    prompt: 'Each function gives two things: the sorted list, and how many times it **compared** two items.\n\n- `selection_sort(items)`: find the smallest of what is left, and move it to the front.\n- `merge(a, b)`: join two **sorted** lists into one.\n- `merge_sort(items)`: split in half, sort each half, and merge.\n\n**Press Run**, then change 200 to 400 and see how each count grows.',
    call: 'try_both(200)',
    starter: `import random


def selection_sort(items):
    items = items.copy()                    # leave the caller's list alone
    compared = 0
    for i in range(len(items)):
        smallest = i
        for j in range(i + 1, len(items)):
            compared = compared + 1
            if items[j] < items[smallest]:
                smallest = j
        items[i], items[smallest] = items[smallest], items[i]
    return items, compared


def merge(a, b):
    result = []
    compared = 0
    i = 0
    j = 0
    while i < len(a) and j < len(b):
        compared = compared + 1
        result.append(a[i])                 # always from a?
        i = i + 1
    return result + a[i:] + b[j:], compared


def merge_sort(items):
    if len(items) <= 1:
        return items, 0                     # one item is sorted
    middle = len(items) // 2
    left, work_left = items[:middle], 0     # half of it, but not sorted yet
    right, work_right = items[middle:], 0
    both, work = merge(left, right)
    return both, work_left + work_right + work


def try_both(size):
    items = random.sample(range(10000), size)
    return "selection", selection_sort(items)[1], "merge", merge_sort(items)[1]
`,
    solution: `import random


def selection_sort(items):
    items = items.copy()                    # leave the caller's list alone
    compared = 0
    for i in range(len(items)):
        smallest = i
        for j in range(i + 1, len(items)):
            compared = compared + 1
            if items[j] < items[smallest]:
                smallest = j
        items[i], items[smallest] = items[smallest], items[i]
    return items, compared


def merge(a, b):
    result = []
    compared = 0
    i = 0
    j = 0
    while i < len(a) and j < len(b):
        compared = compared + 1
        if a[i] <= b[j]:
            result.append(a[i])
            i = i + 1
        else:
            result.append(b[j])
            j = j + 1
    return result + a[i:] + b[j:], compared


def merge_sort(items):
    if len(items) <= 1:
        return items, 0
    middle = len(items) // 2
    left, work_left = merge_sort(items[:middle])
    right, work_right = merge_sort(items[middle:])
    both, work = merge(left, right)
    return both, work_left + work_right + work


def try_both(size):
    items = random.sample(range(10000), size)
    return "selection", selection_sort(items)[1], "merge", merge_sort(items)[1]
`,
    hints: ['In `merge`, compare `a[i]` with `b[j]`. Take the smaller one, and move on only in the list you took it from.', 'When one list is used up, the rest of the other is sorted already. The last line adds it.', '`merge_sort` calls itself for each half: `left, work_left = merge_sort(items[:middle])`.'],
    cases: [c('selection_sort([5, 2, 8, 1])', [[1, 2, 5, 8], 6], '3 + 2 + 1 comparisons'), c('merge([1, 4, 9], [2, 3, 10])', [[1, 2, 3, 4, 9, 10], 5], 'the 10 is left over'), c('merge([], [1, 2])', [[1, 2], 0], 'nothing to compare'), c('merge_sort([38, 27, 43, 3, 9, 82, 10])[0]', [3, 9, 10, 27, 38, 43, 82], 'seven numbers'), c('merge_sort([4, 3, 2, 1])', [[1, 2, 3, 4], 4], '1 + 1 + 2 comparisons'), c('merge_sort([])', [[], 0], 'an empty list'), c('merge_sort([2, 2, 1])[0]', [1, 2, 2], 'the same number twice'), c('selection_sort(list(range(500)))[1]', 124750, '500 × 499 ÷ 2'), c('merge_sort(list(range(500, 0, -1)))[1] < 5000', true, 'for the same 500 numbers')],
  },
}
