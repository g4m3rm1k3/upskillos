// Fixed flow charts for stepping through a lesson's hardest function. A chart never moves or changes its
// words: the block that runs lights up, the path taken so far stays lit, and the values change only in
// the panel beside it (owner's rule for the SIMPLE lessons, 2026-12-24).
//
// A flow: blocks { id: { kind, box: [x, y, w, h] | diamond: [cx, cy, halfW, halfH], text } }, where kind
// is the colour's meaning (data blue, check orange, refuse red, done green); edges { id: { points,
// label?, at? } }; examples [{ label, input }]; and trace(input) → frames [{ at, via, vars, say }]:
// `at` the block running, `via` the edge taken to reach it, `vars` the values, `say` what happens.
//
// Each trace re-does the reference function's work step by step, so the frames match what the
// learner's code does. curriculum.test.js checks every trace's blocks exist.

import { FLOWS1 } from './flows1.js'
import { FLOWS2 } from './flows2.js'
import { FLOWS3 } from './flows3.js'
import { FLOWS4 } from './flows4.js'
import { FLOWS5 } from './flows5.js'
import { FLOWS6 } from './flows6.js'
import { FLOWS7 } from './flows7.js'
import { FLOWS8 } from './flows8.js'
import { FLOWS9 } from './flows9.js'
import { FLOWS10 } from './flows10.js'
import { FLOWS11 } from './flows11.js'
import { FLOWS12 } from './flows12.js'
import { FLOWS13 } from './flows13.js'
import { FLOWS14 } from './flows14.js'
import { FLOWS15 } from './flows15.js'
import { FLOWS16 } from './flows16.js'
import { FLOWS17 } from './flows17.js'
import { FLOWS18 } from './flows18.js'

const show = v => JSON.stringify(v)
const ELECTRIC = { volts: 12, coil: 40, perKm: 10, pull: 0.06 }
const amps = km => ELECTRIC.volts / (ELECTRIC.coil + ELECTRIC.perKm * km)
const round = x => Math.round(x * 10000) / 10000

const patterns = {
  title: 'patterns(n)',
  width: 440, height: 320,
  blocks: {
    start: { kind: 'data', box: [100, 10, 200, 44], text: 'list = [""]\nslot = 0' },
    cond: { kind: 'check', diamond: [200, 110, 110, 36], text: 'slot < n ?' },
    body: { kind: 'data', box: [100, 175, 200, 56], text: 'for each p in list:\nnext gets p+"0", p+"1"' },
    step: { kind: 'data', box: [100, 260, 200, 44], text: 'list = next\nslot = slot + 1' },
    ret: { kind: 'done', box: [330, 92, 100, 36], text: 'return list' },
  },
  edges: {
    in: { points: [[200, 54], [200, 74]] },
    yes: { points: [[200, 146], [200, 175]], label: 'yes', at: [212, 164] },
    next: { points: [[200, 231], [200, 260]] },
    loop: { points: [[100, 282], [40, 282], [40, 110], [90, 110]], label: 'again', at: [46, 200] },
    no: { points: [[310, 110], [330, 110]], label: 'no', at: [306, 98] },
  },
  examples: [{ label: 'n = 2', input: 2 }, { label: 'n = 3', input: 3 }, { label: 'n = 0', input: 0 }],
  trace(n) {
    const frames = []
    let list = [''], slot = 0
    frames.push({ at: 'start', via: null, vars: { n, slot, list: show(list), next: '—' }, say: 'Zero slots have one pattern: the empty text. The list starts with it.' })
    let via = 'in'
    for (;;) {
      const go = slot < n
      frames.push({ at: 'cond', via, vars: { n, slot, list: show(list), next: '—' }, say: go ? `slot ${slot} < ${n}: there is another slot to add.` : `slot ${slot} is not < ${n}: every slot has been added.` })
      if (!go) break
      const next = []
      let first = true
      for (const p of list) {
        next.push(p + '0', p + '1')
        frames.push({ at: 'body', via: first ? 'yes' : null, vars: { n, slot, p: show(p), list: show(list), next: show(next) }, say: `${show(p)} becomes ${show(p + '0')} (then off) and ${show(p + '1')} (then on).` })
        first = false
      }
      list = next
      slot += 1
      frames.push({ at: 'step', via: 'next', vars: { n, slot, list: show(list), next: show(next) }, say: `The list doubled to ${list.length} patterns.` })
      via = 'loop'
    }
    frames.push({ at: 'ret', via: 'no', vars: { n, slot, list: show(list) }, say: `${list.length} patterns of ${n} slot${n === 1 ? '' : 's'}.` })
    return frames
  },
}

