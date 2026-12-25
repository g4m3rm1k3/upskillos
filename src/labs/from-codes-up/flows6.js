// Flow charts for stage 4 (Tally, the language), in the form described in flows.js. The traces use a small
// copy of the lesson code, so the frames match what the learner's functions do.

const kindOf = ch => ('0123456789'.includes(ch) ? 'digit' : /[a-z]/i.test(ch) ? 'letter' : ' \n\t'.includes(ch) ? 'space' : '+-()={}<'.includes(ch) ? 'symbol' : 'bad')
function scanAll(source) {
  const out = []
  let i = 0
  while (i < source.length) {
    const k = kindOf(source[i])
    if (k === 'space') { i += 1; continue }
    if (k === 'digit' || k === 'letter') {
      let j = i + 1
      while (j < source.length && (kindOf(source[j]) === 'digit' || (kindOf(source[j]) === 'letter' && k === 'letter'))) j += 1
      out.push({ type: k === 'digit' ? 'number' : 'name', text: source.slice(i, j), at: i }); i = j
    } else { out.push({ type: k, text: source[i], at: i }); i += 1 }
  }
  return out
}
function parse(source) {
  const p = { t: scanAll(source), i: 0 }
  const peek = () => p.t[p.i] ?? { type: 'end', text: 'the end' }
  const take = () => p.t[p.i++] ?? { type: 'end', text: 'the end' }
  const term = () => { const t = take(); if (t.type === 'number') return { num: Number(t.text) }; if (t.type === 'name') return { name: t.text }; const e = expr(); take(); return e }
  const expr = () => { let l = term(); while (peek().text === '+' || peek().text === '-') { const op = take().text; l = { op, left: l, right: term() } } return l }
  const cond = () => { const l = expr(); if (peek().text !== '<') return l; take(); return { op: '<', left: l, right: expr() } }
  const block = () => { take(); const b = []; while (peek().text !== '}' && peek().type !== 'end') b.push(stmt()); take(); return b }
  const stmt = () => { const t = take(); if (t.text === 'while' || t.text === 'if') { const c = cond(); return { kind: t.text, cond: c, body: block() } } take(); return { kind: 'assign', name: t.text, value: expr() } }
  return { expr, program: () => { const out = []; while (peek().type !== 'end') out.push(stmt()); return out } }
}
const wrap = x => ((x % 4096) + 4096) % 4096
const show = n => ('num' in n ? String(n.num) : 'name' in n ? n.name : `(${show(n.left)} ${n.op} ${show(n.right)})`)
const ev = (n, v) => ('num' in n ? wrap(n.num) : 'name' in n ? v[n.name] ?? 0 : wrap(n.op === '+' ? ev(n.left, v) + ev(n.right, v) : ev(n.left, v) - ev(n.right, v)))
const holds = (c, v) => (c.op === '<' ? wrap(ev(c.left, v) - ev(c.right, v)) >= 2048 : ev(c, v) !== 0)
const showStmt = s => (s.kind === 'assign' ? `${s.name} = ${show(s.value)}` : `${s.kind} ${s.cond.op === '<' ? `${show(s.cond.left)} < ${show(s.cond.right)}` : show(s.cond)} { … }`)
const varsText = v => Object.entries(v).map(([k, x]) => `${k}=${x}`).join(' ') || '(none)'

