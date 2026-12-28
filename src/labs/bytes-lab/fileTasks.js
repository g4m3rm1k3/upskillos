// The Python of the part on files and streams. See tasks.js for how a task is made.
const c = (call, expected, why) => ({ call, expected, why })

const TAP = `
class Tap:
    """A stream made by the lab. read(size) gives the next bytes, at most size of them, and b"" at the end."""
    def __init__(self, data):
        self.data = data
        self.at = 0
        self.most = 0
    def read(self, size):
        self.most = max(self.most, size)
        piece = self.data[self.at:self.at + size]
        self.at = self.at + len(piece)
        return piece

def most_asked(function, data, size):
    """The biggest piece the function asked for."""
    tap = Tap(data)
    function(tap, size)
    return tap.most
`

export const FILE_TASKS = {
  order: {
    title: 'Write and read numbers both ways round',
    prompt: '- `big(number, size)`: a list of `size` bytes, the big part first.\n- `little(number, size)`: the same bytes, the small part first.\n- `read_big(data)` and `read_little(data)`: the number back.\n\nWork it out with `% 256` (the last byte) and `// 256` (everything before it). Python has `to_bytes` and `from_bytes` for this, but here you see how they do it.',
    starter: `def little(number, size):
    data = []
    for step in range(size):
        data.append(0)            # the part below 256
        # and what is left for the next byte?
    return data


def big(number, size):
    return little(number, size)


def read_big(data):
    number = 0
    for byte in data:
        number = number + byte    # what happened to the bytes before this one?
    return number


def read_little(data):
    return read_big(data)
`,
    solution: `def little(number, size):
    data = []
    for step in range(size):
        data.append(number % 256)     # what is left over: the ones
        number = number // 256        # the groups of 256, for the next byte
    return data


def big(number, size):
    return little(number, size)[::-1]     # the same bytes, backwards


def read_big(data):
    number = 0
    for byte in data:
        number = number * 256 + byte      # one more byte: all before it counts 256 times more
    return number


def read_little(data):
    return read_big(data[::-1])
`,
    hints: ['`number % 256` is the smallest part. Then `number = number // 256` moves on to the groups.', '`data[::-1]` is a list backwards. `big` is `little` backwards.', 'When you read with the big part first, everything you have so far is worth 256 times more as soon as another byte follows: `number = number * 256 + byte`.'],
    cases: [c('little(1000, 2)', [232, 3], '3 × 256 + 232'), c('big(1000, 2)', [3, 232], 'the same bytes'), c('big(1000, 4)', [0, 0, 3, 232], 'zeros in front fill it up'), c('little(70000, 4)', [112, 17, 1, 0], '70000 needs three bytes'), c('read_big([3, 232])', 1000, 'and back'), c('read_little([232, 3])', 1000, 'and back'), c('read_little(big(1000, 2))', 59395, 'reader and writer disagree'), c('read_big(big(4000000000, 4))', 4000000000, 'nearly as much as four bytes hold')],
  },
  records: {
    title: 'A file format of your own',
    prompt: 'Store a list of players, each a name and a score, as bytes.\n\n1. One byte: how many players there are.\n2. For each player: one byte with the **length** of the name in bytes, the name in UTF-8, and the score in two bytes, the big part first.\n\n`save(players)` gives the bytes. `load(data)` gives the list back. `as_json(players)` stores the same list as JSON, to compare the size.\n\n`"Ana".encode("utf-8")` gives the bytes of a text, and `data.decode("utf-8")` reads them.',
    starter: `import json


def save(players):
    data = bytes([len(players)])
    for name, score in players:
        raw = name.encode("utf-8")
        data = data + raw             # how will a reader know where the name ends?
        data = data + score.to_bytes(2, "big")
    return data


def load(data):
    count = data[0]
    at = 1                            # the next byte to read
    players = []
    for number in range(count):
        length = data[at]
        name = ""
        score = 0
        players.append((name, score))
    return players


def as_json(players):
    return json.dumps(players).encode("utf-8")
`,
    solution: `import json


def save(players):
    data = bytes([len(players)])
    for name, score in players:
        raw = name.encode("utf-8")
        data = data + bytes([len(raw)]) + raw     # bytes, not letters: é takes two
        data = data + score.to_bytes(2, "big")
    return data


def load(data):
    count = data[0]
    at = 1
    players = []
    for number in range(count):
        length = data[at]
        at = at + 1
        name = data[at:at + length].decode("utf-8")
        at = at + length
        score = int.from_bytes(data[at:at + 2], "big")
        at = at + 2
        players.append((name, score))
    return players


def as_json(players):
    return json.dumps(players).encode("utf-8")
`,
    hints: ['In `save`, put `bytes([len(raw)])` before `raw`. Count the bytes, not the letters: `len("Zoë")` is 3 and its bytes are 4.', 'In `load`, `at` says where you are. After each field, move it on by the length of that field.', '`int.from_bytes(data[at:at + 2], "big")` reads the score.'],
    cases: [c('list(save([("Ana", 42)]))', [1, 3, 65, 110, 97, 0, 42], 'one player, 3 bytes of name'), c('list(save([("Zoë", 300)]))', [1, 4, 90, 111, 195, 171, 1, 44], 'ë is two bytes, 300 is 1 × 256 + 44'), c('load(save([("Ana", 42), ("Zoë", 300)]))', [['Ana', 42], ['Zoë', 300]], 'and back'), c('load(save([("Lee, Jr", 7), ("", 0)]))', [['Lee, Jr', 7], ['', 0]], 'a comma and an empty name'), c('load(save([]))', [], 'nobody'), c('len(save([("Ana", 42), ("Ben", 65535)]))', 13, 'JSON takes 27 bytes for the same')],
  },
  mystery: {
    title: 'A program that recognises files',
    prompt: '`kind(data)` looks at the first bytes and gives `"PNG"`, `"GIF"`, `"BMP"`, `"ZIP"`, `"WAV"`, or `"unknown"`.\n\n`size(data)` gives `(width, height)` for the three kinds of picture, and `None` for anything else:\n\n| Kind | Begins with | Width at byte | Height at byte | Each number |\n|---|---|---|---|---|\n| PNG | 137, then `PNG` | 16 | 20 | 4 bytes, big part first |\n| GIF | `GIF8` | 6 | 8 | 2 bytes, small part first |\n| BMP | `BM` | 18 | 22 | 4 bytes, small part first |\n\nA ZIP begins with `PK` and the bytes 3 and 4. A WAV has `RIFF` at byte 0 **and** `WAVE` at byte 8.\n\n`data[:2] == b"BM"` compares the first two bytes. Inside `b"..."` you can write a byte in hex: `b"\\x89PNG"`.',
    starter: `def kind(data):
    if data[:2] == b"BM":
        return "BMP"
    return "unknown"


def number(data, at, size, order):
    return int.from_bytes(data[at:at + size], order)      # order is "big" or "little"


def size(data):
    if kind(data) == "BMP":
        return number(data, 18, 4, "little"), 0
    return None
`,
    solution: `def kind(data):
    if data[:2] == b"BM":
        return "BMP"
    if data[:4] == b"\\x89PNG":
        return "PNG"
    if data[:4] == b"GIF8":
        return "GIF"
    if data[:4] == b"PK\\x03\\x04":
        return "ZIP"
    if data[:4] == b"RIFF" and data[8:12] == b"WAVE":
        return "WAV"
    return "unknown"


def number(data, at, size, order):
    return int.from_bytes(data[at:at + size], order)      # order is "big" or "little"


def size(data):
    if kind(data) == "BMP":
        return number(data, 18, 4, "little"), number(data, 22, 4, "little")
    if kind(data) == "PNG":
        return number(data, 16, 4, "big"), number(data, 20, 4, "big")
    if kind(data) == "GIF":
        return number(data, 6, 2, "little"), number(data, 8, 2, "little")
    return None
`,
    hints: ['One `if` for each kind, comparing `data[:4]` with four bytes.', '`b"PK\\x03\\x04"` is the ZIP signature.', 'For WAV, both must be right: `data[:4] == b"RIFF" and data[8:12] == b"WAVE"`.'],
    cases: [c('kind(b"\\x89PNG\\r\\n\\x1a\\n")', 'PNG', '137 is 89 in hex'), c('kind(b"PK\\x03\\x04 and more")', 'ZIP', 'also a Word document'), c('kind(b"RIFF\\x24\\x3e\\x00\\x00WAVEfmt ")', 'WAV', 'both parts are there'), c('kind(b"RIFF\\x24\\x3e\\x00\\x00AVI LIST")', 'unknown', 'RIFF, but a film'), c('kind(b"Dear Ana")', 'unknown', 'text has no signature'), c('kind(b"")', 'unknown', 'an empty file'), c('size(b"\\x89PNG\\r\\n\\x1a\\n\\x00\\x00\\x00\\rIHDR\\x00\\x00\\x02\\x80\\x00\\x00\\x01\\xe0")', [640, 480], '2 × 256 + 128 and 256 + 224'), c('size(b"GIF89a\\x40\\x01\\xc8\\x00")', [320, 200], 'small part first'), c('size(b"BM" + bytes(16) + b"\\x0a\\x00\\x00\\x00\\x14\\x00\\x00\\x00")', [10, 20], 'a BMP'), c('size(b"Dear Ana")', null, 'no picture, no size')],
  },
  base64: {
    title: 'Base64, out and back',
    prompt: '`encode(data)` turns bytes into Base64 text, and `decode(text)` gives the bytes back.\n\nA way that stays close to the picture above: put all the bits in one text, eight for each byte. Add zeros until the length divides by six. Then each piece of six is a number, and `ALPHABET[number]` is its character. At the end, add `=` until the length of the text divides by four.\n\n`format(5, "08b")` gives eight bits, `int("101", 2)` reads bits, and `ALPHABET.index("C")` is 2.',
    starter: `ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"


def encode(data):
    bits = ""
    for byte in data:
        bits = bits + format(byte, "08b")
    text = ""
    # fill up bits, cut them every six, look each one up, add the =
    return text


def decode(text):
    bits = ""
    for character in text.rstrip("="):        # without the = at the end
        bits = bits + ""                      # six bits for each character
    data = []
    for i in range(0, len(bits) - 7, 8):      # only whole bytes
        data.append(int(bits[i:i + 8], 2))
    return bytes(data)
`,
    solution: `ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"


def encode(data):
    bits = ""
    for byte in data:
        bits = bits + format(byte, "08b")
    while len(bits) % 6 != 0:
        bits = bits + "0"
    text = ""
    for i in range(0, len(bits), 6):
        text = text + ALPHABET[int(bits[i:i + 6], 2)]
    while len(text) % 4 != 0:
        text = text + "="
    return text


def decode(text):
    bits = ""
    for character in text.rstrip("="):
        bits = bits + format(ALPHABET.index(character), "06b")
    data = []
    for i in range(0, len(bits) - 7, 8):      # the zeros left at the end aren't a byte
        data.append(int(bits[i:i + 8], 2))
    return bytes(data)
`,
    hints: ['`while len(bits) % 6 != 0: bits = bits + "0"` fills up the last slot.', '`range(0, len(bits), 6)` gives 0, 6, 12…, and `bits[i:i + 6]` is one slot.', 'In `decode`, a character is `format(ALPHABET.index(character), "06b")`: six bits, not eight.'],
    cases: [c('encode(b"Hi!")', 'SGkh', 'three bytes, four characters'), c('encode(b"Hi")', 'SGk=', 'one byte is missing'), c('encode(b"H")', 'SA==', 'two are missing'), c('encode(b"")', '', 'nothing stays nothing'), c('encode(bytes([255, 255, 255, 0]))', '////AA==', 'any byte is allowed'), c('list(decode("SGkh"))', [72, 105, 33], 'and back'), c('list(decode("SA=="))', [72], 'one byte'), c('decode(encode(bytes(range(256)))) == bytes(range(256))', true, 'every byte there is'), c('len(encode(bytes(300)))', 400, 'a third longer')],
  },
  stream: {
    title: 'Read a text one piece at a time',
    prelude: TAP,
    call: 'read_text(Tap("né 5€!".encode()), 2)',
    prompt: 'A stream has one method: `stream.read(size)` gives the next bytes, at most `size` of them, and `b""` when there is nothing left.\n\n- `count_lines(stream, size)`: how many line ends (byte 10) there are.\n- `whole(data)`: how many bytes at the front of `data` are complete UTF-8 characters.\n- `read_text(stream, size)`: the text. Decode what is whole and keep the rest for the next piece.\n\nNever ask for more than `size` bytes at once. In UTF-8 a byte from 128 to 191 continues a character. A byte from 192 starts one of 2 bytes, from 224 one of 3, and from 240 one of 4. `Tap` is the lab\'s stream for trying it out.',
    starter: `def count_lines(stream, size):
    count = 0
    piece = stream.read(size)
    while piece:                          # b"" counts as False
        for byte in piece:
            if byte == 10:
                count = count + 1
        # and the next piece?
        break
    return count


def whole(data):
    return len(data)                      # is the last character all there?


def read_text(stream, size):
    text = ""
    kept = b""                            # the start of a character that isn't all there
    piece = stream.read(size)
    while piece:
        have = piece
        cut = whole(have)
        text = text + have[:cut].decode("utf-8", errors="replace")
        piece = stream.read(size)
    return text
`,
    solution: `def count_lines(stream, size):
    count = 0
    piece = stream.read(size)
    while piece:
        for byte in piece:
            if byte == 10:
                count = count + 1
        piece = stream.read(size)
    return count


def whole(data):
    start = len(data) - 1
    while start >= 0 and 128 <= data[start] < 192:      # go back to where the last character starts
        start = start - 1
    if start < 0:
        return 0
    first = data[start]
    if first >= 240:
        needs = 4
    elif first >= 224:
        needs = 3
    elif first >= 192:
        needs = 2
    else:
        needs = 1
    if start + needs <= len(data):
        return len(data)
    return start


def read_text(stream, size):
    text = ""
    kept = b""
    piece = stream.read(size)
    while piece:
        have = kept + piece
        cut = whole(have)
        text = text + have[:cut].decode("utf-8", errors="replace")
        kept = have[cut:]
        piece = stream.read(size)
    return text
`,
    hints: ['In `count_lines`, read the next piece at the end of the loop. The loop stops when it is empty.', '`whole`: walk back from the end over the continuing bytes (128 to 191) to the byte that starts the last character. How many bytes does it need, and are they there?', '`read_text`: `have = kept + piece`, and after decoding, `kept = have[cut:]`.'],
    cases: [c('count_lines(Tap(b"one\\ntwo\\nthree\\n"), 4)', 3, 'over several pieces'), c('count_lines(Tap(b""), 4)', 0, 'an empty stream'), c('whole("né".encode())', 3, 'all there'), c('whole("né".encode()[:2])', 1, 'half an é: only the n is whole'), c('whole("5€".encode()[:3])', 1, 'two of three bytes'), c('whole(b"")', 0, 'nothing yet'), c('read_text(Tap("né 5€!".encode()), 2)', 'né 5€!', 'cut in the middle of € and é'), c('read_text(Tap("😀😀".encode()), 1)', '😀😀', 'one byte at a time'), c('read_text(Tap("naïve café".encode()), 100)', 'naïve café', 'one big piece'), c('most_asked(read_text, bytes(5000), 64)', 64, 'never more than 64 bytes at once')],
  },
}
