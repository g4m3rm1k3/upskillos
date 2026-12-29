// The Python of the part on lossless compression. See tasks.js for how a task is made.
const c = (call, expected, why) => ({ call, expected, why })

const FILES = `
def all_files(bits):
    """Every file of exactly that many bits, as texts of 0 and 1."""
    files = [""]
    for step in range(bits):
        files = [f + "0" for f in files] + [f + "1" for f in files]
    return files

def drop_last(file):
    return file[:-1]

def flip(file):
    return "".join("1" if bit == "0" else "0" for bit in file)

def lucky(file):
    """Shorter for files that begin with 000, and longer for all others."""
    return "0" + file[3:] if file[:3] == "000" else "1" + file
`
const SKY = `
import math
SKY = [[max(0, min(255, round(120 + 70 * math.sin(x / 11) + 45 * math.cos(y / 8 + x / 25) + (x * 7919 + y * 104729 + x * y * 31) % 5 - 2))) for x in range(48)] for y in range(48)]
`
const UNZIP = `
def read_back(data):
    """Python's own ZIP reader. Checks the file and gives its names and contents."""
    import zipfile, io
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        assert z.testzip() is None, "a check value is wrong"
        return [(info.filename, z.read(info).decode("utf-8"), info.compress_size) for info in z.infolist()]

def same_after(data, name, text):
    return [(n, t) for n, t, size in read_back(data)] == [(name, text)]
`