const scan = {
  title: 'scan(source)',
  width: 480, height: 340,
  blocks: {
    more: { kind: 'check', diamond: [200, 30, 95, 22], text: 'characters left?' },
    done: { kind: 'done', box: [350, 12, 120, 36], text: 'return tokens' },
    kind: { kind: 'check', diamond: [200, 110, 105, 28], text: 'kindOf(source[i])' },
    skip: { kind: 'data', box: [10, 175, 120, 36], text: 'space:\ni = i + 1' },
    run: { kind: 'data', box: [145, 175, 150, 52], text: 'digit or letter:\nend = readRun()\npush number / name' },
    one: { kind: 'data', box: [310, 175, 160, 52], text: 'symbol or bad:\npush the one\ncharacter' },
    next: { kind: 'data', box: [130, 270, 140, 36], text: 'move i on' },
  },
  edges: {
    my: { points: [[200, 52], [200, 82]], label: 'yes', at: [208, 74] },
    mn: { points: [[295, 30], [350, 30]], label: 'no', at: [302, 22] },
    ks: { points: [[120, 125], [70, 125], [70, 175]] },
    kr: { points: [[200, 138], [200, 175]] },
    ko: { points: [[280, 125], [390, 125], [390, 175]] },
    s1: { points: [[70, 211], [70, 288], [130, 288]] },
    r1: { points: [[220, 227], [220, 270]] },
    o1: { points: [[390, 227], [390, 288], [270, 288]] },
    back: { points: [[130, 300], [20, 300], [20, 30], [105, 30]], label: 'again', at: [24, 250] },
  },
  examples: [{ label: 'n2=n2-10', input: 'n2=n2-10' }, { label: 'x = 2x', input: 'x = 2x' }, { label: 'a * b', input: 'a * b' }],
  trace(source) {
    const frames = []
    let i = 0, via = null
    const toks = []
    while (i < source.length) {
      frames.push({ at: 'more', via, vars: { i, ch: JSON.stringify(source[i]) }, say: `Position ${i}: ${JSON.stringify(source[i])}.` })
      const k = kindOf(source[i])
      frames.push({ at: 'kind', via: 'my', vars: { kind: k }, say: `kindOf says ${k}.` })
      if (k === 'space') { frames.push({ at: 'skip', via: 'ks', vars: { i: i + 1 }, say: 'A space only separates: nothing to keep.' }); i += 1; frames.push({ at: 'next', via: 's1', vars: { i }, say: 'On to the next character.' }) }
      else if (k === 'digit' || k === 'letter') {
        let j = i + 1
        while (j < source.length && (kindOf(source[j]) === 'digit' || (kindOf(source[j]) === 'letter' && k === 'letter'))) j += 1
        toks.push(source.slice(i, j))
        frames.push({ at: 'run', via: 'kr', vars: { end: j, token: `${k === 'digit' ? 'number' : 'name'} "${source.slice(i, j)}" at ${i}` }, say: `A ${k === 'digit' ? 'number: digits' : 'name: a letter, then letters or digits'} run from ${i} to ${j}${j < source.length ? `, stopping at ${JSON.stringify(source[j])}` : ', the end'}.` })
        i = j
        frames.push({ at: 'next', via: 'r1', vars: { i, tokens: toks.join(' · ') }, say: `i jumps to ${i}.` })
      } else {
        toks.push(source[i])
        frames.push({ at: 'one', via: 'ko', vars: { token: `${k} "${source[i]}" at ${i}` }, say: k === 'bad' ? `Tally has no ${source[i]}: a bad token, kept so the parser can say where.` : 'A symbol is a token by itself.' })
        i += 1
        frames.push({ at: 'next', via: 'o1', vars: { i, tokens: toks.join(' · ') }, say: 'On one character.' })
      }
      via = 'back'
    }
    frames.push({ at: 'more', via, vars: { i }, say: 'No characters left.' })
    frames.push({ at: 'done', via: 'mn', vars: { tokens: toks.join(' · ') }, say: `${toks.length} tokens.` })
    return frames
  },
}

