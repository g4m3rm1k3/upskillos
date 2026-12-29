// Practice for the part on secrecy. See drills.js for what make() returns.
const four = v => v.toString(2).padStart(4, '0')
export const SECRECY_DRILLS = {
  xorbits: {
    title: 'XOR by hand',
    make(pick) {
      const a = pick(1, 15), b = pick(1, 15)
      return { q: `\`${four(a)}\` XOR \`${four(b)}\`. Which **number** is the result?`, answer: a ^ b, hint: '1 where the two are different, 0 where they are the same. The places are worth 8, 4, 2, 1.', why: `The result is \`${four(a ^ b)}\`, and that is ${a ^ b}. (XOR it with \`${four(b)}\` once more, and you get \`${four(a)}\` back.)` }
    },
  },
  findkey: {
    title: 'Find the key',
    make(pick) {
      const key = pick(33, 126), kind = pick(0, 1)
      return kind
        ? { q: `A long English text was hidden with a key of one byte. The byte that comes most often in it is **${32 ^ key}**. The most common character of a text is the space, number **32**. What is the key?`, answer: key, hint: 'The hidden byte is space XOR key. Do XOR with the space once more. In bits, 32 is `00100000`: only one bit changes.', why: `${32 ^ key} XOR 32 = ${key}. Flipping the bit worth 32 means ${(32 ^ key) & 32 ? 'taking it away' : 'adding it'}.` }
        : (() => { const bits = pick(3, 12); return { q: `A key has **${bits} bits**. How many different keys are there to try?`, answer: 2 ** bits, hint: 'Each bit doubles the number.', why: `2 multiplied ${bits} times: ${2 ** bits}.` } })()
    },
  },
  samekey: {
    title: 'The same key twice',
    make(pick) {
      const key = pick(1, 15), known = pick(1, 15), other = pick(1, 15)
      return { q: `Two messages of 4 bits were hidden with **the same key**. The first is \`${four(known ^ key)}\`, and you happen to know that it says \`${four(known)}\`. The second is \`${four(other ^ key)}\`. Which **number** does the second one say?`, answer: other, hint: 'Hidden XOR message gives the key. Then use the key on the second.', why: `The key is \`${four(known ^ key)}\` XOR \`${four(known)}\` = \`${four(key)}\`. Then \`${four(other ^ key)}\` XOR \`${four(key)}\` = \`${four(other)}\`, which is ${other}.` }
    },
  },
}
