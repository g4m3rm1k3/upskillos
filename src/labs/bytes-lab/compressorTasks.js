// The Python of the part on a compressor of one's own. See tasks.js for how a task is made.
const c = (call, expected, why) => ({ call, expected, why })

const SAMPLES = `
import zlib as _zlib

def good_pack(data):
    return _zlib.compress(data)

def good_unpack(data):
    return _zlib.decompress(data)

def bad_pack(data):
    """Forgets how long a run of zeros at the end was."""
    return data.rstrip(b"\\x00")

def bad_unpack(data):
    return data
`
const DATA = `
import math, zlib

def _randoms(count):
    s, out = 2463534242, []
    for step in range(count):
        s = (s ^ (s << 13)) & 0xFFFFFFFF
        s = s ^ (s >> 17)
        s = (s ^ (s << 5)) & 0xFFFFFFFF
        out.append(s)
    return out

_RANDOM = _randoms(7000)

def _jitter(i, span):
    return _RANDOM[i] // 65536 % span

def _wave(i, turns, height):
    return round(height * math.sin(2 * math.pi * i / turns))

TEMPERATURES = [1500 + _wave(i, 288, 800) + _jitter(i, 9) - 4 for i in range(1000)]
MUSIC = [32768 + _wave(i, 100, 9000) + _wave(i, 67, 4000) for i in range(1000)]
CLOCK = [100 + i * 60 + _jitter(i, 3) for i in range(1000)]
NOISE = [_jitter(i, 256) * 256 + _jitter(i + 5000, 256) for i in range(1000)]
HARD = [[], [5], [65535], [0, 65535, 0, 65535], [7] * 100, list(range(17)), NOISE[:33]]

def raw(values):
    """The numbers as they are: two bytes each."""
    return b"".join(v.to_bytes(2, "big") for v in values)

def zip_size(values):
    return len(zlib.compress(raw(values), 9))

def png_like_size(values):
    """Differences in each byte first, then ZIP's method: what a PNG does with a row."""
    data = raw(values)
    return len(zlib.compress(bytes((data[i] - (data[i - 2] if i > 1 else 0)) % 256 for i in range(len(data))), 9))
`
const DESIGN = `def errors(values):
    result = []
    last = 0
    for value in values:
        result.append(value - last)
        last = value
    return result


def values_from(misses):
    values = []
    last = 0
    for miss in misses:
        last = last + miss
        values.append(last)
    return values


def fold(n):
    if n >= 0:
        return 2 * n
    return -2 * n - 1


def unfold(n):
    if n % 2 == 1:
        return -(n + 1) // 2
    return n // 2


def width(numbers):
    return max(numbers).bit_length()


def pack(values):
    folded = [fold(miss) for miss in errors(values)]
    bits = format(len(values), "016b")
    for at in range(0, len(folded), 16):
        group = folded[at:at + 16]
        w = width(group)
        bits = bits + format(w, "05b")
        if w > 0:
            for n in group:
                bits = bits + format(n, "0" + str(w) + "b")
    return to_bytes(bits)


def unpack(data):
    bits = "".join(format(byte, "08b") for byte in data)
    count = int(bits[:16], 2)
    at = 16
    folded = []
    while len(folded) < count:
        w = int(bits[at:at + 5], 2)
        at = at + 5
        for i in range(min(16, count - len(folded))):
            if w == 0:
                folded.append(0)
            else:
                folded.append(int(bits[at:at + w], 2))
                at = at + w
    return values_from([unfold(n) for n in folded])


def to_bytes(bits):
    """A text of 0 and 1 as bytes. Zeros fill up the last one."""
    while len(bits) % 8 != 0:
        bits = bits + "0"
    return bytes(int(bits[i:i + 8], 2) for i in range(0, len(bits), 8))
`

