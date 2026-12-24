// Module 38: logic. A second small language, built the way the calculator's was: tokens, a
// recursive-descent parser with one function per precedence level, and an evaluator that walks the
// tree. Truth tables list every row by counting in binary; tautologies, equivalence and valid
// arguments are questions about every row at once. The code goes in a new file, logic.js.
import { commands } from './commands.js'
import { COMMANDS_37 } from './extras.js'

const t = String.raw
const M = 'Logic: truth tables and valid arguments'

const LOGIC = `  logic: (args, memory) => logicKind(args[0]),`

/** Every command once Module 38 is done. */
export const COMMANDS_38 = () => [...COMMANDS_37(), LOGIC]

const GRID = `const table = truthTable('(p -> q) and p')
const cols = [...table.names, 'result']
const w = view.width / cols.length
ctx.fillStyle = colors.bg
ctx.fillRect(0, 0, view.width, view.height)
ctx.font = '20px sans-serif'
ctx.textAlign = 'center'
cols.forEach((name, j) => { ctx.fillStyle = colors.text; ctx.fillText(name === 'result' ? '(p → q) ∧ p' : name, w * j + w / 2, 40) })
table.rows.forEach((r, i) => {
  const cells = [...table.names.map(n => r.row[n]), r.value]
  cells.forEach((v, j) => {
    ctx.fillStyle = v ? colors.curves[2] : colors.curves[1]
    ctx.globalAlpha = 0.25
    ctx.fillRect(w * j + 8, 64 + i * 80, w - 16, 68)
    ctx.globalAlpha = 1
    ctx.fillStyle = colors.ink
    ctx.fillText(v ? 'T' : 'F', w * j + w / 2, 106 + i * 80)
  })
})`

