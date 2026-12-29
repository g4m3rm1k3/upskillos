// Practice for the part on solving problems. See drills.js for what make() returns.
import { bracketSteps, halving, mostSteps } from './solving.js'

export const SOLVING_DRILLS = {
  accumulate: {
    title: 'What does the function give?',
    make(pick) {
      const list = Array.from({ length: pick(3, 5) }, () => pick(1, 20)), limit = pick(6, 14)
      const kind = pick(0, 3), text = `[${list.join(', ')}]`
      const above = list.filter(n => n > limit)
      return [
        { q: `\`total = 0\`, then for each \`n\` in \`${text}\`: \`total = total + n\`. What is \`total\` at the end?`, answer: list.reduce((a, b) => a + b, 0), hint: 'Start from 0 and add one number at a time.', why: `${list.join(' + ')} = ${list.reduce((a, b) => a + b, 0)}.` },
        { q: `\`count = 0\`, then for each \`n\` in \`${text}\`: if \`n > ${limit}\`, \`count = count + 1\`. What is \`count\` at the end?`, answer: above.length, hint: `Only the numbers bigger than ${limit} change the count. ${limit} itself doesn't.`, why: above.length ? `Bigger than ${limit}: ${above.join(', ')}. That is ${above.length}.` : `None of them is bigger than ${limit}, so it stays 0.` },
        { q: `\`best = ${list[0]}\`, then for each \`n\` in \`${text}\`: if \`n < best\`, \`best = n\`. What is \`best\` at the end?`, answer: Math.min(...list), hint: 'Look at the sign: it changes when n is smaller.', why: `It keeps the smallest it has seen: ${Math.min(...list)}.` },
        { q: `\`last = 0\`, then for each \`n\` in \`${text}\`: \`last = n\`. What is \`last\` at the end?`, answer: list.at(-1), hint: 'Nothing is added. Each turn replaces the value.', why: `Each number replaces the one before it, so the last one stays: ${list.at(-1)}.` },
      ][kind]
    },
  },
  trace: {
    title: 'Follow the values',
    make(pick) {
      const a = pick(2, 9), b = pick(2, 9), n = pick(2, 5)
      return [
        { q: `\`x = ${a}\`, \`y = x\`, \`x = x + ${b}\`. What is \`y\` now?`, answer: a, hint: 'What did y get, and has any line changed y since?', why: `y got the value ${a}. When x changes later, y doesn't follow.` },
        { q: `\`x = ${a}\`, \`y = ${b}\`, \`x = y\`, \`y = x\`. What is \`y\` now?`, answer: b, hint: 'After the third line, both hold the same value.', why: `The third line throws away the ${a}. Both are ${b}. To swap two values you need \`x, y = y, x\`.` },
        { q: `\`x = ${a}\`, then ${n} times: \`x = x * 2\`. What is \`x\` now?`, answer: a * 2 ** n, hint: 'Write down x after each turn.', why: `${Array.from({ length: n + 1 }, (_, i) => a * 2 ** i).join(', ')}.` },
        { q: `\`total = 0\`, then \`for i in range(${n + 1}): total = total + i\`. What is \`total\` now?`, answer: n * (n + 1) / 2, hint: `range(${n + 1}) begins at 0 and stops before ${n + 1}.`, why: `i is ${Array.from({ length: n + 1 }, (_, i) => i).join(', ')}, and the sum is ${n * (n + 1) / 2}.` },
      ][pick(0, 3)]
    },
  },
  onpile: {
    title: 'How many are on the pile?',
    make(pick) {
      let text = '', open = []
      for (let i = 0, n = pick(4, 9); i < n; i++) { if (open.length && pick(0, 2) === 0) text += { '(': ')', '[': ']' }[open.pop()]; else { const c = '(['[pick(0, 1)]; open.push(c); text += c } }
      const steps = bracketSteps(text)
      return { q: `Read \`${text}\` from the left. An opening bracket goes on the pile, and a closing one takes its partner off. How many are left on the pile at the end?`, answer: steps.at(-1).now.length, hint: 'Count up for each opening bracket and down for each closing one.', why: `${[...text].filter(c => '(['.includes(c)).length} open and ${[...text].filter(c => ')]'.includes(c)).length} close, so ${steps.at(-1).now.length} ${steps.at(-1).now.length === 1 ? 'is' : 'are'} left.${steps.at(-1).now.length ? ' They were never closed.' : ' Every bracket has its partner.'}` }
    },
  },
  looks: {
    title: 'How many looks?',
    make(pick) {
      if (pick(0, 1)) { const p = pick(3, 20), size = 2 ** p - (pick(0, 1) ? 1 : 0); return { q: `A sorted list has **${size.toLocaleString('en')}** numbers. How many looks does halving need **at most**?`, answer: mostSteps(size), hint: 'Halve the size, rounding down, until 1 is left. Count the sizes on the way, with the first and the last.', why: `${size > 40 ? `${size.toLocaleString('en')} → ${Math.floor(size / 2).toLocaleString('en')} → … → 1` : `${Array.from({ length: mostSteps(size) }, (_, i) => Math.floor(size / 2 ** i)).join(' → ')}`} are ${mostSteps(size)} sizes, one look for each.` } }
      const size = 15, target = pick(0, 14), steps = halving(size, target)
      return { q: `A list has the places **0 to 14**, and what you look for is at place **${target}**. You always look in the middle of what is still possible. How many looks until you find it?`, answer: steps.length, hint: 'The first look is at (0 + 14) // 2 = 7. Then only one side is left.', why: `You look at ${steps.map(s => s.mid).join(', then ')}.` }
    },
  },
  selfcall: {
    title: 'A function that calls itself',
    make(pick) {
      const n = pick(3, 6), k = pick(2, 5)
      return [
        { q: `\`def f(n):\` if \`n == 0\` return **${k}**, otherwise return \`f(n - 1) + 2\`. What is \`f(${n})\`?`, answer: k + 2 * n, hint: `f(0) is ${k}. Then f(1), f(2), and so on.`, why: `From f(0) up: ${Array.from({ length: n + 1 }, (_, i) => k + 2 * i).join(', ')}.` },
        { q: `\`def f(n):\` if \`n <= 1\` return 1, otherwise return \`n * f(n - 1)\`. What is \`f(${n})\`?`, answer: Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1), hint: `f(${n}) is ${n} × f(${n - 1}).`, why: `${Array.from({ length: n }, (_, i) => n - i).join(' × ')} = ${Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1)}.` },
        { q: `\`def f(n):\` if \`n < 2\` return 0, otherwise return \`1 + f(n // 2)\`. What is \`f(${2 ** n + k})\`?`, answer: Math.floor(Math.log2(2 ** n + k)), hint: 'How often can you halve it before it is less than 2?', why: `${(() => { const all = []; for (let v = 2 ** n + k; v >= 1; v = Math.floor(v / 2)) all.push(v); return all.join(' → ') })()}: ${Math.floor(Math.log2(2 ** n + k))} halvings.` },
      ][pick(0, 2)]
    },
  },
  sortwork: {
    title: 'How much work is it?',
    make(pick) {
      const n = pick(4, 12)
      const p = pick(3, 6), size = 2 ** p
      return [
        { q: `Selection sort looks for the smallest of **${n}** numbers, then of the ${n - 1} left, and so on. How many comparisons in all?`, answer: n * (n - 1) / 2, hint: `Finding the smallest of ${n} takes ${n - 1} comparisons, then ${n - 2}, down to 1.`, why: `${Array.from({ length: n - 1 }, (_, i) => n - 1 - i).join(' + ')} = ${n * (n - 1) / 2}. Short: ${n} × ${n - 1} ÷ 2.` },
        { q: `Merge sort begins with **${size}** pieces of one number, and each round joins them in pairs. How many rounds until there is one piece?`, answer: p, hint: 'Halve the number of pieces until 1 is left.', why: `${Array.from({ length: p + 1 }, (_, i) => size / 2 ** i).join(' → ')}: ${p} rounds.` },
        { q: `An algorithm needs n × n steps. For 1,000 items that takes **${n}** seconds. How many seconds does it take for **${[2, 3, 10][p % 3]},000** items?`, answer: n * [2, 3, 10][p % 3] ** 2, hint: 'How many times more items? That number, times itself.', why: `${[2, 3, 10][p % 3]} times as many items is ${[2, 3, 10][p % 3]} × ${[2, 3, 10][p % 3]} = ${[2, 3, 10][p % 3] ** 2} times the work: ${n * [2, 3, 10][p % 3] ** 2} seconds.` },
      ][pick(0, 2)]
    },
  },
}