const parseExpr = {
  title: 'parseExpr(p)',
  width: 460, height: 300,
  blocks: {
    first: { kind: 'data', box: [110, 10, 240, 36], text: 'left = parseTerm(p)' },
    more: { kind: 'check', diamond: [230, 95, 105, 26], text: 'next token\n+ or − ?' },
    done: { kind: 'done', box: [350, 160, 100, 36], text: 'return left' },
    op: { kind: 'data', box: [60, 150, 230, 40], text: 'op = take(p)\nright = parseTerm(p)' },
    join: { kind: 'data', box: [60, 225, 230, 40], text: 'left = { op, left, right }\nthe tree so far goes left' },
  },
  edges: {
    a: { points: [[230, 46], [230, 69]] },
    y: { points: [[175, 121], [175, 150]], label: 'yes', at: [182, 140] },
    n: { points: [[300, 109], [400, 109], [400, 160]], label: 'no', at: [406, 135] },
    b: { points: [[175, 190], [175, 225]] },
    back: { points: [[60, 245], [25, 245], [25, 95], [125, 95]], label: 'again', at: [29, 170] },
  },
  examples: [{ label: 'a - b - c', input: 'a - b - c' }, { label: 'a - (b - c)', input: 'a - (b - c)' }, { label: '7', input: '7' }],
  trace(source) {
    const t = scanAll(source)
    const terms = []
    // re-walk the top level: split at top-level + and −
    let depth = 0, cur = ''
    const ops = []
    for (const tok of t) {
      if (tok.text === '(') depth += 1
      if (tok.text === ')') depth -= 1
      if (depth === 0 && (tok.text === '+' || tok.text === '-')) { terms.push(cur.trim()); ops.push(tok.text); cur = '' } else cur += ` ${tok.text}`
    }
    terms.push(cur.trim())
    let left = parse(terms[0]).expr()
    const frames = [{ at: 'first', via: null, vars: { left: show(left) }, say: terms[0].startsWith('(') ? `parseTerm meets "(" and calls parseExpr for the inside: ${show(left)}.` : `parseTerm reads ${terms[0]}.` }]
    let via = 'a'
    ops.forEach((op, k) => {
      frames.push({ at: 'more', via, vars: { next: op }, say: `The next token is ${op}.` })
      const right = parse(terms[k + 1]).expr()
      frames.push({ at: 'op', via: 'y', vars: { op, right: show(right) }, say: `Take ${op}; parseTerm gives ${show(right)}${terms[k + 1].startsWith('(') ? ', a whole bracket, parsed by a call to parseExpr inside parseTerm' : ''}.` })
      left = { op, left, right }
      frames.push({ at: 'join', via: 'b', vars: { left: show(left) }, say: `The tree so far becomes the left part: ${show(left)}.` })
      via = 'back'
    })
    frames.push({ at: 'more', via, vars: { next: 'the end' }, say: 'No + or − next: the expression ends here.' })
    frames.push({ at: 'done', via: 'n', vars: { tree: show(left) }, say: `The tree: ${show(left)}.` })
    return frames
  },
}

