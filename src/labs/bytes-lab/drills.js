// Fresh questions, one kind for each skill worked by hand. make(pick) returns { q, answer, hint, why };
// pick(low, high) is a random whole number, so a test can run every drill hundreds of times.
import { NUMBER_DRILLS } from './numberDrills.js'
import { PICTURE_DRILLS } from './pictureDrills.js'
import { SOUND_DRILLS } from './soundDrills.js'
import { FILE_DRILLS } from './fileDrills.js'
import { SOLVING_DRILLS } from './solvingDrills.js'
import { LOSSLESS_DRILLS } from './losslessDrills.js'
import { LOSSY_DRILLS } from './lossyDrills.js'
import { COMPRESSOR_DRILLS } from './compressorDrills.js'
import { SENDING_DRILLS } from './sendingDrills.js'
import { SECRECY_DRILLS } from './secrecyDrills.js'
import { MACHINE_DRILLS } from './machineDrills.js'
import { labelOf, takeApart, toBits, toHex } from './bits.js'

const onWorths = byte => [128, 64, 32, 16, 8, 4, 2, 1].filter(w => byte & w)
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const TWO_BYTE = 'éñüçøßåöæÉÖÇΣΩαβπλжияд'

export const DRILLS = {
  howmany: {
    title: 'How many bits?',
    make(pick) {
      const count = pick(3, 200)
      const bits = Math.ceil(Math.log2(count))
      return {
        q: `You have to tell **${count}** things apart. What is the smallest number of bits that will do?`,
        answer: bits,
        hint: 'Double from 1 until you reach the number of things or pass it: 1, 2, 4, 8, 16… Count the doublings.',
        why: `${bits} bits have ${2 ** bits} patterns, which is enough for ${count}. ${bits - 1} bits have only ${2 ** (bits - 1)}.`,
      }
    },
  },
  readbyte: {
    title: 'Read a byte as a number',
    make(pick) {
      const byte = pick(17, 254)
      return {
        q: `What number is \`${toBits(byte, 8)}\`?`,
        answer: byte,
        hint: 'The worths from the left are 128, 64, 32, 16, 8, 4, 2, 1. Add the ones whose bit is 1.',
        why: `${onWorths(byte).join(' + ')} = ${byte}.`,
      }
    },
  },
  groups: {
    title: 'Groups and leftovers',
    make(pick) {
      const size = [60, 64, 64, 256][pick(0, 3)]
      const count = pick(2, 14), left = pick(1, size - 1), number = count * size + left
      const askLeft = pick(0, 1) === 1
      return {
        q: `Split **${number}** into groups of **${size}**. ${askLeft ? 'How much is **left over**?' : 'How many **full groups** are there?'}`,
        answer: askLeft ? left : count,
        hint: `Count up in ${size}s until the next one would go past ${number}. ${size} × ${count - 1} = ${size * (count - 1)} is not far enough.`,
        why: `${count} × ${size} = ${count * size}, and ${number} − ${count * size} = ${left}. So ${count} full groups, with ${left} left over.`,
      }
    },
  },
  joinslots: {
    title: 'Put two slots back together',
    make(pick) {
      const a = pick(1, 31), b = pick(0, 63)
      return {
        q: `The left slot holds \`${toBits(a, 5)}\` and the right slot holds \`${toBits(b, 6)}\`. What number are they together?`,
        answer: a * 64 + b,
        hint: `Read each slot as its own number first. The right slot has six bits, so the left slot counts groups of 64.`,
        why: `The left slot is ${a} and the right slot is ${b}. ${a} × 64 + ${b} = ${a * 64 + b}.`,
      }
    },
  },
  operators: {
    title: 'What does the operator give?',
    make(pick) {
      const hour = pick(1, 23), minute = pick(1, 59), packed = hour * 64 + minute
      return [
        { q: `\`${packed} >> 6\``, answer: hour, hint: 'Six places right: how many full groups of 64 are there?', why: `${packed} is ${hour} × 64 + ${minute}. Moving six places right keeps the ${hour} groups and drops the ${minute}.` },
        { q: `\`${packed} & 63\``, answer: minute, hint: '63 is six 1s, so this keeps the right six bits: what is left over after the full groups of 64?', why: `${packed} is ${hour} × 64 + ${minute}. The mask keeps the ${minute} and clears the ${hour} groups.` },
        { q: `\`(${hour} << 6) | ${minute}\``, answer: packed, hint: `${hour} << 6 is ${hour} × 64, with six empty places on the right.`, why: `${hour} × 64 = ${hour * 64}, and ${minute} goes into the empty places: ${packed}.` },
      ].map(question => ({ ...question, q: `What number does ${question.q} give?` }))[pick(0, 2)]
    },
  },
  hexbyte: {
    title: 'Read a byte in hex',
    make(pick) {
      const byte = pick(16, 255), [a, b] = toHex(byte)
      return {
        q: `A tool shows the byte \`${toHex(byte)}\`. What number is it?`,
        answer: byte,
        hint: 'The left digit counts 16s, the right digit counts ones. A is 10, B 11, C 12, D 13, E 14, F 15.',
        why: `${a} is ${parseInt(a, 16)} and ${b} is ${parseInt(b, 16)}: ${parseInt(a, 16)} × 16 + ${parseInt(b, 16)} = ${byte}.`,
      }
    },
  },
  letterbits: {
    title: 'Find the letter\'s number',
    make(pick) {
      const i = pick(1, 25), small = pick(0, 1) === 1
      const letter = small ? LETTERS[i].toLowerCase() : LETTERS[i]
      return {
        q: `\`${small ? 'a' : 'A'}\` is ${small ? 97 : 65}. What number is stored for \`${letter}\`?`,
        answer: letter.charCodeAt(0),
        hint: `The letters are in alphabetical order. ${letter} is number ${i + 1} in the alphabet, so how many steps is it after ${small ? 'a' : 'A'}?`,
        why: `${letter} comes ${i} after ${small ? 'a' : 'A'}: ${small ? 97 : 65} + ${i} = ${letter.charCodeAt(0)}.`,
      }
    },
  },
  whatbyte: {
    title: 'What does this byte say?',
    make(pick) {
      const byte = [pick(33, 126), pick(128, 191), pick(194, 223), pick(224, 239), pick(240, 244)][pick(0, 4)]
      const label = labelOf(byte)
      const answer = label === '10' ? 0 : label === '0' ? 1 : label.length - 1
      return {
        q: `A reader meets the byte \`${toBits(byte, 8)}\`. How many bytes long is the character that **starts** here? Answer 0 if none starts here.`,
        answer,
        hint: 'Look only at the front: count the 1s before the first 0.',
        why: label === '10' ? 'It starts with 10, so it continues a character that began earlier. Nothing starts here.'
          : label === '0' ? 'It starts with 0, so it is a whole character by itself: one byte.'
            : `It starts with ${label}. ${answer} ones before the first 0 means ${answer} bytes.`,
      }
    },
  },
  packtwo: {
    title: 'Pack a character into two bytes',
    make(pick) {
      const parts = takeApart(TWO_BYTE[pick(0, TWO_BYTE.length - 1)])
      const [first, second] = parts.bytes, askFirst = pick(0, 1) === 0
      return {
        q: `\`${parts.character}\` is number **${parts.number}**. In UTF-8 it takes two bytes. What number is the **${askFirst ? 'first' : 'second'}** byte?`,
        answer: askFirst ? first.value : second.value,
        hint: `How many full 64s are in ${parts.number}, and what is left over? Then add the label: ${askFirst ? '110 in front is worth 192' : '10 in front is worth 128'}.`,
        why: `${parts.number} is ${first.slot} × 64 + ${second.slot}. The first byte is 192 + ${first.slot} = ${first.value} and the second is 128 + ${second.slot} = ${second.value}.`,
      }
    },
  },
  unpacktwo: {
    title: 'Which character do these bytes hold?',
    make(pick) {
      const parts = takeApart(TWO_BYTE[pick(0, TWO_BYTE.length - 1)])
      const [first, second] = parts.bytes
      return {
        q: `A UTF-8 file holds the bytes **${first.value}** and **${second.value}**. What is the character's number?`,
        answer: parts.number,
        hint: 'Take the labels off first: subtract 192 from the first byte and 128 from the second.',
        why: `${first.value} − 192 = ${first.slot} groups of 64, and ${second.value} − 128 = ${second.slot} left over. ${first.slot} × 64 + ${second.slot} = ${parts.number}, which is ${parts.character}.`,
      }
    },
  },
  ...NUMBER_DRILLS,
  ...PICTURE_DRILLS,
  ...SOUND_DRILLS,
  ...FILE_DRILLS,
  ...SOLVING_DRILLS,
  ...LOSSLESS_DRILLS,
  ...LOSSY_DRILLS,
  ...COMPRESSOR_DRILLS,
  ...SENDING_DRILLS,
  ...SECRECY_DRILLS,
  ...MACHINE_DRILLS,
}

/** A question with its own random numbers, never the same as the one before. */
export function freshQuestion(id, previous, random = Math.random) {
  const pick = (low, high) => low + Math.floor(random() * (high - low + 1))
  let question = DRILLS[id].make(pick)
  for (let i = 0; i < 20 && question.q === previous?.q; i++) question = DRILLS[id].make(pick)
  return question
}