export const LOSSLESS_TASKS = {
  runs: {
    title: 'A run-length compressor',
    prompt: '- `pack(data)`: bytes in, bytes out. For every run write two bytes: how many, and which byte. One byte can only count to 255, so a longer run has to be split.\n- `unpack(packed)`: the original.\n- `safe(data)`: one byte in front, then the smaller of the two versions: 1 and the packed bytes, or 0 and the data as it is.\n- `unsafe(stored)`: the original from what `safe` made.\n\n`data[1:]` is everything after the first byte.',
    starter: `def pack(data):
    out = []
    at = 0
    while at < len(data):
        count = 1
        # as long as the next byte is the same, count on
        out.append(count)
        out.append(data[at])
        at = at + count
    return bytes(out)


def unpack(packed):
    out = []
    for i in range(0, len(packed), 2):
        out.append(packed[i + 1])          # only once?
    return bytes(out)


def safe(data):
    return bytes([1]) + pack(data)


def unsafe(stored):
    return unpack(stored[1:])
`,
    solution: `def pack(data):
    out = []
    at = 0
    while at < len(data):
        count = 1
        while count < 255 and at + count < len(data) and data[at + count] == data[at]:
            count = count + 1
        out.append(count)
        out.append(data[at])
        at = at + count
    return bytes(out)


def unpack(packed):
    out = []
    for i in range(0, len(packed), 2):
        for times in range(packed[i]):
            out.append(packed[i + 1])
    return bytes(out)


def safe(data):
    packed = pack(data)
    if len(packed) < len(data):
        return bytes([1]) + packed
    return bytes([0]) + data


def unsafe(stored):
    if stored[0] == 1:
        return unpack(stored[1:])
    return stored[1:]
`,
    hints: ['The inner loop needs three conditions: `count < 255`, `at + count < len(data)`, and `data[at + count] == data[at]`.', 'In `unpack`, `packed[i]` says how many times to add `packed[i + 1]`.', '`safe`: pack it, compare the two lengths, and put 1 or 0 in front. `unsafe` looks at that first byte.'],
    cases: [c('list(pack(b"AAAABBBCCD"))', [4, 65, 3, 66, 2, 67, 1, 68], 'four runs'), c('unpack(pack(b"AAAABBBCCD")).decode()', 'AAAABBBCCD', 'and back'), c('list(pack(bytes(300)))', [255, 0, 45, 0], '300 doesn\'t fit in one byte'), c('len(pack(b"ABCD"))', 8, 'no runs: twice as big'), c('list(pack(b""))', [], 'nothing'), c('unpack(pack(bytes(range(256)) * 3)) == bytes(range(256)) * 3', true, 'every byte there is'), c('len(safe(b"ABCD"))', 5, 'only one byte more'), c('len(safe(bytes(1000)))', 9, 'four runs and the mark'), c('[unsafe(safe(d)) == d for d in (b"ABCD", bytes(1000), b"")]', [true, true, true], 'both kinds come back')],
  },
  nofree: {
    title: 'Catch a compressor that promises too much',
    prelude: FILES,
    prompt: 'Files are texts of 0 and 1 here. A compressor is a function that gets a file and gives another.\n\n- `exactly(bits)`: how many files there are of exactly that many bits.\n- `shorter(bits)`: how many there are with fewer bits, the empty file too.\n- `clash(compress, files)`: two **different** files that become the same, as a list of two, or `None`. Such a compressor can\'t be undone.\n- `average(compress, files)`: the average length of what comes out.\n\n`all_files(3)` gives all eight files of three bits. The lab brings three compressors to try: `drop_last`, `flip` and `lucky`. A function can be handed over like any other value: `clash(flip, all_files(3))`.',
    call: 'average(lucky, all_files(6))',
    starter: `def exactly(bits):
    return bits


def shorter(bits):
    return bits


def clash(compress, files):
    seen = {}                       # what came out -> the file it came from
    for file in files:
        out = compress(file)
        seen[out] = file            # was it there already?
    return None


def average(compress, files):
    return 0
`,
    solution: `def exactly(bits):
    return 2 ** bits


def shorter(bits):
    total = 0
    for fewer in range(bits):       # 0 bits, 1 bit, … up to bits - 1
        total = total + 2 ** fewer
    return total


def clash(compress, files):
    seen = {}
    for file in files:
        out = compress(file)
        if out in seen:
            return [seen[out], file]
        seen[out] = file
    return None


def average(compress, files):
    total = 0
    for file in files:
        total = total + len(compress(file))
    return total / len(files)
`,
    hints: ['`2 ** bits` counts the patterns.', '`shorter(3)` is 1 + 2 + 4.', '`clash`: before you store `out`, ask `if out in seen`. If so, `seen[out]` is the other file.'],
    cases: [c('exactly(8)', 256, 'one byte'), c('shorter(3)', 7, '1 + 2 + 4'), c('exactly(20) - shorter(20)', 1, 'always one too few'), c('shorter(0)', 0, 'nothing is shorter than empty'), c('clash(drop_last, all_files(3)) is None', false, 'every file got shorter, so some became the same'), c('clash(drop_last, ["00", "01"])', ['00', '01'], 'both become 0'), c('clash(flip, all_files(6))', null, 'can be undone, and saves nothing'), c('clash(lucky, all_files(6))', null, 'can be undone, and shortens some files'), c('average(lucky, all_files(6))', 6.625, 'but on average they got longer'), c('average(flip, all_files(6))', 6, 'the same length')],
  },
  entropy: {
    title: 'The limit for any text',
    prompt: '- `surprise(count, total)`: the bits for something that occurs `count` times in `total`.\n- `entropy(text)`: the average number of bits for a character. An empty text gives 0.\n- `after(text)`: the same, if the character before is known. For each character, collect the ones that **follow** it in a text of their own. The average is then taken over all those texts. The first character has none before it, so leave it out.\n\n`math.log2(8)` is `3.0`: how often 8 can be halved. `"banana".count("a")` is 3.',
    starter: `import math


def surprise(count, total):
    return 8                              # is every character worth a whole byte?


def entropy(text):
    bits = 0
    for character in set(text):           # each different character once
        count = text.count(character)
        bits = bits + surprise(count, len(text))
    return bits


def after(text):
    followers = {}                        # character -> the text of those that follow it
    return 0
`,
    solution: `import math


def surprise(count, total):
    return math.log2(total / count)


def entropy(text):
    bits = 0
    for character in set(text):
        count = text.count(character)
        bits = bits + count * surprise(count, len(text))
    if len(text) == 0:
        return 0
    return bits / len(text)


def after(text):
    followers = {}
    for i in range(1, len(text)):
        before = text[i - 1]
        followers[before] = followers.get(before, "") + text[i]
    if len(text) < 2:
        return 0
    bits = 0
    for follower_text in followers.values():
        bits = bits + len(follower_text) * entropy(follower_text)
    return bits / (len(text) - 1)
`,
    hints: ['"One in how many" is `total / count`, and the bits are how often that can be halved: `math.log2(total / count)`.', 'A character that occurs `count` times costs its bits `count` times. At the end, divide by the length of the text.', 'In `after`, `followers[before] = followers.get(before, "") + text[i]`. Then each of those texts costs its length times its `entropy`.'],
    cases: [c('surprise(1, 8)', 3, 'one in eight'), c('surprise(4, 8)', 1, 'one in two'), c('surprise(5, 5)', 0, 'always the same: no news at all'), c('entropy("AAAABBCD")', 1.75, 'the example from the lesson'), c('entropy("ABCD")', 2, 'four that are equally common'), c('entropy("AAAA")', 0, 'you know what comes'), c('entropy("")', 0, 'nothing'), c('entropy("abababab")', 1, 'counting alone sees two letters'), c('after("abababab")', 0, 'but after a always comes b'), c('after("aabb")', 0.666667, 'after a: a or b; after b: b')],
  },
  huffman: {
    title: 'Huffman coding, down to the packed bytes',
    prompt: '- `make_codes(text)`: a dictionary with a code of 0s and 1s for each character. Start with a group for each character. While there are two or more groups, take the two with the smallest counts, put a `"0"` in front of every code in the first and a `"1"` in front of every code in the second, and join them.\n- `encode(text, codes)`: all the codes in one text of bits.\n- `decode(bits, codes)`: the text back. Read bit by bit until you have a whole code.\n- `pack(bits)`: real bytes. The first byte says how many zeros were added at the end to fill the last one.\n\nIf the text has only one kind of character, give it the code `"0"`.\n\n`groups.sort()` sorts a list of `(count, characters)` by the count, and `groups.pop(0)` takes the first one off.',
    starter: `def make_codes(text):
    codes = {}
    groups = []                                   # (how often, the characters in the group)
    for character in sorted(set(text)):
        codes[character] = ""
        groups.append((text.count(character), character))
    # join the two rarest until one group is left
    return codes


def encode(text, codes):
    bits = ""
    for character in text:
        bits = bits + codes[character]
    return bits


def decode(bits, codes):
    characters = {}                               # the dictionary turned round: code -> character
    for character, code in codes.items():
        characters[code] = character
    text = ""
    code = ""
    for bit in bits:
        code = code + bit
        # is that a whole code?
    return text


def pack(bits):
    return bytes([0])
`,
    solution: `def make_codes(text):
    codes = {}
    groups = []
    for character in sorted(set(text)):
        codes[character] = ""
        groups.append((text.count(character), character))
    if len(groups) == 1:
        codes[groups[0][1]] = "0"
    while len(groups) > 1:
        groups.sort()
        count_a, group_a = groups.pop(0)
        count_b, group_b = groups.pop(0)
        for character in group_a:
            codes[character] = "0" + codes[character]
        for character in group_b:
            codes[character] = "1" + codes[character]
        groups.append((count_a + count_b, group_a + group_b))
    return codes


def encode(text, codes):
    bits = ""
    for character in text:
        bits = bits + codes[character]
    return bits


def decode(bits, codes):
    characters = {}
    for character, code in codes.items():
        characters[code] = character
    text = ""
    code = ""
    for bit in bits:
        code = code + bit
        if code in characters:                    # no code begins another, so this must be it
            text = text + characters[code]
            code = ""
    return text


def pack(bits):
    added = (8 - len(bits) % 8) % 8
    bits = bits + "0" * added
    out = [added]
    for i in range(0, len(bits), 8):
        out.append(int(bits[i:i + 8], 2))
    return bytes(out)
`,
    hints: ['Inside `while len(groups) > 1`: sort, then `count_a, group_a = groups.pop(0)` twice.', 'The code grows at the **front**: `codes[character] = "0" + codes[character]`. The last join decides the first bit.', '`decode`: when `code in characters`, add that character and start again with `code = ""`.', '`pack`: `(8 - len(bits) % 8) % 8` zeros are missing. Then every eight bits are `int(…, 2)`.'],
    cases: [c('len(encode("AAAAAAAABBBCCD", make_codes("AAAAAAAABBBCCD")))', 23, 'instead of 112 bits'), c('sorted(len(code) for code in make_codes("AAAAAAAABBBCCD").values())', [1, 2, 3, 3], 'the most common has the shortest'), c('make_codes("AAAA")', { A: '0' }, 'only one kind'), c('decode("0100110", {"A": "0", "B": "10", "C": "11"})', 'ABACA', 'no gaps needed'), c('[decode(encode(t, make_codes(t)), make_codes(t)) == t for t in ("banana", "the cat sat on the mat", "zz", "")]', [true, true, true, true], 'there and back'), c('list(pack("1010000011"))', [6, 160, 192], '6 zeros fill the second byte'), c('list(pack("11111111"))', [0, 255], 'nothing to fill'), c('len(pack(encode("the cat sat on the mat. " * 50, make_codes("the cat sat on the mat. " * 50))))', 470, '1,200 bytes before')],
  },
  lz: {
    title: 'An LZ77 compressor',
    prompt: 'An item is `(back, length, next)`: go back that far, copy that many characters, then add `next`.\n\n- `unpack(items)`: the text. Write this one first.\n- `longest(text, at)`: the longest piece that starts at `at` and was seen before, as `(back, length)`. It may run on past `at`, but must leave at least one character of the text for `next`. If there are several of the same length, any will do. If there is none, `(0, 0)`.\n- `pack(text)`: the items.\n\n`text[-3]` is the third character from the end.',
    call: 'pack("the cat sat on the mat. the cat sat on the hat.")',
    starter: `def unpack(items):
    text = ""
    for back, length, following in items:
        # copy length characters, one at a time, each from back places before the end
        text = text + following
    return text


def longest(text, at):
    best = (0, 0)
    for start in range(at):                     # every earlier place
        length = 0
        # how many characters agree?
        if length > best[1]:
            best = (at - start, length)
    return best


def pack(text):
    items = []
    at = 0
    while at < len(text):
        back, length = longest(text, at)
        items.append((back, length, text[at + length]))
        at = at + length + 1
    return items
`,
    solution: `def unpack(items):
    text = ""
    for back, length, following in items:
        for step in range(length):
            text = text + text[-back]           # one at a time, so it may copy what it has just written
        text = text + following
    return text


def longest(text, at):
    best = (0, 0)
    for start in range(at):
        length = 0
        while at + length < len(text) - 1 and text[start + length] == text[at + length]:
            length = length + 1
        if length > best[1]:
            best = (at - start, length)
    return best


def pack(text):
    items = []
    at = 0
    while at < len(text):
        back, length = longest(text, at)
        items.append((back, length, text[at + length]))
        at = at + length + 1
    return items
`,
    hints: ['`unpack`: `text = text + text[-back]`, `length` times. After each step the end has moved, so `text[-back]` is the next one.', '`longest`: count up while `text[start + length] == text[at + length]`.', 'Stop at `at + length < len(text) - 1`, so that one character is left for `next`.'],
    cases: [c('unpack([(0, 0, "a"), (0, 0, "b"), (2, 2, "c")])', 'ababc', 'go back 2, copy 2'), c('unpack([(0, 0, "a"), (1, 5, "b")])', 'aaaaaab', 'copying what was just written'), c('longest("abcabcd", 3)', [3, 3], 'abc, three back'), c('longest("abcd", 2)', [0, 0], 'c is new'), c('longest("aaaaa", 1)', [1, 3], 'leaves one for next'), c('len(pack("the cat sat on the mat. the cat sat on the hat."))', 16, '47 characters'), c('pack("abababab")[-1]', [2, 5, 'b'], 'one item for the rest'), c('[unpack(pack(t)) == t for t in ("banana", "aaaaaaaaaa", "abcdef", "x", "")]', [true, true, true, true, true], 'there and back'), c('len(pack("la" * 200))', 3, '400 characters in three items')],
  },
  guess: {
    title: 'Store the errors of a guess',
    prelude: SKY,
    draws: 'picture',
    call: 'show(errors(SKY))',
    prompt: 'Guess that each dot is like the one on its left. The first dot of a row has none, so guess 0.\n\n- `errors(picture)`: for each dot, the dot minus the guess, kept in a byte with `% 256`.\n- `restore(stored)`: the picture back. Here the dot on the left is the one you have **just restored**.\n- `zip_size(picture)` and `show(stored)` are there already. `zip_size` is how many bytes ZIP\'s method needs, and `show` makes small errors visible: grey is 0.\n\n**Press Run**, then compare `zip_size(SKY)` with `zip_size(errors(SKY))`.',
    starter: `import zlib


def errors(picture):
    result = []
    for row in picture:
        new_row = []
        left = 0
        for dot in row:
            new_row.append(dot)               # minus the guess, in a byte
            left = dot
        result.append(new_row)
    return result


def restore(stored):
    return stored


def zip_size(picture):
    return len(zlib.compress(bytes(dot for row in picture for dot in row), 9))


def show(stored):
    return [[max(0, min(255, 128 + 6 * (e - 256 if e > 127 else e))) for e in row] for row in stored]
`,
    solution: `import zlib


def errors(picture):
    result = []
    for row in picture:
        new_row = []
        left = 0
        for dot in row:
            new_row.append((dot - left) % 256)
            left = dot
        result.append(new_row)
    return result


def restore(stored):
    result = []
    for row in stored:
        new_row = []
        left = 0
        for error in row:
            dot = (left + error) % 256
            new_row.append(dot)
            left = dot
        result.append(new_row)
    return result


def zip_size(picture):
    return len(zlib.compress(bytes(dot for row in picture for dot in row), 9))


def show(stored):
    return [[max(0, min(255, 128 + 6 * (e - 256 if e > 127 else e))) for e in row] for row in stored]
`,
    hints: ['The error is `(dot - left) % 256`. In Python, `-3 % 256` is 253.', 'Backwards: `dot = (left + error) % 256`.', 'In `restore`, `left` has to become the restored dot, not the error.'],
    cases: [c('errors([[100, 102, 101, 101]])', [[100, 2, 255, 0]], '−1 is stored as 255'), c('errors([[5, 5], [9, 9]])', [[5, 0], [9, 0]], 'each row starts afresh'), c('restore([[100, 2, 255, 0]])', [[100, 102, 101, 101]], 'and back'), c('restore(errors([[0, 255, 0, 255]]))', [[0, 255, 0, 255]], 'the biggest jumps there are'), c('restore(errors(SKY)) == SKY', true, 'every dot of the picture'), c('zip_size(errors(SKY)) < zip_size(SKY)', true, 'smaller, with nothing lost'), c('errors([])', [], 'no picture')],
  },
  zip: {
    title: 'Write a real ZIP file',
    prelude: UNZIP,
    makes: 'zip',
    call: 'zip_file("hello.txt", ("Hello from my own ZIP file. " * 20).encode())',
    prompt: 'Build a ZIP with one file in it, as `bytes`. It has four parts:\n\n1. a **header**: the bytes `PK`, 3, 4, then `about(…)`, then the name\n2. the packed data\n3. an entry in the **list of contents** at the end: `PK`, 1, 2, then `little(20, 2)`, `about(…)`, 10 zero bytes, four bytes for the place where the header starts (0 here), then the name\n4. the **end**: `PK`, 5, 6, four zero bytes, the number of files in two bytes, twice, the length of the list and the place where it starts in four bytes each, and two zero bytes\n\n`deflate`, `little` and `about` are done. In `b"PK\\x03\\x04"`, `\\x03` is the byte 3.\n\n- `zip_file(name, data)`: the whole file.\n- `ratio(data)`: the size before, divided by the size after `deflate`.\n\n**Press Run and download it.** Your computer can open it.',
    starter: `import zlib


def little(number, size):
    return number.to_bytes(size, "little")        # the small part first


def deflate(data):
    packer = zlib.compressobj(9, zlib.DEFLATED, -15)      # LZ77, then Huffman
    return packer.compress(data) + packer.flush()


def about(name, data, packed):
    """What both the header and the list say about a file: 26 bytes."""
    return (little(20, 2) + little(0, 2) + little(8, 2)   # version, nothing special, method 8: deflate
            + little(0, 2) + little(33, 2)                # time and date: 1 January 1980
            + little(zlib.crc32(data), 4)                 # the check value
            + little(len(packed), 4) + little(len(data), 4)
            + little(len(name), 2) + little(0, 2))


def zip_file(name, data):
    name = name.encode("utf-8")
    packed = deflate(data)
    header = b"PK\\x03\\x04" + about(name, data, packed) + name
    entry = b"PK\\x01\\x02"                         # the list has one entry
    end = b"PK\\x05\\x06"
    return header + packed + entry + end


def ratio(data):
    return 1
`,
    solution: `import zlib


def little(number, size):
    return number.to_bytes(size, "little")        # the small part first


def deflate(data):
    packer = zlib.compressobj(9, zlib.DEFLATED, -15)      # LZ77, then Huffman
    return packer.compress(data) + packer.flush()


def about(name, data, packed):
    """What both the header and the list say about a file: 26 bytes."""
    return (little(20, 2) + little(0, 2) + little(8, 2)   # version, nothing special, method 8: deflate
            + little(0, 2) + little(33, 2)                # time and date: 1 January 1980
            + little(zlib.crc32(data), 4)                 # the check value
            + little(len(packed), 4) + little(len(data), 4)
            + little(len(name), 2) + little(0, 2))


def zip_file(name, data):
    name = name.encode("utf-8")
    packed = deflate(data)
    header = b"PK\\x03\\x04" + about(name, data, packed) + name
    entry = (b"PK\\x01\\x02" + little(20, 2) + about(name, data, packed)
             + bytes(10)                          # no comment, no special marks
             + little(0, 4)                       # the header starts at byte 0
             + name)
    where = len(header) + len(packed)
    end = (b"PK\\x05\\x06" + bytes(4) + little(1, 2) + little(1, 2)
           + little(len(entry), 4) + little(where, 4) + bytes(2))
    return header + packed + entry + end


def ratio(data):
    return len(data) / len(deflate(data))
`,
    hints: ['`bytes(10)` is ten zero bytes.', 'The entry: `b"PK\\x01\\x02" + little(20, 2) + about(name, data, packed) + bytes(10) + little(0, 4) + name`.', 'The list begins after the header and the packed data: `len(header) + len(packed)`.', 'The end: `b"PK\\x05\\x06" + bytes(4) + little(1, 2) + little(1, 2) + little(len(entry), 4) + little(where, 4) + bytes(2)`.'],
    cases: [c('same_after(zip_file("a.txt", b"hello"), "a.txt", "hello")', true, 'another program can read it'), c('same_after(zip_file("price.txt", "5€".encode()), "price.txt", "5€")', true, 'bytes of every kind'), c('same_after(zip_file("empty.txt", b""), "empty.txt", "")', true, 'an empty file'), c('list(zip_file("a.txt", b"hello")[-22:-18])', [80, 75, 5, 6], 'the end is always 22 bytes long'), c('ratio(b"the cat sat on the mat. " * 1000) > 100', true, 'a text that repeats packs very well'), c('ratio(deflate(b"the cat sat on the mat. " * 1000)) < 2', true, 'what is packed can hardly be packed again')],
  },
}
