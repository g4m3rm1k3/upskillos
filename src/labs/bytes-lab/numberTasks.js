// The Python of the part on numbers below zero and decimals. See tasks.js for how a task is made.
const c = (call, expected, why) => ({ call, expected, why })

const BITS_OF = `import struct

def bits_of(number):
    """The 64 bits Python keeps for a decimal number, as text."""
    data = struct.pack(">d", number)           # the 8 bytes it is stored in
    return "".join(format(byte, "08b") for byte in data)
`

export const NUMBER_TASKS = {
  add_byte: {
    title: 'Add like a byte',
    prompt: 'Python\'s own whole numbers never run out of room, so you have to make the byte yourself.\n\n`add_byte(a, b)` gives two numbers: what the byte holds, and the lost carry, 0 or 1. `two_bytes(number)` gives the two bytes of a number up to 65,535, the one that counts 256s first. `from_two(high, low)` puts them back together.',
    starter: `def add_byte(a, b):
    total = a + b
    kept = total          # what does a byte keep of it?
    carry = 0
    return kept, carry


def two_bytes(number):
    return 0, number


def from_two(high, low):
    return low
`,
    solution: `def add_byte(a, b):
    total = a + b
    kept = total % 256      # what is left over after the full 256
    carry = total // 256    # how many 256s were lost: 0 or 1
    return kept, carry


def two_bytes(number):
    return number // 256, number % 256


def from_two(high, low):
    return high * 256 + low
`,
    hints: ['A byte loses exactly the bit worth 256. What remains is what is left over after taking out groups of 256.', '`//` counts the full groups of 256 and `%` gives what is left over. Every line you need is made of those two.'],
    cases: [c('add_byte(200, 100)', [44, 1], '300 − 256'), c('add_byte(20, 30)', [50, 0], 'there was room'), c('add_byte(255, 1)', [0, 1], 'all the way round'), c('add_byte(255, 255)', [254, 1], 'the biggest sum loses only one bit'), c('two_bytes(1000)', [3, 232], 'three 256s and 232'), c('two_bytes(200)', [0, 200], 'the first byte is there, and it is 0'), c('from_two(3, 232)', 1000, 'and back')],
  },
  signed_byte: {
    title: 'Bytes below zero',
    prompt: '`to_byte(number)` takes a number from −128 to 127 and gives the byte, 0 to 255, that stands for it. `from_byte(byte)` goes back. `negate(byte)` takes the byte of a number and gives the byte of its opposite, by flipping every bit and adding 1.\n\nFlipping every bit of a byte is `255 - byte`: the worths that were in are out, and the others are in.',
    starter: `def to_byte(number):
    return number


def from_byte(byte):
    return byte


def negate(byte):
    flipped = 255 - byte
    return flipped
`,
    solution: `def to_byte(number):
    if number < 0:
        return number + 256
    return number


def from_byte(byte):
    if byte >= 128:           # the left bit is on, and it is worth -128
        return byte - 256
    return byte


def negate(byte):
    flipped = 255 - byte
    return (flipped + 1) % 256   # % 256 because flipping 0 gives 255, and 255 + 1 wraps
`,
    hints: ['−5 is stored as 251, and −1 as 255. What do you add to the number each time?', 'A byte stands for a negative number when its left bit is on, which is when it is 128 or more.', 'Try `negate(0)`. Flipping gives 255, and 255 + 1 no longer fits in a byte.'],
    cases: [c('to_byte(-5)', 251, '256 − 5'), c('to_byte(100)', 100, 'nothing changes from 0 up'), c('to_byte(-128)', 128, 'the smallest'), c('from_byte(251)', -5, 'and back'), c('from_byte(127)', 127, 'the biggest'), c('from_byte(128)', -128, 'only the left bit'), c('negate(5)', 251, 'from 5 to −5'), c('negate(251)', 5, 'the same steps back'), c('negate(0)', 0, 'there is only one zero')],
  },
  settings: {
    title: 'Eight answers in one number',
    prompt: 'Write the four operations on a byte of settings. `flag` is a number with one bit on, such as `WIFI`. The first three give the new settings; `is_on` gives `True` or `False`.\n\nThen `count_on(settings)`: how many of the bits are on? `settings & 1` is the rightmost bit, and `settings >> 1` drops it.',
    starter: `WIFI = 0b1000
BLUETOOTH = 0b0100
SOUND = 0b0010
DARK = 0b0001


def turn_on(settings, flag):
    return settings


def turn_off(settings, flag):
    return settings


def flip(settings, flag):
    return settings


def is_on(settings, flag):
    return False


def count_on(settings):
    count = 0
    # While anything is left: look at the right bit, then drop it.
    return count
`,
    solution: `WIFI = 0b1000
BLUETOOTH = 0b0100
SOUND = 0b0010
DARK = 0b0001


def turn_on(settings, flag):
    return settings | flag


def turn_off(settings, flag):
    return settings & (255 - flag)     # a mask that is on everywhere else


def flip(settings, flag):
    return settings ^ flag


def is_on(settings, flag):
    return (settings & flag) != 0


def count_on(settings):
    count = 0
    while settings > 0:
        count = count + (settings & 1)
        settings = settings >> 1
    return count
`,
    hints: ['Which operator gives 1 whenever the mask has a 1? That one switches on. Which one turns a bit over?', 'To switch off you need a mask that is 1 everywhere except at the flag. In a byte that is `255 - flag`.', '`settings & flag` gives the flag\'s worth or 0. Compare it with 0 to get `True` or `False`.', 'In `count_on`: `while settings > 0:`, add `settings & 1` to the count, then `settings = settings >> 1`.'],
    cases: [c('turn_on(2, WIFI)', 10, 'sound was on, and now Wi-Fi too'), c('turn_on(10, WIFI)', 10, 'it was on already'), c('turn_off(10, WIFI)', 2, 'only sound is left'), c('turn_off(2, WIFI)', 2, 'it was off already'), c('flip(10, SOUND)', 8, 'on becomes off'), c('flip(flip(10, DARK), DARK)', 10, 'twice is back where you were'), c('is_on(10, WIFI)', true, '10 is 1010'), c('is_on(10, BLUETOOTH)', false, 'its bit is 0'), c('count_on(13)', 3, '1101'), c('count_on(0)', 0, 'nothing on'), c('count_on(255)', 8, 'everything on')],
  },
  binary_point: {
    title: 'Both sides of the point',
    prompt: '`from_point(text)` reads a number such as `"101.11"` and gives 5.75. `whole, after = text.split(".")` cuts the text at the point for you.\n\n`bits_after(top, bottom, count)` gives the first `count` bits after the point of the fraction top/bottom, by doubling. One tenth is `bits_after(1, 10, 8)`. It uses only whole numbers, so nothing can be rounded: "has it reached 1?" is the question "is `top` at least `bottom`?"',
    starter: `def from_point(text):
    whole, after = text.split(".")
    total = 0
    worth = 0.5                   # the worth of the first place after the point
    for bit in after:
        worth = worth / 2
    return total


def bits_after(top, bottom, count):
    text = ""
    for place in range(count):
        top = top * 2             # double what is left
        # Has it reached 1? Write the bit, and take the 1 away.
    return text
`,
    solution: `def from_point(text):
    whole, after = text.split(".")
    total = 0
    for bit in whole:
        total = total * 2 + int(bit)     # everything so far moves one place left
    worth = 0.5
    for bit in after:
        if bit == "1":
            total = total + worth
        worth = worth / 2
    return total


def bits_after(top, bottom, count):
    text = ""
    for place in range(count):
        top = top * 2
        if top >= bottom:
            text = text + "1"
            top = top - bottom
        else:
            text = text + "0"
    return text
`,
    hints: ['Before the point: go through `whole` from the left. When another bit arrives, everything so far is worth twice as much: `total * 2 + int(bit)`.', 'After the point: when the bit is `"1"`, add its worth. The worth halves at each place.', 'In `bits_after`: if `top >= bottom`, the bit is `"1"` and you take `bottom` away from `top`. Otherwise it is `"0"`.'],
    cases: [c('from_point("101.11")', 5.75, '4 + 1 + ½ + ¼'), c('from_point("0.001")', 0.125, 'one eighth'), c('from_point("11.0")', 3, 'nothing after the point'), c('bits_after(3, 4, 4)', '1100', 'three quarters ends'), c('bits_after(1, 10, 12)', '000110011001', 'a tenth goes round and round'), c('bits_after(1, 3, 8)', '01010101', 'and so does a third'), c('bits_after(1, 2, 3)', '100', 'a half')],
  },
  float_parts: {
    title: 'Take a decimal number apart',
    prompt: '`bits_of` is given: it shows the 64 bits Python keeps. Write `take_apart(number)`, which gives the sign bit (0 or 1), how many places the point was moved, and the first four bits after the point, as text.\n\nThen `put_together(sign, moved, after)`, which makes the number again from those three. `after` can be any length.\n\n`int("101", 2)` reads text as bits and gives 5.',
    starter: `${BITS_OF}

def take_apart(number):
    bits = bits_of(number)
    sign = int(bits[0])
    moved = 0                  # the next 11 bits, minus 1023
    after = ""                 # the first four of the rest
    return sign, moved, after


def put_together(sign, moved, after):
    value = 1                  # the 1 before the point, which isn't stored
    return value
`,
    solution: `${BITS_OF}

def take_apart(number):
    bits = bits_of(number)
    sign = int(bits[0])
    moved = int(bits[1:12], 2) - 1023     # places 1 to 11
    after = bits[12:16]                   # the first four of the 52
    return sign, moved, after


def put_together(sign, moved, after):
    value = 1
    worth = 0.5
    for bit in after:
        if bit == "1":
            value = value + worth
        worth = worth / 2
    value = value * 2 ** moved            # move the point back
    if sign == 1:
        value = -value
    return value
`,
    hints: ['The slots are `bits[0]`, `bits[1:12]` and `bits[12:]`. The end of a piece isn\'t included.', '`put_together` starts with the 1 that isn\'t stored. Then the bits after the point add a half, a quarter, an eighth…', 'Moving the point one place is a doubling, so multiply by `2 ** moved`. With a negative number, `2 ** -1` is a half.'],
    cases: [c('take_apart(6.5)', [0, 2, '1010'], '110.1 is 1.101 moved two places'), c('take_apart(-5.0)', [1, 2, '0100'], 'the sign bit is on'), c('take_apart(1.0)', [0, 0, '0000'], 'nothing to move'), c('take_apart(0.1)', [0, -4, '1001'], 'moved the other way'), c('put_together(0, 2, "101")', 6.5, 'and back'), c('put_together(1, 2, "01")', -5, 'below zero'), c('put_together(0, -1, "1")', 0.75, 'three quarters'), c('put_together(0, 0, "")', 1, 'only the 1 that isn\'t stored')],
  },
  cents: {
    title: 'Money without rounding',
    prompt: 'A shop\'s prices arrive as text, such as `"12.34"`, always with two digits after the point. Write `to_cents(text)`, which gives 1234, without ever making a decimal number. Then `total(prices)`, the sum of a list of prices in cents.\n\nAnd for measurements, where you can\'t count in cents: `close(a, b)` is `True` when the two differ by less than 0.000001. `abs(x)` drops a minus sign.',
    starter: `def to_cents(text):
    euros, cents = text.split(".")
    return 0


def total(prices):
    return 0


def close(a, b):
    return a == b
`,
    solution: `def to_cents(text):
    euros, cents = text.split(".")
    return int(euros) * 100 + int(cents)


def total(prices):
    result = 0
    for price in prices:
        result = result + to_cents(price)
    return result


def close(a, b):
    return abs(a - b) < 0.000001
`,
    hints: ['`"12.34".split(".")` gives `"12"` and `"34"`. `int` makes a whole number of each. The first counts groups of 100.', 'The gap between two numbers is `a - b`, or that with a minus sign. `abs` makes it positive either way.'],
    cases: [c('to_cents("12.34")', 1234, 'twelve groups of 100, and 34'), c('to_cents("0.05")', 5, 'the zero in 05 is no trouble'), c('total(["0.10", "0.20"])', 30, 'exactly 30'), c('total(["19.99"] * 3)', 5997, 'three of the same'), c('close(0.1 + 0.2, 0.3)', true, 'as good as equal'), c('close(0.3, 0.31)', false, 'really different')],
  },
}
