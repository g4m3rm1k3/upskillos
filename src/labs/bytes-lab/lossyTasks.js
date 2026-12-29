// The Python of the part on leaving things out. See tasks.js for how a task is made. numpy is loaded by
// the worker when a program imports it.
const c = (call, expected, why) => ({ call, expected, why })

const SCENE = `
import math

def make_scene():
    """A moon, a hill and a house: 64 rows of 64 dots."""
    picture = []
    for y in range(64):
        row = []
        for x in range(64):
            if 40 <= x < 54 and 34 <= y < 48:
                row.append(245 if 44 <= x < 49 and 38 <= y < 43 else 70)
            elif y > 46 + 5 * math.sin(x / 9):
                row.append(110 + (x * 5 + y * 3) % 17)
            elif (x - 16) ** 2 + (y - 16) ** 2 < 64:
                row.append(235)
            else:
                row.append(60 + y + x // 4)
        picture.append(row)
    return picture

SCENE = make_scene()

def as_dots(table):
    """Any table of numbers as a picture: whole numbers from 0 to 255."""
    return [[max(0, min(255, round(float(v)))) for v in row] for row in table]
`
const BLOCKS = `${SCENE}
COS = [[math.cos((i + 0.5) * k * math.pi / 8) for i in range(8)] for k in range(8)]

def _turn(grid):
    return [list(row) for row in zip(*grid)]

def _amounts(row):
    return [sum(v * c for v, c in zip(row, COS[k])) * (2 if k else 1) / 8 for k in range(8)]

def _from(amounts):
    return [sum(a * COS[k][i] for k, a in enumerate(amounts)) for i in range(8)]

def block_amounts(block):
    """How much of each of the 64 wave patterns is in a block of 8 by 8 dots."""
    return _turn([_amounts(row) for row in _turn([_amounts(row) for row in block])])

def block_from(amounts):
    """The block back from its 64 amounts."""
    return [_from(row) for row in _turn([_from(row) for row in _turn(amounts)])]

def mean_error(a, b):
    return sum(abs(v - w) for r, s in zip(a, b) for v, w in zip(r, s)) / (len(a) * len(a[0]))
`
const PLAY = `
import math

class Sound:
    """What play() gives. The page draws it and plays it."""
    def __init__(self, heights, rate):
        self.heights = heights
        self.rate = rate
    def __repr__(self):
        return f"a sound of {len(self.heights)} samples, {self.rate} a second"

def play(heights, rate):
    return Sound(heights, rate)

def mix(tones, seconds, rate):
    """The samples of several tones at once. A tone is (frequency, loudness)."""
    return [sum(loud * math.sin(2 * math.pi * f * i / rate) for f, loud in tones) for i in range(int(seconds * rate))]
`

