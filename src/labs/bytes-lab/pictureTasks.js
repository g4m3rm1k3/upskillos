// The Python of the part on pictures. See tasks.js for how a task is made. `call` is what the Run box
// starts with, so that a Run draws something worth seeing. `prelude` is Python the lab adds unseen.
const c = (call, expected, why) => ({ call, expected, why })

const READ_BACK = `
def read_back(data):
    """The lab's own PNG reader: gives the picture, or says what is wrong with the file."""
    import zlib
    assert bytes(data[:8]) == bytes([137, 80, 78, 71, 13, 10, 26, 10]), "the signature is wrong"
    at, names, packed = 8, [], b""
    while at < len(data):
        size = int.from_bytes(data[at:at + 4], "big")
        name, body, check = data[at + 4:at + 8], data[at + 8:at + 8 + size], data[at + 8 + size:at + 12 + size]
        assert len(check) == 4, "the length of a chunk doesn't fit"
        assert zlib.crc32(name + body) == int.from_bytes(check, "big"), "a check value is wrong"
        names.append(name)
        if name == b"IHDR":
            width, height = int.from_bytes(body[:4], "big"), int.from_bytes(body[4:8], "big")
            assert list(body[8:]) == [8, 2, 0, 0, 0], "the header's last five bytes are wrong"
        if name == b"IDAT":
            packed = packed + body
        at = at + 12 + size
    assert names and names[0] == b"IHDR" and names[-1] == b"IEND", "IHDR must come first and IEND last"
    raw, line = zlib.decompress(packed), 1 + 3 * width
    assert len(raw) == line * height, "the rows don't have the right number of bytes"
    assert all(raw[y * line] == 0 for y in range(height)), "each row needs a 0 in front"
    return [[tuple(raw[y * line + 1 + 3 * x:y * line + 4 + 3 * x]) for x in range(width)] for y in range(height)]
`

