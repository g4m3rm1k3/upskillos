// The Python the learner writes. Each task stands alone, so a lesson can be done on its own.
// bytes-lab.test.js runs every solution on real Python: it must pass each case, and the starter must not.
// An `expected` list also matches a Python tuple; text and numbers compare as they are.
import { NUMBER_TASKS } from './numberTasks.js'
import { PICTURE_TASKS } from './pictureTasks.js'
import { SOUND_TASKS } from './soundTasks.js'
import { FILE_TASKS } from './fileTasks.js'
import { SOLVING_TASKS } from './solvingTasks.js'
import { LOSSLESS_TASKS } from './losslessTasks.js'
import { LOSSY_TASKS } from './lossyTasks.js'
import { COMPRESSOR_TASKS } from './compressorTasks.js'
import { SENDING_TASKS } from './sendingTasks.js'
import { SECRECY_TASKS } from './secrecyTasks.js'
import { MACHINE_TASKS } from './machineTasks.js'

const c = (call, expected, why) => ({ call, expected, why })

const DECODE = `def decode(data):
    text = ""
    at = 0
    while at < len(data):
        byte = data[at]
        if byte < 128:
            size, number = 1, byte
        elif byte < 224:
            size, number = 2, byte - 192
        elif byte < 240:
            size, number = 3, byte - 224
        else:
            size, number = 4, byte - 240
        for later in data[at + 1 : at + size]:
            number = number * 64 + (later - 128)
        text = text + chr(number)
        at = at + size
    return text`

