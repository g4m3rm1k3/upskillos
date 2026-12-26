# Coding, compression and error correction

The entropy lesson found two limits. A source with entropy H cannot be described with fewer than H bits per symbol on average, and a noisy channel cannot carry more than its capacity. This lesson builds the codes that approach those limits. **Compression** removes redundancy: it gives short codewords to common symbols and long ones to rare symbols, or replaces repeated passages with references to earlier ones. **Error correction** adds redundancy back, in a controlled way, so that a receiver can detect and repair the damage done by noise. Every file format, phone call, QR code and space probe uses both, often one after the other: compress first, then protect.

This lesson builds **prefix codes** and checks them with the **Kraft inequality**; constructs **Huffman codes**, the best possible symbol-by-symbol codes, and pushes them towards the entropy by coding blocks; compresses real and random data with zlib and proves that no method compresses every file; corrects errors with the **Hamming (7,4) code** and compares it with repetition; and recovers lost data with a **Reed–Solomon** erasure code built from polynomials modulo a prime.

Prerequisites: [entropy and information](#/notebook-lab?lesson=math-entropy), [modular inverses and the Chinese remainder theorem](#/notebook-lab?lesson=math-modular-inverses-and-crt) and [boolean algebra](#/notebook-lab?lesson=math-boolean-algebra). Run the demos in order: the first one imports the libraries the rest use.

## 1. Prefix codes and the Kraft inequality

A **code** assigns each symbol a string of bits, its codeword. To decode a stream without separators, no codeword may be the beginning of another: such a code is **prefix-free**, and the decoder can read bits until a codeword is complete, with no lookahead. Codewords cannot all be short. In a prefix code, a codeword of length ℓ rules out the fraction 2^{−ℓ} of all long bit strings, the ones that start with it, so the **Kraft inequality** Σ 2^{−ℓᵢ} ≤ 1 must hold. Conversely, any lengths satisfying it can be realised by a prefix code. McMillan showed that the inequality holds for every uniquely decodable code, so nothing is lost by insisting on prefix codes. Choosing ℓ(x) = ⌈−log₂ p(x)⌉, the **Shannon code**, satisfies Kraft and gives an average length between H and H + 1.

::: math
\[ \sum_i 2^{-\ell_i} \le 1 \ (\text{Kraft–McMillan}), \qquad \ell(x) = \lceil -\log_2 p(x) \rceil \;\Rightarrow\; H \le \bar{\ell} < H + 1 \]
In code: count the ways to split a bit string into codewords for three codes, one prefix-free, one uniquely decodable but not prefix-free, and one ambiguous, and compute their Kraft sums; then build Shannon code lengths for the characters of the Zen of Python and compare their average with the entropy.
:::

Predict before running: the code {0, 1, 01} has a Kraft sum of 1¼. Can a string of its codewords always be decoded in one way?

```python type
import io
import math
import zlib
import heapq
import codecs
import random
import itertools
import contextlib
from collections import Counter
import numpy as np
import pandas as pd

def parses(bits, codewords):
    ways = [1] + [0] * len(bits)                 # ways[i] = number of ways to split bits[:i]
    for i in range(1, len(bits) + 1):
        ways[i] = sum(ways[i - len(c)] for c in codewords if bits[:i].endswith(c))
    return ways[-1]

codes = {"prefix {0, 10, 110, 111}": ["0", "10", "110", "111"],
         "suffix-free {0, 01, 11}": ["0", "01", "11"],
         "ambiguous {0, 1, 01}": ["0", "1", "01"]}
for name, cw in codes.items():
    kraft = sum(2.0 ** -len(c) for c in cw)
    prefix_free = not any(a != b and b.startswith(a) for a in cw for b in cw)
    stream = "".join(random.Random(1).choices(cw, k=12))
    print(f"{name:26s}: Kraft sum {kraft:.3f}, prefix-free {prefix_free}, ways to parse a 12-codeword stream: {parses(stream, cw)}")

def entropy(probs):
    probs = np.asarray(probs, dtype=float)
    probs = probs[probs > 0]
    return float(-(probs * np.log2(probs)).sum())

with contextlib.redirect_stdout(io.StringIO()):
    import this
zen = codecs.decode(this.s, "rot13")
freq = Counter(zen)
total = sum(freq.values())
probs = {ch: n / total for ch, n in freq.items()}
shannon_len = {ch: math.ceil(-math.log2(p)) for ch, p in probs.items()}
H_zen = entropy(list(probs.values()))
print(f"\nZen of Python: {total} characters, {len(freq)} distinct; entropy {H_zen:.3f} bits/char")
print(f"Shannon code: Kraft sum {sum(2.0 ** -l for l in shannon_len.values()):.3f}, average length {sum(probs[c] * shannon_len[c] for c in probs):.3f} bits/char;"
      f" a fixed-length code needs {math.ceil(math.log2(len(freq)))} bits/char, ASCII uses 8")
print("lengths for ' ', 'e', 't', '.', 'x':", {c: shannon_len[c] for c in " et.x"})
```

```output
prefix {0, 10, 110, 111}  : Kraft sum 1.000, prefix-free True, ways to parse a 12-codeword stream: 1
suffix-free {0, 01, 11}   : Kraft sum 1.000, prefix-free False, ways to parse a 12-codeword stream: 1
ambiguous {0, 1, 01}      : Kraft sum 1.250, prefix-free False, ways to parse a 12-codeword stream: 32

Zen of Python: 856 characters, 45 distinct; entropy 4.485 bits/char
Shannon code: Kraft sum 0.705, average length 5.009 bits/char; a fixed-length code needs 6 bits/char, ASCII uses 8
lengths for ' ', 'e', 't', '.', 'x': {' ': 3, 'e': 4, 't': 4, '.': 6, 'x': 8}
```

The prefix code has a Kraft sum of exactly 1 and its stream splits in only one way, read greedily from the left. The code {0, 01, 11} is not prefix-free, since 0 begins 01, but it is still uniquely decodable: reading backwards it is prefix-free, and its Kraft sum is also 1. The code {0, 1, 01} breaks the Kraft–McMillan bound with a sum of 1.25, and the 12-codeword stream can be split in many different ways, so a receiver cannot know what was sent. For the Zen of Python, whose characters include spaces, capitals and punctuation, the Shannon code lengths satisfy Kraft and give an average within 1 bit of the entropy, already far below the 6 bits of a fixed-length code and the 8 of ASCII. The space, the most common character, gets the shortest codeword, and rare characters such as x get long ones. Rounding each length up to a whole number wastes some of the gain, which is what Huffman's construction fixes.

::: challenge Prefix-free codes [easy]
Write `is_prefix_free(codewords)` returning True when no codeword in the list is a prefix of a different codeword, and also False if the same codeword appears twice.
```python starter
def is_prefix_free(codewords):
    return sum(2 ** -len(c) for c in codewords) <= 1
```
```python solution
def is_prefix_free(codewords):
    if len(set(codewords)) != len(codewords):
        return False
    return not any(a != b and b.startswith(a) for a in codewords for b in codewords)
```
```python test
assert is_prefix_free(["0", "10", "110", "111"]), "A standard prefix code."
assert not is_prefix_free(["0", "01", "11"]), "0 is a prefix of 01, even though the Kraft sum is 1."
assert not is_prefix_free(["1", "1"]), "Repeated codewords cannot be decoded."
assert is_prefix_free(["00", "01", "100"]) and not is_prefix_free(["10", "1011"]), "More cases."
"SUCCESS: You checked codes for the prefix property."
```
Hint: compare every pair of different codewords with `b.startswith(a)`, and check for duplicates with a set.
:::

## 2. Huffman codes

**Huffman's algorithm** (1952), found by a student avoiding a final exam, builds the best prefix code for given symbol probabilities. Repeatedly take the two least likely symbols, merge them into one with their combined probability, and continue until one remains. Unwinding the merges builds a binary tree, and each symbol's codeword is its path from the root, 0 for one branch and 1 for the other. The two rarest symbols end up as the deepest siblings, which an exchange argument shows is always optimal, and induction does the rest. The average length is at least H and less than H + 1. The extra bit matters when H is small: a coin that lands heads 90% of the time has entropy 0.469, but any code for single tosses needs a whole bit per toss. Coding **blocks** of k tosses as single symbols spreads the extra bit over k symbols, so the average per toss approaches H as k grows.

::: math
\[ H \le \bar{\ell}_{\text{Huffman}} < H + 1, \qquad \text{blocks of } k: \ H \le \frac{\bar{\ell}_k}{k} < H + \frac{1}{k} \]
In code: build a Huffman code for the characters of the Zen of Python, encode and decode the whole text, and compare the bits per character with the entropy and the Shannon code; then Huffman-code blocks of 1 to 8 tosses of a coin with P(heads) = 0.9.
:::

Predict before running: how many bits per toss does a Huffman code for blocks of 8 tosses of this coin need, compared with the entropy of 0.469?

```python type
def huffman(freqs):
    heap = [(w, i, {sym: ""}) for i, (sym, w) in enumerate(freqs.items())]
    heapq.heapify(heap)
    counter = len(heap)
    if len(heap) == 1:
        return {sym: "0" for sym in freqs}
    while len(heap) > 1:
        w1, _, c1 = heapq.heappop(heap)
        w2, _, c2 = heapq.heappop(heap)
        merged = {s: "0" + c for s, c in c1.items()}
        merged.update({s: "1" + c for s, c in c2.items()})
        heapq.heappush(heap, (w1 + w2, counter, merged))
        counter += 1
    return heap[0][2]

code = huffman(freq)
encoded = "".join(code[ch] for ch in zen)
decode_table = {v: k for k, v in code.items()}
out, buf = [], ""
for bit in encoded:
    buf += bit
    if buf in decode_table:
        out.append(decode_table[buf]); buf = ""
print(f"Huffman: {len(encoded)} bits for {total} characters = {len(encoded) / total:.3f} bits/char (entropy {H_zen:.3f}); decodes exactly: {''.join(out) == zen}")
print("codewords:", {repr(c): code[c] for c in (" ", "e", "t", "a", ".", "x", "!")})
print(f"Kraft sum of the Huffman lengths: {sum(2.0 ** -len(c) for c in code.values()):.3f}")

p_heads = 0.9
H_coin = entropy([p_heads, 1 - p_heads])
rows = []
for k in (1, 2, 3, 4, 6, 8):
    blocks = {b: p_heads ** b.count("H") * (1 - p_heads) ** b.count("T") for b in ("".join(t) for t in itertools.product("HT", repeat=k))}
    hc = huffman(blocks)
    avg = sum(p * len(hc[b]) for b, p in blocks.items()) / k
    rows.append({"block length k": k, "symbols": len(blocks), "bits per toss": round(avg, 4), "bound H + 1/k": round(H_coin + 1 / k, 4)})
print(f"\ncoin with P(heads) = 0.9: entropy {H_coin:.4f} bits per toss")
print(pd.DataFrame(rows).to_string(index=False))
```

```output
Huffman: 3869 bits for 856 characters = 4.520 bits/char (entropy 4.485); decodes exactly: True
codewords: {"' '": '101', "'e'": '010', "'t'": '1111', "'a'": '1000', "'.'": '111001', "'x'": '1001000', "'!'": '1110101101'}
Kraft sum of the Huffman lengths: 1.000

coin with P(heads) = 0.9: entropy 0.4690 bits per toss
 block length k  symbols  bits per toss  bound H + 1/k
              1        2         1.0000         1.4690
              2        4         0.6450         0.9690
              3        8         0.5327         0.8023
              4       16         0.4925         0.7190
              6       64         0.4702         0.6357
              8      256         0.4758         0.5940
```

The Huffman code for the Zen of Python decodes the text exactly and uses fewer bits per character than the Shannon code, within a fraction of a bit of the entropy. Its codeword lengths fill the Kraft sum exactly, 1.000, so no length could be shortened without breaking the prefix property. The space and e get 3-bit codewords, and rare characters such as x and ! get 7 and 10 bits. For the biased coin, single tosses cost a full bit each, more than double the entropy. Blocks of 2 tosses already need only 0.645 bits per toss, and blocks of 6 bring the cost to 0.470, within 0.002 of the entropy. Blocks of 8 happen to do slightly worse, 0.476, because the guarantee is only the bound H + 1/k, which every block length meets. The catch is that the number of block symbols doubles with every extra toss, so modern compressors use **arithmetic coding**, which achieves the same effect without building a table of every block.

::: challenge Huffman code lengths [medium]
Write `huffman_lengths(freqs)` taking a dict from symbols to positive weights (at least two symbols) and returning a dict from each symbol to the length of its codeword in a Huffman code. Use a heap: repeatedly merge the two lightest groups, adding 1 to the length of every symbol in both.
```python starter
def huffman_lengths(freqs):
    n = len(freqs)
    return {s: max(1, math.ceil(math.log2(n))) for s in freqs}
```
```python solution
def huffman_lengths(freqs):
    heap = [(w, i, [s]) for i, (s, w) in enumerate(freqs.items())]
    heapq.heapify(heap)
    lengths = {s: 0 for s in freqs}
    counter = len(heap)
    while len(heap) > 1:
        w1, _, g1 = heapq.heappop(heap)
        w2, _, g2 = heapq.heappop(heap)
        for s in g1 + g2:
            lengths[s] += 1
        heapq.heappush(heap, (w1 + w2, counter, g1 + g2))
        counter += 1
    return lengths
```
```python test
import heapq as _hq
import random as _random
def _optimal_cost(ws):
    h = list(ws); _hq.heapify(h); cost = 0
    while len(h) > 1:
        a = _hq.heappop(h); b = _hq.heappop(h); cost += a + b; _hq.heappush(h, a + b)
    return cost
_f = {"a": 45, "b": 13, "c": 12, "d": 16, "e": 9, "f": 5}
_L = huffman_lengths(_f)
assert _L["a"] == 1 and _L["f"] == 4, "The textbook example: a gets 1 bit, f gets 4."
_rng = _random.Random(2)
for _ in range(30):
    _w = {i: _rng.randint(1, 100) for i in range(_rng.randint(2, 12))}
    _L = huffman_lengths(_w)
    assert sum(2 ** -l for l in _L.values()) <= 1 + 1e-12, "The lengths must satisfy Kraft."
    assert sum(_w[s] * _L[s] for s in _w) == _optimal_cost(_w.values()), "The total cost must be optimal."
"SUCCESS: You computed Huffman code lengths."
```
Hint: each merge pushes every symbol in the two merged groups one level deeper in the tree, so its codeword gets one bit longer.
:::

## 3. Dictionary compression and its limits

Symbol codes only see how often each symbol occurs. Real data has longer patterns: words, repeated phrases, whole repeated files. **Dictionary methods** such as LZ77 (Lempel and Ziv, 1977) replace a passage that occurred earlier with a pointer, "go back 312 characters and copy 40". The **DEFLATE** format behind zip, gzip and PNG, available in Python as `zlib`, combines LZ77 with Huffman codes. No compressor can shrink every file, by a counting argument. There are 2ⁿ files of n bits but only 2ⁿ − 1 strings shorter than n bits, so at least one file of every length cannot get shorter, and if some files shrink, others must grow. Compressors work because real data is far from random. Random data, and data that is already compressed, does not compress at all.

::: math
\[ \#\{\text{bit strings shorter than } n\} = \sum_{k=0}^{n-1} 2^k = 2^n - 1 < 2^n, \qquad \text{bits per symbol} \ge H \text{ for any lossless code} \]
In code: compress with zlib a long sequence of coin tosses with P(heads) = 0.9, the Zen of Python, the Zen repeated 20 times, a word salad drawn from its vocabulary, random bytes and zlib's own output, and compare each with its entropy or original size.
:::

Predict before running: the Zen of Python repeated 20 times is 20 times as long as the original. How much larger will its compressed version be?

```python type
rng3 = np.random.default_rng(3)
tosses = rng3.random(200_000) < 0.1                     # True = tails, probability 0.1
packed = np.packbits(tosses).tobytes()
z = zlib.compress(packed, 9)
print(f"200,000 coin tosses: packed {len(packed):,} bytes -> zlib {len(z):,} bytes = {8 * len(z) / 200_000:.3f} bits per toss (entropy {H_coin:.3f})")

rows = []
zen_b = zen.encode()
random_bytes = rng3.integers(0, 256, 20_000, dtype=np.uint8).tobytes()
words = zen.lower().replace(".", " ").replace(",", " ").split()
salad = " ".join(random.Random(4).choices(words, k=4000)).encode()
for name, data in (("Zen of Python", zen_b), ("Zen x 20", zen_b * 20), ("word salad from its words", salad),
                   ("random bytes", random_bytes), ("zlib output of the word salad", zlib.compress(salad, 9))):
    c = zlib.compress(data, 9)
    rows.append({"data": name, "bytes": len(data), "compressed": len(c), "bits per byte": round(8 * len(c) / len(data), 3)})
print(pd.DataFrame(rows).to_string(index=False))
salad_freq = Counter(salad)
print(f"character entropy: Zen {H_zen:.3f} bits/char, word salad {entropy(np.array(list(salad_freq.values())) / len(salad)):.3f};"
      f" word-level entropy of the salad: {entropy(np.array(list(Counter(salad.split()).values())) / len(salad.split())):.2f} bits per word")
n_bits = 16
print(f"\ncounting: {2 ** n_bits:,} files of {n_bits} bits, but only {sum(2 ** k for k in range(n_bits)):,} shorter strings")
```

```output
200,000 coin tosses: packed 25,000 bytes -> zlib 14,110 bytes = 0.564 bits per toss (entropy 0.469)
                         data  bytes  compressed  bits per byte
                Zen of Python    856         445          4.159
                     Zen x 20  17120         566          0.264
    word salad from its words  23177        6208          2.143
                 random bytes  20000       20016          8.006
zlib output of the word salad   6208        6219          8.014
character entropy: Zen 4.485 bits/char, word salad 4.137; word-level entropy of the salad: 6.03 bits per word

counting: 65,536 files of 16 bits, but only 65,535 shorter strings
```

On the coin tosses zlib does well but not perfectly, using somewhat more than the 0.469-bit entropy per toss, because DEFLATE looks for repeated byte strings and is not tuned to biased bits. The Zen of Python compresses to a little over half its size. Repeated 20 times, it compresses to only slightly more than a single copy, since LZ77 encodes every repeat as a pointer back to the first copy, far below what any character-frequency model would allow. The word salad, words drawn at random from the Zen's vocabulary, has the same letters and words as the Zen but no structure beyond them. zlib needs 2.14 bits per byte for it, about 12.4 bits per word, against a word-level entropy of 6.03 bits per word: it finds the repeated words, but a code built for whole words would do twice as well. Random bytes do not compress at all: zlib's output is slightly larger than its input, because of its headers and block markers. Compressing zlib's own output gains nothing either, 6,208 bytes become 6,219, since compressed data looks random. The counting line shows why no compressor can avoid this: 65,536 files of 16 bits cannot all be mapped one-to-one onto the 65,535 shorter strings.

## 4. Error correction: the Hamming code

To protect data against noise, add **redundancy**. The simplest way, a **repetition code**, sends each bit three times and decodes by majority. It corrects any single flip in a group but triples the length. Richard Hamming's (7,4) code (1950) does better. It sends 4 data bits with 3 parity bits, at positions 1, 2 and 4 of a 7-bit block. Each parity bit checks the positions whose binary number contains its bit. When a single bit is flipped, the failed checks, read as a binary number, give the **position** of the error, the **syndrome**, so the receiver can flip it back. Any two of the 16 codewords differ in at least 3 positions, their **minimum distance**, so a single error leaves the received word closer to the right codeword than to any other. The code is also **perfect**: the 16 codewords, each with its 7 single-error neighbours, account for all 16 × 8 = 128 possible 7-bit words exactly.

::: math
\[ \text{syndrome} = \sum_{i:\, r_i = 1} i \pmod 2 \text{ (bitwise)} = \text{position of a single error}, \qquad d_{\min} = 3 \Rightarrow \text{corrects 1 error}, \qquad 16 \times (1 + 7) = 2^7 \]
In code: encode all 16 messages, check the minimum distance and perfection, correct every possible single error; then send 100,000 four-bit messages over a channel flipping 5% of bits uncoded, with triple repetition and with the Hamming code, and compare error rates and rates of transmission.
:::

Predict before running: on a channel flipping 5% of bits, which fails less often per 4-bit message: repetition (12 bits sent) or Hamming (7 bits sent)?

```python type
def hamming_encode(d):
    c = [0] * 8                                  # positions 1..7; index 0 unused
    c[3], c[5], c[6], c[7] = d
    for parity in (1, 2, 4):
        c[parity] = sum(c[i] for i in range(1, 8) if i & parity and i != parity) % 2
    return c[1:]

def hamming_decode(r):
    syndrome = 0
    for i, bit in enumerate(r, start=1):
        if bit:
            syndrome ^= i
    r = list(r)
    if syndrome:
        r[syndrome - 1] ^= 1
    return [r[2], r[4], r[5], r[6]], syndrome

messages = [list(m) for m in itertools.product([0, 1], repeat=4)]
codewords = [hamming_encode(m) for m in messages]
dmin = min(sum(a != b for a, b in zip(u, v)) for u, v in itertools.combinations(codewords, 2))
print("codeword for 1011:", hamming_encode([1, 0, 1, 1]), f"  minimum distance {dmin}")
neighbourhoods = {tuple(c) for cw in codewords for c in [cw] + [cw[:i] + [1 - cw[i]] + cw[i + 1:] for i in range(7)]}
print(f"codewords and their single-error neighbours cover {len(neighbourhoods)} of {2 ** 7} words: perfect code")
fixed = all(hamming_decode(cw[:i] + [1 - cw[i]] + cw[i + 1:])[0] == m for m, cw in zip(messages, codewords) for i in range(7))
print(f"every single error in every codeword is corrected: {fixed}")
cw = hamming_encode([1, 0, 1, 1]); cw[4] ^= 1
print(f"flip position 5 of 1011's codeword: syndrome {hamming_decode(cw)[1]} points at it, decoded {hamming_decode(cw)[0]}")

f, trials = 0.05, 100_000
rng4 = np.random.default_rng(4)
data = rng4.integers(0, 2, (trials, 4))
noise4 = rng4.random((trials, 4)) < f
raw_err = (noise4.any(axis=1)).mean()
noise12 = rng4.random((trials, 4, 3)) < f
rep_err = ((noise12.sum(axis=2) >= 2).any(axis=1)).mean()
noise7 = rng4.random((trials, 7)) < f
ham_err = 0
for msg, nz in zip(data, noise7):
    sent = hamming_encode(list(msg))
    received = [b ^ int(e) for b, e in zip(sent, nz)]
    ham_err += hamming_decode(received)[0] != list(msg)
rows = [{"scheme": "uncoded", "bits sent per 4": 4, "rate": 1.0, "message error rate": raw_err, "theory": 1 - (1 - f) ** 4},
        {"scheme": "repetition x3", "bits sent per 4": 12, "rate": round(1 / 3, 3), "message error rate": rep_err, "theory": 1 - (1 - 3 * f ** 2 + 2 * f ** 3) ** 4},
        {"scheme": "Hamming (7,4)", "bits sent per 4": 7, "rate": round(4 / 7, 3), "message error rate": ham_err / trials, "theory": 1 - (1 - f) ** 7 - 7 * f * (1 - f) ** 6}]
print(pd.DataFrame(rows).round(4).to_string(index=False))
print(f"channel capacity at f = {f}: {1 - entropy([f, 1 - f]):.3f} bits per bit sent")
```

```output
codeword for 1011: [0, 1, 1, 0, 0, 1, 1]   minimum distance 3
codewords and their single-error neighbours cover 128 of 128 words: perfect code
every single error in every codeword is corrected: True
flip position 5 of 1011's codeword: syndrome 5 points at it, decoded [1, 0, 1, 1]
       scheme  bits sent per 4  rate  message error rate  theory
      uncoded                4 1.000              0.1859  0.1855
repetition x3               12 0.333              0.0283  0.0287
Hamming (7,4)                7 0.571              0.0449  0.0444
channel capacity at f = 0.05: 0.714 bits per bit sent
```

The 16 codewords are at least 3 apart, and together with their single-error neighbours they fill all 128 seven-bit words exactly, with no gaps and no overlaps. Every single error in every codeword is corrected, and the syndrome literally names the flipped position: flipping position 5 gives syndrome 5. On the noisy channel, an uncoded 4-bit message is damaged about 18.5% of the time. Triple repetition reduces that to under 3% but sends 12 bits for every 4. The Hamming code sends only 7 and fails about 4.4% of the time, when two or more of the 7 bits flip. Repetition is more reliable here, but at a much lower rate, 0.33 against 0.57. The Hamming code gets most of the protection at less than half the cost. Shannon's theorem promises much more: at f = 0.05 the capacity is 0.71 bits per bit sent, so long codes exist with rate up to 0.71 and error rates as small as desired. Modern codes, such as LDPC codes in Wi-Fi and 5G and turbo codes in deep-space links, come within a fraction of a decibel of that limit.

## 5. Reed–Solomon codes: recovering lost data

Sometimes data is not flipped but lost: a scratched patch of a CD, a dropped network packet, an unreadable part of a QR code, a failed disk. These **erasures** are easier, because the receiver knows where the gaps are. A **Reed–Solomon code** (1960) treats k message symbols as the coefficients of a polynomial of degree less than k modulo a prime p, and sends its values at n > k different points. Any k of the values determine the polynomial, by interpolation, exactly as in Shamir's secret sharing, so the message survives the loss of any n − k symbols. No code can do better, since k symbols cannot be recovered from fewer than k. Reed–Solomon codes can also correct up to (n − k)/2 errors in unknown places, with more work. They protect CDs, DVDs, QR codes, RAID-6 disk arrays and the images sent back by the Voyager probes.

::: math
\[ m(x) = m_0 + m_1 x + \dots + m_{k-1} x^{k-1} \bmod p, \qquad \text{send } m(1), \dots, m(n); \quad \text{any } k \text{ values} \Rightarrow m \text{ (Vandermonde system)} \]
In code: encode a 12-byte message as 18 values modulo the prime 257, delete 6 of them at random positions and recover the message by solving the Vandermonde system modulo 257; then compare how often messages survive a channel that loses each symbol with probability 0.15, uncoded, with every symbol sent twice, and with Reed–Solomon.
:::

Predict before running: with 12 message symbols and each symbol lost 15% of the time, how often does an uncoded message arrive complete?

```python type
P = 257

def rs_encode(msg, n):
    return [sum(c * pow(x, e, P) for e, c in enumerate(msg)) % P for x in range(1, n + 1)]

def solve_mod(A, b, p):
    n = len(A)
    M = [row[:] + [bi] for row, bi in zip(A, b)]
    for col in range(n):
        piv = next(r for r in range(col, n) if M[r][col] % p)
        M[col], M[piv] = M[piv], M[col]
        inv_ = pow(M[col][col], -1, p)
        M[col] = [v * inv_ % p for v in M[col]]
        for r in range(n):
            if r != col and M[r][col]:
                f_ = M[r][col]
                M[r] = [(vr - f_ * vc) % p for vr, vc in zip(M[r], M[col])]
    return [M[r][n] for r in range(n)]

def rs_recover(received, k):
    pts = list(received.items())[:k]
    A = [[pow(x, e, P) for e in range(k)] for x, _ in pts]
    return solve_mod(A, [y for _, y in pts], P)

message = list(b"MEET AT NOON")
k, n = len(message), 18
sent = rs_encode(message, n)
print(f"message {k} bytes -> {n} symbols mod 257: {sent}")
rng5 = random.Random(7)
lost = sorted(rng5.sample(range(1, n + 1), n - k))
received = {x: y for x, y in zip(range(1, n + 1), sent) if x not in lost}
recovered = rs_recover(received, k)
print(f"lost positions {lost}; recovered: {bytes(recovered)!r}")
pts11 = list(received.items())[:k - 1]
fits = 0
for c0 in range(P):
    rest = solve_mod([[pow(x, e, P) for e in range(1, k)] for x, _ in pts11], [(y - c0) % P for _, y in pts11], P)
    fits += all((c0 + sum(c * pow(x, e, P) for e, c in enumerate(rest, start=1))) % P == y for x, y in pts11)
print(f"with only {k - 1} symbols: {fits} of {P} possible values of the first byte fit some polynomial, so the message is not determined")

q = 0.15
rows = []
from math import comb
p_uncoded = (1 - q) ** k
p_twice = (1 - q * q) ** k
p_rs = sum(comb(n, j) * q ** j * (1 - q) ** (n - j) for j in range(n - k + 1))
sim = {"uncoded": 0, "twice": 0, "RS": 0}
for _ in range(20000):
    sim["uncoded"] += all(rng5.random() > q for _ in range(k))
    sim["twice"] += all(rng5.random() > q or rng5.random() > q for _ in range(k))
    sim["RS"] += sum(rng5.random() > q for _ in range(n)) >= k
for name, sent_n, theory in (("uncoded", k, p_uncoded), ("twice", 2 * k, p_twice), ("RS", n, p_rs)):
    rows.append({"scheme": {"uncoded": "uncoded", "twice": "each symbol sent twice", "RS": f"Reed-Solomon ({n}, {k})"}[name],
                 "symbols sent": sent_n, "message survives (theory)": round(theory, 4), "simulated": round(sim[name] / 20000, 4)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
message 12 bytes -> 18 symbols mod 257: [55, 229, 225, 33, 22, 189, 237, 19, 207, 93, 26, 22, 190, 69, 110, 2, 82, 169]
lost positions [1, 2, 5, 11, 13, 18]; recovered: b'MEET AT NOON'
with only 11 symbols: 257 of 257 possible values of the first byte fit some polynomial, so the message is not determined
                scheme  symbols sent  message survives (theory)  simulated
               uncoded            12                     0.1422     0.1436
each symbol sent twice            24                     0.7610     0.7641
 Reed-Solomon (18, 12)            18                     0.9882     0.9872
```

The 12-byte message becomes 18 numbers modulo 257, and after 6 of them are deleted at random, solving the Vandermonde system with the remaining 12 recovers "MEET AT NOON" exactly. Which 6 are lost does not matter, because any 12 distinct points determine a polynomial of degree 11. With 11 symbols the system has one unknown too many: all 257 possible values of the first byte fit some polynomial through the 11 known points, just as in Shamir's scheme. On the lossy channel, an uncoded message of 12 symbols arrives complete only about 14% of the time, since all 12 must survive. Sending every symbol twice, 24 symbols in all, raises that to about 76%. Reed–Solomon sends only 18 symbols and survives about 99% of the time, because it needs any 12 of the 18 rather than one copy of each particular symbol. The simulation agrees with the binomial calculations. Fewer symbols and more reliability is the same gain Hamming's code showed over repetition, in a form that scales to long blocks. The next lesson turns to machines that read symbols one at a time: automata and regular languages.

## Reference: coding, compression and error correction

- Prefix codes decode instantly; Kraft–McMillan: Σ 2^{−ℓᵢ} ≤ 1 for any uniquely decodable code; Shannon lengths ⌈−log₂ p⌉ give H ≤ ℓ̄ < H + 1.
- Huffman: merge the two least likely symbols repeatedly; optimal symbol code; blocks of k bring the cost within 1/k of H.
- LZ77/DEFLATE exploit repetition; no lossless compressor shrinks every file (2ⁿ files, 2ⁿ − 1 shorter strings); random data does not compress.
- Hamming (7,4): rate 4/7, minimum distance 3, syndrome gives the error position, a perfect code; repetition is more reliable here but at rate 1/3.
- Reed–Solomon: polynomial of degree < k mod p evaluated at n points; recovers from any n − k erasures, or (n − k)/2 errors.

As a transfer task, take a text file of your own, compute its character entropy, build a Huffman code for it, and compare the Huffman size with what zlib achieves; then protect the Huffman output with the Hamming code, flip a random 1% of its bits, decode, and count how many characters come back wrong compared with flipping 1% of the bits of the unprotected output. The next lesson is automata and regular languages.