export const PICTURE_TASKS = {
  dots: {
    title: 'A picture in eight bytes',
    prompt: 'A small picture is a list of rows, and each row is a text of eight 0s and 1s.\n\n`pack(picture)` gives the list of bytes, one number for each row. `unpack(data)` gives the rows back. `dot(line, width, x, y)` gives the dot in row `y` and column `x` when the whole picture is **one long text** without row ends.\n\n`int("101", 2)` reads a text as bits, and `format(5, "08b")` writes a number as eight bits.',
    call: 'unpack([60, 66, 165, 129, 165, 153, 66, 60])',
    starter: `def pack(picture):
    data = []
    for row in picture:
        data.append(0)          # which number is this row?
    return data


def unpack(data):
    picture = []
    for byte in data:
        picture.append("00000000")
    return picture


def dot(line, width, x, y):
    return line[x]              # how many dots come before row y?
`,
    solution: `def pack(picture):
    data = []
    for row in picture:
        data.append(int(row, 2))
    return data


def unpack(data):
    picture = []
    for byte in data:
        picture.append(format(byte, "08b"))
    return picture


def dot(line, width, x, y):
    return line[y * width + x]      # y full rows, and x more
`,
    hints: ['A row such as `"00111100"` is a number written in bits: `int(row, 2)`.', 'For `unpack`, `format(byte, "08b")` gives the bits, with zeros in front to make eight.', 'In `dot`, `y` full rows of `width` dots come first.'],
    cases: [c('unpack([60, 66, 165])', ['00111100', '01000010', '10100101'], 'the top of the face'), c('unpack([0])', ['00000000'], 'an empty row is still eight dots'), c('pack(["00111100", "01000010"])', [60, 66], 'and back'), c('pack(unpack([24, 36, 255]))', [24, 36, 255], 'there and back'), c('dot("000010000", 3, 1, 1)', '1', 'the middle of nine dots'), c('dot("00000001", 4, 3, 1)', '1', 'the last dot of two rows'), c('dot("0100", 4, 1, 0)', '1', 'row 0 has nothing before it')],
  },
  colour: {
    title: 'Colours in and out of hex',
    prompt: '`from_hex(text)` turns `"#FF8800"` into three numbers, `(255, 136, 0)`. `to_hex(red, green, blue)` goes back. `grey(red, green, blue)` gives the brightness of a colour, as one number.\n\n`int("FF", 16)` reads hex, and `format(136, "02X")` writes a number as two hex digits. For the grey, use the amounts from the lesson: 299, 587 and 114 out of 1000.',
    starter: `def from_hex(text):
    red = int(text[1:3], 16)      # places 1 and 2; place 0 is the #
    green = 0
    blue = 0
    return red, green, blue


def to_hex(red, green, blue):
    return "#"


def grey(red, green, blue):
    return (red + green + blue) // 3      # treats the three lights alike
`,
    solution: `def from_hex(text):
    red = int(text[1:3], 16)
    green = int(text[3:5], 16)
    blue = int(text[5:7], 16)
    return red, green, blue


def to_hex(red, green, blue):
    return "#" + format(red, "02X") + format(green, "02X") + format(blue, "02X")


def grey(red, green, blue):
    return (299 * red + 587 * green + 114 * blue) // 1000
`,
    hints: ['The pieces are `text[1:3]`, `text[3:5]` and `text[5:7]`. The end of a piece isn\'t included.', 'Join the texts with `+`: `"#" + format(red, "02X") + …`', 'Multiply each light by its share, add the three, and divide the sum by 1000 with `//`.'],
    cases: [c('from_hex("#FF8800")', [255, 136, 0], 'orange'), c('from_hex("#00000A")', [0, 0, 10], 'only a little blue'), c('to_hex(255, 136, 0)', '#FF8800', 'and back'), c('to_hex(0, 0, 10)', '#00000A', 'always six digits'), c('grey(0, 255, 0)', 149, 'green looks bright'), c('grey(0, 0, 255)', 29, 'blue looks dark'), c('grey(200, 200, 200)', 200, 'a grey stays what it is')],
  },
  draw: {
    title: 'Pictures from a rule',
    prompt: 'Each function gives a picture as a list of rows, and each row is a list of numbers from 0 (black) to 255 (white).\n\n- `gradient(width, height)`: black on the left, white on the right.\n- `squares(width, height, size)`: a chess board of blocks `size` dots wide. The top left block is black.\n- `disc(width, height, cx, cy, radius)`: white inside, black outside.\n\n**Press Run to see what you drew.** Change the call in the Run box to try the others.',
    call: 'disc(40, 40, 20, 20, 15)',
    starter: `def gradient(width, height):
    picture = []
    for y in range(height):
        row = []
        for x in range(width):
            row.append(0)              # how bright is the dot at x, y?
        picture.append(row)
    return picture


def squares(width, height, size):
    return [[0]]


def disc(width, height, cx, cy, radius):
    return [[0]]
`,
    solution: `def gradient(width, height):
    picture = []
    for y in range(height):
        row = []
        for x in range(width):
            row.append(x * 255 // (width - 1))
        picture.append(row)
    return picture


def squares(width, height, size):
    picture = []
    for y in range(height):
        row = []
        for x in range(width):
            row.append((x // size + y // size) % 2 * 255)
        picture.append(row)
    return picture


def disc(width, height, cx, cy, radius):
    picture = []
    for y in range(height):
        row = []
        for x in range(width):
            across = x - cx
            down = y - cy
            if across * across + down * down < radius * radius:
                row.append(255)
            else:
                row.append(0)
        picture.append(row)
    return picture
`,
    hints: ['The two loops are the same in all three functions. Only the line that decides the brightness is different.', '`gradient`: the last column, `width - 1`, must be 255. So the dot is `x * 255 // (width - 1)`.', '`squares`: `x // size` is the number of the block across, `y // size` the one down. Add them: even is black, odd is white.', '`disc`: compare `across * across + down * down` with `radius * radius`.'],
    cases: [c('gradient(6, 2)', [[0, 51, 102, 153, 204, 255], [0, 51, 102, 153, 204, 255]], 'both rows are the same'), c('gradient(3, 1)', [[0, 127, 255]], 'whole numbers only'), c('squares(4, 4, 2)', [[0, 0, 255, 255], [0, 0, 255, 255], [255, 255, 0, 0], [255, 255, 0, 0]], 'four blocks'), c('squares(3, 1, 1)', [[0, 255, 0]], 'blocks of one dot'), c('disc(5, 3, 2, 1, 2)', [[0, 255, 255, 255, 0], [0, 255, 255, 255, 0], [0, 255, 255, 255, 0]], 'a small disc is rather square'), c('len(disc(7, 4, 0, 0, 2))', 4, 'one row for each y'), c('disc(3, 3, 0, 0, 2)', [[255, 255, 0], [255, 255, 0], [0, 0, 0]], 'the middle can be in a corner')],
  },
  edit: {
    title: 'A small photo editor',
    prompt: 'Write four edits. Each takes a picture, a list of rows of numbers from 0 to 255, and gives a **new** one.\n\n- `brighter(picture, amount)` adds `amount` to every dot and holds the result between 0 and 255. A negative amount makes it darker.\n- `negative(picture)`, `mirror(picture)` (left and right change places), and `turn_right(picture)` (a quarter turn, clockwise).\n\n`MOON` is a picture to try them on. **Press Run to see it.**',
    call: 'mirror(MOON)',
    starter: `def make_moon():
    """A test picture: a moon over a hill."""
    picture = []
    for y in range(24):
        row = []
        for x in range(24):
            if (x - 7) ** 2 + (y - 7) ** 2 < 20:
                row.append(230)
            elif y > 17 - x // 4:
                row.append(60 + x * 3)
            else:
                row.append(110 - y * 3)
        picture.append(row)
    return picture

MOON = make_moon()


def brighter(picture, amount):
    result = []
    for row in picture:
        new_row = []
        for value in row:
            new_row.append(value)
        result.append(new_row)
    return result


def negative(picture):
    return picture


def mirror(picture):
    return picture


def turn_right(picture):
    return picture
`,
    solution: `def make_moon():
    """A test picture: a moon over a hill."""
    picture = []
    for y in range(24):
        row = []
        for x in range(24):
            if (x - 7) ** 2 + (y - 7) ** 2 < 20:
                row.append(230)
            elif y > 17 - x // 4:
                row.append(60 + x * 3)
            else:
                row.append(110 - y * 3)
        picture.append(row)
    return picture

MOON = make_moon()


def brighter(picture, amount):
    result = []
    for row in picture:
        new_row = []
        for value in row:
            new_row.append(max(0, min(255, value + amount)))
        result.append(new_row)
    return result


def negative(picture):
    result = []
    for row in picture:
        new_row = []
        for value in row:
            new_row.append(255 - value)
        result.append(new_row)
    return result


def mirror(picture):
    result = []
    for row in picture:
        result.append(row[::-1])        # the row, read backwards
    return result


def turn_right(picture):
    result = []
    for x in range(len(picture[0])):    # each column becomes a row
        new_row = []
        for row in picture[::-1]:       # from the bottom row up
            new_row.append(row[x])
        result.append(new_row)
    return result
`,
    hints: ['`min(255, v)` gives the smaller of the two, so nothing gets past 255. `max(0, …)` does the same at the other end.', '`row[::-1]` is the row read backwards.', 'For `turn_right`: the first new row is the first **column**, read from the bottom up. So the outer loop goes over the columns, `range(len(picture[0]))`, and the inner one over `picture[::-1]`.'],
    cases: [c('brighter([[0, 100, 230]], 60)', [[60, 160, 255]], '290 is held at 255'), c('brighter([[0, 100, 230]], -50)', [[0, 50, 180]], 'and nothing goes below 0'), c('negative([[0, 255, 100]])', [[255, 0, 155]], 'black and white change places'), c('mirror([[1, 2, 3], [4, 5, 6]])', [[3, 2, 1], [6, 5, 4]], 'each row backwards'), c('turn_right([[1, 2, 3], [4, 5, 6]])', [[4, 1], [5, 2], [6, 3]], 'two rows become three'), c('turn_right(turn_right(turn_right(turn_right(MOON)))) == MOON', true, 'four quarter turns'), c('mirror(mirror(MOON)) == MOON', true, 'twice is back')],
  },
  png: {
    title: 'Write a real image file',
    prompt: 'Build a PNG file from its parts, as `bytes`.\n\n- `chunk(name, data)`: the length of `data` in four bytes, the name, the data, and the check value in four bytes.\n- `header(width, height)`: the 13 bytes of the header.\n- `png(picture)`: the whole file. A picture is a list of rows of `(red, green, blue)`.\n\nThe check value and the packing are done for you: `zlib.crc32(…)` and `zlib.compress(…)`. You\'ll write your own later in this lab.\n\n**Press Run: your browser opens the file you made, and you can download it.** `read_back`, used by the checks, is the lab\'s own PNG reader, and it says what is wrong.',
    makes: 'png',
    call: 'png(SUNSET)',
    prelude: READ_BACK,
    starter: `import zlib

SIGNATURE = bytes([137, 80, 78, 71, 13, 10, 26, 10])
SUNSET = [[(255 - y * 2, 120 + x // 2 - y, 60 + y * 2) for x in range(96)] for y in range(64)]


def four_bytes(number):
    return number.to_bytes(4, "big")       # the big part first


def chunk(name, data):
    check = zlib.crc32(name + data)
    return name + data                     # what comes before, and what after?


def header(width, height):
    return bytes([8, 2, 0, 0, 0])          # what comes before these five?


def png(picture):
    raw = b""                              # no bytes yet
    for row in picture:
        for red, green, blue in row:       # what comes before each row?
            raw = raw + bytes([red, green, blue])
    return SIGNATURE + chunk(b"IDAT", zlib.compress(raw))
`,
    solution: `import zlib

SIGNATURE = bytes([137, 80, 78, 71, 13, 10, 26, 10])
SUNSET = [[(255 - y * 2, 120 + x // 2 - y, 60 + y * 2) for x in range(96)] for y in range(64)]


def four_bytes(number):
    return number.to_bytes(4, "big")       # the big part first


def chunk(name, data):
    check = zlib.crc32(name + data)
    return four_bytes(len(data)) + name + data + four_bytes(check)


def header(width, height):
    return four_bytes(width) + four_bytes(height) + bytes([8, 2, 0, 0, 0])


def png(picture):
    height = len(picture)
    width = len(picture[0])
    raw = b""
    for row in picture:
        raw = raw + bytes([0])             # this row is stored as it is
        for red, green, blue in row:
            raw = raw + bytes([red, green, blue])
    return (SIGNATURE
            + chunk(b"IHDR", header(width, height))
            + chunk(b"IDAT", zlib.compress(raw))
            + chunk(b"IEND", b""))
`,
    hints: ['`chunk` has four parts, joined with `+`: `four_bytes(len(data))`, `name`, `data`, `four_bytes(check)`.', 'The header is the width in four bytes, the height in four bytes, and then the five that are there already: 13 in all.', 'In `png`, add `bytes([0])` at the start of each row. After the signature come three chunks: `IHDR` with the header, `IDAT` with the packed rows, and `IEND` with no data, `b""`.'],
    cases: [c('list(chunk(b"IEND", b""))', [0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130], 'no data, so the length is 0'), c('list(chunk(b"IHDR", bytes(13)))[:8]', [0, 0, 0, 13, 73, 72, 68, 82], 'the length counts only the data'), c('list(header(640, 2))', [0, 0, 2, 128, 0, 0, 0, 2, 8, 2, 0, 0, 0], '640 is 2 × 256 + 128'), c('list(png([[(1, 2, 3)]]))[:8]', [137, 80, 78, 71, 13, 10, 26, 10], 'the signature'), c('read_back(png([[(255, 0, 0), (0, 255, 0)], [(0, 0, 255), (9, 9, 9)]]))', [[[255, 0, 0], [0, 255, 0]], [[0, 0, 255], [9, 9, 9]]], 'another program can read it'), c('read_back(png(SUNSET)) == SUNSET', true, 'all 6,144 dots')],
  },
}