const evaluate = {
  title: 'evaluate(node, vars)',
  width: 460, height: 330,
  blocks: {
    num: { kind: 'check', diamond: [200, 30, 80, 22], text: 'a number?' },
    nval: { kind: 'done', box: [330, 12, 120, 36], text: 'its value' },
    name: { kind: 'check', diamond: [200, 95, 80, 22], text: 'a name?' },
    vval: { kind: 'done', box: [330, 77, 120, 36], text: 'vars[name] ?? 0' },
    left: { kind: 'data', box: [80, 145, 240, 36], text: 'l = evaluate(left)' },
    right: { kind: 'data', box: [80, 205, 240, 36], text: 'r = evaluate(right)' },
    comb: { kind: 'done', box: [80, 265, 240, 40], text: 'wrap(l + r) or wrap(l − r)' },
  },
  edges: {
    ny: { points: [[280, 30], [330, 30]], label: 'yes', at: [286, 22] },
    nn: { points: [[200, 52], [200, 73]], label: 'no', at: [208, 66] },
    my: { points: [[280, 95], [330, 95]], label: 'yes', at: [286, 87] },
    mn: { points: [[200, 117], [200, 145]], label: 'no', at: [208, 136] },
    a: { points: [[200, 181], [200, 205]] },
    b: { points: [[200, 241], [200, 265]] },
  },
  examples: [{ label: '(a + 1) - b', input: ['(a + 1) - b', { a: 5, b: 9 }] }, { label: 'a - b - c', input: ['a - b - c', { a: 10, b: 4, c: 1 }] }],
  trace([source, vars]) {
    const frames = []
    const walk = (n, depth) => {
      const pad = '› '.repeat(depth)
      frames.push({ at: 'num', via: null, vars: { call: `${pad}evaluate(${show(n)})` }, say: `${depth ? `A call ${depth} deep: ` : ''}evaluate ${show(n)}.` })
      if ('num' in n) { frames.push({ at: 'nval', via: 'ny', vars: { value: n.num }, say: `A number: ${n.num}.` }); return n.num }
      frames.push({ at: 'name', via: 'nn', vars: {}, say: 'Not a number.' })
      if ('name' in n) { const v = vars[n.name] ?? 0; frames.push({ at: 'vval', via: 'my', vars: { [n.name]: v }, say: `Look up ${n.name}: ${v}.` }); return v }
      frames.push({ at: 'left', via: 'mn', vars: { waiting: `${pad}${show(n)} waits for ${show(n.left)}` }, say: `An operation. First its left part, ${show(n.left)}: a call to evaluate, which this one waits for.` })
      const l = walk(n.left, depth + 1)
      frames.push({ at: 'right', via: 'a', vars: { l, waiting: `${pad}${show(n)} waits for ${show(n.right)}` }, say: `Back in ${show(n)}: left is ${l}. Now the right part, ${show(n.right)}.` })
      const r = walk(n.right, depth + 1)
      const v = wrap(n.op === '+' ? l + r : l - r)
      frames.push({ at: 'comb', via: 'b', vars: { l, r, value: v }, say: `Back in ${show(n)}: ${l} ${n.op} ${r} = ${n.op === '+' ? l + r : l - r}${v !== (n.op === '+' ? l + r : l - r) ? `, which wraps to ${v}` : ''}.` })
      return v
    }
    walk(parse(source).expr(), 0)
    return frames
  },
}

const execute = {
  title: 'execute(statements, vars)',
  width: 480, height: 330,
  blocks: {
    more: { kind: 'check', diamond: [200, 30, 100, 22], text: 'another statement?' },
    done: { kind: 'done', box: [350, 12, 120, 36], text: 'return vars' },
    kind: { kind: 'check', diamond: [200, 105, 70, 24], text: 's.kind?' },
    assign: { kind: 'data', box: [10, 165, 140, 40], text: 'vars[name] =\nevaluate(value)' },
    test: { kind: 'check', diamond: [330, 190, 110, 26], text: 'test(cond, vars)?' },
    body: { kind: 'data', box: [260, 260, 140, 40], text: 'execute(body)\nwhile: test again' },
  },
  edges: {
    my: { points: [[200, 52], [200, 81]], label: 'yes', at: [208, 74] },
    mn: { points: [[300, 30], [350, 30]], label: 'no', at: [306, 22] },
    ka: { points: [[130, 105], [80, 105], [80, 165]], label: 'assign', at: [86, 128] },
    kc: { points: [[270, 105], [330, 105], [330, 164]], label: 'while / if', at: [336, 135] },
    ty: { points: [[330, 216], [330, 260]], label: 'yes', at: [338, 240] },
    again: { points: [[400, 280], [460, 280], [460, 190], [440, 190]], label: 'while', at: [432, 300] },
    tn: { points: [[220, 190], [190, 190], [190, 70], [160, 70], [160, 30], [100, 30]], label: 'no', at: [196, 182] },
    an: { points: [[80, 205], [80, 240], [20, 240], [20, 30], [100, 30]] },
    bn: { points: [[260, 280], [20, 280], [20, 30], [100, 30]], label: 'if: next', at: [150, 274] },
  },
  examples: [{ label: 'count down', input: 'n = 3 out = 0 while n { out = out + n n = n - 1 }' }, { label: 'an if', input: 'a = 30 b = 75 out = a if out < b { out = b }' }],
  trace(source) {
    const prog = parse(source).program(), vars = {}, frames = []
    let via = null
    for (const s of prog) {
      frames.push({ at: 'more', via, vars: { s: showStmt(s), vars: varsText(vars) }, say: `Next statement: ${showStmt(s)}.` })
      frames.push({ at: 'kind', via: 'my', vars: { kind: s.kind }, say: `A ${s.kind}.` })
      if (s.kind === 'assign') { vars[s.name] = ev(s.value, vars); frames.push({ at: 'assign', via: 'ka', vars: { [s.name]: vars[s.name] }, say: `${show(s.value)} is ${vars[s.name]}; it goes in ${s.name}.` }); via = 'an'; continue }
      let first = true
      for (let round = 0; round < 12; round += 1) {
        const ok = holds(s.cond, vars)
        frames.push({ at: 'test', via: first ? 'kc' : 'again', vars: { vars: varsText(vars), holds: String(ok) }, say: `The condition ${ok ? 'holds' : 'fails'}.` })
        first = false
        if (!ok) { via = 'tn'; break }
        for (const b of s.body) if (b.kind === 'assign') vars[b.name] = ev(b.value, vars)
        frames.push({ at: 'body', via: 'ty', vars: { vars: varsText(vars) }, say: `The body runs: ${s.body.map(showStmt).join(', ')}.` })
        if (s.kind === 'if') { via = 'bn'; break }
      }
    }
    frames.push({ at: 'more', via, vars: { vars: varsText(vars) }, say: 'No statements left.' })
    frames.push({ at: 'done', via: 'mn', vars: { vars: varsText(vars) }, say: 'Done.' })
    return frames
  },
}

