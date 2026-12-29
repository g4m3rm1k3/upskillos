// The Python of the part on secrecy. See tasks.js for how a task is made.
import { utf8, toHex } from './bits.js'
import { LETTER, scramble } from './secrecy.js'

const c = (call, expected, why) => ({ call, expected, why })
const HIDDEN = scramble(utf8(LETTER), utf8('NIGHT')).map(toHex).join('').match(/.{1,96}/g).map(line => `    "${line}"`).join('\n')
export const SECRECY_TASKS = {
  scrambler: {
    title: 'Hide and reveal',
    prompt: '- `scramble(data, key)`: each byte of `data` XOR one byte of `key`. When the key is used up, it begins again.\n- `hide(text, key)`: both are text. Gives the hidden bytes as hex, so that they can be sent as text.\n- `reveal(hidden, key)`: the text again.\n- `find_key(hidden, start)`: you know how the message begins, for example with `"Dear "`. Which bytes of the key does that give away?\n\n`i % len(key)` begins again at 0, `data.hex()` and `bytes.fromhex(text)` go to hex and back.',
    starter: `def scramble(data, key):
    result = []
    for byte in data:
        result.append(byte ^ key[0])          # always the first byte of the key?
    return bytes(result)


def hide(text, key):
    return scramble(text.encode("utf-8"), key.encode("utf-8")).hex()


def reveal(hidden, key):
    return hidden


def find_key(hidden, start):
    return b""
`,
    solution: `def scramble(data, key):
    result = []
    for i in range(len(data)):
        result.append(data[i] ^ key[i % len(key)])
    return bytes(result)


def hide(text, key):
    return scramble(text.encode("utf-8"), key.encode("utf-8")).hex()


def reveal(hidden, key):
    return scramble(bytes.fromhex(hidden), key.encode("utf-8")).decode("utf-8")


def find_key(hidden, start):
    known = start.encode("utf-8")
    first = bytes.fromhex(hidden)[:len(known)]
    return scramble(first, known)
`,
    hints: ['You need the place, so loop over `range(len(data))` and use `data[i] ^ key[i % len(key)]`.', '`reveal` does the same as `hide`, backwards: from hex to bytes, scramble, decode.', 'Hidden XOR message is the key. So scramble the first hidden bytes with the text you know.'],
    cases: [c('list(scramble(b"HI", b"K"))', [3, 2], '72 ^ 75 and 73 ^ 75'), c('list(scramble(b"AAAAA", b"abc"))', [32, 35, 34, 32, 35], 'the key begins again'), c('scramble(scramble(b"any bytes", b"bird"), b"bird").decode()', 'any bytes', 'twice gives it back'), c('hide("HI", "K")', '0302', 'as hex'), c('reveal(hide("Zoë has 5€", "bird"), "bird")', 'Zoë has 5€', 'any text'), c('reveal(hide("Zoo", "bird"), "bark") == "Zoo"', false, 'the wrong key'), c('find_key(hide("Dear Ana, come at ten", "BIRD"), "Dear ").decode()', 'BIRDB', 'who knows the start has the key'), c('scramble(b"", b"bird").decode()', '', 'nothing')],
  },
  cracker: {
    title: 'Break it',
    prelude: `
def scramble(data, key):
    return bytes(byte ^ key[i % len(key)] for i, byte in enumerate(data))

SECRET = bytes.fromhex(
${HIDDEN}
)
`,
    call: 'print(*crack(SECRET), sep="\\n\\n")',
    prompt: 'The lab has a hidden English text, `SECRET`, and `scramble(data, key)`. You don\'t get the key.\n\n- `score(data)`: how many bytes are in `COMMON`.\n- `best_key(data)`: the key **of one byte**, 0 to 255, whose result has the highest score.\n- `same_after(data, by)`: how many bytes are equal to the one `by` places further on, divided by the number of pairs.\n- `key_length(data)`: the distance from 1 to 12 with the highest share.\n- `crack(data)`: gives `(key, text)`. Every n-th byte was hidden with the same byte of the key, and `data[start::n]` takes exactly those.',
    starter: `COMMON = b" etaoinshr"


def score(data):
    return 0


def best_key(data):
    best = 0
    # try every key from 0 to 255 with scramble(data, bytes([key]))
    return best


def same_after(data, by):
    return 0


def key_length(data):
    return 1


def crack(data):
    n = key_length(data)
    key = bytes([best_key(data)])         # one byte. And if the key has n?
    return key.decode("latin-1"), scramble(data, key).decode("latin-1")
`,
    solution: `COMMON = b" etaoinshr"


def score(data):
    count = 0
    for byte in data:
        if byte in COMMON:
            count = count + 1
    return count


def best_key(data):
    best = 0
    best_score = -1
    for key in range(256):
        now = score(scramble(data, bytes([key])))
        if now > best_score:
            best = key
            best_score = now
    return best


def same_after(data, by):
    pairs = len(data) - by
    same = 0
    for i in range(pairs):
        if data[i] == data[i + by]:
            same = same + 1
    return same / pairs


def key_length(data):
    best = 1
    for by in range(1, 13):
        if same_after(data, by) > same_after(data, best):
            best = by
    return best


def crack(data):
    n = key_length(data)
    key = bytes(best_key(data[start::n]) for start in range(n))
    return key.decode("latin-1"), scramble(data, key).decode("latin-1")
`,
    hints: ['`best_key` remembers the best score so far, and the key that gave it.', '`same_after(b"ABAB", 2)` has two pairs, A with A and B with B, so it gives 1.', 'In `crack`: for each `start` from 0 to n − 1, find the best key of `data[start::n]`. Together these are the key.'],
    cases: [c('score(b"The hat")', 6, 'all but the capital T'), c('best_key(scramble(b"The money is under the third stone.", b"K"))', 75, 'K is 75'), c('same_after(b"ABAB", 2)', 1, 'both pairs'), c('same_after(b"ABAC", 2)', 0.5, 'one of two'), c('key_length(SECRET)', 5, 'the highest bar'), c('crack(SECRET)[0]', 'NIGHT', 'the key'), c('crack(SECRET)[1][:35]', 'The keeper of the old lighthouse wr', 'and the text')],
  },
  sealed: {
    title: 'Pack, hide and guard',
    prompt: 'Two functions are ready. `stream(key, number, count)` makes as many key bytes as you like from a short key, others for each `number`. `tag(key, data)` is a check of 32 bytes that only somebody with the key can work out.\n\n- `seal(text, key, number)`: compress the text, scramble it with the stream, put the number in front (8 bytes, the big part first), and at the end the tag **of everything before it**.\n- `open_sealed(sealed, key)`: check the tag first. If it doesn\'t fit, give `None` and open nothing. If it does, go the whole way back to the text.\n\n`zlib.compress(data)` and `zlib.decompress(data)` pack and unpack.',
    starter: `import hashlib
import hmac
import zlib


def stream(key, number, count):
    """count bytes that nobody can guess without the key."""
    result = b""
    block = 0
    while len(result) < count:
        result = result + hashlib.sha256(key + number.to_bytes(8, "big") + block.to_bytes(8, "big")).digest()
        block = block + 1
    return result[:count]


def tag(key, data):
    """A check with the key in it, 32 bytes."""
    return hmac.new(key + b"tag", data, "sha256").digest()


def scramble(data, key):
    return bytes(a ^ b for a, b in zip(data, key))


def seal(text, key, number):
    data = text.encode("utf-8")
    hidden = scramble(data, stream(key, number, len(data)))     # packed? guarded?
    return number.to_bytes(8, "big") + hidden


def open_sealed(sealed, key):
    number = int.from_bytes(sealed[:8], "big")
    hidden = sealed[8:]
    data = scramble(hidden, stream(key, number, len(hidden)))
    return data.decode("utf-8", "replace")
`,
    solution: `import hashlib
import hmac
import zlib


def stream(key, number, count):
    """count bytes that nobody can guess without the key."""
    result = b""
    block = 0
    while len(result) < count:
        result = result + hashlib.sha256(key + number.to_bytes(8, "big") + block.to_bytes(8, "big")).digest()
        block = block + 1
    return result[:count]


def tag(key, data):
    """A check with the key in it, 32 bytes."""
    return hmac.new(key + b"tag", data, "sha256").digest()


def scramble(data, key):
    return bytes(a ^ b for a, b in zip(data, key))


def seal(text, key, number):
    packed = zlib.compress(text.encode("utf-8"))
    hidden = scramble(packed, stream(key, number, len(packed)))
    body = number.to_bytes(8, "big") + hidden
    return body + tag(key, body)


def open_sealed(sealed, key):
    body = sealed[:-32]
    if not hmac.compare_digest(tag(key, body), sealed[-32:]):
        return None
    number = int.from_bytes(body[:8], "big")
    hidden = body[8:]
    packed = scramble(hidden, stream(key, number, len(hidden)))
    return zlib.decompress(packed).decode("utf-8")
`,
    hints: ['In `seal`: pack, scramble, then `body = number + hidden`, and return `body + tag(key, body)`.', 'The tag is the last 32 bytes, `sealed[-32:]`, and the body is `sealed[:-32]`.', 'Work out the tag of the body again and compare. `hmac.compare_digest(a, b)` always takes the same time, so nobody can learn from the time how much was right.'],
    cases: [c('open_sealed(seal("Meet me at ten €", b"bird", 1), b"bird")', 'Meet me at ten €', 'there and back'), c('list(seal("hi", b"bird", 5)[:8])', [0, 0, 0, 0, 0, 0, 0, 5], 'the number is in front and isn\'t secret'), c('len(seal("again and " * 100, b"bird", 1)) < 100', true, '1,000 bytes, packed before hiding'), c('open_sealed(seal("PAY 10", b"bird", 1), b"bard")', null, 'the wrong key'), c('open_sealed(bytes([b ^ (i == 10) for i, b in enumerate(seal("PAY 10", b"bird", 1))]), b"bird")', null, 'one bit was changed on the way'), c('open_sealed(bytes([b ^ (i == 7) for i, b in enumerate(seal("PAY 10", b"bird", 1))]), b"bird")', null, 'the number is guarded too'), c('seal("yes", b"bird", 1)[8:-32] == seal("yes", b"bird", 2)[8:-32]', false, 'the same text looks different each time')],
  },
}
