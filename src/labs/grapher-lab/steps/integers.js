// Module 40: number theory and cryptography. Division with remainder, Euclid's algorithm and its
// extended form, the sieve, prime factors, fast modular powers and inverses, ending in a working toy
// RSA and calculator commands. The code goes in a new file, integers.js.
import { commands } from './commands.js'
import { COMMANDS_38 } from './logic.js'

const t = String.raw
const M = 'Number theory and cryptography'

const NUM = n => `calculate(args[${n}], memory)`
const INTEGER_COMMANDS = `  gcd: (args, memory) => gcd(${NUM(0)}, ${NUM(1)}),
  lcm: (args, memory) => lcm(${NUM(0)}, ${NUM(1)}),
  mod: (args, memory) => mod(${NUM(0)}, ${NUM(1)}),
  powmod: (args, memory) => powMod(${NUM(0)}, ${NUM(1)}, ${NUM(2)}),
  factor: (args, memory) => primeFactors(${NUM(0)}),
  isPrime: (args, memory) => isPrime(${NUM(0)}),`

/** Every command once Module 40 is done. */
export const COMMANDS_40 = () => [...COMMANDS_38(), INTEGER_COMMANDS]

const SIEVE = `const primes = sieve(100)
const size = 38
ctx.fillStyle = colors.bg
ctx.fillRect(0, 0, view.width, view.height)
ctx.font = '15px sans-serif'
ctx.textAlign = 'center'
for (let k = 1; k <= 100; k++) {
  const x = 130 + ((k - 1) % 10) * size, y = 10 + Math.floor((k - 1) / 10) * size
  const isP = primes.includes(k)
  ctx.fillStyle = isP ? colors.curves[0] : colors.grid
  ctx.globalAlpha = isP ? 0.9 : 0.5
  ctx.fillRect(x, y, size - 4, size - 4)
  ctx.globalAlpha = 1
  ctx.fillStyle = isP ? colors.bg : colors.text
  ctx.fillText(String(k), x + size / 2 - 2, y + size / 2 + 3)
}`