const compileExpr = {
  title: 'compileExpr(node, ctx, depth)',
  width: 480, height: 360,
  blocks: {
    num: { kind: 'check', diamond: [200, 30, 80, 22], text: 'a number?' },
    lnum: { kind: 'done', box: [330, 12, 140, 36], text: 'LOADI n' },
    name: { kind: 'check', diamond: [200, 95, 80, 22], text: 'a name?' },
    lname: { kind: 'done', box: [330, 77, 140, 36], text: 'LOAD name' },
    right: { kind: 'data', box: [70, 145, 260, 36], text: 'compileExpr(right, depth + 1)' },
    park: { kind: 'data', box: [70, 200, 260, 32], text: 'STORE _t(depth)' },
    left: { kind: 'data', box: [70, 250, 260, 36], text: 'compileExpr(left, depth + 1)' },
    op: { kind: 'done', box: [70, 305, 260, 36], text: 'ADD / SUB _t(depth)' },
  },
  edges: {
    ny: { points: [[280, 30], [330, 30]], label: 'yes', at: [286, 22] },
    nn: { points: [[200, 52], [200, 73]], label: 'no', at: [208, 66] },
    my: { points: [[280, 95], [330, 95]], label: 'yes', at: [286, 87] },
    mn: { points: [[200, 117], [200, 145]], label: 'no', at: [208, 136] },
    a: { points: [[200, 181], [200, 200]] },
    b: { points: [[200, 232], [200, 250]] },
    c: { points: [[200, 286], [200, 305]] },
  },
  examples: [{ label: 'a - (b + 1)', input: 'a - (b + 1)' }, { label: '2 + 3', input: '2 + 3' }],
  trace(source) {
    const frames = [], lines = []
    const walk = (n, depth) => {
      frames.push({ at: 'num', via: null, vars: { node: show(n), depth }, say: `compileExpr(${show(n)}, depth ${depth}).` })
      if ('num' in n) { lines.push(`LOADI ${n.num}`); frames.push({ at: 'lnum', via: 'ny', vars: { lines: lines.join(' · ') }, say: `A number: LOADI ${n.num} puts it in a.` }); return }
      frames.push({ at: 'name', via: 'nn', vars: {}, say: 'Not a number.' })
      if ('name' in n) { lines.push(`LOAD ${n.name}`); frames.push({ at: 'lname', via: 'my', vars: { lines: lines.join(' · ') }, say: `A variable: LOAD ${n.name}. The compiler notes it needs a DATA word.` }); return }
      frames.push({ at: 'right', via: 'mn', vars: { right: show(n.right) }, say: `An operation. Right part first: ${show(n.right)}, one level deeper.` })
      walk(n.right, depth + 1)
      lines.push(`STORE _t${depth}`)
      frames.push({ at: 'park', via: 'a', vars: { lines: lines.join(' · ') }, say: `a holds ${show(n.right)}: park it in _t${depth}.` })
      frames.push({ at: 'left', via: 'b', vars: { left: show(n.left) }, say: `Now the left part, ${show(n.left)}, into a.` })
      walk(n.left, depth + 1)
      lines.push(`${n.op === '+' ? 'ADD' : 'SUB'} _t${depth}`)
      frames.push({ at: 'op', via: 'c', vars: { lines: lines.join(' · ') }, say: `a holds ${show(n.left)}; ${n.op === '+' ? 'ADD' : 'SUB'} _t${depth} gives ${show(n)}.` })
    }
    walk(parse(source).expr(), 0)
    return frames
  },
}

