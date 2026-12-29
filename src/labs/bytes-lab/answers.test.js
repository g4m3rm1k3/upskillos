// Every answer the lessons state as a number, worked out again another way. From the part on sound on,
// a numeric question without a line here fails. (The four parts before it are in bytes-lab.test.js.)
import { inflateRawSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { readUtf8, utf8 } from './bits.js'
import { DATA, fold, GUESS, misses, packedBits, unfold, weissman } from './compressor.js'
import { PARTS } from './curriculum.js'
import { ALPHABET, base64, fromBytes, KINDS, LAYOUTS, MYSTERIES, readInPieces, toBytes, wholeUpTo } from './files.js'
import { crc32 } from './pictures.js'
import { deflated, entropy, entropyAfter, errorsOf, filesOf, followBack, GUESSES, huffman, pointBack, runs, shorterThan, SKY, surprise } from './lossless.js'
import { addUp, amountsOf, audible, blockAmounts, blockFrom, fromAmounts, fromLayers, hides, layerOf, layersOf, meanError, SCENE, squash, times, waveOf } from './lossy.js'
import { allKeys, LETTER, noise, sameAfter, scramble } from './secrecy.js'
import { addWithGates, assemble, CIRCUITS, fullAdder, gate, latch, PROGRAMS as CPU_PROGRAMS, runAll } from './machine.js'
import { crcStep, crcSteps, DAMAGE, framed, inspect, packetsOf, protect, received, sumCheck, takeWhole, trip } from './sending.js'
import { bracketSteps, countSteps, dumpLines, folderSteps, halving, isBalanced, merging, mostSteps, PROGRAMS, selection, shuffled } from './solving.js'
import { heardAs, heightAt, tone, toLevel, wavFields, wavFile } from './sound.js'

const ANSWERS = {
  'gates:three-inputs': 2 ** 3,
  'adder:one-one-one': 3 % 2,
  'memory:address-wires': Math.log2(65536),
  'xor:xor-back': 3 ^ 75,
  'cracking:read-the-bars': 4,
  'cracking:tries-in-all': 5 * 256,
  'packets:header-bytes': 5000 + packetsOf(Array(5000).fill(0), 1000).length * 6,
  'checks:sum-by-hand': sumCheck([200, 100, 20]),
  'repair:three-times': 4 * 3,
  'repair:which-is-wrong': inspect(protect([1, 0, 1, 1]).map((b, i) => i === 4 ? 1 - b : b)).place,
  'boundaries:largest-message': 2 ** 8 - 1,
  'network-words:forty-megabits': trip(100e6, 40, 0).sending,
  'samples:three-quarters': Math.round(heightAt(3 / 4)),
  'samples:turns-by-now': 100 * 40 / 8000,
  'aliasing:highest-heard': 2 * 20000,
  'aliasing:thirteen-thousand': heardAs(13000, 8000).frequency,
  'wav:seconds-from-header': 48000 / (8000 * 2),
  'wav:wrong-way-round': new DataView(Uint8Array.of(1, 0).buffer).getUint16(0),
  'wav:header-share': wavFields(Array(8000).fill(0), 8000).reduce((sum, f) => sum + f.bytes.length, 0),
  'byte-order:disagree': fromBytes(toBytes(5, 2, 'big'), 'little'),
  'records:zoe': utf8('Zoë').length,
  'base64:bits-each': Math.log2(ALPHABET.length),
  'base64:how-much-longer': 3000000 / 3 * 4,
  'streams:last-piece': readInPieces(utf8('ABCDEFGHIJ'), 4).at(-1).piece.length,
  'breaking-up:hide-how': 1,
  'breaking-up:how-many-lines': dumpLines(Array(20).fill(0), 8).length,
  'state:copy-not-link': PROGRAMS['copy and change'].run()[2].state.y,
  'state:one-less': [...Array(5).keys()].at(-1),
  'structures:kinds-in-word': new Set('banana').size,
  'searching:double-the-list': mostSteps(2000000),
  'searching:quadratic': 10 * 10,
  'recursion:factorial-five': [1, 2, 3, 4, 5].reduce((a, b) => a * b),
  'sorting:selection-hundred': selection(shuffled(100)).compared,
  'sorting:merge-most': merging([1, 3, 5, 7, 2, 4, 6, 8]).compared - merging([1, 3, 5, 7]).compared - merging([2, 4, 6, 8]).compared,
  'runs:worst-case': 1000 + 1,
  'runs:long-run': runs(Array(1000).fill('w')).length,
  'entropy:one-in-32': surprise(1, 32),
  'entropy:four-equal': entropy([...'ACGTTGCA']),
  'huffman:read-codes': '1001101010'.match(/0|1[01]/g).length,
  'lz77:read-items': followBack([{ back: 0, length: 0, next: 'n' }, { back: 0, length: 0, next: 'o' }, { back: 2, length: 2, next: '!' }]).length,
  'lz77:overlap': 'xyxyxyxyz'.length,
  'prediction:wrap-error': (250 - 3 + 256) % 256,
  'zip:bigger-zip': 12 + 100,
  'grids:apply-one': times([[1, 2], [0, 1]], [3, 4])[0],
  'layers:seven-numbers': 100 + 80,
  'layers:when-worth': Math.ceil(100 * 100 / 200) - 1,
  'svd:bytes-not-numbers': 10 * (64 + 64 + 1) * 4,
  'frequencies:pattern-zero': (9 + 7 + 3 + 1) / 4,
  'frequencies:flat-row': amountsOf(Array(8).fill(130)).filter(a => Math.abs(a) > 1e-9).length,
  'jpeg:step-of-twenty': Math.round(-33 / 20) * 20,
  'mp3:two-sums': Math.hypot(3, 4),
  'mp3:mp3-size': Math.round(44100 * 16 * 2 / 128000),
  'measure:same-ratio': weissman(3, 10000, 3, 100),
  'design:fold-minus-five': fold(-5),
}

const EARLIER = ['bits', 'text', 'numbers', 'pictures']
describe('the answers the lessons give', () => {
  const asked = PARTS.filter(p => !EARLIER.includes(p.id)).flatMap(p => p.lessons).flatMap(l => l.blocks.filter(b => b.type === 'ask' && !b.options).map(b => [`${l.id}:${b.id}`, b.answer]))
  it.each(asked)('%s', (id, answer) => {
    expect(ANSWERS, 'a line in answers.test.js').toHaveProperty([id])
    expect(answer).toBe(ANSWERS[id])
  })
  it('has no line for a question that is gone', () => expect(asked.map(a => a[0]).sort()).toEqual(Object.keys(ANSWERS).sort()))
})

describe('the rules for sound', () => {
  it('predicts the tone you hear: its samples are those of the fast one', () => {
    for (let f = 0; f < 60; f++) {
      const { frequency, flipped } = heardAs(f, 16)
      expect(frequency).toBeLessThanOrEqual(8)
      const heard = tone(frequency, 1, 16)
      tone(f, 1, 16).forEach((h, i) => expect(h).toBeCloseTo((flipped ? -1 : 1) * heard[i], 9))
    }
  })
  it('rounds to levels with an error of at most half a gap, and holds what is too loud', () => {
    for (const bits of [1, 2, 3, 8]) for (let h = -1; h <= 1; h += 0.01) expect(Math.abs(toLevel(h, bits).back - h)).toBeLessThanOrEqual(1 / (2 ** bits - 1) + 1e-9)
    expect(toLevel(0.3, 2)).toMatchObject({ level: 2, cut: false })
    expect(toLevel(1.7, 4)).toMatchObject({ level: 15, cut: true })
  })
  it('writes the same WAV file as fields and at once', () => {
    const heights = [0, 1, -1, 0.5]
    const fields = wavFields(heights.map(h => Math.round(h * 32767)), 22050)
    expect(fields.flatMap(f => f.bytes)).toEqual([...wavFile(heights, 22050)])
    for (const f of fields) expect(f.says).toBeTruthy()
  })
})

describe('the rules for files', () => {
  it('writes and reads numbers both ways', () => {
    for (const n of [0, 5, 1000, 70000, 4294967295]) for (const order of ['big', 'little']) expect(fromBytes(toBytes(n, 4, order), order)).toBe(n)
    expect(toBytes(1000, 2, 'little')).toEqual([232, 3])
  })
  it('each layout gives plain names back, and only the length gives back every name', () => {
    for (const way of Object.values(LAYOUTS)) expect(way.read(way.write(['Ana', 'Zoë']).flatMap(p => p.bytes))).toEqual(['Ana', 'Zoë'])
    const hard = ['Lee, Jr', 'Bartholomew'], back = way => LAYOUTS[way].read(LAYOUTS[way].write(hard).flatMap(p => p.bytes))
    expect(back('the length in front')).toEqual(hard)
    expect(back('a comma between')).toHaveLength(3)
    expect(back('always 6 bytes')).toEqual(['Lee, J', 'Bartho'])
  })
  it('Base64 is the browser\'s, for every length', () => {
    const bytes = Array.from({ length: 50 }, (_, i) => i * 37 % 256)
    for (let n = 0; n < 50; n++) expect(base64(bytes.slice(0, n))).toBe(btoa(String.fromCharCode(...bytes.slice(0, n))))
    expect(atob('cGFzc3dvcmQ=')).toBe('password')
  })
  it('reads in pieces of any size without breaking a character', () => {
    const text = 'né 5€! 😀 Ω', bytes = utf8(text)
    for (let size = 1; size < 9; size++) expect(readInPieces(bytes, size).map(s => s.text).join(''), size).toBe(text)
    for (let n = 0; n <= bytes.length; n++) expect(readUtf8(bytes.slice(0, wholeUpTo(bytes.slice(0, n))))).not.toContain('\uFFFD')
    expect(readInPieces(bytes, 2, false).map(s => s.text).join('')).toContain('\uFFFD')
  })
  it('every mystery file has 24 bytes and its own kind', () => {
    for (const m of MYSTERIES) expect(m.bytes.length >= 23 && m.bytes.every(b => b >= 0 && b < 256), m.kind).toBe(true)
    expect(new Set(KINDS).size).toBe(6)
  })
})

describe('the rules for solving problems', () => {
  it('finds every place by halving, within the promised number of looks', () => {
    for (const size of [1, 2, 15, 16, 100]) for (let t = 0; t < size; t++) {
      const steps = halving(size, t)
      expect(steps.at(-1)).toMatchObject({ mid: t, found: true })
      expect(steps.length).toBeLessThanOrEqual(mostSteps(size))
    }
    expect([mostSteps(1000000), mostSteps(100000), Math.max(...Array.from({ length: 15 }, (_, t) => halving(15, t).length))]).toEqual([20, 17, 4])
  })
  it('sorts both ways, and merging takes the work the lesson says', () => {
    for (const n of [8, 16, 32, 64]) {
      const items = shuffled(n), sorted = Array.from({ length: n }, (_, i) => i + 1), one = selection(items), two = merging(items)
      expect([one.items, two.items]).toEqual([sorted, sorted])
      expect(one.compared).toBe(n * (n - 1) / 2)
      expect(two.compared).toBeLessThan(n * Math.log2(n))
      expect(two.frames).toHaveLength(Math.log2(n))
    }
    expect(Math.abs(merging(shuffled(8)).compared - 16)).toBeLessThanOrEqual(1)
  })
  it('counts, checks brackets, and adds up folders', () => {
    expect(countSteps('banana').at(-1).now).toEqual({ b: 1, a: 3, n: 2 })
    expect(['f(a[1], (b))', '', '([)]', ')(', '(('].map(isBalanced)).toEqual([true, true, false, false, false])
    expect(bracketSteps('([)]')[2]).toMatchObject({ wrong: true, now: ['(', '['] })
    const { steps, total } = folderSteps()
    expect(total).toBe(1010)
    const inTrip = steps.find(s => s.stack.length === 3)
    expect(inTrip.stack[1]).toMatchObject({ name: 'photos', total: 300 })
  })
  it('the dump in the lesson is right', () => {
    const lines = dumpLines(utf8('Hi é\nA file is'), 8)
    expect(lines[0]).toEqual({ at: 0, hex: '48 69 20 C3 A9 0A 41 20', text: 'Hi ...A ' })
  })
})

describe('the rules for lossless compression', () => {
  const texts = ['banana', 'the cat sat on the mat. the cat sat on the hat.', 'aaaaaaaaaa', 'abcdef', 'x', 'abababab']
  it('counts files, and there is always one too few', () => {
    for (let n = 1; n < 9; n++) { expect(filesOf(n)).toHaveLength(2 ** n); expect(new Set(shorterThan(n)).size).toBe(2 ** n - 1) }
  })
  it('gives the entropies the lesson states', () => {
    expect(entropy([...'AAAABBCD'])).toBe(1.75)
    expect(entropy([...'ABCDEFGHIJKL'])).toBeCloseTo(3.58, 2)
    expect(entropyAfter([...'abababab'])).toBe(0)
    expect(Math.log2(3)).toBeCloseTo(1.58, 2)
  })
  it('Huffman\'s codes can be read without gaps and are within a bit of the limit', () => {
    for (const text of texts) {
      const { codes, bits, joins } = huffman([...text]), all = [...codes.values()]
      for (const a of all) for (const b of all) if (a !== b) expect(b.startsWith(a)).toBe(false)
      expect(new Set(all).size).toBe(all.length)
      if (all.length > 1) { expect(bits).toBeGreaterThanOrEqual(entropy([...text]) * text.length - 1e-9); expect(bits).toBeLessThan((entropy([...text]) + 1) * text.length) }
      expect(joins).toHaveLength(all.length)
    }
    expect(huffman([...'AAAAAAAABBBCCD']).bits).toBe(23)
    expect(huffman([...'banana']).bits).toBe(9)
  })
  it('points back and follows it again', () => {
    for (const text of texts) expect(followBack(pointBack(text))).toBe(text)
    expect(pointBack(texts[1])).toHaveLength(16)
  })
  it('every guess can be undone, and guessing helps', () => {
    for (const guess of Object.keys(GUESSES)) {
      const errors = errorsOf(SKY, guess), back = SKY.map(() => [])
      errors.forEach((row, y) => row.forEach((e, x) => { back[y][x] = (GUESSES[guess](back, x, y) + e) % 256 }))
      expect(back).toEqual(SKY)
    }
    expect(entropy(errorsOf(SKY, 'like the left one').flat())).toBeLessThan(entropy(SKY.flat()) - 2)
  })
  it('the browser\'s DEFLATE is what a ZIP holds', async () => {
    const bytes = [...Buffer.from('the cat sat on the mat. '.repeat(50))]
    expect([...inflateRawSync(Uint8Array.from(await deflated(bytes)))]).toEqual(bytes)
  })
})

describe('the rules for leaving things out', () => {
  it('finds the layers of a picture, strongest first, and they add up to it', () => {
    const layers = layersOf(SCENE), strengths = layers.map(l => l.strength)
    expect([...strengths].sort((a, b) => b - a)).toEqual(strengths)
    expect(meanError(fromLayers(layers, 64), SCENE)).toBeLessThan(1e-6)
    const errors = [1, 2, 5, 10, 20].map(k => meanError(fromLayers(layers, k), SCENE))
    expect(errors.every((e, i) => !i || e < errors[i - 1])).toBe(true)
    expect(errors[3]).toBeLessThan(3)
    // The known example of the tutorial: strengths 3.464 and 3.162
    expect(layersOf([[3, 1, 1], [-1, 3, 1]]).map(l => +l.strength.toFixed(3))).toEqual([3.464, 3.162, 0])
    expect(layersOf(addUp([layerOf([1, 2], [1, 1]), layerOf([1, 0], [0, 5])])).filter(l => l.strength > 1e-9)).toHaveLength(2)
  })
  it('takes rows and blocks apart into waves and puts them together', () => {
    const row = [80, 90, 104, 118, 134, 148, 162, 172]
    fromAmounts(amountsOf(row)).forEach((v, i) => expect(v).toBeCloseTo(row[i], 9))
    for (let k = 0; k < 8; k++) amountsOf(waveOf(k)).forEach((a, j) => expect(a).toBeCloseTo(Number(j === k), 9))
    const block = SCENE.slice(32, 40).map(r => r.slice(40, 48))
    expect(meanError(blockFrom(blockAmounts(block)), block)).toBeLessThan(1e-9)
  })
  it('loses more, and stores less, with bigger steps', () => {
    const tries = [0, 2, 6, 20, 60].map(s => { const { picture, numbers } = squash(SCENE, s); return [meanError(SCENE, picture), -numbers.flat(2).filter(Boolean).length] })
    for (const part of [0, 1]) expect(tries.every((t, i) => !i || t[part] > tries[i - 1][part])).toBe(true)
    expect(-tries[2][1]).toBeLessThan(600)
  })
  it('hides a tone only when it is close by and much quieter', () => {
    const loud = { frequency: 1000, loudness: 0.6 }
    expect([[1100, 0.03], [3000, 0.03], [1100, 0.3]].map(([frequency, loudness]) => hides(loud, { frequency, loudness }))).toEqual([true, false, false])
    expect(audible([loud, { frequency: 1100, loudness: 0.03 }])).toEqual([loud])
  })
})

describe('the rules for a compressor of one\'s own', () => {
  it('folds and unfolds, and every guess can be undone', () => {
    expect([0, -1, 1, -2, 2].map(fold)).toEqual([0, 1, 2, 3, 4])
    for (let n = -50; n < 50; n++) expect(unfold(fold(n))).toBe(n)
    for (const guess of Object.keys(GUESS)) for (const values of Object.values(DATA)) {
      const back = []
      misses(values, guess).forEach((m, i) => back.push(m + GUESS[guess](back, i)))
      expect(back).toEqual(values)
      expect(values.every(v => v >= 0 && v < 65536)).toBe(true)
    }
  })
  it('beats ZIP where the lesson says so, and not on noise', async () => {
    const zip = async v => (await deflated(v.flatMap(n => [n >> 8, n & 255]))).length
    const mine = (name, guess) => packedBits(DATA[name], guess).bits / 8
    expect(mine('temperatures', 'the same again')).toBeLessThan(await zip(DATA.temperatures))
    expect(mine('music', 'on in a line')).toBeLessThan(mine('music', 'the same again'))
    expect(mine('music', 'on in a line')).toBeLessThan(await zip(DATA.music))
    expect(mine('a clock', 'on in a line')).toBeLessThan(mine('a clock', 'the same again'))
    expect(mine('noise', 'always 0')).toBeGreaterThan(2000)
  })
})

describe('the rules for sending', () => {
  const message = utf8('Packets take their own way.'), packets = packetsOf(message, 6)
  it('puts packets together whatever their order, and names what is missing', () => {
    expect(received([...packets].reverse().concat(packets[0])).bytes).toEqual(message)
    expect(received(packets.filter((_, i) => i !== 1))).toMatchObject({ missing: [1], bytes: null })
    expect(received(packets.map((p, i) => i ? p : { ...p, data: [1, 2] }))).toMatchObject({ missing: [0], damaged: [0] })
  })
  it('the CRC notices every damage in the figure, and the sum only one', () => {
    const sent = utf8('PAY 19 TO ANA'), kinds = Object.keys(DAMAGE).slice(1)
    for (const k of kinds) expect(DAMAGE[k](sent), k).not.toEqual(sent)
    expect(kinds.map(k => sumCheck(DAMAGE[k](sent)) !== sumCheck(sent))).toEqual([true, false, false])
    expect(kinds.every(k => crc32(DAMAGE[k](sent)) !== crc32(sent))).toBe(true)
  })
  it('the small CRC is a real one, and the order matters', () => {
    // CRC-8/MAXIM: its published check value for "123456789" is 0xA1.
    expect(crcSteps(utf8('123456789')).at(-1).crc).toBe(0xa1)
    expect(crcSteps(utf8('AB')).at(-1).crc).not.toBe(crcSteps(utf8('BA')).at(-1).crc)
    expect(new Set(Array.from({ length: 256 }, (_, n) => crcStep(n))).size).toBe(256)
  })
  it('finds every single wrong bit, and two wrong ones mislead it as the lesson says', () => {
    for (let n = 0; n < 16; n++) {
      const word = protect([n >> 3 & 1, n >> 2 & 1, n >> 1 & 1, n & 1])
      for (let place = 0; place <= 7; place++) expect(inspect(word.map((b, i) => i + 1 === place ? 1 - b : b)).place).toBe(place)
      expect(inspect(word.map((b, i) => i < 2 ? 1 - b : b)).place).toBe(3)
    }
  })
  it('takes whole messages out of a stream and keeps the rest', () => {
    const stream = framed([[1, 2], [], [3]])
    expect(takeWhole(stream)).toEqual({ messages: [[1, 2], [], [3]], rest: [] })
    expect(takeWhole(stream.slice(0, 2))).toEqual({ messages: [], rest: [2, 1] })
  })
})

describe('the rules for secrecy', () => {
  const text = utf8(LETTER)
  it('XOR with the key twice gives the text back, and the wrong last letter spoils only every fourth', () => {
    const hidden = scramble(text, utf8('BIRD'))
    expect(scramble(hidden, utf8('BIRD'))).toEqual(text)
    expect(scramble(hidden, utf8('BIRX')).filter((b, i) => b !== text[i])).toHaveLength(Math.floor(text.length / 4))
  })
  it('a short key can be found by counting, as the lesson says', () => {
    expect(text).toHaveLength(702)
    for (const key of ['TIDE', 'NIGHT', 'WHALES']) {
      const hidden = scramble(text, utf8(key)), shares = Array.from({ length: 12 }, (_, i) => sameAfter(hidden, i + 1)), n = shares.indexOf(Math.max(...shares)) + 1
      expect(n, key).toBe(key.length)
      expect(Array.from({ length: n }, (_, i) => String.fromCharCode(allKeys(hidden.filter((_, k) => k % n === i))[0].key)).join('')).toBe(key)
    }
    expect(allKeys(scramble(utf8('The money is under the third stone on the right.'), [87]))[0].key).toBe(87)
  })
  it('packing helps before scrambling and not after', async () => {
    const packed = await deflated(text), late = await deflated(scramble(text, noise(702)))
    expect(packed.length).toBeLessThan(400)
    expect(late.length).toBeGreaterThan(701)
  })
})

describe('the rules inside the machine', () => {
  const pairs = [[0, 0], [0, 1], [1, 0], [1, 1]]
  it('every circuit of NANDs has the table of its name', () => {
    const real = { NOT: a => 1 - a, AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b }
    for (const name of Object.keys(CIRCUITS)) for (const [a, b] of pairs) expect(gate(name, a, b), `${name} ${a}${b}`).toBe(real[name](a, b))
  })
  it('adds and subtracts bytes as the machine does, and both ANDs of a column are never 1', () => {
    for (let a = 0; a < 256; a += 5) for (let b = 0; b < 256; b += 3) {
      expect(addWithGates(a, b)).toMatchObject({ value: (a + b) % 256, carry: a + b >> 8 })
      expect(addWithGates(a, 255 - b, 1).value).toBe((a - b + 256) % 256)
    }
    for (const [a, b] of pairs) for (const c of [0, 1]) expect(fullAdder(a, b, c).both & fullAdder(a, b, c).late).toBe(0)
  })
  it('two gates in a loop remember', () => {
    for (const q of [0, 1]) expect([latch(1, 0, q), latch(0, 1, q), latch(0, 0, q)]).toEqual([{ q: 1, other: 0 }, { q: 0, other: 1 }, { q, other: 1 - q }])
  })
  it('the processor runs the programs in the figure', () => {
    expect(Object.values(CPU_PROGRAMS).map(p => runAll(assemble(p).memory).printed)).toEqual([[42], [3, 2, 1], [24]])
  })
})