export const integers = [
  {
    id: 'gr-nt-mod', module: M, title: 'Division with remainder', minutes: 12,
    objective: 'Split a = qn + r with 0 ≤ r < n, even when a is negative.',
    why: { title: 'Clock arithmetic', story: 'Seven hours after 9 o\'clock it is 4 o\'clock, because 16 leaves remainder 4 when divided by 12. The remainder is the heart of number theory and of every cipher in this module. JavaScript\'s % has one trap: −7 % 3 is −1, but the remainder mathematicians mean is 2.' },
    recall: [
      { q: 'What does Math.floor(-2.5) give?', a: '−3: floor goes down, towards −∞, not towards 0.' },
      { q: 'What are the classes of "same remainder mod 3"?', a: 'Remainder 0, 1 and 2: {…, 0, 3, 6, …}, {…, 1, 4, 7, …}, {…, 2, 5, 8, …}.' },
      { q: 'What does 17 % 5 give in JavaScript?', a: '2.' },
    ],
    math: [
      '**Division algorithm**: for whole numbers a and n > 0 there is exactly one pair q, r with a = qn + r and 0 ≤ r < n. q = ⌊a/n⌋ is the quotient, r = a mod n the remainder.',
      'For −7 and 3: q = ⌊−7/3⌋ = −3 and r = −7 − (−3)(3) = 2.',
      'a ≡ b (mod n), "a is congruent to b mod n", means a mod n = b mod n: the equivalence classes of Module 39.',
    ],
    notation: [{ tex: t`a = qn + r,\quad 0 \le r < n`, say: 'a is q lots of n, plus a remainder smaller than n.' }],
    predict: { question: 'What are quotient(-7, 3) and mod(-7, 3)?', answer: '−3 and 2: −7 = (−3)·3 + 2.' },
    project: { title: 'integers.js: whole numbers', text: 'Divisibility, primes and modular arithmetic go in **integers.js**.' },
    code: [{ append: `function quotient(a, n) { return Math.floor(a / n) }
function mod(a, n) { return a - n * quotient(a, n) }` }],
    explain: [
      { code: 'function quotient(a, n) { return Math.floor(a / n) }', meaning: 'How many whole n fit in a, rounding down, also for negative a.' },
      { code: 'function mod(a, n) { return a - n * quotient(a, n) }', meaning: 'What is left after taking those n away: always from 0 to n − 1.' },
    ],
    tryIt: ['[quotient(17, 5), mod(17, 5)]', '[quotient(-7, 3), mod(-7, 3)]', '-7 % 3', 'mod(9 + 7, 12)'],
    checks: [
      { call: '[quotient(17, 5), mod(17, 5)]', expect: [3, 2], message: '17 = 3·5 + 2.' },
      { call: '[quotient(-7, 3), mod(-7, 3)]', expect: [-3, 2], message: 'Round the quotient down, so the remainder is never negative.' },
      { call: 'mod(9 + 7, 12)', expect: 4, message: 'Clock arithmetic: 7 hours after 9 is 4.' },
    ],
    quiz: [
      { q: 'What is −1 mod 5?', options: ['4', '−1', '1', '0'], answer: 0, why: '−1 = (−1)·5 + 4.' },
      { q: 'Which is true: 38 ≡ 14 (mod 12)?', options: ['Yes: both leave remainder 2', 'No', 'Only mod 24', 'Only if 12 divides 38'], answer: 0, why: '38 − 14 = 24, a multiple of 12.' },
    ],
  },
  {
    id: 'gr-nt-gcd', module: M, title: 'Euclid\'s algorithm', minutes: 16,
    objective: 'Find the greatest common divisor with Euclid\'s 2300-year-old method, and the least common multiple from it.',
    why: { title: 'The oldest algorithm still in use', story: 'Listing every divisor of 1071 and 462 to find the largest shared one is slow. Euclid noticed that any number dividing both also divides their difference, and so their remainder. So gcd(a, b) = gcd(b, a mod b), and the numbers shrink fast until the remainder is 0.' },
    math: [
      'gcd(a, b) is the largest whole number dividing both. gcd(a, 0) = a.',
      'Key fact: gcd(a, b) = gcd(b, a mod b), because a = qb + r and anything dividing two of a, b, r divides the third.',
      'lcm(a, b) = a·b / gcd(a, b): the smallest number both divide.',
    ],
    predict: { question: 'Run Euclid on 1071 and 462 by hand.', answer: '1071 = 2·462 + 147; 462 = 3·147 + 21; 147 = 7·21 + 0. So gcd = 21.' },
    code: [{ append: `function gcd(a, b) {
  a = Math.abs(a)
  b = Math.abs(b)
  while (b !== 0) {
    const r = a % b
    a = b
    b = r
  }
  return a
}
function lcm(a, b) { return a / gcd(a, b) * b }` }],
    explain: [
      { code: 'function gcd(a, b) {', meaning: 'The greatest common divisor, by Euclid.' },
      { code: '  a = Math.abs(a)', meaning: 'Signs do not change the divisors…' },
      { code: '  b = Math.abs(b)', meaning: '…so work with sizes, where % and mod agree.' },
      { code: '  while (b !== 0) {', meaning: 'Until the remainder is 0:' },
      { code: '    const r = a % b', meaning: 'the remainder of a divided by b;' },
      { code: '    a = b', meaning: 'the pair (a, b) becomes (b, r): same gcd, smaller numbers.' },
      { code: '    b = r', meaning: '…' },
      { code: '  return a', meaning: 'gcd(a, 0) = a.' },
      { code: 'function lcm(a, b) { return a / gcd(a, b) * b }', meaning: 'Divide first, then multiply, to keep the numbers small.' },
    ],
    trace: { title: 'gcd(1071, 462)', columns: ['a', 'b', 'a % b'], rows: [['1071', '462', '147'], ['462', '147', '21'], ['147', '21', '0'], ['21', '0', 'stop: gcd 21']] },
    tryIt: ['gcd(1071, 462)', 'gcd(17, 5)', 'lcm(4, 6)', 'gcd(-12, 18)'],
    checks: [
      { call: 'gcd(1071, 462)', expect: 21, message: 'Three steps of Euclid end at 21.' },
      { call: '[gcd(17, 5), gcd(0, 9), gcd(-12, 18)]', expect: [1, 9, 6], message: 'Coprime numbers have gcd 1; gcd(0, b) = b; signs do not matter.' },
      { call: 'lcm(4, 6)', expect: 12, message: '4·6 / 2.' },
    ],
    quiz: [
      { q: 'gcd(a, b) = 1 means…', options: ['a and b share no factor except 1 (coprime)', 'a = b', 'one of them is 1', 'both are prime'], answer: 0, why: '8 and 9 are coprime but neither is prime.' },
      { q: 'Why does Euclid\'s algorithm finish?', options: ['The remainder is smaller than b each time, so it must reach 0', 'It tries every divisor', 'b doubles', 'It does not always finish'], answer: 0, why: 'A decreasing sequence of whole numbers cannot go on for ever.' },
    ],
  },
  {
    id: 'gr-nt-bezout', module: M, title: 'Bézout: the gcd as a combination', minutes: 16,
    objective: 'Find whole numbers s and t with s·a + t·b = gcd(a, b), by running Euclid backwards.',
    why: { title: 'The key to dividing mod n', story: 'The extended algorithm finds more than the gcd: it writes it as a combination of a and b. That is what lets you "divide" in modular arithmetic, and it is how an RSA private key is computed.' },
    math: [
      '**Bézout\'s identity**: there are whole numbers s, t with s·a + t·b = gcd(a, b).',
      'Recursively: if s′·b + t′·(a mod b) = g, and a mod b = a − ⌊a/b⌋·b, then t′·a + (s′ − ⌊a/b⌋·t′)·b = g.',
      'For 240 and 46: gcd 2 = −9·240 + 47·46.',
    ],
    predict: { question: 'Find s, t with 5s + 3t = 1.', answer: 's = −1, t = 2 works: −5 + 6 = 1 (other pairs work too).' },
    code: [{ append: `function bezout(a, b) {
  if (b === 0) return [a, 1, 0]
  const [g, s, t] = bezout(b, mod(a, b))
  return [g, t, s - quotient(a, b) * t]
}` }],
    explain: [
      { code: 'function bezout(a, b) {', meaning: 'Returns [g, s, t] with s·a + t·b = g = gcd(a, b), for a, b ≥ 0.' },
      { code: '  if (b === 0) return [a, 1, 0]', meaning: 'The last step of Euclid: 1·a + 0·0 = a.' },
      { code: '  const [g, s, t] = bezout(b, mod(a, b))', meaning: 'Solve the smaller problem first, exactly as Euclid would: s·b + t·(a mod b) = g.' },
      { code: '  return [g, t, s - quotient(a, b) * t]', meaning: 'Replace a mod b with a − ⌊a/b⌋·b and collect the a and b terms.' },
    ],
    tryIt: ['bezout(240, 46)', 'bezout(5, 3)', '(([g, s, t]) => s * 1071 + t * 462)(bezout(1071, 462))'],
    checks: [
      { call: 'bezout(240, 46)', expect: [2, -9, 47], message: '−9·240 + 47·46 = 2.' },
      { call: '(([g, s, t]) => [g, s * 1071 + t * 462])(bezout(1071, 462))', expect: [21, 21], message: 'The combination really adds up to the gcd.' },
    ],
    quiz: [
      { q: 'If gcd(a, n) = 1 and s·a + t·n = 1, what is s·a mod n?', options: ['1: so s is an inverse of a mod n', '0', 'a', 't'], answer: 0, why: 't·n is a multiple of n.' },
      { q: 'Can 6s + 9t = 1 for whole s, t?', options: ['No: the left side is always a multiple of gcd = 3', 'Yes', 'Only with negatives', 'Only with fractions'], answer: 0, why: 'Bézout combinations are exactly the multiples of the gcd.' },
    ],
  },
  {
    id: 'gr-nt-sieve', module: M, title: 'The sieve of Eratosthenes', minutes: 14,
    objective: 'List every prime up to n by crossing out multiples.',
    why: { title: 'Primes by elimination', story: 'Testing each number on its own is slow. Eratosthenes wrote out 2, 3, 4, … and crossed out the multiples of each prime in turn: whatever survives is prime. Only primes up to √n need their multiples crossed out, because a composite number below n has a factor no larger than √n.' },
    math: [
      'A **prime** has exactly two divisors, 1 and itself. 1 is not prime.',
      'If n = ab with a ≤ b, then a ≤ √n. So every composite number up to N has a prime factor up to √N.',
      'Start crossing at p², because smaller multiples of p were already crossed out by smaller primes.',
    ],
    picture: SIEVE,
    predict: { question: 'How many primes are there below 30?', answer: '10: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29.' },
    code: [{ append: `function sieve(n) {
  const prime = Array(n + 1).fill(true)
  prime[0] = false
  prime[1] = false
  for (let p = 2; p * p <= n; p = p + 1) {
    if (prime[p]) for (let m = p * p; m <= n; m = m + p) prime[m] = false
  }
  return prime.flatMap((isP, k) => (isP ? [k] : []))
}` }],
    explain: [
      { code: 'function sieve(n) {', meaning: 'Every prime from 2 to n.' },
      { code: '  const prime = Array(n + 1).fill(true)', meaning: 'A yes/no mark for each number 0 to n, all yes to start.' },
      { code: '  prime[0] = false', meaning: '0 is not prime…' },
      { code: '  prime[1] = false', meaning: '…and neither is 1.' },
      { code: '  for (let p = 2; p * p <= n; p = p + 1) {', meaning: 'Only primes up to √n need their multiples crossed out.' },
      { code: '    if (prime[p]) for (let m = p * p; m <= n; m = m + p) prime[m] = false', meaning: 'If p survived, it is prime: cross out p², p² + p, …' },
      { code: '  return prime.flatMap((isP, k) => (isP ? [k] : []))', meaning: 'The numbers still marked yes.' },
    ],
    tryIt: ['sieve(30)', 'sieve(100).length', 'sieve(1000).length'],
    checks: [
      { call: 'sieve(30)', expect: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], message: 'The ten primes below 30.' },
      { call: 'sieve(100).length', expect: 25, message: '25 primes up to 100.' },
      { call: 'sieve(1000).length', expect: 168, message: '168 primes up to 1000.' },
    ],
    quiz: [
      { q: 'To sieve up to 200, which primes must you cross out?', options: ['2, 3, 5, 7, 11, 13: those up to √200 ≈ 14.1', 'All primes up to 100', 'Only 2', 'All primes up to 200'], answer: 0, why: 'Larger primes have no multiple below 200 that is not already crossed out.' },
      { q: 'Are there infinitely many primes?', options: ['Yes: multiply any finite list and add 1 to find a new prime factor (Euclid)', 'No, they stop', 'Unknown', 'Only odd ones'], answer: 0, why: 'p₁p₂…pₖ + 1 leaves remainder 1 on division by every pᵢ.' },
    ],
  },
  {
    id: 'gr-nt-factor', module: M, title: 'Prime factors', minutes: 14,
    objective: 'Break a number into primes by trial division, and test whether it is prime.',
    why: { title: 'The atoms of arithmetic', story: 'The fundamental theorem of arithmetic says every whole number above 1 is a product of primes in exactly one way. Finding them is easy for small numbers and very hard for huge ones, and RSA\'s security rests on that difference.' },
    math: [
      'Divide out 2 as often as possible, then 3, then 4 (which never divides by now), and so on up to √n. Whatever is left above 1 is a prime.',
      '360 = 2³·3²·5. The number of divisors is (3 + 1)(2 + 1)(1 + 1) = 24.',
      'gcd(a, b) is the product of the shared primes with the smaller powers.',
    ],
    predict: { question: 'What are the prime factors of 84?', answer: '2, 2, 3, 7.' },
    code: [{ append: `function primeFactors(n) {
  const factors = []
  for (let p = 2; p * p <= n; p = p + 1) {
    while (n % p === 0) {
      factors.push(p)
      n = n / p
    }
  }
  if (n > 1) factors.push(n)
  return factors
}
function isPrime(n) { return n > 1 && primeFactors(n).length === 1 }` }],
    explain: [
      { code: 'function primeFactors(n) {', meaning: 'The primes whose product is n, smallest first, with repeats.' },
      { code: '  const factors = []', meaning: 'Found so far.' },
      { code: '  for (let p = 2; p * p <= n; p = p + 1) {', meaning: 'Try divisors up to √n; n shrinks as factors come out, so this gets shorter.' },
      { code: '    while (n % p === 0) {', meaning: 'As long as p divides what is left…' },
      { code: '      factors.push(p)', meaning: '…record it…' },
      { code: '      n = n / p', meaning: '…and divide it out. Composite p never divide here: their primes were removed first.' },
      { code: '  if (n > 1) factors.push(n)', meaning: 'What is left above 1 has no factor up to its square root, so it is prime.' },
      { code: '  return factors', meaning: 'The factorisation.' },
      { code: 'function isPrime(n) { return n > 1 && primeFactors(n).length === 1 }', meaning: 'A prime is its own only prime factor.' },
    ],
    tryIt: ['primeFactors(360)', 'primeFactors(97)', 'isPrime(91)', 'primeFactors(2 ** 10 - 1)'],
    checks: [
      { call: 'primeFactors(360)', expect: [2, 2, 2, 3, 3, 5], message: '360 = 2³·3²·5.' },
      { call: '[isPrime(97), isPrime(91), isPrime(1), isPrime(2)]', expect: [true, false, false, true], message: '91 = 7·13; 1 is not prime.' },
      { call: 'primeFactors(1023)', expect: [3, 11, 31], message: '2¹⁰ − 1 = 3·11·31.' },
    ],
    quiz: [
      { q: 'How many divisors has 72 = 2³·3²?', options: ['12', '5', '6', '72'], answer: 0, why: '(3 + 1)(2 + 1).' },
      { q: 'Why is factoring large numbers important?', options: ['RSA is safe only because it is slow for huge numbers', 'It is not', 'It is how computers add', 'It finds the gcd'], answer: 0, why: 'Multiplying is easy; undoing it is not.' },
    ],
  },
  {
    id: 'gr-nt-powmod', module: M, title: 'Fast powers mod n', minutes: 16,
    objective: 'Work out aᵉ mod n for large e in about log₂ e steps, by repeated squaring.',
    why: { title: 'Powers too big to write down', story: '7¹⁰⁰⁰ has 846 digits, but 7¹⁰⁰⁰ mod 13 is a single small number. Reduce after every multiplication so nothing grows, and square repeatedly: e written in binary says which squares to multiply together. Binary helps once more.' },
    math: [
      'a¹³ = a⁸·a⁴·a¹ because 13 = 1101₂. Squaring gives a, a², a⁴, a⁸; multiply in the ones whose binary digit is 1.',
      'Taking mod n after each step is allowed: (xy) mod n = ((x mod n)(y mod n)) mod n.',
      '**Fermat\'s little theorem**: if p is prime and p does not divide a, then $a^{p-1} \\equiv 1 \\pmod p$.',
    ],
    notation: [{ tex: t`a^{p-1} \equiv 1 \pmod p`, say: 'Fermat\'s little theorem.' }],
    predict: { question: 'What is 2¹⁰ mod 11?', answer: '1, by Fermat: 11 is prime. (1024 = 93·11 + 1.)' },
    code: [{ append: `function powMod(base, exp, n) {
  let result = 1
  base = mod(base, n)
  while (exp > 0) {
    if (exp % 2 === 1) result = result * base % n
    base = base * base % n
    exp = Math.floor(exp / 2)
  }
  return result
}` }],
    explain: [
      { code: 'function powMod(base, exp, n) {', meaning: 'baseᵉˣᵖ mod n, for whole exp ≥ 0 (numbers up to about 10⁷ stay exact).' },
      { code: '  let result = 1', meaning: 'The product so far.' },
      { code: '  base = mod(base, n)', meaning: 'Start reduced, also for a negative base.' },
      { code: '  while (exp > 0) {', meaning: 'Read the binary digits of exp from the right.' },
      { code: '    if (exp % 2 === 1) result = result * base % n', meaning: 'A 1 digit: multiply this square in.' },
      { code: '    base = base * base % n', meaning: 'The next square: a, a², a⁴, a⁸, … all mod n.' },
      { code: '    exp = Math.floor(exp / 2)', meaning: 'Drop the digit just used.' },
      { code: '  return result', meaning: 'The power, mod n.' },
    ],
    tryIt: ['powMod(2, 10, 11)', 'powMod(7, 1000, 13)', 'sieve(30).map(p => powMod(2, p - 1, p))'],
    checks: [
      { call: 'powMod(3, 13, 7)', expect: 3, message: '3¹³ = 1594323 = 227760·7 + 3.' },
      { call: '[2, 3, 5, 7, 11, 13].map(p => powMod(3, p - 1, p))', expect: [1, 0, 1, 1, 1, 1], message: 'Fermat: 1 for every prime except 3, which divides 3.' },
      { call: 'powMod(7, 1000, 13)', expect: 9, message: 'Reduce after every step.' },
    ],
    quiz: [
      { q: 'How many squarings does powMod need for e = 1000?', options: ['About 10: one per binary digit', '1000', '500', '31'], answer: 0, why: '1000 < 2¹⁰.' },
      { q: '341 = 11·31, yet 2³⁴⁰ ≡ 1 (mod 341). What does that show?', options: ['Fermat\'s test can be fooled: the converse is false', 'Fermat is wrong', '341 is prime', 'powMod is broken'], answer: 0, why: '341 is a "pseudoprime" to base 2.' },
    ],
  },
  {
    id: 'gr-nt-inverse', module: M, title: 'Dividing mod n: the inverse', minutes: 12,
    objective: 'Find a⁻¹ mod n, the number that multiplies a to 1, from Bézout.',
    why: { title: 'Division without fractions', story: 'Mod n there are no fractions, but some numbers still have a partner that multiplies them to 1: 3·5 = 15 ≡ 1 (mod 7), so "÷ 3" means "× 5" mod 7. The partner exists exactly when gcd(a, n) = 1, and Bézout finds it.' },
    math: [
      'If s·a + t·n = 1 then s·a ≡ 1 (mod n), so a⁻¹ = s mod n.',
      'If gcd(a, n) > 1 there is no inverse: 2 has none mod 4, since 2x is always even.',
      'Solve 3x ≡ 4 (mod 7): x ≡ 5·4 = 20 ≡ 6.',
    ],
    predict: { question: 'What is 3⁻¹ mod 7?', answer: '5, since 15 = 2·7 + 1.' },
    code: [{ append: `function modInverse(a, n) {
  const [g, s] = bezout(mod(a, n), n)
  if (g !== 1) throw new Error(a + ' has no inverse mod ' + n + ': they share the factor ' + g)
  return mod(s, n)
}` }],
    explain: [
      { code: 'function modInverse(a, n) {', meaning: 'The number x from 0 to n − 1 with a·x ≡ 1 (mod n).' },
      { code: '  const [g, s] = bezout(mod(a, n), n)', meaning: 's·a + t·n = g; only g and s are needed.' },
      { code: '  if (g !== 1) throw new Error(a + \' has no inverse mod \' + n + \': they share the factor \' + g)', meaning: 'No inverse unless a and n are coprime; say why.' },
      { code: '  return mod(s, n)', meaning: 's may be negative: bring it into 0 … n − 1.' },
    ],
    tryIt: ['modInverse(3, 7)', 'modInverse(17, 3120)', 'modInverse(2, 4)', 'mod(modInverse(3, 7) * 4, 7)'],
    checks: [
      { call: 'modInverse(3, 7)', expect: 5, message: '3·5 = 15 ≡ 1 (mod 7).' },
      { call: 'mod(17 * modInverse(17, 3120), 3120)', expect: 1, message: 'Multiplying by the inverse gives 1.' },
      { call: 'modInverse(2, 4)', throws: true, message: 'gcd(2, 4) = 2: no inverse.' },
    ],
    quiz: [
      { q: 'Which numbers have inverses mod 10?', options: ['1, 3, 7, 9', 'All of them', '2, 4, 6, 8', 'Only 1'], answer: 0, why: 'Those coprime to 10.' },
      { q: 'Mod a prime p, which nonzero numbers have inverses?', options: ['All of them', 'None', 'Only 1', 'Half of them'], answer: 0, why: 'Every 1 ≤ a < p is coprime to p.' },
    ],
  },
  {
    id: 'gr-nt-rsa', module: M, title: 'RSA: a lock anyone can close', minutes: 18,
    objective: 'Build working RSA keys, then encrypt and decrypt a number.',
    why: { title: 'Public-key cryptography', story: 'In 1977 Rivest, Shamir and Adleman found a lock that anyone can close but only one person can open. Publish n = pq and e; keep d secret. Anyone can compute mᵉ mod n; only someone who knows p and q can find d and undo it. Every secure website relies on ideas like this.' },
    math: [
      'Choose primes p, q. n = pq and φ = (p − 1)(q − 1). Pick e coprime to φ; d = e⁻¹ mod φ.',
      'Encrypt: c = mᵉ mod n. Decrypt: m = cᵈ mod n. It works because ed = 1 + kφ, and by Euler\'s version of Fermat\'s theorem $m^{1 + k\\varphi} \\equiv m \\pmod n$.',
      'Finding d needs φ, and finding φ needs p and q: factoring n. For 600-digit n nobody knows how in reasonable time.',
    ],
    notation: [{ tex: t`c = m^e \bmod n, \qquad m = c^d \bmod n`, say: 'Encrypt with the public e, decrypt with the private d.' }],
    predict: { question: 'With p = 61, q = 53, what are n and φ?', answer: 'n = 3233 and φ = 60·52 = 3120.' },
    code: [{ append: `function rsaKeys(p, q, e) {
  const phi = (p - 1) * (q - 1)
  return { n: p * q, e: e, d: modInverse(e, phi) }
}
function encrypt(m, key) { return powMod(m, key.e, key.n) }
function decrypt(c, key) { return powMod(c, key.d, key.n) }` }],
    explain: [
      { code: 'function rsaKeys(p, q, e) {', meaning: 'A public key (n, e) and the private d, from two primes.' },
      { code: '  const phi = (p - 1) * (q - 1)', meaning: 'How many numbers below n are coprime to n.' },
      { code: '  return { n: p * q, e: e, d: modInverse(e, phi) }', meaning: 'd undoes e in the exponent; it throws if e is not coprime to φ.' },
      { code: 'function encrypt(m, key) { return powMod(m, key.e, key.n) }', meaning: 'Anyone with the public key can do this.' },
      { code: 'function decrypt(c, key) { return powMod(c, key.d, key.n) }', meaning: 'Only the holder of d can do this.' },
    ],
    tryIt: ['rsaKeys(61, 53, 17)', 'encrypt(65, rsaKeys(61, 53, 17))', 'decrypt(2790, rsaKeys(61, 53, 17))', '(key => [..."HI"].map(ch => decrypt(encrypt(ch.charCodeAt(0), key), key)))(rsaKeys(61, 53, 17))'],
    checks: [
      { call: 'rsaKeys(61, 53, 17)', expect: { n: 3233, e: 17, d: 2753 }, message: 'd = 17⁻¹ mod 3120 = 2753.' },
      { call: 'encrypt(65, rsaKeys(61, 53, 17))', expect: 2790, message: '65¹⁷ mod 3233 = 2790.' },
      { call: '(key => [0, 1, 65, 1000, 3232].map(m => decrypt(encrypt(m, key), key)))(rsaKeys(61, 53, 17))', expect: [0, 1, 65, 1000, 3232], message: 'Decrypting undoes encrypting for every message below n.' },
    ],
    quiz: [
      { q: 'What must stay secret in RSA?', options: ['d (and p, q)', 'n', 'e', 'The ciphertext'], answer: 0, why: 'n and e are published.' },
      { q: 'Why can\'t an attacker compute d from (n, e)?', options: ['It needs φ, which needs the factors of n', 'd is random', 'powMod is secret', 'e is too big'], answer: 0, why: 'Factoring a huge n is the hard step.' },
    ],
  },
  {
    id: 'gr-nt-command', module: M, title: 'Number commands on the Calculator page', minutes: 10,
    objective: 'Add gcd, lcm, mod, powmod, factor and isPrime to the entry line.',
    why: { title: 'Number theory at the keyboard', story: 'Each command reads its inputs with calculate, so they can be calculations themselves, and hands them to the function you wrote.' },
    math: [
      'factor(2^10 - 1) gives {3, 11, 31}; powmod(65, 17, 3233) gives the RSA ciphertext 2790.',
      'mod(-7, 3) gives 2, the mathematician\'s remainder.',
    ],
    predict: { question: 'What does gcd(2^6, 6!) give?', answer: '16: 720 = 2⁴·45.' },
    code: [{ replace: 'COMMANDS', code: commands(...COMMANDS_40()) }],
    explain: [
      { code: 'gcd: (args, memory) => gcd(calculate(args[0], memory), calculate(args[1], memory)),', meaning: 'Work out both inputs, then Euclid.' },
      { code: 'lcm: (args, memory) => lcm(calculate(args[0], memory), calculate(args[1], memory)),', meaning: 'Least common multiple.' },
      { code: 'mod: (args, memory) => mod(calculate(args[0], memory), calculate(args[1], memory)),', meaning: 'The remainder, never negative.' },
      { code: 'powmod: (args, memory) => powMod(calculate(args[0], memory), calculate(args[1], memory), calculate(args[2], memory)),', meaning: 'Fast powers mod n.' },
      { code: 'factor: (args, memory) => primeFactors(calculate(args[0], memory)),', meaning: 'The prime factors, as a list.' },
      { code: 'isPrime: (args, memory) => isPrime(calculate(args[0], memory)),', meaning: 'true or false.' },
    ],
    tryIt: ['run("gcd(1071, 462)", {})', 'run("factor(2^10 - 1)", {})', 'run("powmod(65, 17, 3233)", {})', 'run("isPrime(2^7 - 1)", {})'],
    checks: [
      { call: 'run("gcd(1071, 462)", {})', expect: 21, message: 'Add the gcd command.' },
      { call: '[run("lcm(4, 6)", {}), run("mod(-7, 3)", {}), run("powmod(65, 17, 3233)", {})]', expect: [12, 2, 2790], message: 'Add lcm, mod and powmod.' },
      { call: '[run("factor(360)", {}), run("isPrime(2^7 - 1)", {})]', expect: [[2, 2, 2, 3, 3, 5], true], message: 'Add factor and isPrime.' },
    ],
    quiz: [
      { q: 'What does isPrime(2^11 - 1) give?', options: ['false: 2047 = 23·89', 'true', 'An error', '2047'], answer: 0, why: 'Not every 2ⁿ − 1 with n prime is prime.' },
      { q: 'Why does each command call calculate on its inputs?', options: ['So inputs can be calculations such as 2^10 - 1', 'To make them strings', 'It does not', 'To check they are prime'], answer: 0, why: 'The arithmetic engine turns the text into a number first.' },
    ],
    explainBack: { prompt: 'Explain how RSA with p = 61, q = 53 and e = 17 encrypts 65 and gets it back, naming the functions and the number theory each one uses.', model: 'rsaKeys computes n = 3233 and φ = 60·52 = 3120, then modInverse(17, 3120). That calls bezout, the extended Euclid: it recurses on (3120, 17 mod 3120) and so on down to remainder 0, then builds s and t on the way back so that s·17 + t·3120 = 1; mod brings s into 0…3119, giving d = 2753 (it would throw if gcd were not 1). encrypt computes 65¹⁷ mod 3233 with powMod, which reads 17 = 10001₂, squares 65 four times mod 3233 and multiplies in the squares for the 1 digits, giving 2790. decrypt raises 2790 to the 2753rd power mod 3233 the same way and gets 65 back, because 17·2753 = 1 + 15·3120 and Euler\'s theorem makes m^(1 + kφ) ≡ m. Breaking it means finding φ, which means factoring n: primeFactors can do it for 3233, but not for a 600-digit n.' },
  },
]