export const TASKS = {
  bits_needed: {
    title: 'How many bits do I need?',
    prompt: 'Write `bits_needed(count)`: the smallest number of bits whose patterns can tell `count` things apart. One thing needs no bits at all, because there is nothing to tell apart.',
    starter: `def bits_needed(count):
    bits = 0
    patterns = 1        # no bits: one pattern, the empty one
    # Add bits until there are enough patterns.
    return bits
`,
    solution: `def bits_needed(count):
    bits = 0
    patterns = 1
    while patterns < count:
        bits = bits + 1
        patterns = patterns * 2   # one more bit doubles the patterns
    return bits
`,
    hints: ['Each bit you add does two things: `bits` goes up by one, and `patterns` doubles.', 'Keep adding while there are too few patterns: `while patterns < count:`'],
    cases: [c('bits_needed(2)', 1, 'yes or no'), c('bits_needed(7)', 3, 'the days of the week'), c('bits_needed(8)', 3, 'exactly full'), c('bits_needed(9)', 4, 'one too many for three'), c('bits_needed(256)', 8, 'a whole byte'), c('bits_needed(1)', 0, 'nothing to tell apart')],
  },
  to_bits: {
    title: 'A number to bits, and back',
    prompt: 'Write both directions. `to_bits(number, width)` gives the bits as text: `to_bits(104, 8)` is `"01101000"`. `from_bits(bits)` gives the number back.\n\nDo it with the worths. Python has shortcuts (`format`, `int`), but they hide the rule you came to learn.',
    starter: `def to_bits(number, width):
    text = ""
    worth = 2 ** (width - 1)      # the worth of the left bit
    for place in range(width):
        # Does this worth fit in what's left of the number?
        worth = worth // 2        # the next bit is worth half
    return text


def from_bits(bits):
    total = 0
    worth = 2 ** (len(bits) - 1)
    for bit in bits:
        worth = worth // 2
    return total
`,
    solution: `def to_bits(number, width):
    text = ""
    worth = 2 ** (width - 1)
    for place in range(width):
        if number >= worth:
            text = text + "1"
            number = number - worth   # that part is now written down
        else:
            text = text + "0"
        worth = worth // 2
    return text


def from_bits(bits):
    total = 0
    worth = 2 ** (len(bits) - 1)
    for bit in bits:
        if bit == "1":
            total = total + worth
        worth = worth // 2
    return total
`,
    hints: ['In `to_bits`: if `number >= worth`, the bit is `"1"` and you take `worth` away from `number`. Otherwise it is `"0"`.', 'In `from_bits`: the loop gives you one character at a time. When it is `"1"`, add `worth` to `total`.'],
    cases: [c('to_bits(104, 8)', '01101000', '64 + 32 + 8'), c('to_bits(5, 8)', '00000101', 'zeros in front keep it eight wide'), c('to_bits(255, 8)', '11111111', 'every bit on'), c('from_bits("01101000")', 104, 'and back'), c('from_bits("00011")', 3, 'a row of five works the same way'), c('from_bits(to_bits(233, 8))', 233, 'there and back')],
  },
  split: {
    title: 'Groups and leftovers in code',
    prompt: 'Write `split(number, size)`, which gives two numbers, how many full groups of `size` there are and what is left over, and `join(groups, left, size)`, which puts them back together.\n\nPython has an operator for each half: `//` divides and keeps only the full groups, and `%` keeps only what is left over.',
    starter: `def split(number, size):
    groups = 0
    left = 0
    return groups, left


def join(groups, left, size):
    return 0
`,
    solution: `def split(number, size):
    groups = number // size
    left = number % size
    return groups, left


def join(groups, left, size):
    return groups * size + left
`,
    hints: ['`200 // 60` is 3, and `200 % 60` is 20.', 'To join, turn the groups back into ones first: each group is worth `size`.'],
    cases: [c('split(200, 60)', [3, 20], '200 minutes is 3 hours 20'), c('split(233, 64)', [3, 41], 'é: three 64s and 41'), c('split(41, 64)', [0, 41], 'too small for even one group'), c('split(128, 64)', [2, 0], 'nothing left over'), c('join(3, 41, 64)', 233, 'back to é'), c('join(3, 232, 256)', 1000, 'a number too big for one byte')],
  },
  pack_time: {
    title: 'A clock time in eleven bits',
    prompt: 'Store a time of day in one number: the hour in the left five bits, the minute in the right six. Write `pack(hour, minute)`, `hour_of(packed)` and `minute_of(packed)`.\n\nUse the bit operators from this lesson: `<<`, `|`, `>>` and `&`.',
    starter: `def pack(hour, minute):
    return 0


def hour_of(packed):
    return 0


def minute_of(packed):
    return 0
`,
    solution: `def pack(hour, minute):
    return (hour << 6) | minute     # make six empty places, then fill them


def hour_of(packed):
    return packed >> 6              # drop the six minute bits


def minute_of(packed):
    return packed & 0b111111        # keep only the six minute bits
`,
    hints: ['To make room for the six minute bits, push the hour six places left.', 'The hour is what remains when the right six bits are dropped: `packed >> 6`.', 'The minute is the right six bits: use a mask of six 1s, `0b111111`, with `&`.'],
    cases: [c('pack(14, 35)', 931, 'twenty-five to three'), c('pack(0, 59)', 59, 'an hour of 0 adds nothing'), c('hour_of(931)', 14, 'the left five bits'), c('minute_of(931)', 35, 'the right six bits'), c('hour_of(233)', 3, 'the bits of é, read as a time'), c('minute_of(233)', 41, 'the bits of é, read as a time'), c('minute_of(pack(23, 0))', 0, 'the hour must not leak into the minute')],
  },
  to_hex: {
    title: 'A byte as two hex digits',
    prompt: 'Write `to_hex(byte)`: the two digits of a byte, so `to_hex(233)` is `"E9"`. And `from_hex(text)`, which reads two digits back into a number.\n\n`DIGITS[14]` is `"E"`, and `DIGITS.index("E")` is 14.',
    starter: `DIGITS = "0123456789ABCDEF"


def to_hex(byte):
    return "00"


def from_hex(text):
    return 0
`,
    solution: `DIGITS = "0123456789ABCDEF"


def to_hex(byte):
    left = byte // 16     # the left four bits: how many 16s
    right = byte % 16     # the right four bits: what is left over
    return DIGITS[left] + DIGITS[right]


def from_hex(text):
    return DIGITS.index(text[0]) * 16 + DIGITS.index(text[1])
`,
    hints: ['Four bits count 0 to 15, so the left digit counts groups of 16.', 'Split the byte into groups of 16 and what is left over, then look both up in `DIGITS`.'],
    cases: [c('to_hex(233)', 'E9', '14 sixteens and 9'), c('to_hex(10)', '0A', 'always two digits'), c('to_hex(255)', 'FF', 'the biggest byte'), c('from_hex("E9")', 233, 'and back'), c('from_hex("0A")', 10, 'a zero in front adds nothing'), c('from_hex(to_hex(195))', 195, 'there and back')],
  },
  read_number: {
    title: 'The number inside the text',
    prompt: 'A file holds the text `407`. What your program receives is the three bytes 52, 48 and 55. Write `read_number(data)`, which takes a list of bytes that are all digits and gives the number they spell.\n\nDo it with arithmetic, not with `int` or `chr`.',
    starter: `def read_number(data):
    total = 0
    for byte in data:
        digit = byte          # is this really the digit?
        total = total + digit
    return total
`,
    solution: `def read_number(data):
    total = 0
    for byte in data:
        digit = byte - 48             # the character "0" is number 48
        total = total * 10 + digit    # everything so far moves one place left
    return total
`,
    hints: ['The character `0` is stored as 48 and `7` as 55. What do you take away from 55 to get 7?', 'When another digit arrives, everything read so far was worth ten times as much as you thought: `total * 10 + digit`.'],
    cases: [c('read_number([52, 48, 55])', 407, 'the text 407'), c('read_number([55])', 7, 'the character 7 is not the number 7'), c('read_number([48])', 0, 'the character 0'), c('read_number([49, 48, 48, 48])', 1000, 'zeros count too'), c('read_number([48, 48, 55])', 7, 'zeros in front add nothing')],
  },
  count_characters: {
    title: 'Read the labels',
    prompt: 'Write `starts(byte)`: how many bytes long is the character that starts at this byte? Give 1, 2, 3 or 4, or 0 when the byte only continues a character.\n\nThen use it in `count_characters(data)`, which counts the characters in a list of UTF-8 bytes.',
    starter: `def starts(byte):
    return 1


def count_characters(data):
    count = 0
    for byte in data:
        count = count + 1
    return count
`,
    solution: `def starts(byte):
    if byte < 128:      # 0.......
        return 1
    if byte < 192:      # 10......  continues a character
        return 0
    if byte < 224:      # 110.....
        return 2
    if byte < 240:      # 1110....
        return 3
    return 4            # 11110...


def count_characters(data):
    count = 0
    for byte in data:
        if starts(byte) > 0:
            count = count + 1
    return count
`,
    hints: ['Each label is a range of numbers. `10......` runs from `10000000`, which is 128, to `10111111`, which is 191.', 'The ranges begin at 0, 128, 192, 224 and 240. Test them in order with `<`.', 'A character has one starting byte, so count only the bytes where something starts.'],
    cases: [c('starts(104)', 1, 'h, a whole character'), c('starts(195)', 2, '110 in front'), c('starts(169)', 0, '10 in front: a continuation'), c('starts(226)', 3, '1110 in front'), c('starts(240)', 4, '11110 in front'), c('[starts(127), starts(128), starts(191), starts(192), starts(223), starts(224)]', [1, 0, 0, 2, 2, 3], 'the edges'), c('count_characters([99, 97, 102, 195, 169])', 4, 'café: five bytes'), c('count_characters([226, 130, 172, 53])', 2, '€5')],
  },
  encode: {
    title: 'Write a UTF-8 encoder',
    prompt: 'Write `encode(number)`: the list of bytes UTF-8 stores for the character with that number. The first shape is done. Do two bytes and check it, then three, then four.\n\nPython can do this for you, so you can always check yourself: put `list("é".encode("utf-8"))` in the Run box.',
    starter: `def encode(number):
    if number < 128:                  # fits in 7 bits
        return [number]
    if number < 2048:                 # fits in 5 + 6 bits
        groups = 0
        left = 0
        return [groups, left]
    if number < 65536:                # fits in 4 + 6 + 6 bits
        return []
    return []                         # 3 + 6 + 6 + 6 bits
`,
    solution: `def encode(number):
    if number < 128:
        return [number]
    if number < 2048:
        return [192 + number // 64, 128 + number % 64]
    if number < 65536:
        return [224 + number // 4096, 128 + number // 64 % 64, 128 + number % 64]
    return [240 + number // 262144, 128 + number // 4096 % 64, 128 + number // 64 % 64, 128 + number % 64]
`,
    hints: ['Two bytes: `number // 64` full groups go after the label 110, which is worth 192. `number % 64` left over go after the label 10, worth 128.', 'Three bytes: `number // 64` is now too big for one slot. Split it again: `number // 64 // 64` groups go first, and `number // 64 % 64` go in the middle.', 'Four bytes: split once more. The labels are worth 240, 128, 128 and 128.'],
    cases: [c('encode(104)', [104], 'h'), c('encode(233)', [195, 169], 'é'), c('encode(931)', [206, 163], 'Σ, and also 14:35'), c('encode(128)', [194, 128], 'the first that needs two'), c('encode(2047)', [223, 191], 'the last that fits in two'), c('encode(8364)', [226, 130, 172], '€'), c('encode(65535)', [239, 191, 191], 'the last that fits in three'), c('encode(128512)', [240, 159, 152, 128], '😀')],
  },
  decode: {
    title: 'Write a UTF-8 decoder',
    prompt: 'Write `decode(data)`: from a list of UTF-8 bytes to the text. The part that handles one-byte characters is done, and `chr(233)` gives you `"é"` from its number.',
    starter: `def decode(data):
    text = ""
    at = 0                      # where we are in the list
    while at < len(data):
        byte = data[at]
        size = 1                # how many bytes this character has
        number = byte           # the character's number, so far
        # If the label says there is more, set size, take the label off,
        # and bring in the later bytes.
        text = text + chr(number)
        at = at + size
    return text
`,
    solution: `${DECODE}\n`,
    hints: ['The first byte tells you the size. Below 128: 1. Below 224: 2, and take off 192. Below 240: 3, and take off 224. Otherwise 4, and take off 240.', 'The later bytes are `data[at + 1 : at + size]`. Each has the label 10, so take off 128.', 'When six more bits arrive on the right, everything so far is worth 64 times as much: `number = number * 64 + (later - 128)`.'],
    cases: [c('decode([104, 105])', 'hi', 'one byte each'), c('decode([195, 169])', 'é', 'two bytes'), c('decode([99, 97, 102, 195, 169, 33])', 'café!', 'mixed sizes'), c('decode([226, 130, 172, 53])', '€5', 'three bytes, then one'), c('decode([240, 159, 152, 128])', '😀', 'four bytes'), c('decode([])', '', 'an empty file')],
  },
  repair: {
    title: 'Repair garbled text',
    prompt: 'Somebody read a UTF-8 file with the wrong rule, one byte per character, and saved what they saw: `cafÃ©`. The bytes are still in there: each wrong character\'s number **is** one byte.\n\nWrite `repair(text)`. `ord("Ã")` is 195, and a working `decode` is given.',
    starter: `${DECODE}


def repair(text):
    return text
`,
    solution: `${DECODE}


def repair(text):
    data = [ord(character) for character in text]   # back to the bytes
    return decode(data)                             # and read them by the right rule
`,
    hints: ['Undo the mistake first, then do it right. What did the wrong reader do to each byte?', 'Make a list with `ord(character)` for every character. That list is the original file.'],
    cases: [c('repair("cafÃ©")', 'café', 'two wrong characters become one'), c('repair("Ã±")', 'ñ', '195 and 177'), c('repair("hello")', 'hello', 'plain English was never damaged'), c('repair("5â\\x82¬")', '5€', 'three bytes; the middle one is invisible')],
  },
  ...NUMBER_TASKS,
  ...PICTURE_TASKS,
  ...SOUND_TASKS,
  ...FILE_TASKS,
  ...SOLVING_TASKS,
  ...LOSSLESS_TASKS,
  ...LOSSY_TASKS,
  ...COMPRESSOR_TASKS,
  ...SENDING_TASKS,
  ...SECRECY_TASKS,
  ...MACHINE_TASKS,
}