export const LOSSY_TASKS = {
  machine: {
    title: 'A grid as a machine',
    prompt: 'First by hand, with loops:\n\n- `times(grid, values)`: one number for each row of the grid. Multiply the row and the list item by item, and add.\n- `every_dot(grid, picture)`: `times` for each dot of a colour picture. A dot is `(red, green, blue)`. Round the results to whole numbers and hold them between 0 and 255.\n\nThen with **NumPy**, a library that works on whole grids at once:\n\n- `brighter(picture, amount)`: add `amount` to every number, held between 0 and 255. `np.array(picture)` makes a grid, `grid + 5` adds 5 everywhere, `np.clip(grid, 0, 255)` holds it, and `.tolist()` makes a list again.\n\n**Press Run to see `SWAP`**, then try `OLD_PHOTO`.',
    draws: 'picture',
    call: 'every_dot(SWAP, STRIPES)',
    starter: `import numpy as np

SWAP = [[0, 0, 1],            # the new red is the old blue
        [0, 1, 0],
        [1, 0, 0]]
OLD_PHOTO = [[0.39, 0.77, 0.19],
             [0.35, 0.69, 0.17],
             [0.27, 0.53, 0.13]]
STRIPES = [[(230, 40 + y * 6, 30) if x < 8 else (40, 160, 60 + y * 6) if x < 16 else (250, 220, y * 8) for x in range(24)] for y in range(24)]


def times(grid, values):
    result = []
    for row in grid:
        total = 0
        for i in range(len(values)):
            total = total + values[i]          # and what does the grid say?
        result.append(total)
    return result


def every_dot(grid, picture):
    result = []
    for row in picture:
        new_row = []
        for dot in row:
            new_row.append(dot)
        result.append(new_row)
    return result


def brighter(picture, amount):
    grid = np.array(picture)
    return grid.tolist()
`,
    solution: `import numpy as np

SWAP = [[0, 0, 1],            # the new red is the old blue
        [0, 1, 0],
        [1, 0, 0]]
OLD_PHOTO = [[0.39, 0.77, 0.19],
             [0.35, 0.69, 0.17],
             [0.27, 0.53, 0.13]]
STRIPES = [[(230, 40 + y * 6, 30) if x < 8 else (40, 160, 60 + y * 6) if x < 16 else (250, 220, y * 8) for x in range(24)] for y in range(24)]


def times(grid, values):
    result = []
    for row in grid:
        total = 0
        for i in range(len(values)):
            total = total + row[i] * values[i]
        result.append(total)
    return result


def every_dot(grid, picture):
    result = []
    for row in picture:
        new_row = []
        for dot in row:
            new_dot = []
            for value in times(grid, dot):
                new_dot.append(max(0, min(255, round(value))))
            new_row.append(new_dot)
        result.append(new_row)
    return result


def brighter(picture, amount):
    grid = np.array(picture)
    return np.clip(grid + amount, 0, 255).tolist()
`,
    hints: ['In `times`: `total = total + row[i] * values[i]`.', '`every_dot`: `times(grid, dot)` gives three numbers. Round and hold each.', '`np.clip(grid + amount, 0, 255).tolist()`, without a single loop.'],
    cases: [c('times([[2, 0], [0, 3]], [1, 1])', [2, 3], 'twice across, three times up'), c('times([[0, -1], [1, 0]], [5, 2])', [-2, 5], 'a quarter turn'), c('times([[1, 2, 3]], [10, 10, 10])', [60], 'three in, one out'), c('every_dot(SWAP, [[(1, 2, 3)]])', [[[3, 2, 1]]], 'red and blue change places'), c('every_dot(OLD_PHOTO, [[(255, 255, 255)]])', [[[255, 255, 237]]], 'white turns yellowish; 344 is held at 255'), c('brighter([[0, 100, 250]], 20)', [[20, 120, 255]], 'every dot at once'), c('brighter([[0, 100, 250]], -20)', [[0, 80, 230]], 'and darker')],
  },
  layers: {
    title: 'Pictures from layers',
    draws: 'picture',
    call: 'add(layer([y * 3 for y in range(32)], [2] * 32), layer([0] * 10 + [1] * 12 + [0] * 10, [0] * 10 + [60] * 12 + [0] * 10))',
    prompt: '- `layer(column, row)`: the table where each place is its number from the column **times** its number from the row.\n- `add(first, second)`: two tables of the same size, added place by place.\n- `is_one_layer(table)`: `True` if some column and row can make it. Take the first row that isn\'t all zeros and compare every other row with it. Two rows `a` and `b` are the same but for their strength when `a[x] * b[y] == a[y] * b[x]` for all places `x` and `y`.\n- `rank(table)`: how many layers it needs. NumPy knows: `np.linalg.matrix_rank(np.array(table))`. Give back an ordinary number with `int(…)`.\n\n**Press Run to see two layers.**',
    starter: `import numpy as np


def layer(column, row):
    table = []
    for c in column:
        table.append(row)                  # the same row each time: how strong?
    return table


def add(first, second):
    return first


def is_one_layer(table):
    base = None
    for row in table:
        if any(row):                       # is there a number that isn't 0?
            base = row
            break
    if base is None:
        return True                        # all zeros: no layer needed
    return True                            # and the other rows?


def rank(table):
    return 1
`,
    solution: `import numpy as np


def layer(column, row):
    table = []
    for c in column:
        new_row = []
        for r in row:
            new_row.append(c * r)
        table.append(new_row)
    return table


def add(first, second):
    table = []
    for y in range(len(first)):
        new_row = []
        for x in range(len(first[y])):
            new_row.append(first[y][x] + second[y][x])
        table.append(new_row)
    return table


def is_one_layer(table):
    base = None
    for row in table:
        if any(row):
            base = row
            break
    if base is None:
        return True
    for row in table:
        for x in range(len(row)):
            for y in range(len(row)):
                if base[x] * row[y] != base[y] * row[x]:
                    return False
    return True


def rank(table):
    return int(np.linalg.matrix_rank(np.array(table)))
`,
    hints: ['Each row of the layer is `row` times one number `c` of the column.', '`is_one_layer` needs three loops: every row, every `x`, every `y`. One pair that doesn\'t fit is enough for `False`.', '`int(np.linalg.matrix_rank(np.array(table)))`.'],
    cases: [c('layer([1, 2, 3], [10, 20, 30, 40])', [[10, 20, 30, 40], [20, 40, 60, 80], [30, 60, 90, 120]], '12 numbers out of 7'), c('add([[1, 2]], [[10, 20]])', [[11, 22]], 'place by place'), c('is_one_layer([[1, 2], [3, 6], [0, 0]])', true, 'once, three times, not at all'), c('is_one_layer([[1, 0], [0, 1]])', false, 'two different rows'), c('is_one_layer([[0, 0], [0, 0]])', true, 'nothing to make'), c('is_one_layer(add(layer([1, 2], [1, 1]), layer([1, 0], [0, 5])))', false, 'two layers'), c('rank([[1, 0], [0, 1]])', 2, 'two are needed'), c('rank(layer([1, 2, 3], [4, 5, 6]))', 1, 'one is enough'), c('rank([[0, 0], [0, 0]])', 0, 'and here none')],
  },
  svd: {
    title: 'Keep the strongest layers',
    prelude: SCENE,
    draws: 'picture',
    call: 'as_dots(rebuild(SCENE, 5))',
    prompt: '`np.linalg.svd(picture, full_matrices=False)` gives three things: `U`, whose columns are the columns of the layers; `S`, the strengths, the strongest first; and `Vt`, whose rows are the rows of the layers. So layer number `k` is `S[k] * np.outer(U[:, k], Vt[k])`. `U[:, k]` means column `k`.\n\n- `rebuild(picture, count)`: the sum of the `count` strongest layers, as a list of lists.\n- `numbers(height, width, count)`: how many numbers have to be stored for that.\n- `error(picture, count)`: how far off a dot is on average. `np.abs(a - b).mean()` does it for two grids.\n- `enough(picture, limit)`: the smallest number of layers with an error of at most `limit`.\n\n`SCENE` is the picture, and `as_dots` rounds a table for the screen. **Press Run**, then try 1, 2, 10 and 20.',
    starter: `import numpy as np


def rebuild(picture, count):
    U, S, Vt = np.linalg.svd(np.array(picture, dtype=float), full_matrices=False)
    total = S[0] * np.outer(U[:, 0], Vt[0])          # only the strongest
    return total.tolist()


def numbers(height, width, count):
    return height * width


def error(picture, count):
    return 0


def enough(picture, limit):
    return 1
`,
    solution: `import numpy as np


def rebuild(picture, count):
    U, S, Vt = np.linalg.svd(np.array(picture, dtype=float), full_matrices=False)
    total = np.zeros(np.shape(picture))
    for k in range(count):
        total = total + S[k] * np.outer(U[:, k], Vt[k])
    return total.tolist()


def numbers(height, width, count):
    return count * (height + width + 1)              # a column, a row and a strength


def error(picture, count):
    return float(np.abs(np.array(picture) - np.array(rebuild(picture, count))).mean())


def enough(picture, limit):
    count = 1
    while error(picture, count) > limit:
        count = count + 1
    return count
`,
    hints: ['Start with `np.zeros(np.shape(picture))` and add one layer after another in a loop.', 'A layer needs `height` numbers for its column, `width` for its row, and 1 for its strength.', '`enough` counts up from 1 while `error(picture, count) > limit`.'],
    cases: [c('rebuild([[1, 2], [2, 4]], 1)', [[1, 2], [2, 4]], 'this one is a single layer'), c('rebuild([[3, 0], [0, 1]], 1)', [[3, 0], [0, 0]], 'the weak one is gone'), c('rebuild([[3, 0], [0, 1]], 2)', [[3, 0], [0, 1]], 'with both it is exact'), c('numbers(64, 64, 5)', 645, 'instead of 4,096'), c('numbers(128, 100, 1)', 229, 'one layer'), c('error([[3, 0], [0, 1]], 1)', 0.25, 'one of four dots is off by 1'), c('error(SCENE, 10) < error(SCENE, 2)', true, 'more layers, less error'), c('enough([[3, 0], [0, 1]], 0.1)', 2, 'one isn\'t enough here'), c('enough(SCENE, 3) < 12', true, 'a few layers do most of it')],
  },
  waves: {
    title: 'Take a row apart into waves',
    prompt: 'A row has 8 dots, and there are 8 waves, number 0 to 7.\n\n- `wave(k)`: the 8 heights of wave `k`. Height number `i` is `math.cos((i + 0.5) * k * math.pi / 8)`.\n- `amount(row, k)`: how much of wave `k` is in the row. Multiply dot by height, add up, and divide by 8. For every wave except number 0, take it twice.\n- `take_apart(row)`: the 8 amounts.\n- `put_together(amounts)`: the row again. Each dot is the sum of all waves at that place, each times its amount.\n- `keep(amounts, count)`: only the first `count` amounts, and 0 for the others.',
    call: '[round(a, 1) for a in take_apart([80, 90, 104, 118, 134, 148, 162, 172])]',
    starter: `import math


def wave(k):
    return [1, 1, 1, 1, 1, 1, 1, 1]         # right for wave 0


def amount(row, k):
    total = 0
    for dot, height in zip(row, wave(k)):   # zip gives one of each at a time
        total = total + dot * height
    return total / 8                        # twice that, unless k is 0


def take_apart(row):
    return [amount(row, 0)]


def put_together(amounts):
    row = []
    for i in range(8):
        row.append(amounts[0])              # only wave 0 so far
    return row


def keep(amounts, count):
    return amounts
`,
    solution: `import math


def wave(k):
    heights = []
    for i in range(8):
        heights.append(math.cos((i + 0.5) * k * math.pi / 8))
    return heights


def amount(row, k):
    total = 0
    for dot, height in zip(row, wave(k)):
        total = total + dot * height
    if k == 0:
        return total / 8
    return 2 * total / 8


def take_apart(row):
    amounts = []
    for k in range(8):
        amounts.append(amount(row, k))
    return amounts


def put_together(amounts):
    row = []
    for i in range(8):
        total = 0
        for k in range(8):
            total = total + amounts[k] * wave(k)[i]
        row.append(total)
    return row


def keep(amounts, count):
    return amounts[:count] + [0] * (8 - count)
`,
    hints: ['`wave` is one loop over `i` from 0 to 7.', '`put_together`: for each place `i`, add `amounts[k] * wave(k)[i]` for all `k`.', '`amounts[:count] + [0] * (8 - count)`.'],
    cases: [c('wave(0)', [1, 1, 1, 1, 1, 1, 1, 1], 'it doesn\'t move at all'), c('[round(h, 2) for h in wave(1)]', [0.98, 0.83, 0.56, 0.2, -0.2, -0.56, -0.83, -0.98], 'half a turn'), c('amount([130] * 8, 0)', 130, 'wave 0 is the average'), c('amount([130] * 8, 3)', 0, 'nothing moves, so no fast waves'), c('amount(wave(3), 3)', 1, 'a wave contains itself once'), c('amount(wave(3), 5)', 0, 'and nothing of the others'), c('put_together(take_apart([80, 90, 104, 118, 134, 148, 162, 172]))', [80, 90, 104, 118, 134, 148, 162, 172], 'exactly back'), c('[round(v) for v in put_together(keep(take_apart([80, 90, 104, 118, 134, 148, 162, 172]), 2))]', [82, 89, 101, 117, 135, 151, 163, 170], 'two numbers instead of eight'), c('keep([1, 2, 3, 4, 5, 6, 7, 8], 3)', [1, 2, 3, 0, 0, 0, 0, 0], 'the first three')],
  },
  jpeg: {
    title: 'A small JPEG',
    prelude: BLOCKS,
    draws: 'picture',
    call: 'as_dots(squash(SCENE, 6))',
    prompt: 'The lab brings two functions. `block_amounts(block)` takes 8 by 8 dots and gives 8 by 8 amounts: slow waves at the top left, the fastest at the bottom right. `block_from(amounts)` goes back.\n\n- `step(j, k, strength)`: how big the steps are for the amount in row `j`, column `k`: `1 + strength * (1 + j + k)`.\n- `store(amounts, strength)`: each amount divided by its step, and rounded.\n- `restore(numbers, strength)`: each number times its step.\n- `squash(picture, strength)`: cut the picture into blocks of 8 by 8, take each through `block_amounts`, `store`, `restore` and `block_from`, and put it back in its place.\n- `not_zero(numbers)`: how many numbers aren\'t 0. Only those cost much.\n\n**Press Run**, then try 0, 2, 20 and 60.',
    starter: `def step(j, k, strength):
    return 1


def store(amounts, strength):
    numbers = []
    for j in range(8):
        row = []
        for k in range(8):
            row.append(round(amounts[j][k]))
        numbers.append(row)
    return numbers


def restore(numbers, strength):
    return numbers


def squash(picture, strength):
    result = [list(row) for row in picture]            # a copy to write into
    for top in range(0, len(picture), 8):
        for left in range(0, len(picture[0]), 8):
            block = [row[left:left + 8] for row in picture[top:top + 8]]
            # through the four functions, and then:
            for y in range(8):
                for x in range(8):
                    result[top + y][left + x] = block[y][x]
    return result


def not_zero(numbers):
    return 64
`,
    solution: `def step(j, k, strength):
    return 1 + strength * (1 + j + k)


def store(amounts, strength):
    numbers = []
    for j in range(8):
        row = []
        for k in range(8):
            row.append(round(amounts[j][k] / step(j, k, strength)))
        numbers.append(row)
    return numbers


def restore(numbers, strength):
    amounts = []
    for j in range(8):
        row = []
        for k in range(8):
            row.append(numbers[j][k] * step(j, k, strength))
        amounts.append(row)
    return amounts


def squash(picture, strength):
    result = [list(row) for row in picture]            # a copy to write into
    for top in range(0, len(picture), 8):
        for left in range(0, len(picture[0]), 8):
            block = [row[left:left + 8] for row in picture[top:top + 8]]
            numbers = store(block_amounts(block), strength)
            block = block_from(restore(numbers, strength))
            for y in range(8):
                for x in range(8):
                    result[top + y][left + x] = block[y][x]
    return result


def not_zero(numbers):
    count = 0
    for row in numbers:
        for number in row:
            if number != 0:
                count = count + 1
    return count
`,
    hints: ['`store` divides by `step(j, k, strength)` before rounding, and `restore` multiplies by the same step.', 'In `squash`: `numbers = store(block_amounts(block), strength)`, then `block = block_from(restore(numbers, strength))`.', 'All the loss happens in one place: the `round` in `store`.'],
    cases: [c('step(0, 0, 2)', 3, 'the slowest wave: small steps'), c('step(7, 7, 2)', 31, 'the fastest: big steps'), c('store([[100] * 8] * 8, 2)[0]', [33, 20, 14, 11, 9, 8, 7, 6], 'the same amount, coarser and coarser'), c('restore([[1] * 8] * 8, 2)[7]', [17, 19, 21, 23, 25, 27, 29, 31], 'and back, times the step'), c('not_zero(store(block_amounts([[130] * 8] * 8), 2))', 1, 'a block of one colour is a single number'), c('mean_error(squash(SCENE, 0), SCENE) < 1', true, 'steps of 1: off by less than 1'), c('mean_error(squash(SCENE, 2), SCENE) < mean_error(squash(SCENE, 20), SCENE)', true, 'bigger steps, bigger error'), c('sum(not_zero(store(block_amounts([r[x:x + 8] for r in SCENE[y:y + 8]]), 6)) for y in range(0, 64, 8) for x in range(0, 64, 8)) < 600', true, 'of 4,096 numbers, few are left')],
  },
  hidden: {
    title: 'Leave out what nobody hears',
    prelude: PLAY,
    call: 'play(mix(heard([(1000, 0.6), (1100, 0.03), (3000, 0.03)]), 1, 8000), 8000)',
    prompt: 'A tone is a pair, `(frequency, loudness)`.\n\n- `loudness(samples, frequency, rate)`: how loud a frequency is in a sound. Multiply each sample by the height of that wave and add up: once with `math.sin`, once with `math.cos`. The two sums together are `math.sqrt(a * a + b * b)`. Times 2, divided by the number of samples.\n- `hides(loud, soft)`: `True` when `loud` is at least 10 times as loud as `soft`, and their frequencies are at most a fifth of the loud one\'s apart.\n- `heard(tones)`: the tones that no other tone hides.\n\n`mix` and `play` are the lab\'s. **Press Run to hear what is kept**, then put `mix([(1000, 0.6), (1100, 0.03), (3000, 0.03)], 1, 8000)` into `play` and compare.',
    starter: `import math


def loudness(samples, frequency, rate):
    a = 0
    b = 0
    for i in range(len(samples)):
        angle = 2 * math.pi * frequency * i / rate
        a = a + samples[i]                     # times the wave at this moment
        b = b + samples[i]
    return 2 * math.sqrt(a * a + b * b) / len(samples)


def hides(loud, soft):
    return False


def heard(tones):
    kept = []
    for tone in tones:
        kept.append(tone)
    return kept
`,
    solution: `import math


def loudness(samples, frequency, rate):
    a = 0
    b = 0
    for i in range(len(samples)):
        angle = 2 * math.pi * frequency * i / rate
        a = a + samples[i] * math.sin(angle)
        b = b + samples[i] * math.cos(angle)
    return 2 * math.sqrt(a * a + b * b) / len(samples)


def hides(loud, soft):
    if loud[1] < 10 * soft[1]:
        return False
    return abs(loud[0] - soft[0]) <= loud[0] / 5


def heard(tones):
    kept = []
    for tone in tones:
        hidden = False
        for other in tones:
            if hides(other, tone):
                hidden = True
        if not hidden:
            kept.append(tone)
    return kept
`,
    hints: ['`a = a + samples[i] * math.sin(angle)`, and `b` with `math.cos`.', '`hides` has two conditions: `loud[1] >= 10 * soft[1]` and `abs(loud[0] - soft[0]) <= loud[0] / 5`.', '`heard`: for each tone, go through all the others and see whether one hides it.'],
    cases: [c('round(loudness(mix([(1000, 0.6), (3000, 0.1)], 0.5, 8000), 1000, 8000), 3)', 0.6, 'found in the mixture'), c('round(loudness(mix([(1000, 0.6), (3000, 0.1)], 0.5, 8000), 3000, 8000), 3)', 0.1, 'the other one too'), c('round(loudness(mix([(1000, 0.6), (3000, 0.1)], 0.5, 8000), 2000, 8000), 3)', 0, 'and this one isn\'t there'), c('hides((1000, 0.6), (1100, 0.03))', true, 'close by and much quieter'), c('hides((1000, 0.6), (3000, 0.03))', false, 'too far away'), c('hides((1000, 0.6), (1100, 0.3))', false, 'not quiet enough'), c('heard([(1000, 0.6), (1100, 0.03), (3000, 0.03)])', [[1000, 0.6], [3000, 0.03]], 'one can go'), c('heard([(500, 0.2)])', [[500, 0.2]], 'a tone doesn\'t hide itself')],
  },
}