const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' }
const LETTER = Object.fromEntries(Object.entries(MORSE).map(([l, c]) => [c, l]))

const decode = {
  title: 'decode(code)',
  width: 500, height: 490,
  blocks: {
    split: { kind: 'data', box: [130, 10, 200, 40], text: 'groups = code split\nat each space' },
    more: { kind: 'check', diamond: [230, 95, 95, 30], text: 'another group?' },
    empty: { kind: 'check', diamond: [230, 170, 95, 30], text: 'group is "" ?' },
    slash: { kind: 'check', diamond: [230, 245, 95, 30], text: 'group is "/" ?' },
    space: { kind: 'data', box: [345, 228, 120, 34], text: 'text + " "' },
    known: { kind: 'check', diamond: [230, 320, 95, 30], text: 'in LETTER ?' },
    letter: { kind: 'data', box: [345, 303, 120, 34], text: 'text + letter' },
    unknown: { kind: 'refuse', box: [180, 385, 100, 34], text: 'text + "?"' },
    ret: { kind: 'done', box: [10, 440, 100, 34], text: 'return text' },
  },
  edges: {
    in: { points: [[230, 50], [230, 65]] },
    yes: { points: [[230, 125], [230, 140]], label: 'yes', at: [240, 136] },
    notEmpty: { points: [[230, 200], [230, 215]], label: 'no', at: [240, 211] },
    skip: { points: [[325, 170], [485, 170], [485, 95], [325, 95]], label: 'yes: skip', at: [340, 162] },
    isSlash: { points: [[325, 245], [345, 245]] },
    spaceBack: { points: [[465, 245], [485, 245], [485, 95], [325, 95]] },
    notSlash: { points: [[230, 275], [230, 290]], label: 'no', at: [240, 286] },
    isKnown: { points: [[325, 320], [345, 320]], label: 'yes', at: [328, 312] },
    letterBack: { points: [[465, 320], [485, 320], [485, 95], [325, 95]] },
    notKnown: { points: [[230, 350], [230, 385]], label: 'no', at: [240, 370] },
    unknownBack: { points: [[280, 402], [485, 402], [485, 95], [325, 95]] },
    done: { points: [[135, 95], [60, 95], [60, 440]], label: 'no more', at: [66, 120] },
  },
  examples: [{ label: '"... --- ..."', input: '... --- ...' }, { label: '".. / -..-"', input: '.. / -..-' }, { label: '"--  ..--"', input: '--  ..--' }],
  trace(code) {
    const groups = code.trim().split(' ')
    const frames = []
    let text = ''
    frames.push({ at: 'split', via: null, vars: { groups: show(groups), text: show(text) }, say: `Split at each space: ${groups.length} group${groups.length === 1 ? '' : 's'}.` })
    let via = 'in'
    for (const group of groups) {
      frames.push({ at: 'more', via, vars: { group: show(group), text: show(text) }, say: `Next group: ${show(group)}.` })
      frames.push({ at: 'empty', via: 'yes', vars: { group: show(group), text: show(text) }, say: group === '' ? 'Empty: two spaces were next to each other. Skip it.' : 'Not empty.' })
      if (group === '') { via = 'skip'; continue }
      frames.push({ at: 'slash', via: 'notEmpty', vars: { group: show(group), text: show(text) }, say: group === '/' ? 'A slash marks a word gap.' : 'Not a word gap.' })
      if (group === '/') {
        text += ' '
        frames.push({ at: 'space', via: 'isSlash', vars: { group: show(group), text: show(text) }, say: 'Add a space to the text.' })
        via = 'spaceBack'; continue
      }
      const letter = LETTER[group]
      frames.push({ at: 'known', via: 'notSlash', vars: { group: show(group), 'LETTER[group]': letter ? show(letter) : 'undefined', text: show(text) }, say: letter ? `LETTER has ${show(group)}: it is ${letter}.` : `No letter has the signals ${show(group)}.` })
      if (letter) {
        text += letter
        frames.push({ at: 'letter', via: 'isKnown', vars: { group: show(group), text: show(text) }, say: `Add ${letter}.` })
        via = 'letterBack'
      } else {
        text += '?'
        frames.push({ at: 'unknown', via: 'notKnown', vars: { group: show(group), text: show(text) }, say: 'Add ? so the mistake shows.' })
        via = 'unknownBack'
      }
    }
    frames.push({ at: 'more', via, vars: { text: show(text) }, say: 'No groups left.' })
    frames.push({ at: 'ret', via: 'done', vars: { text: show(text) }, say: `The text is ${show(text)}.` })
    return frames
  },
}