export const COMPRESSOR_TASKS = {
  bench: {
    title: 'A test bench for compressors',
    prelude: SAMPLES,
    call: 'speed(good_pack, b"the cat sat on the mat. " * 5000)',
    prompt: '- `ratio(before, after)`: the size of `before` divided by the size of `after`.\n- `percent_saved(before, after)`: how many percent smaller, rounded to a whole number.\n- `failures(pack, unpack, samples)`: a list of the samples that **don\'t** come back exactly. An empty list is what you want.\n- `weissman(r, t, standard_r, standard_t)`: the score.\n\n`speed(pack, data)` is there already, to measure the time. The lab brings `good_pack`, `good_unpack`, `bad_pack` and `bad_unpack` to try your bench on.\n\n`math.log(x)` is the logarithm. Which kind doesn\'t matter here, because one is divided by another.',
    starter: `import math
import time


def ratio(before, after):
    return len(after) / len(before)


def percent_saved(before, after):
    return 0


def failures(pack, unpack, samples):
    wrong = []
    for sample in samples:
        pack(sample)                      # and back again?
    return wrong


def weissman(r, t, standard_r, standard_t):
    return r / standard_r                 # and the time?


def speed(pack, data):
    """Milliseconds for one go, the average of ten."""
    start = time.perf_counter()
    for go in range(10):
        pack(data)
    return round((time.perf_counter() - start) * 1000 / 10, 2)
`,
    solution: `import math
import time


def ratio(before, after):
    return len(before) / len(after)


def percent_saved(before, after):
    return round(100 * (len(before) - len(after)) / len(before))


def failures(pack, unpack, samples):
    wrong = []
    for sample in samples:
        if unpack(pack(sample)) != sample:
            wrong.append(sample)
    return wrong


def weissman(r, t, standard_r, standard_t):
    return r / standard_r * math.log(standard_t) / math.log(t)


def speed(pack, data):
    """Milliseconds for one go, the average of ten."""
    start = time.perf_counter()
    for go in range(10):
        pack(data)
    return round((time.perf_counter() - start) * 1000 / 10, 2)
`,
    hints: ['The ratio is old ÷ new, so that a bigger number is better.', '`failures`: `if unpack(pack(sample)) != sample`.', 'The score: `r / standard_r * math.log(standard_t) / math.log(t)`.'],
    cases: [c('ratio(bytes(1000), bytes(250))', 4, 'four times smaller'), c('ratio(bytes(10), bytes(20))', 0.5, 'it got bigger'), c('percent_saved(bytes(1000), bytes(250))', 75, 'three quarters are gone'), c('percent_saved(bytes(10), bytes(12))', -20, 'it got bigger'), c('failures(good_pack, good_unpack, [b"", b"a", bytes(1000), bytes(range(256))])', [], 'all of them come back'), c('[len(s) for s in failures(bad_pack, bad_unpack, [b"abc", b"abc\\x00", b"", bytes(3)])]', [4, 3], 'two don\'t: zeros at the end are lost'), c('weissman(3, 20, 3, 20)', 1, 'the standard itself'), c('weissman(6, 20, 3, 20)', 2, 'twice the ratio in the same time'), c('weissman(3, 10000, 3, 100)', 0.5, 'the same ratio, and the logarithm of the time is double')],
  },
  design: {
    title: 'A compressor for measurements',
    prelude: DATA,
    call: 'len(pack(TEMPERATURES)), zip_size(TEMPERATURES)',
    prompt: 'The data are whole numbers from 0 to 65,535, such as temperatures in hundredths of a degree. As they are, each takes two bytes. The plan, step by step:\n\n1. `errors(values)`: each value minus the one before it. For the first, the one before counts as 0. `values_from(misses)` goes back.\n2. `fold(n)` turns 0, −1, 1, −2, 2 into 0, 1, 2, 3, 4. `unfold(n)` goes back.\n3. `width(numbers)`: the bits that the biggest number of a list needs. `n.bit_length()` gives it for one number; for 0 it is 0.\n4. `pack(values)`: 16 bits for how many values there are. Then groups of 16: five bits for the width, and each number in that many bits. If the width is 0, nothing follows.\n\n`unpack` and `to_bytes` are written for you. Read `unpack`, because it tells you exactly what `pack` has to produce. `format(n, "0" + str(w) + "b")` writes `n` in `w` bits.',
    starter: `def errors(values):
    return values                          # minus the one before


def values_from(misses):
    return misses


def fold(n):
    return n                               # and if it is negative?


def unfold(n):
    return n


def width(numbers):
    return 16


def pack(values):
    folded = [fold(miss) for miss in errors(values)]
    bits = format(len(values), "016b")
    for at in range(0, len(folded), 16):
        group = folded[at:at + 16]
        # five bits for the width, then each number in that many bits
    return to_bytes(bits)


def unpack(data):
    bits = "".join(format(byte, "08b") for byte in data)
    count = int(bits[:16], 2)
    at = 16
    folded = []
    while len(folded) < count and at < len(bits):
        w = int(bits[at:at + 5], 2)
        at = at + 5
        for i in range(min(16, count - len(folded))):
            if w == 0:
                folded.append(0)
            else:
                folded.append(int(bits[at:at + w], 2))
                at = at + w
    return values_from([unfold(n) for n in folded])


def to_bytes(bits):
    """A text of 0 and 1 as bytes. Zeros fill up the last one."""
    while len(bits) % 8 != 0:
        bits = bits + "0"
    return bytes(int(bits[i:i + 8], 2) for i in range(0, len(bits), 8))
`,
    solution: DESIGN,
    hints: ['`errors` keeps the value before in a variable, `last`, that starts at 0. `values_from` adds each error to `last`.', '`fold`: `2 * n` for zero and above, `-2 * n - 1` below. `unfold`: odd numbers came from below zero.', '`width(numbers)` is `max(numbers).bit_length()`.', 'In `pack`: `bits = bits + format(w, "05b")`, and if `w > 0`, for each `n` add `format(n, "0" + str(w) + "b")`.'],
    cases: [c('errors([100, 103, 101])', [100, 3, -2], 'the first one minus 0'), c('values_from([100, 3, -2])', [100, 103, 101], 'and back'), c('[fold(n) for n in (0, -1, 1, -2, 2)]', [0, 1, 2, 3, 4], 'small stays small'), c('[unfold(fold(n)) for n in (-300, -1, 0, 1, 300)]', [-300, -1, 0, 1, 300], 'and back'), c('width([3, 9, 0])', 4, '9 needs four bits'), c('width([0, 0])', 0, 'nothing to write'), c('list(pack([0, 0, 0]))', [0, 3, 0], '16 bits for the count, 5 for the width'), c('[unpack(pack(v)) == v for v in HARD]', [true, true, true, true, true, true, true], 'the hard cases all come back'), c('unpack(pack(TEMPERATURES)) == TEMPERATURES', true, 'every reading'), c('len(pack(TEMPERATURES)) < zip_size(TEMPERATURES)', true, 'smaller than ZIP makes them')],
  },
  contest: {
    title: 'Your compressor against ZIP',
    prelude: DATA,
    call: 'scoreboard()',
    prompt: 'Now it is yours. Write `pack(values)` and `unpack(data)` **any way you like**. The rules:\n\n- Every list of up to 1,000 whole numbers from 0 to 65,535 must come back exactly.\n- On `TEMPERATURES`, `MUSIC` and `CLOCK` you must be smaller than ZIP, and smaller than differences followed by ZIP, which is what PNG does.\n- On `NOISE` you may be at most 10 percent bigger than two bytes for each number.\n\n**Press Run for the score board.** It works from the start, and it shows that the first version saves nothing.\n\nIdeas, from easy to hard: store differences in groups with their own width. Guess "on in a line": twice the last value minus the one before that. Try several guesses, take the shortest, and say in the first byte which one it was. Change the size of the groups.',
    starter: `def pack(values):
    return raw(values)                     # two bytes each: nothing saved


def unpack(data):
    values = []
    for i in range(0, len(data), 2):
        values.append(int.from_bytes(data[i:i + 2], "big"))
    return values


def scoreboard():
    for name, values in [("temperatures", TEMPERATURES), ("music", MUSIC), ("clock", CLOCK), ("noise", NOISE)]:
        right = "comes back" if unpack(pack(values)) == values else "IS WRONG"
        print(f"{name:13} yours {len(pack(values)):5}   zip {zip_size(values):5}   differences, then zip {png_like_size(values):5}   {right}")
`,
    solution: `GROUP = 16


def guess(kind, values, i):
    """What the next value should be, from the ones before it."""
    if kind == 0 or i == 0:
        return 0
    if kind == 1 or i == 1:
        return values[i - 1]                           # the same again
    return 2 * values[i - 1] - values[i - 2]           # on in a line


def fold(n):
    return 2 * n if n >= 0 else -2 * n - 1


def unfold(n):
    return -(n + 1) // 2 if n % 2 == 1 else n // 2


def pack_with(kind, values):
    parts = [format(kind, "02b"), format(len(values), "016b")]
    folded = [fold(values[i] - guess(kind, values, i)) for i in range(len(values))]
    for at in range(0, len(folded), GROUP):
        group = folded[at:at + GROUP]
        w = max(group).bit_length()
        parts.append(format(w, "05b"))
        if w > 0:
            for n in group:
                parts.append(format(n, "0" + str(w) + "b"))
    bits = "".join(parts)
    bits = bits + "0" * (-len(bits) % 8)
    return bytes(int(bits[i:i + 8], 2) for i in range(0, len(bits), 8))


def pack(values):
    return min([pack_with(kind, values) for kind in (0, 1, 2)], key=len)      # the shortest of three


def unpack(data):
    bits = "".join(format(byte, "08b") for byte in data)
    kind = int(bits[:2], 2)
    count = int(bits[2:18], 2)
    at = 18
    values = []
    while len(values) < count:
        w = int(bits[at:at + 5], 2)
        at = at + 5
        for step in range(min(GROUP, count - len(values))):
            miss = 0
            if w > 0:
                miss = unfold(int(bits[at:at + w], 2))
                at = at + w
            values.append(guess(kind, values, len(values)) + miss)
    return values


def scoreboard():
    for name, values in [("temperatures", TEMPERATURES), ("music", MUSIC), ("clock", CLOCK), ("noise", NOISE)]:
        right = "comes back" if unpack(pack(values)) == values else "IS WRONG"
        print(f"{name:13} yours {len(pack(values)):5}   zip {zip_size(values):5}   differences, then zip {png_like_size(values):5}   {right}")
`,
    hints: ['Begin with the compressor of the last lesson. It wins on the temperatures, and you know that it works.', '`2 * values[i - 1] - values[i - 2]` guesses that the values go on in a line. It is very good for music and for a clock.', 'Write a function `pack_with(kind, values)` that stores `kind` in front. `pack` calls it for each kind and takes the shortest: `min(versions, key=len)`.', 'The reader makes the same guess from the values it has already restored. So `guess` must only look at places before `i`.'],
    cases: [c('[unpack(pack(v)) == v for v in HARD]', [true, true, true, true, true, true, true], 'the hard cases come back'), c('[unpack(pack(v)) == v for v in (TEMPERATURES, MUSIC, CLOCK, NOISE)]', [true, true, true, true], 'and so does the data'), c('len(pack(TEMPERATURES)) < min(zip_size(TEMPERATURES), png_like_size(TEMPERATURES))', true, 'smaller than both on the temperatures'), c('len(pack(MUSIC)) < min(zip_size(MUSIC), png_like_size(MUSIC))', true, 'on the music'), c('len(pack(CLOCK)) < min(zip_size(CLOCK), png_like_size(CLOCK))', true, 'and on the clock'), c('len(pack(NOISE)) <= 2200', true, 'noise can\'t be packed, and hardly grows')],
  },
}