const compileWhile = {
  title: 'COMPILE.while(s, ctx)',
  width: 460, height: 360,
  blocks: {
    top: { kind: 'data', box: [100, 10, 260, 32], text: '_L(top):  the test starts here' },
    test: { kind: 'check', box: [100, 70, 260, 44], text: 'jumpIfFalse(cond, end)\nJZ end, or JNEG yes / JUMP end' },
    body: { kind: 'data', box: [100, 145, 260, 40], text: 'compileBlock(body)\nthe body\'s lines' },
    back: { kind: 'data', box: [100, 215, 260, 32], text: 'JUMP _L(top)' },
    end: { kind: 'done', box: [100, 290, 260, 32], text: '_L(end):  carry on after' },
  },
  edges: {
    a: { points: [[230, 42], [230, 70]] },
    b: { points: [[230, 114], [230, 145]], label: 'true', at: [238, 134] },
    c: { points: [[230, 185], [230, 215]] },
    loop: { points: [[100, 231], [50, 231], [50, 26], [100, 26]], label: 'runs back', at: [54, 130] },
    out: { points: [[360, 92], [420, 92], [420, 306], [360, 306]], label: 'false', at: [424, 200] },
  },
  examples: [{ label: 'while n', input: 'while n { n = n - 1 }' }, { label: 'while i < 3', input: 'while i < 3 { i = i + 1 }' }],
  trace(source) {
    const s = parse(source).program()[0]
    const lt = s.cond.op === '<'
    const testLines = lt ? [`(${show(s.cond.left)} − ${show(s.cond.right)} into a)`, 'JNEG _L3', 'JUMP _L2', '_L3:'] : [`LOAD ${show(s.cond)}`, 'JZ _L2']
    return [
      { at: 'top', via: null, vars: { top: '_L1', end: '_L2' }, say: 'Two fresh labels: _L1 for the top, _L2 for after the end.' },
      { at: 'test', via: 'a', vars: { lines: testLines.join(' · ') }, say: lt ? `${show(s.cond.left)} < ${show(s.cond.right)}: compute the difference; JNEG jumps into the body when it is negative (a third label, _L3); otherwise JUMP _L2 leaves.` : `${show(s.cond)} is false when 0: JZ _L2 leaves the loop.` },
      { at: 'body', via: 'b', vars: { body: s.body.map(showStmt).join('; ') }, say: 'The body compiles with the same COMPILE table: an assign here, but it could be another while.' },
      { at: 'back', via: 'c', vars: { line: 'JUMP _L1' }, say: 'Back to the test.' },
      { at: 'top', via: 'loop', vars: {}, say: 'At run time, the test runs again each time round.' },
      { at: 'end', via: 'out', vars: { line: '_L2:' }, say: 'When the test fails, the jump lands here, after the loop.' },
    ]
  },
}

export const FLOWS6 = { scan, parseExpr, evaluate, execute, compileExpr, compileWhile }