const braille = {
  title: 'brailleChar(dots)',
  width: 440, height: 340,
  blocks: {
    start: { kind: 'data', box: [120, 10, 200, 36], text: 'n = 0' },
    more: { kind: 'check', diamond: [220, 95, 100, 30], text: 'another dot d?' },
    add: { kind: 'data', box: [120, 150, 200, 40], text: 'n = n + 2 ** (d − 1)' },
    char: { kind: 'data', box: [120, 230, 200, 40], text: 'char = 0x2800 + n' },
    ret: { kind: 'done', box: [120, 295, 200, 36], text: 'return char' },
  },
  edges: {
    in: { points: [[220, 46], [220, 65]] },
    yes: { points: [[220, 125], [220, 150]], label: 'yes', at: [230, 142] },
    back: { points: [[120, 170], [50, 170], [50, 95], [120, 95]] },
    no: { points: [[320, 95], [380, 95], [380, 250], [320, 250]], label: 'no', at: [386, 170] },
    out: { points: [[220, 270], [220, 295]] },
  },
  examples: [{ label: 'b: [1, 2]', input: [1, 2] }, { label: 'h: [1, 2, 5]', input: [1, 2, 5] }, { label: 'all six', input: [1, 2, 3, 4, 5, 6] }],
  trace(dots) {
    const bits = n => n.toString(2).padStart(6, '0')
    const frames = []
    let n = 0
    frames.push({ at: 'start', via: null, vars: { dots: show(dots), n, binary: bits(n) }, say: 'No dots counted yet: n is 0.' })
    let via = 'in'
    for (const d of dots) {
      frames.push({ at: 'more', via, vars: { dots: show(dots), d, n, binary: bits(n) }, say: `Dot ${d} is raised.` })
      const value = 2 ** (d - 1)
      n += value
      frames.push({ at: 'add', via: 'yes', vars: { dots: show(dots), d, 'value': value, n, binary: bits(n) }, say: `Dot ${d} is worth 2 ** ${d - 1} = ${value}. n is now ${n}: in binary, the digit for dot ${d} turns to 1.` })
      via = 'back'
    }
    frames.push({ at: 'more', via, vars: { dots: show(dots), n, binary: bits(n) }, say: 'No dots left.' })
    const char = String.fromCharCode(0x2800 + n)
    frames.push({ at: 'char', via: 'no', vars: { n, binary: bits(n), code: `0x${(0x2800 + n).toString(16).toUpperCase()}`, char }, say: `Cell ${n} is ${n} places after the empty cell.` })
    frames.push({ at: 'ret', via: 'out', vars: { char }, say: `The cell is ${char}.` })
    return frames
  },
}

