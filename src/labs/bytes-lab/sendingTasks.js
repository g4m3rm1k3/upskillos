// The Python of the part on sending bytes. See tasks.js for how a task is made.
const c = (call, expected, why) => ({ call, expected, why })
const MIX = `
def mixed(packets):
    """What a network does: another order, and one packet twice."""
    return packets[1::2] + packets[::2] + packets[:1]

def damaged(packet):
    """The same packet with one bit flipped in its data."""
    return packet[:-1] + bytes([packet[-1] ^ 1])
`
const PIECES = `
def arrive(stream, size):
    """Feeds a stream to take(), size bytes at a time, and collects the messages."""
    buffer = b""
    found = []
    for at in range(0, len(stream), size):
        buffer = buffer + stream[at:at + size]
        messages, buffer = take(buffer)
        found = found + messages
    return found, buffer
`
export const SENDING_TASKS = {
  packets: {
    title: 'Packets, out and back',
    prelude: MIX,
    prompt: 'A packet is `bytes` with this header, then the data:\n\n| Bytes | Field |\n|---|---|\n| 2 | the number of the packet, from 0 |\n| 2 | how many packets there are |\n| 1 | how many bytes of data follow |\n| 1 | the sum of the data bytes, `% 256` |\n\n- `make_packets(message, size)`: the list of packets.\n- `read_packet(packet)`: `(number, count, data)`, or `None` if the length or the check doesn\'t fit.\n- `missing(packets)`: the numbers that haven\'t arrived in good order, smallest first.\n- `put_together(packets)`: the message, or `None` if something is missing.\n\nNumbers have the big part first. `mixed` and `damaged` are the lab\'s network.',
    starter: `def check(data):
    return sum(data) % 256


def make_packets(message, size):
    count = (len(message) + size - 1) // size        # how many, with the last one that isn't full
    packets = []
    for number in range(count):
        data = message[number * size:(number + 1) * size]
        header = number.to_bytes(2, "big")           # and the other three fields?
        packets.append(header + data)
    return packets


def read_packet(packet):
    number = int.from_bytes(packet[0:2], "big")
    count = int.from_bytes(packet[2:4], "big")
    data = packet[6:]
    return number, count, data                       # without a look at length and check


def missing(packets):
    return []


def put_together(packets):
    message = b""
    for packet in packets:                           # in the order they came?
        number, count, data = read_packet(packet)
        message = message + data
    return message
`,
    solution: `def check(data):
    return sum(data) % 256


def make_packets(message, size):
    count = (len(message) + size - 1) // size
    packets = []
    for number in range(count):
        data = message[number * size:(number + 1) * size]
        header = number.to_bytes(2, "big") + count.to_bytes(2, "big") + bytes([len(data), check(data)])
        packets.append(header + data)
    return packets


def read_packet(packet):
    number = int.from_bytes(packet[0:2], "big")
    count = int.from_bytes(packet[2:4], "big")
    data = packet[6:]
    if len(data) != packet[4] or check(data) != packet[5]:
        return None
    return number, count, data


def collect(packets):
    """The good packets by their number, and how many there should be."""
    good = {}
    total = 0
    for packet in packets:
        read = read_packet(packet)
        if read is not None:
            number, total, data = read
            good[number] = data
    return good, total


def missing(packets):
    good, total = collect(packets)
    result = []
    for number in range(total):
        if number not in good:
            result.append(number)
    return result


def put_together(packets):
    if missing(packets):
        return None
    good, total = collect(packets)
    message = b""
    for number in range(total):
        message = message + good[number]
    return message
`,
    hints: ['The header: `number.to_bytes(2, "big") + count.to_bytes(2, "big") + bytes([len(data), check(data)])`.', 'In `read_packet`, compare `packet[4]` with `len(data)` and `packet[5]` with `check(data)`.', 'Put the good packets into a dictionary, `good[number] = data`. Then a packet that comes twice does no harm, and the order doesn\'t matter.'],
    cases: [c('list(make_packets(b"Hello", 3)[0])', [0, 0, 0, 2, 3, 25, 72, 101, 108], 'number 0 of 2, 3 bytes, check 281 % 256'), c('len(make_packets(b"Hello", 3))', 2, 'the last one is shorter'), c('list(read_packet(make_packets(b"Hello", 3)[1])[2])', [108, 111], 'the second one\'s data'), c('read_packet(damaged(make_packets(b"Hello", 3)[0]))', null, 'the check doesn\'t fit'), c('put_together(mixed(make_packets(b"Packets take their own way.", 4))).decode()', 'Packets take their own way.', 'mixed up, and one twice'), c('missing(make_packets(b"Packets take their own way.", 4)[2:5])', [0, 1, 5, 6], 'four are missing'), c('missing([damaged(p) if i == 1 else p for i, p in enumerate(make_packets(b"Hello there", 4))])', [1], 'a damaged one counts as missing'), c('put_together(make_packets(b"Hello", 2)[:2])', null, 'the end is missing')],
  },
  checks: {
    title: 'The check that PNG and ZIP use',
    prompt: '- `sum_check(data)`: the sum of the bytes, `% 256`.\n- `step(crc)`: one step of the CRC. If the last bit is 1, move everything one place to the right **and** then XOR with `POLYNOMIAL`. If it is 0, only move.\n- `crc32(data)`: begin with 32 ones, `0xFFFFFFFF`. For each byte: XOR it into the register, then do `step` eight times. At the end XOR with `0xFFFFFFFF` once more.\n\n`a ^ b` is XOR, `crc & 1` is the last bit, and `crc >> 1` moves one place to the right. Your result has to be the same as the one from `zlib`, which every ZIP program uses.',
    starter: `import zlib

POLYNOMIAL = 0xEDB88320


def sum_check(data):
    return 0


def step(crc):
    return crc >> 1                      # and if a 1 falls out?


def crc32(data):
    crc = 0xFFFFFFFF
    for byte in data:
        crc = crc ^ byte
        crc = step(crc)                  # only once?
    return crc ^ 0xFFFFFFFF
`,
    solution: `import zlib

POLYNOMIAL = 0xEDB88320


def sum_check(data):
    return sum(data) % 256


def step(crc):
    if crc & 1:
        return (crc >> 1) ^ POLYNOMIAL
    return crc >> 1


def crc32(data):
    crc = 0xFFFFFFFF
    for byte in data:
        crc = crc ^ byte
        for bit in range(8):
            crc = step(crc)
    return crc ^ 0xFFFFFFFF
`,
    hints: ['`if crc & 1:` asks whether the last bit is 1.', '`(crc >> 1) ^ POLYNOMIAL`: first move, then XOR.', 'A byte has eight bits, so `step` is done eight times for each byte.'],
    cases: [c('sum_check(b"AB")', 131, '65 + 66'), c('sum_check(bytes([200, 100]))', 44, '300 − 256'), c('sum_check(b"PAY 19") == sum_check(b"PAY 91")', true, 'the sum doesn\'t notice the order'), c('step(2)', 1, 'a 0 falls out'), c('step(1)', 3988292384, 'a 1 falls out'), c('crc32(b"")', 0, 'nothing'), c('crc32(b"IEND")', 2923585666, 'the check at the end of every PNG file'), c('crc32(b"PAY 19") == crc32(b"PAY 91")', false, 'the CRC notices'), c('all(crc32(d) == zlib.crc32(d) for d in (b"a", b"hello", bytes(range(256))))', true, 'the same as in every ZIP program')],
  },
  hamming: {
    title: 'A word that repairs itself',
    prompt: 'A word has seven places, 1 to 7. Places 1, 2 and 4 hold checks, and 3, 5, 6 and 7 hold the data. Each check makes the number of ones in its group even:\n\n| Check | Its group |\n|---|---|\n| 1 | 1, 3, 5, 7 |\n| 2 | 2, 3, 6, 7 |\n| 4 | 4, 5, 6, 7 |\n\n- `protect(bits)`: four bits in, seven out.\n- `wrong_place(word)`: the sum of the checks that fail. 0 means that all is well.\n- `repair(word)`: the four data bits, after at most one wrong bit has been put right.\n\nLists count from 0, so place 5 is `word[4]`.',
    starter: `GROUPS = {1: [1, 3, 5, 7], 2: [2, 3, 6, 7], 4: [4, 5, 6, 7]}


def ones(word, group):
    """How many ones there are at these places."""
    count = 0
    for place in group:
        count = count + word[place - 1]
    return count


def protect(bits):
    word = [0, 0, bits[0], 0, bits[1], bits[2], bits[3]]
    # set places 1, 2 and 4
    return word


def wrong_place(word):
    return 0


def repair(word):
    word = list(word)                  # a copy
    return [word[2], word[4], word[5], word[6]]
`,
    solution: `GROUPS = {1: [1, 3, 5, 7], 2: [2, 3, 6, 7], 4: [4, 5, 6, 7]}


def ones(word, group):
    """How many ones there are at these places."""
    count = 0
    for place in group:
        count = count + word[place - 1]
    return count


def protect(bits):
    word = [0, 0, bits[0], 0, bits[1], bits[2], bits[3]]
    for check, group in GROUPS.items():
        word[check - 1] = ones(word, group) % 2      # 1 if it was odd, so that it becomes even
    return word


def wrong_place(word):
    total = 0
    for check, group in GROUPS.items():
        if ones(word, group) % 2 == 1:
            total = total + check
    return total


def repair(word):
    word = list(word)
    place = wrong_place(word)
    if place > 0:
        word[place - 1] = 1 - word[place - 1]
    return [word[2], word[4], word[5], word[6]]
`,
    hints: ['While the check bit is still 0, `ones(word, group) % 2` is exactly what it has to become.', '`wrong_place` adds up the names of the checks with an odd number of ones.', '`1 - bit` turns 0 into 1 and 1 into 0.'],
    cases: [c('protect([1, 0, 1, 1])', [0, 1, 1, 0, 0, 1, 1], 'three checks added'), c('protect([0, 0, 0, 0])', [0, 0, 0, 0, 0, 0, 0], 'nothing to balance'), c('wrong_place([0, 1, 1, 0, 0, 1, 1])', 0, 'all is well'), c('wrong_place([0, 1, 1, 0, 0, 0, 1])', 6, 'checks 2 and 4 fail'), c('repair([0, 1, 1, 0, 0, 0, 1])', [1, 0, 1, 1], 'put right'), c('repair([1, 1, 1, 0, 0, 1, 1])', [1, 0, 1, 1], 'a damaged check bit does no harm'), c('all(repair([b ^ (i == hit) for i, b in enumerate(protect([a, b1, c, d]))]) == [a, b1, c, d] for a in (0, 1) for b1 in (0, 1) for c in (0, 1) for d in (0, 1) for hit in range(8))', true, 'every word with every single mistake'), c('repair([1, 0, 1, 0, 0, 1, 1]) == [1, 0, 1, 1]', false, 'two mistakes are too many')],
  },
  borders: {
    title: 'Find the messages in a stream',
    prelude: PIECES,
    call: 'arrive(frame(b"HELLO") + frame(b"WORLD"), 3)',
    prompt: '- `frame(message)`: the length of the message in **four** bytes, the big part first, then the message.\n- `take(buffer)`: gets everything that has arrived so far and hasn\'t been used. It gives two things: a list of the messages that are complete, and the bytes that are left over.\n\n`arrive(stream, size)` is the lab\'s. It lets a stream arrive `size` bytes at a time and calls your `take` after each piece.',
    starter: `def frame(message):
    return message                       # how will the receiver know where it ends?


def take(buffer):
    messages = []
    messages.append(buffer)              # everything that is there, as one message
    return messages, b""
`,
    solution: `def frame(message):
    return len(message).to_bytes(4, "big") + message


def take(buffer):
    messages = []
    while len(buffer) >= 4:                              # is the length there?
        length = int.from_bytes(buffer[:4], "big")
        if len(buffer) < 4 + length:
            break                                        # the message isn't all there yet
        messages.append(buffer[4:4 + length])
        buffer = buffer[4 + length:]
    return messages, buffer
`,
    hints: ['`len(message).to_bytes(4, "big") + message`.', 'In `take`: as long as there are four bytes, read the length. Are there `4 + length` bytes? If not, stop and wait.', 'After taking a message, `buffer = buffer[4 + length:]`. There may be another one behind it.'],
    cases: [c('list(frame(b"HI"))', [0, 0, 0, 2, 72, 73], 'the length, then the message'), c('take(frame(b"HI") + frame(b"BYE"))[0] == [b"HI", b"BYE"]', true, 'two at once'), c('len(take(frame(b"HI") + frame(b"BYE")[:5])[1])', 5, 'the second one isn\'t complete, so it is kept'), c('take(b"\\x00\\x00")[0]', [], 'not even the length is there'), c('take(frame(b""))[0] == [b""]', true, 'an empty message is a message'), c('[arrive(frame(b"HELLO") + frame(b"") + frame(b"WORLD"), n)[0] == [b"HELLO", b"", b"WORLD"] for n in (1, 2, 3, 7, 100)]', [true, true, true, true, true], 'however the bytes arrive'), c('len(arrive(frame(bytes(300)), 50)[0][0])', 300, 'longer than one byte can count')],
  },
  web: {
    title: 'Speak HTTP, and work out the time',
    prompt: 'HTTP is text. Every line ends with `\\r\\n` (the bytes 13 and 10), and an **empty line** ends the header.\n\n- `request(host, path)`: the bytes of `GET /cat.jpg HTTP/1.1`, then `Host: example.com`, then `Connection: close`, and the empty line.\n- `read_answer(data)`: `(number, headers, body)`. The first line is like `HTTP/1.1 200 OK`, and the number is its second word. `headers` is a dictionary with the names in **small letters**. The body is everything after the empty line, as bytes.\n- `seconds(size, megabits, delay)`: how long `size` **bytes** take on a line with that many **megabits** a second, after a delay in milliseconds.\n\n`data.split(b"\\r\\n\\r\\n", 1)` cuts at the first empty line, `text.split("\\r\\n")` gives the lines, `line.split(": ", 1)` a name and a value, and `.lower()` small letters.',
    starter: `def request(host, path):
    lines = ["GET " + path + " HTTP/1.1"]
    text = "\\r\\n".join(lines)
    return text.encode("ascii")                 # which lines are missing, and how does it end?


def read_answer(data):
    head, body = data.split(b"\\r\\n\\r\\n", 1)
    lines = head.decode("ascii").split("\\r\\n")
    number = 0
    headers = {}
    return number, headers, body


def seconds(size, megabits, delay):
    return size / (megabits * 1000000)          # bytes, or bits?
`,
    solution: `def request(host, path):
    lines = ["GET " + path + " HTTP/1.1", "Host: " + host, "Connection: close", "", ""]
    text = "\\r\\n".join(lines)
    return text.encode("ascii")


def read_answer(data):
    head, body = data.split(b"\\r\\n\\r\\n", 1)
    lines = head.decode("ascii").split("\\r\\n")
    number = int(lines[0].split(" ")[1])
    headers = {}
    for line in lines[1:]:
        name, value = line.split(": ", 1)
        headers[name.lower()] = value
    return number, headers, body


def seconds(size, megabits, delay):
    return delay / 1000 + size * 8 / (megabits * 1000000)
`,
    hints: ['Two empty texts at the end of the list give the line end after the last line and the empty line: `[…, "Connection: close", "", ""]`.', '`int(lines[0].split(" ")[1])` is the number. The headers are in `lines[1:]`.', 'Bytes times 8 are bits. A delay of 50 ms is `50 / 1000` seconds.'],
    cases: [c('request("example.com", "/cat.jpg").decode()', 'GET /cat.jpg HTTP/1.1\r\nHost: example.com\r\nConnection: close\r\n\r\n', 'four line ends'), c('read_answer(b"HTTP/1.1 200 OK\\r\\nContent-Length: 2\\r\\n\\r\\nhi")[0]', 200, 'here it is'), c('read_answer(b"HTTP/1.1 404 Not Found\\r\\nContent-Length: 0\\r\\n\\r\\n")[0]', 404, 'not found'), c('read_answer(b"HTTP/1.1 200 OK\\r\\nContent-Type: image/png\\r\\nCONTENT-LENGTH: 2\\r\\n\\r\\nhi")[1]', { 'content-type': 'image/png', 'content-length': '2' }, 'names in small letters'), c('list(read_answer(b"HTTP/1.1 200 OK\\r\\nA: 1\\r\\n\\r\\n\\x01\\r\\n\\r\\n\\x02")[2])', [1, 13, 10, 13, 10, 2], 'an empty line in the body belongs to the body'), c('seconds(12500000, 100, 0)', 1, '100 megabits are 12.5 megabytes'), c('seconds(1000, 100, 50)', 0.05008, 'for a small file nearly all of it is waiting')],
  },
}