export const logic = [
  {
    id: 'gr-lg-rows', module: M, title: 'Every row of a truth table', minutes: 14,
    objective: 'List every way to make n statements true or false: 2ⁿ rows, by counting in binary.',
    why: { title: 'Checking every case', story: 'A statement in logic, such as "if it rains, the ground is wet", is either true or false. A formula built from several statements can be checked completely by trying every combination. With n statements there are 2ⁿ combinations, and you already know a tidy way to list them all: count in binary, as in Module 1.' },
    recall: [
      { q: 'How many different numbers can 3 binary digits write?', a: '2³ = 8: from 000 to 111.' },
      { q: 'What does Math.floor(k / 4) % 2 give for k = 6?', a: 'The third binary digit from the right of 6 = 110: Math.floor(6 / 4) = 1, and 1 % 2 = 1.' },
      { q: 'In the calculator\'s parser, why is there one function per precedence level?', a: 'Each level calls the next tighter one for its operands, so tighter operators are grouped first without any extra rules.' },
      { q: 'What is a JavaScript object such as { p: true, q: false } good for?', a: 'Looking a value up by name, the way the calculator\'s memory looks names up.' },
    ],
    math: [
      'A **proposition** is a statement that is true (T) or false (F). Letters p, q, r stand for propositions.',
      'With n letters there are $2^n$ rows. Count k = 0, 1, …, $2^n - 1$ and read k in binary: digit i says whether letter i is false (1) or true (0). Starting with true gives the usual textbook order: TT, TF, FT, FF.',
      'Doubling with each new letter is why truth tables get big fast: 10 letters need 1024 rows.',
    ],
    predict: { question: 'What are the four rows for p and q, in order?', answer: 'p T, q T; p T, q F; p F, q T; p F, q F.' },
    project: { title: 'logic.js: a second language', text: 'Logic gets its own file, **logic.js**. It is a small language of its own with its own tokens and grammar, so it lives apart from the calculator\'s parser, even though it is built the same way.' },
    code: [{ append: `function truthRows(names) {
  const rows = []
  for (let k = 0; k < 2 ** names.length; k = k + 1) {
    const row = {}
    names.forEach((name, i) => { row[name] = Math.floor(k / 2 ** (names.length - 1 - i)) % 2 === 0 })
    rows.push(row)
  }
  return rows
}` }],
    explain: [
      { code: 'function truthRows(names) {', meaning: 'Every assignment of true and false to the given letters.' },
      { code: '  const rows = []', meaning: 'The rows found so far.' },
      { code: '  for (let k = 0; k < 2 ** names.length; k = k + 1) {', meaning: 'Count from 0 to 2ⁿ − 1: one number per row.' },
      { code: '    const row = {}', meaning: 'This row: a value for each letter, looked up by name.' },
      { code: '    names.forEach((name, i) => { row[name] = Math.floor(k / 2 ** (names.length - 1 - i)) % 2 === 0 })', meaning: 'Letter i reads binary digit i of k, counting from the left: a 0 digit means true.' },
      { code: '    rows.push(row)', meaning: 'Keep it.' },
      { code: '  return rows', meaning: 'All 2ⁿ rows, all-true first, all-false last.' },
    ],
    tryIt: ['truthRows(["p", "q"])', 'truthRows(["p", "q", "r"]).length', 'truthRows([])'],
    checks: [
      { call: 'truthRows(["p", "q"])', expect: [{ p: true, q: true }, { p: true, q: false }, { p: false, q: true }, { p: false, q: false }], message: 'Four rows in the order TT, TF, FT, FF.' },
      { call: 'truthRows(["a", "b", "c", "d"]).length', expect: 16, message: 'Four letters make 2⁴ = 16 rows.' },
      { call: 'truthRows(["p", "q", "r"])[5]', expect: { p: false, q: true, r: false }, message: 'Row 5 is binary 101: F T F.' },
    ],
    quiz: [
      { q: 'How many rows has the truth table for p, q, r, s, t?', options: ['32', '10', '25', '16'], answer: 0, why: '2⁵ = 32.' },
      { q: 'Why does a truth table settle a question completely?', options: ['It tries every possible combination of truth values', 'It tries the likely ones', 'It uses calculus', 'It only works for two letters'], answer: 0, why: 'There are finitely many rows, and it checks them all.' },
    ],
  },
  {
    id: 'gr-lg-tokens', module: M, title: 'Tokens for logic', minutes: 12,
    objective: 'Split a formula such as "p and not q -> r" into its words with one regular expression.',
    why: { title: 'A shortcut you have earned', story: 'In Module 1 you wrote a tokenizer by hand, one character at a time. That taught how reading works. A regular expression does the same job in one line: it describes what a token looks like, and match finds every piece of text that fits.' },
    math: [
      'The connectives: **not** (¬), **and** (∧), **or** (∨), **->** (→, "implies") and **<->** (↔, "if and only if"). Letters are propositions.',
      'The pattern /<->|->|[()]|[A-Za-z]+|\\S/g means: try "<->", then "->", then a bracket, then a run of letters, and otherwise any single non-space character. The longer arrow is tried first, so "<->" is never read as "<" then "->".',
      'Anything the last alternative catches (a lone "&", say) is a symbol the language does not know: report it instead of guessing.',
    ],
    predict: { question: 'What tokens does "(p->q) and not p" give?', answer: '"(", "p", "->", "q", ")", "and", "not", "p": eight tokens, the spaces dropped.' },
    code: [{ append: `function logicTokens(text) {
  const tokens = text.match(/<->|->|[()]|[A-Za-z]+|\\S/g) || []
  const bad = tokens.find(tok => !/^(<->|->|[()]|[A-Za-z]+)$/.test(tok))
  if (bad) throw new Error('I don\\'t know the symbol "' + bad + '": use not, and, or, -> and <->')
  return tokens
}` }],
    explain: [
      { code: 'function logicTokens(text) {', meaning: 'The words of a logic formula, in order.' },
      { code: '  const tokens = text.match(/<->|->|[()]|[A-Za-z]+|\\S/g) || []', meaning: 'Every piece that fits one of the alternatives; match gives null for empty text, so fall back to an empty list.' },
      { code: '  const bad = tokens.find(tok => !/^(<->|->|[()]|[A-Za-z]+)$/.test(tok))', meaning: 'The first piece that is not an arrow, a bracket or a word.' },
      { code: '  if (bad) throw new Error(\'I don\\\'t know the symbol "\' + bad + \'": use not, and, or, -> and <->\')', meaning: 'Say which symbol, and what to use instead.' },
      { code: '  return tokens', meaning: 'The tokens, as plain strings.' },
    ],
    tryIt: ['logicTokens("(p->q) and not p")', 'logicTokens("p <-> q")', 'logicTokens("p & q")'],
    checks: [
      { call: 'logicTokens("(p->q) and not p")', expect: ['(', 'p', '->', 'q', ')', 'and', 'not', 'p'], message: 'Brackets, arrows and words, with spaces dropped.' },
      { call: 'logicTokens("a<->b")', expect: ['a', '<->', 'b'], message: 'Try "<->" before "->" so the double arrow stays whole.' },
      { call: 'logicTokens("p & q")', throws: true, message: 'An unknown symbol such as & should throw.' },
    ],
    quiz: [
      { q: 'Why must "<->" come before "->" in the pattern?', options: ['Otherwise "<->" could be read as "<" and "->"', 'Alphabetical order', 'It is longer to type', 'It does not matter'], answer: 0, why: 'The alternatives are tried left to right at each position.' },
      { q: 'What does [A-Za-z]+ match in "notp"?', options: ['"notp" as one word', '"not" then "p"', 'Nothing', '"n"'], answer: 0, why: 'A run of letters is one token, so write "not p" with a space.' },
    ],
  },
  {
    id: 'gr-lg-atoms', module: M, title: 'Parsing letters, not and brackets', minutes: 16,
    objective: 'Read the tightest-binding pieces of a formula: a letter, "not" followed by something, or a bracketed formula.',
    why: { title: 'The same idea, a new grammar', story: 'The calculator\'s parser had a function for each precedence level, the tightest at the bottom. Logic works the same way. At the bottom are letters and brackets; "not" binds tightest of the connectives, so "not p and q" means (not p) and q.' },
    math: [
      'A reader is { tokens, pos }: the list and how far we have read.',
      'The bottom level: "not" followed by another bottom-level piece (so "not not p" works), a bracket holding a whole formula, or a letter. The keywords and, or and not are not letters.',
      'The tree for "not p" is { op: "not", arg: { op: "var", name: "p" } }.',
    ],
    predict: { question: 'What tree does "not not q" give?', answer: '{ op: "not", arg: { op: "not", arg: { op: "var", name: "q" } } }.' },
    code: [{ append: `function parseNot(r) {
  if (r.tokens[r.pos] === 'not') {
    r.pos = r.pos + 1
    return { op: 'not', arg: parseNot(r) }
  }
  if (r.tokens[r.pos] === '(') {
    r.pos = r.pos + 1
    const inside = parseIff(r)
    if (r.tokens[r.pos] !== ')') throw new Error('Expected ) to close the bracket')
    r.pos = r.pos + 1
    return inside
  }
  const name = r.tokens[r.pos]
  if (!name || !/^[A-Za-z]+$/.test(name) || ['and', 'or'].includes(name)) throw new Error('Expected a letter, not or (')
  r.pos = r.pos + 1
  return { op: 'var', name: name }
}` }],
    explain: [
      { code: 'function parseNot(r) {', meaning: 'The tightest level: a letter, a negation or a bracket.' },
      { code: '  if (r.tokens[r.pos] === \'not\') {', meaning: 'A negation…' },
      { code: '    r.pos = r.pos + 1', meaning: 'Step past the word not.' },
      { code: '    return { op: \'not\', arg: parseNot(r) }', meaning: '…of whatever bottom-level piece follows, which may itself be another not.' },
      { code: '  if (r.tokens[r.pos] === \'(\') {', meaning: 'A bracket starts a whole formula.' },
      { code: '    const inside = parseIff(r)', meaning: 'Read it from the loosest level, written in two steps\' time; brackets reset the precedence.' },
      { code: '    if (r.tokens[r.pos] !== \')\') throw new Error(\'Expected ) to close the bracket\')', meaning: 'Every open bracket needs its partner.' },
      { code: '    return inside', meaning: 'The bracket adds no node of its own: it only changes the grouping.' },
      { code: '  const name = r.tokens[r.pos]', meaning: 'Otherwise the next token should be a letter.' },
      { code: '  if (!name || !/^[A-Za-z]+$/.test(name) || [\'and\', \'or\'].includes(name)) throw new Error(\'Expected a letter, not or (\')', meaning: 'Nothing left, a symbol, or a keyword in the wrong place: say what was expected.' },
      { code: '  return { op: \'var\', name: name }', meaning: 'A leaf of the tree: one proposition.' },
    ],
    tryIt: ['parseNot({ tokens: ["not", "not", "q"], pos: 0 })', 'parseNot({ tokens: ["p"], pos: 0 })', 'parseNot({ tokens: ["and"], pos: 0 })'],
    checks: [
      { call: 'parseNot({ tokens: ["not", "p"], pos: 0 })', expect: { op: 'not', arg: { op: 'var', name: 'p' } }, message: 'not followed by a letter.' },
      { call: '(r => [parseNot(r), r.pos])({ tokens: ["q", "and", "p"], pos: 0 })', expect: [{ op: 'var', name: 'q' }, 1], message: 'A letter is one token: stop after it.' },
      { call: 'parseNot({ tokens: ["or"], pos: 0 })', throws: true, message: 'A keyword where a letter belongs is an error.' },
    ],
    quiz: [
      { q: 'How is "not p and q" grouped?', options: ['(not p) and q', 'not (p and q)', 'It is an error', 'p and (not q)'], answer: 0, why: 'not binds tightest: it takes only the next piece.' },
      { q: 'Why can parseNot call parseIff before parseIff is written?', options: ['JavaScript functions are hoisted; it only has to exist by the time a bracket is read', 'It cannot', 'parseIff is built in', 'Brackets are never read'], answer: 0, why: 'A function declaration is available everywhere in its file.' },
    ],
  },
  {
    id: 'gr-lg-levels', module: M, title: 'Parsing and, or, -> and <->', minutes: 18,
    objective: 'Add the looser levels with one helper, and make -> group from the right.',
    why: { title: 'Precedence, once more', story: 'In logic, and binds tighter than or, which binds tighter than ->, which binds tighter than <->. So p or q and r means p or (q and r), just as 1 + 2·3 means 1 + (2·3). One helper handles every left-grouping level; implication is the odd one out, because p -> q -> r means p -> (q -> r).' },
    math: [
      'Precedence, tightest first: not, and, or, ->, <->.',
      'and, or and <-> group from the left: p and q and r is (p and q) and r. For and and or it makes no difference to the answer.',
      '-> groups from the right, like powers: p -> q -> r is p -> (q -> r). Grouping it the other way gives a different formula.',
    ],
    predict: { question: 'How is "p or q and r -> s" grouped?', answer: '(p or (q and r)) -> s.' },
    code: [{ append: `function parseLevel(r, op, next) {
  let left = next(r)
  while (r.tokens[r.pos] === op) {
    r.pos = r.pos + 1
    left = { op: op, left: left, right: next(r) }
  }
  return left
}
function parseAnd(r) { return parseLevel(r, 'and', parseNot) }
function parseOr(r) { return parseLevel(r, 'or', parseAnd) }
function parseImplies(r) {
  const left = parseOr(r)
  if (r.tokens[r.pos] !== '->') return left
  r.pos = r.pos + 1
  return { op: '->', left: left, right: parseImplies(r) }
}
function parseIff(r) { return parseLevel(r, '<->', parseImplies) }` }],
    explain: [
      { code: 'function parseLevel(r, op, next) {', meaning: 'One left-grouping level: pieces from the next tighter level, joined by op.' },
      { code: '  let left = next(r)', meaning: 'The first piece.' },
      { code: '  while (r.tokens[r.pos] === op) {', meaning: 'As long as the operator follows…' },
      { code: '    r.pos = r.pos + 1', meaning: 'Step past the operator (and, in parseImplies, past the arrow).' },
      { code: '    left = { op: op, left: left, right: next(r) }', meaning: '…join what we have with the next piece. Building on the left is what makes it group from the left.' },
      { code: '  return left', meaning: 'The tree for this level.' },
      { code: 'function parseAnd(r) { return parseLevel(r, \'and\', parseNot) }', meaning: 'and joins bottom-level pieces.' },
      { code: 'function parseOr(r) { return parseLevel(r, \'or\', parseAnd) }', meaning: 'or joins and-groups, so and binds tighter.' },
      { code: 'function parseImplies(r) {', meaning: 'Implication, which groups from the right.' },
      { code: '  const left = parseOr(r)', meaning: 'The part before the arrow.' },
      { code: '  if (r.tokens[r.pos] !== \'->\') return left', meaning: 'No arrow: just the or-level formula.' },
      { code: '  return { op: \'->\', left: left, right: parseImplies(r) }', meaning: 'The right side is a whole implication level again: p -> q -> r becomes p -> (q -> r).' },
      { code: 'function parseIff(r) { return parseLevel(r, \'<->\', parseImplies) }', meaning: 'The loosest level: if and only if.' },
    ],
    tryIt: ['parseIff({ tokens: logicTokens("p or q and r"), pos: 0 })', 'parseIff({ tokens: logicTokens("p -> q -> r"), pos: 0 })', 'parseIff({ tokens: logicTokens("not (p and q)"), pos: 0 })'],
    checks: [
      { call: 'parseIff({ tokens: logicTokens("p or q and r"), pos: 0 })', expect: { op: 'or', left: { op: 'var', name: 'p' }, right: { op: 'and', left: { op: 'var', name: 'q' }, right: { op: 'var', name: 'r' } } }, message: 'and binds tighter than or.' },
      { call: 'parseIff({ tokens: logicTokens("p -> q -> r"), pos: 0 }).right.op', expect: '->', message: '-> groups from the right: the right side is q -> r.' },
      { call: 'parseIff({ tokens: logicTokens("not (p and q)"), pos: 0 }).arg.op', expect: 'and', message: 'A bracket after not is read as a whole formula.' },
    ],
    quiz: [
      { q: 'How is "p and q or r" grouped?', options: ['(p and q) or r', 'p and (q or r)', 'It is ambiguous', 'An error'], answer: 0, why: 'and binds tighter than or.' },
      { q: 'Why does parseImplies call itself for the right side?', options: ['So that a chain of arrows groups from the right', 'To save lines', 'Because -> is commutative', 'To skip brackets'], answer: 0, why: 'Recursing on the right puts the later arrows deeper in the tree.' },
    ],
  },
  {
    id: 'gr-lg-eval', module: M, title: 'Evaluating a formula', minutes: 14,
    objective: 'Parse a whole formula, and work out its truth value in one row by walking the tree.',
    why: { title: 'The tree does the work', story: 'Once the formula is a tree, its value in a row is found the way the calculator evaluated arithmetic: work out the children, then combine them. The only new thing is implication: "if p then q" is false in exactly one case, when p is true and q is false.' },
    math: [
      '¬p is true when p is false. p ∧ q needs both; p ∨ q needs at least one.',
      'p → q is false only when p is T and q is F. "If it rains, the ground is wet" is not broken on a dry day, whatever the ground does: so F → anything is T.',
      'p ↔ q is true when p and q agree.',
    ],
    notation: [{ tex: t`p \to q \equiv \lnot p \lor q`, say: 'p implies q is the same as "not p, or q".' }],
    predict: { question: 'What is (p -> q) when p is false and q is false?', answer: 'True: a false premise makes the implication true.' },
    code: [{ append: `function parseLogic(text) {
  const r = { tokens: logicTokens(text), pos: 0 }
  const tree = parseIff(r)
  if (r.pos < r.tokens.length) throw new Error('Unexpected "' + r.tokens[r.pos] + '"')
  return tree
}
function evalLogic(tree, row) {
  if (tree.op === 'var') return row[tree.name]
  if (tree.op === 'not') return !evalLogic(tree.arg, row)
  const a = evalLogic(tree.left, row)
  const b = evalLogic(tree.right, row)
  if (tree.op === 'and') return a && b
  if (tree.op === 'or') return a || b
  if (tree.op === '->') return !a || b
  return a === b
}` }],
    explain: [
      { code: 'function parseLogic(text) {', meaning: 'Text to tree, the front door of the logic language.' },
      { code: '  const r = { tokens: logicTokens(text), pos: 0 }', meaning: 'A reader at the first token.' },
      { code: '  const tree = parseIff(r)', meaning: 'Read a whole formula from the loosest level.' },
      { code: '  if (r.pos < r.tokens.length) throw new Error(\'Unexpected "\' + r.tokens[r.pos] + \'"\')', meaning: 'Tokens left over, such as "p q", mean the formula did not make sense.' },
      { code: '  return tree', meaning: 'The parse tree.' },
      { code: 'function evalLogic(tree, row) {', meaning: 'The truth value of a tree in one row of the table.' },
      { code: '  if (tree.op === \'var\') return row[tree.name]', meaning: 'A letter: look it up in the row.' },
      { code: '  if (tree.op === \'not\') return !evalLogic(tree.arg, row)', meaning: 'Negation flips its argument.' },
      { code: '  const a = evalLogic(tree.left, row)', meaning: 'Otherwise there are two sides: the left value…' },
      { code: '  const b = evalLogic(tree.right, row)', meaning: '…and the right value.' },
      { code: '  if (tree.op === \'and\') return a && b', meaning: 'Both true.' },
      { code: '  if (tree.op === \'or\') return a || b', meaning: 'At least one true.' },
      { code: '  if (tree.op === \'->\') return !a || b', meaning: 'Implication: false only for T → F.' },
      { code: '  return a === b', meaning: 'The last case, <->: true when the sides agree.' },
    ],
    tryIt: ['evalLogic(parseLogic("p -> q"), { p: false, q: false })', 'evalLogic(parseLogic("p <-> not q"), { p: true, q: false })', 'parseLogic("p q")'],
    checks: [
      { call: '[true, false].flatMap(p => [true, false].map(q => evalLogic(parseLogic("p -> q"), { p, q })))', expect: [true, false, true, true], message: 'p -> q is false only in the row p T, q F.' },
      { call: 'evalLogic(parseLogic("(p or q) and not (p and q)"), { p: true, q: true })', expect: false, message: 'Exclusive or: false when both are true.' },
      { call: 'parseLogic("p q")', throws: true, message: 'Leftover tokens are an error.' },
    ],
    quiz: [
      { q: 'When is p → q false?', options: ['p true and q false', 'p false and q true', 'Both false', 'Both true'], answer: 0, why: 'A promise is broken only when the condition holds and the result does not.' },
      { q: 'What is the value of p ↔ q for p F, q F?', options: ['True', 'False', 'Undefined', 'It depends on r'], answer: 0, why: 'They agree.' },
    ],
  },
  {
    id: 'gr-lg-table', module: M, title: 'The whole truth table', minutes: 14,
    objective: 'Find the letters a formula uses, then evaluate it in every row.',
    why: { title: 'All the rows at once', story: 'With the rows and the evaluator built, a truth table is just the two together. The letters come from the tree itself: walk it and collect every variable once.' },
    math: [
      'A formula\'s letters, sorted, label the columns. Each row is an assignment; the last column is the formula\'s value there.',
      '(p → q) ∧ p is true only in the row p T, q T. That is the heart of the rule "from p → q and p, conclude q" (modus ponens).',
    ],
    picture: GRID,
    predict: { question: 'In how many of the four rows is p or q true?', answer: 'Three: every row except p F, q F.' },
    code: [{ append: `function logicNames(tree) {
  if (tree.op === 'var') return [tree.name]
  if (tree.op === 'not') return logicNames(tree.arg)
  return [...new Set([...logicNames(tree.left), ...logicNames(tree.right)])].sort()
}
function truthTable(text) {
  const tree = parseLogic(text)
  const names = logicNames(tree)
  return { names: names, rows: truthRows(names).map(row => ({ row: row, value: evalLogic(tree, row) })) }
}` }],
    explain: [
      { code: 'function logicNames(tree) {', meaning: 'Every letter the formula uses, once each, in alphabetical order.' },
      { code: '  if (tree.op === \'var\') return [tree.name]', meaning: 'A leaf uses one letter.' },
      { code: '  if (tree.op === \'not\') return logicNames(tree.arg)', meaning: 'A negation uses its argument\'s letters.' },
      { code: '  return [...new Set([...logicNames(tree.left), ...logicNames(tree.right)])].sort()', meaning: 'Both sides\' letters, with a Set dropping repeats, sorted.' },
      { code: 'function truthTable(text) {', meaning: 'The full table for a formula typed as text.' },
      { code: '  const tree = parseLogic(text)', meaning: 'Parse it once.' },
      { code: '  const names = logicNames(tree)', meaning: 'Its columns.' },
      { code: '  return { names: names, rows: truthRows(names).map(row => ({ row: row, value: evalLogic(tree, row) })) }', meaning: 'Every row, paired with the formula\'s value in it.' },
    ],
    tryIt: ['truthTable("p or q").rows.map(r => r.value)', 'truthTable("q -> (p and r)").names', 'truthTable("(p -> q) and p")'],
    checks: [
      { call: 'logicNames(parseLogic("q -> (p and q)"))', expect: ['p', 'q'], message: 'Each letter once, sorted.' },
      { call: 'truthTable("p or q").rows.map(r => r.value)', expect: [true, true, true, false], message: 'or is false only when both are false.' },
      { call: 'truthTable("(p -> q) and p").rows.filter(r => r.value).length', expect: 1, message: 'Only the row p T, q T makes it true.' },
    ],
    quiz: [
      { q: 'How many columns of letters does the table for (a -> b) or (b -> c) have?', options: ['3', '4', '2', '6'], answer: 0, why: 'a, b and c; b appears twice but is one letter.' },
      { q: 'Why build a Set before sorting?', options: ['To drop repeated letters', 'To sort faster', 'Sets are alphabetical', 'To make a copy'], answer: 0, why: 'A Set keeps each value once.' },
    ],
  },
  {
    id: 'gr-lg-kind', module: M, title: 'Tautologies and equivalent formulas', minutes: 16,
    objective: 'Decide whether a formula is always true, never true or sometimes true, and whether two formulas mean the same.',
    why: { title: 'Laws you can check', story: 'Some formulas are true in every row: they are laws of logic, true whatever the letters mean. De Morgan\'s laws say "not (p and q)" means the same as "not p or not q". Instead of taking them on trust, your code can check every row.' },
    math: [
      'A **tautology** is true in every row (p ∨ ¬p). A **contradiction** is false in every row (p ∧ ¬p). Anything else is a **contingency**.',
      'Two formulas are **logically equivalent** (≡) when they have the same value in every row of a table with all their letters. Equivalently, A ↔ B is a tautology.',
      'De Morgan: ¬(p ∧ q) ≡ ¬p ∨ ¬q and ¬(p ∨ q) ≡ ¬p ∧ ¬q. The contrapositive: p → q ≡ ¬q → ¬p. But the converse q → p is **not** equivalent.',
    ],
    notation: [{ tex: t`\lnot(p \land q) \equiv \lnot p \lor \lnot q`, say: 'De Morgan\'s law: not both means at least one is not.' }],
    predict: { question: 'Is p -> q equivalent to q -> p?', answer: 'No. In the row p F, q T, p -> q is true but q -> p is false.' },
    code: [{ append: `function logicKind(text) {
  const values = truthTable(text).rows.map(r => r.value)
  if (values.every(v => v)) return 'tautology'
  if (values.every(v => !v)) return 'contradiction'
  return 'contingency'
}
function equivalent(a, b) {
  const p = parseLogic(a)
  const q = parseLogic(b)
  const names = [...new Set([...logicNames(p), ...logicNames(q)])].sort()
  return truthRows(names).every(row => evalLogic(p, row) === evalLogic(q, row))
}` }],
    explain: [
      { code: 'function logicKind(text) {', meaning: 'Tautology, contradiction or contingency.' },
      { code: '  const values = truthTable(text).rows.map(r => r.value)', meaning: 'The formula\'s value in every row.' },
      { code: '  if (values.every(v => v)) return \'tautology\'', meaning: 'True everywhere.' },
      { code: '  if (values.every(v => !v)) return \'contradiction\'', meaning: 'False everywhere.' },
      { code: '  return \'contingency\'', meaning: 'Some of each.' },
      { code: 'function equivalent(a, b) {', meaning: 'Do two formulas agree in every row?' },
      { code: '  const p = parseLogic(a)', meaning: 'Parse the first…' },
      { code: '  const q = parseLogic(b)', meaning: '…and the second.' },
      { code: '  const names = [...new Set([...logicNames(p), ...logicNames(q)])].sort()', meaning: 'The letters of both, so the rows cover everything either one mentions.' },
      { code: '  return truthRows(names).every(row => evalLogic(p, row) === evalLogic(q, row))', meaning: 'Equivalent when the values match in every row.' },
    ],
    tryIt: ['logicKind("p or not p")', 'equivalent("not (p and q)", "not p or not q")', 'equivalent("p -> q", "q -> p")', 'equivalent("p -> q", "not q -> not p")'],
    checks: [
      { call: '["p or not p", "p and not p", "p -> q"].map(logicKind)', expect: ['tautology', 'contradiction', 'contingency'], message: 'Always true, never true, sometimes true.' },
      { call: '[equivalent("not (p or q)", "not p and not q"), equivalent("p -> q", "not q -> not p")]', expect: [true, true], message: 'De Morgan and the contrapositive hold in every row.' },
      { call: 'equivalent("p -> q", "q -> p")', expect: false, message: 'The converse is not equivalent.' },
      { call: 'equivalent("p", "p and (q or not q)")', expect: true, message: 'Use the letters of both formulas.' },
    ],
    quiz: [
      { q: 'Which is equivalent to "not (p or q)"?', options: ['not p and not q', 'not p or not q', 'p and q', 'not p or q'], answer: 0, why: 'De Morgan: neither one is true.' },
      { q: '"If it is a square, it is a rectangle." Which statement means the same?', options: ['If it is not a rectangle, it is not a square', 'If it is a rectangle, it is a square', 'If it is not a square, it is not a rectangle', 'It is a square and a rectangle'], answer: 0, why: 'The contrapositive is equivalent; the converse and inverse are not.' },
    ],
  },
  {
    id: 'gr-lg-argument', module: M, title: 'Valid arguments and counterexamples', minutes: 16,
    objective: 'Test an argument: either it is valid, or find the row that breaks it.',
    why: { title: 'What "therefore" means', story: 'An argument is valid when the conclusion is true in every row where all the premises are true. If one row has true premises and a false conclusion, that row is a counterexample, and it shows exactly how the argument fails. This is how a proof checker thinks.' },
    math: [
      'Premises P₁, …, Pₙ and conclusion C. The argument is valid exactly when (P₁ ∧ … ∧ Pₙ) → C is a tautology.',
      '**Modus ponens** (p → q, p ⊢ q) and **modus tollens** (p → q, ¬q ⊢ ¬p) are valid. **Affirming the consequent** (p → q, q ⊢ p) is not: the row p F, q T is a counterexample.',
      'A valid argument with a false premise can still reach a false conclusion. Validity is about form, not about the facts.',
    ],
    predict: { question: '"If it rained, the grass is wet. The grass is wet. So it rained." Valid?', answer: 'No: a sprinkler (rain F, wet T) makes both premises true and the conclusion false.' },
    code: [{ append: `function counterexample(premises, conclusion) {
  const trees = premises.map(parseLogic)
  const goal = parseLogic(conclusion)
  const names = [...new Set([...trees, goal].flatMap(logicNames))].sort()
  return truthRows(names).find(row => trees.every(p => evalLogic(p, row)) && !evalLogic(goal, row)) || null
}` }],
    explain: [
      { code: 'function counterexample(premises, conclusion) {', meaning: 'A row with all premises true and the conclusion false, or null if there is none (the argument is valid).' },
      { code: '  const trees = premises.map(parseLogic)', meaning: 'Parse every premise.' },
      { code: '  const goal = parseLogic(conclusion)', meaning: 'Parse the conclusion.' },
      { code: '  const names = [...new Set([...trees, goal].flatMap(logicNames))].sort()', meaning: 'Every letter used anywhere in the argument.' },
      { code: '  return truthRows(names).find(row => trees.every(p => evalLogic(p, row)) && !evalLogic(goal, row)) || null', meaning: 'The first row that breaks it; find gives undefined when there is none, which we report as null.' },
    ],
    tryIt: ['counterexample(["p -> q", "p"], "q")', 'counterexample(["p -> q", "q"], "p")', 'counterexample(["p -> q", "q -> r"], "p -> r")'],
    checks: [
      { call: '[counterexample(["p -> q", "p"], "q"), counterexample(["p -> q", "not q"], "not p")]', expect: [null, null], message: 'Modus ponens and modus tollens are valid: no counterexample.' },
      { call: 'counterexample(["p -> q", "q"], "p")', expect: { p: false, q: true }, message: 'Affirming the consequent fails in the row p F, q T.' },
      { call: 'counterexample(["p or q", "not p"], "q")', expect: null, message: 'The disjunctive syllogism is valid.' },
    ],
    quiz: [
      { q: 'An argument is valid when…', options: ['every row with all premises true has the conclusion true', 'the conclusion is true', 'the premises are true', 'some row makes everything true'], answer: 0, why: 'Validity is about every row.' },
      { q: 'Is "p -> q, q -> r, therefore p -> r" valid?', options: ['Yes: this is the hypothetical syllogism', 'No', 'Only if p is true', 'Only with three premises'], answer: 0, why: 'counterexample returns null.' },
    ],
  },
  {
    id: 'gr-lg-command', module: M, title: 'logic: the kind of a formula on the Calculator page', minutes: 10,
    objective: 'Add a logic command that says whether a formula is a tautology, a contradiction or a contingency.',
    why: { title: 'A second language on the entry line', story: 'The Calculator page already reads arithmetic. With one more entry in COMMANDS it also reads logic: logic(p -> q) hands the text inside the brackets to the logic language you have just built. Two languages, two parsers, one entry line.' },
    math: [
      'logic((p -> q) and (q -> r) -> (p -> r)) is a tautology: the hypothetical syllogism as a single formula.',
      'The Logic page (1.7) shows the whole table, and compares two formulas with equivalent.',
    ],
    predict: { question: 'What does logic(p and not p) give?', answer: '"contradiction".' },
    code: [{ replace: 'COMMANDS', code: commands(...COMMANDS_37(), LOGIC) }],
    explain: [{ code: LOGIC.trim(), meaning: 'The text inside the brackets is a logic formula, not arithmetic: pass it straight to logicKind, without calculate.' }],
    tryIt: ['run("logic(p or not p)", {})', 'run("logic((p -> q) and (q -> r) -> (p -> r))", {})', 'run("logic(p -> q)", {})'],
    checks: [
      { call: 'run("logic(p or not p)", {})', expect: 'tautology', message: 'Add the logic command to COMMANDS.' },
      { call: 'run("logic((p -> q) and (q -> r) -> (p -> r))", {})', expect: 'tautology', message: 'The hypothetical syllogism is a law of logic.' },
      { call: 'run("logic(p and not p)", {})', expect: 'contradiction', message: 'Never true.' },
    ],
    quiz: [
      { q: 'Why does the logic command not call calculate on its input?', options: ['The input is a logic formula, which the arithmetic parser cannot read', 'calculate is too slow', 'It would give the same answer', 'Commands never call calculate'], answer: 0, why: 'Each language has its own parser.' },
      { q: 'What is ((p -> q) and p) -> q?', options: ['A tautology: modus ponens as one formula', 'A contradiction', 'A contingency', 'Not a formula'], answer: 0, why: 'A valid argument turned into an implication is always true.' },
    ],
    explainBack: { prompt: 'Explain how logic((p -> q) and p -> q) is answered, from the text to "tautology", naming each function and what it hands to the next.', model: 'run finds logic in COMMANDS and passes the text "(p -> q) and p -> q" to logicKind. truthTable calls parseLogic: logicTokens splits the text with a regular expression into "(", "p", "->", "q", ")", "and", "p", "->", "q", and parseIff starts the descent. parseImplies asks parseOr, which asks parseAnd, which asks parseNot: it sees a bracket and reads a whole formula inside, giving the tree p -> q. parseAnd sees "and" and joins that with p. Back in parseImplies an arrow follows, so the tree is ((p -> q) and p) -> q, grouped from the right. logicNames walks the tree and finds p and q, truthRows lists the four rows by counting 0 to 3 in binary, and evalLogic walks the tree in each row: and needs both sides, -> is false only for true then false. The value is true in all four rows, so logicKind returns "tautology". That is modus ponens: from p -> q and p, q follows.' },
  },
]