const prefix = {
  title: 'isPrefixFree(table)',
  width: 440, height: 340,
  blocks: {
    pickA: { kind: 'check', diamond: [260, 40, 95, 30], text: 'another a?' },
    pickB: { kind: 'check', diamond: [260, 120, 95, 30], text: 'another b?' },
    test: { kind: 'check', diamond: [260, 215, 140, 40], text: 'a ≠ b and code b\nstarts with code a?' },
    clash: { kind: 'refuse', box: [200, 290, 120, 34], text: 'return false' },
    free: { kind: 'done', box: [20, 23, 120, 34], text: 'return true' },
  },
  edges: {
    aYes: { points: [[260, 70], [260, 90]], label: 'yes', at: [270, 84] },
    bYes: { points: [[260, 150], [260, 175]], label: 'yes', at: [270, 166] },
    yes: { points: [[260, 255], [260, 290]], label: 'yes', at: [270, 276] },
    no: { points: [[120, 215], [90, 215], [90, 120], [165, 120]], label: 'no', at: [96, 208] },
    bDone: { points: [[355, 120], [390, 120], [390, 40], [355, 40]], label: 'no more b', at: [362, 84] },
    aDone: { points: [[165, 40], [140, 40]], label: 'no', at: [146, 32] },
  },
  examples: [
    { label: '{ T: "-", E: ".", A: ".-" }', input: { T: '-', E: '.', A: '.-' } },
    { label: '{ A: "0", B: "10", C: "11" }', input: { A: '0', B: '10', C: '11' } },
  ],
  trace(table) {
    const frames = []
    const entries = Object.entries(table)
    let via = null
    for (const [a, codeA] of entries) {
      frames.push({ at: 'pickA', via, vars: { a, 'code a': show(codeA) }, say: `Take ${a} (${codeA}) and compare it with every symbol.` })
      via = 'aYes'
      for (const [b, codeB] of entries) {
        frames.push({ at: 'pickB', via, vars: { a, 'code a': show(codeA), b, 'code b': show(codeB) }, say: `Against ${b} (${codeB}).` })
        const hit = a !== b && codeB.startsWith(codeA)
        frames.push({ at: 'test', via: 'bYes', vars: { a, 'code a': show(codeA), b, 'code b': show(codeB) }, say: a === b ? `${a} against itself: skip.` : hit ? `${codeB} starts with ${codeA}: a reader who has seen ${codeA} can't tell ${a} from ${b}.` : `${codeB} does not start with ${codeA}.` })
        if (hit) {
          frames.push({ at: 'clash', via: 'yes', vars: { a, b }, say: 'A clash: this code needs gaps.' })
          return frames
        }
        via = 'no'
      }
      frames.push({ at: 'pickB', via, vars: { a, 'code a': show(codeA) }, say: `${a} clashes with nothing.` })
      via = 'bDone'
    }
    frames.push({ at: 'pickA', via, vars: {}, say: 'Every pair has been tried.' })
    frames.push({ at: 'free', via: 'aDone', vars: {}, say: 'No code starts another: readable without gaps.' })
    return frames
  },
}

const sounder = {
  title: 'sounderClicks(km)',
  width: 440, height: 300,
  blocks: {
    total: { kind: 'data', box: [110, 10, 220, 40], text: 'total = 40 + 10 × km' },
    amps: { kind: 'data', box: [110, 80, 220, 40], text: 'amps = 12 ÷ total' },
    test: { kind: 'check', diamond: [220, 175, 100, 34], text: 'amps ≥ 0.06 ?' },
    click: { kind: 'done', box: [10, 240, 190, 44], text: 'true: the magnet\nbeats the spring' },
    weak: { kind: 'refuse', box: [240, 240, 190, 44], text: 'false: too weak\nto pull the arm' },
  },
  edges: {
    a: { points: [[220, 50], [220, 80]] },
    b: { points: [[220, 120], [220, 141]] },
    yes: { points: [[120, 175], [105, 175], [105, 240]], label: 'yes', at: [72, 200] },
    no: { points: [[320, 175], [335, 175], [335, 240]], label: 'no', at: [342, 200] },
  },
  examples: [{ label: '10 km', input: 10 }, { label: '16 km', input: 16 }, { label: '17 km', input: 17 }],
  trace(km) {
    const total = ELECTRIC.coil + ELECTRIC.perKm * km
    const a = ELECTRIC.volts / total
    const ok = a >= ELECTRIC.pull
    return [
      { at: 'total', via: null, vars: { km, total: `${total} Ω` }, say: `The coil's 40 Ω plus ${km} km × 10 Ω of wire: in series, they add.` },
      { at: 'amps', via: 'a', vars: { km, total: `${total} Ω`, amps: `${round(a)} A` }, say: `Ohm's law: 12 V ÷ ${total} Ω.` },
      { at: 'test', via: 'b', vars: { km, amps: `${round(a)} A`, needed: '0.06 A' }, say: ok ? 'Enough current: the coil\'s magnet pulls harder than the spring.' : 'Not enough: the spring wins and the arm stays up.' },
      ok ? { at: 'click', via: 'yes', vars: { km, result: 'true' }, say: 'Click.' } : { at: 'weak', via: 'no', vars: { km, result: 'false' }, say: 'Silence at the far end.' },
    ]
  },
}

const chain = {
  title: 'relayChain(totalKm, legKm)',
  width: 460, height: 410,
  blocks: {
    init: { kind: 'data', box: [130, 10, 200, 44], text: 'currents = [], left = total\narriving = null' },
    more: { kind: 'check', diamond: [230, 105, 80, 28], text: 'left > 0 ?' },
    km: { kind: 'data', box: [130, 155, 200, 34], text: 'km = smaller of leg, left' },
    first: { kind: 'check', diamond: [230, 235, 95, 30], text: 'arriving null?' },
    key: { kind: 'data', box: [20, 285, 170, 40], text: 'amps = legCurrent(km)\n(the sender\'s key)' },
    station: { kind: 'data', box: [270, 285, 170, 40], text: 'amps = relayStation(\narriving, km)' },
    push: { kind: 'data', box: [130, 355, 200, 44], text: 'push amps; arriving = amps\nleft = left − km' },
    ret: { kind: 'done', box: [350, 88, 100, 34], text: 'return currents' },
  },
  edges: {
    in: { points: [[230, 54], [230, 77]] },
    yes: { points: [[230, 133], [230, 155]], label: 'yes', at: [240, 148] },
    toFirst: { points: [[230, 189], [230, 205]] },
    isFirst: { points: [[135, 235], [105, 235], [105, 285]], label: 'yes', at: [80, 256] },
    later: { points: [[325, 235], [355, 235], [355, 285]], label: 'no', at: [362, 256] },
    keyDone: { points: [[105, 325], [105, 340], [200, 340], [200, 355]] },
    stationDone: { points: [[355, 325], [355, 340], [260, 340], [260, 355]] },
    loop: { points: [[130, 377], [8, 377], [8, 105], [150, 105]] },
    no: { points: [[310, 105], [350, 105]], label: 'no', at: [316, 96] },
  },
  examples: [{ label: '40 km, legs of 16', input: [40, 16] }, { label: '60 km, legs of 20', input: [60, 20] }],
  trace([totalKm, legKm]) {
    const frames = []
    const currents = []
    let arriving = null, left = totalKm
    const vars = extra => ({ left, arriving: arriving === null ? 'null' : `${round(arriving)} A`, currents: show(currents.map(round)), ...extra })
    frames.push({ at: 'init', via: null, vars: vars({}), say: `${totalKm} km of line, a station every ${legKm} km.` })
    let via = 'in'
    while (true) {
      frames.push({ at: 'more', via, vars: vars({}), say: left > 0 ? `${left} km still to cover.` : 'The whole line is covered.' })
      if (!(left > 0)) break
      const km = Math.min(legKm, left)
      frames.push({ at: 'km', via: 'yes', vars: vars({ km }), say: km < legKm ? `Only ${km} km left: a short last leg.` : `A full leg of ${km} km.` })
      frames.push({ at: 'first', via: 'toFirst', vars: vars({ km }), say: arriving === null ? 'Nothing has arrived yet: this is the first leg, driven by the key.' : `${round(arriving)} A arrives at this station's relay coil.` })
      let a
      if (arriving === null) {
        a = amps(km)
        frames.push({ at: 'key', via: 'isFirst', vars: vars({ km, amps: `${round(a)} A` }), say: `The sender's battery through ${km} km: ${round(a)} A.` })
        via = 'keyDone'
      } else {
        const armDown = arriving >= ELECTRIC.pull
        a = armDown ? amps(km) : 0
        frames.push({ at: 'station', via: 'later', vars: vars({ km, armDown: String(armDown), amps: `${round(a)} A` }), say: armDown ? `Enough to pull the arm down: the contacts connect this station's battery, ${round(a)} A on the next leg.` : 'Too weak to pull the arm: the contacts stay open, and this leg is dead.' })
        via = 'stationDone'
      }
      currents.push(a)
      arriving = a
      left -= km
      frames.push({ at: 'push', via, vars: vars({ km }), say: `Leg recorded. ${left} km left.` })
      via = 'loop'
    }
    frames.push({ at: 'ret', via: 'no', vars: vars({}), say: `Currents on each leg: ${currents.map(round).join(', ')} A.` })
    return frames
  },
}

export const FLOWS = { patterns, decode, braille, prefix, sounder, chain, ...FLOWS1, ...FLOWS2, ...FLOWS3, ...FLOWS4, ...FLOWS5, ...FLOWS6, ...FLOWS7, ...FLOWS8, ...FLOWS9, ...FLOWS10, ...FLOWS11, ...FLOWS12, ...FLOWS13, ...FLOWS14, ...FLOWS15, ...FLOWS16, ...FLOWS17, ...FLOWS18 }
