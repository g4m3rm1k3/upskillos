import { describe, expect, it } from 'vitest'
import { JAVASCRIPT_EXECUTION_LIMITS } from '../../../labs/codelens/codelens/interpreter/executionLimits'
import { SNIPPET_CATEGORIES } from '../../../labs/codelens/codelens/snippets'
import { buildProgramModel } from '../parser/jsParser.js'
import { run } from './interpreter.js'

// The app's own limits on steps and output, but not its wall-clock one: that fails a correct example
// when the machine running the tests is busy.
const LIMITS = { ...JAVASCRIPT_EXECUTION_LIMITS, maxRuntimeMs: 60_000 }

const lessonModules = import.meta.glob(
  '../../../labs/dsa-patterns/lessons/lesson-*.js',
  { eager: true },
)

function codelensActivities() {
  return Object.entries(lessonModules).flatMap(([path, module]) =>
    (module.lesson?.segments ?? [])
      .filter(segment => segment.type === 'codelens')
      .map(segment => ({ path, ...segment })),
  )
}

describe('CodeLens JavaScript compatibility', () => {
  it('runs every example in the CodeLens library', () => {
    const failures = SNIPPET_CATEGORIES.flatMap(category =>
      category.items.flatMap(example => {
        const result = run(example.code, { limits: LIMITS })
        return result.error
          ? [`${category.group} / ${example.name}: ${result.error.message}`]
          : []
      }),
    )

    expect(failures).toEqual([])
  })

  it('runs every DSA course handoff', () => {
    const activities = codelensActivities()
    const failures = activities.flatMap(activity => {
      const result = run(activity.code ?? '', { limits: LIMITS })
      return result.error
        ? [`${activity.path} / ${activity.id}: ${result.error.message}`]
        : []
    })

    expect(activities.length).toBeGreaterThan(0)
    expect(failures).toEqual([])
  })

  it('supports standard helpers used by DSA examples', () => {
    const result = run(`
const rows = Array.from({ length: 3 }, (_, i) => ['k' + i, i + 1])
const object = Object.fromEntries(rows)
const map = new Map()
map.set('a', object.k0)
map.set('b', object.k1)
for (const [key, value] of map) console.log(key, value)
const initialized = new Map([['c', 3]])
const set = new Set(['x', 'y'])
console.log(initialized.get('c'), [...set].join(','))
`)

    expect(result.error).toBeNull()
    expect(result.output).toEqual(['a 1', 'b 2', '3 x,y'])
  })

  it('binds destructured callback parameters', () => {
    const result = run(`
const pairs = [['alpha', 1], ['beta', 2]]
const found = pairs.find(([key]) => key === 'beta')
console.log(found[1])
`)

    expect(result.error).toBeNull()
    expect(result.output).toEqual(['2'])
  })

  it.each([
    ['generators', 'function* values() { yield 1 }', 'Generators'],
    ['async functions', 'async function load() { await fetch("/data") }', 'Async functions'],
    ['module imports', 'import value from "./value.js"', 'module imports'],
    ['dynamic imports', 'const module = import("./value.js")', 'Dynamic import'],
  ])('rejects unsupported %s before execution', (_name, source, expectedMessage) => {
    const result = run(source)

    expect(result.events).toEqual([])
    expect(result.error?.type).toBe('UnsupportedFeatureError')
    expect(result.error?.message).toContain(expectedMessage)
    expect(result.error?.line).toBe(1)
  })

  it.each([
    ['setTimeout', 'Browser timers'],
    ['fetch', 'Browser networking'],
    ['document', 'the DOM'],
    ['require', 'Node.js modules'],
    ['Promise', 'Promises and the event loop'],
  ])('explains why the %s global is unavailable', (name, expectedFeature) => {
    const result = run(`${name}()`)

    expect(result.error?.type).toBe('UnsupportedEnvironmentError')
    expect(result.error?.message).toContain(expectedFeature)
    expect(result.error?.message).toContain('self-contained synchronous JavaScript')
  })

  it('allows a program to define a local with the same name as an unavailable API', () => {
    const result = run(`
function setTimeout(callback) { callback() }
setTimeout(() => console.log('local timer'))
`)

    expect(result.error).toBeNull()
    expect(result.output).toEqual(['local timer'])
  })

  it('does not invent complexity labels from syntax', () => {
    const model = buildProgramModel(`
function binarySearch(values, target) {
  let low = 0
  let high = values.length - 1
  while (low <= high) {
    const middle = Math.floor((low + high) / 2)
    if (values[middle] === target) return middle
    if (values[middle] < target) low = middle + 1
    else high = middle - 1
  }
  return -1
}
`)

    expect(model.callGraph.nodes[0].complexity).toBeUndefined()
  })

  it.each([
    {
      name: 'steps',
      source: 'let n = 0; while (true) n++',
      limits: { maxSteps: 20 },
      kind: 'steps',
    },
    {
      name: 'runtime',
      source: 'let n = 0; while (n < 1000) n++',
      limits: { maxRuntimeMs: -1 },
      kind: 'timeout',
    },
    {
      name: 'trace events',
      source: 'let total = 0; for (let i = 0; i < 20; i++) total += i',
      limits: { maxEvents: 12 },
      kind: 'events',
    },
    {
      name: 'trace size',
      source: 'const values = [1, 2, 3, 4, 5]',
      limits: { maxTraceChars: 100 },
      kind: 'trace-size',
    },
    {
      name: 'console output',
      source: "console.log('one'); console.log('two'); console.log('three')",
      limits: { maxOutputLines: 2 },
      kind: 'output',
    },
    {
      name: 'recursion',
      source: 'function recurse() { return recurse() } recurse()',
      limits: { maxRecursionDepth: 8 },
      kind: 'recursion',
    },
    {
      name: 'heap growth',
      source: 'const values = []; values.push(1); values.push(2); values.push(3)',
      limits: { maxHeapProperties: 3 },
      kind: 'memory',
    },
  ])('stops execution at the $name limit', ({ source, limits, kind }) => {
    const result = run(source, { limits })

    expect(result.error?.type).toBe('ExecutionLimitError')
    expect(result.error?.limitKind).toBe(kind)
  })

  it('streams bounded progress before a run is stopped by a limit', () => {
    const streamedEvents = []
    const streamedOutput = []
    const result = run(
      "console.log('started'); let n = 0; while (true) n++",
      {
        limits: { maxSteps: 25 },
        onEvent: event => streamedEvents.push(event),
        onOutput: line => streamedOutput.push(line),
      },
    )

    expect(result.error?.limitKind).toBe('steps')
    expect(streamedEvents.length).toBeGreaterThan(0)
    expect(streamedOutput).toEqual(['started'])
  })
})

describe('CodeLens scripted input', () => {
  it('answers prompt() from the Input box, then returns null when it runs out', () => {
    const result = run([
      "const name = prompt('Name? ')",
      "const age = Number(prompt('Age? '))",
      "console.log(name, age + 1)",
      "console.log(prompt('More? '))",
    ].join('\n'), { stdin: ['Ada', '36'] })
    expect(result.error).toBeNull()
    expect(result.output).toEqual(['Name? Ada', 'Age? 36', 'Ada 37', 'More? ', 'null'])
    expect(result.events.filter(e => e.inputRead).map(e => e.inputRead)).toEqual([['Ada'], ['36']])
  })
})

describe('assignment destructuring', () => {
  it('assigns into array items and object fields, so a one-line swap really swaps', () => {
    const result = run([
      'const a = [5, 2, 9];',
      'let i = 0, j = 2;',
      '[a[i], a[j]] = [a[j], a[i]];',
      'const o = { p: 0, q: 0 };',
      '({ x: o.p, y: o.q = 7 } = { x: 5 });',
      '[a[1], ...o.rest] = [4, 8, 7];',
      'let u, v;',
      '[u, [v]] = [1, [2]];',
      'console.log(a.join(","), o.p, o.q, o.rest.length, u, v);',
    ].join('\n'))
    expect(result.error).toBeNull()
    expect(result.output).toEqual(['9,4,5 5 7 2 1 2'])
  })
})

describe('reads', () => {
  it('reports the array items and fields a statement read, for the Picture tab', () => {
    const result = run('const a = [5, 2, 9]\nconst t = a[2] + a[0]\nconst n = a.length')
    const id = result.events.flatMap(e => e.heapDelta ?? []).find(d => d.op === 'create').objectId
    const reads = result.events.filter(e => e.reads).map(e => e.reads)
    expect(reads).toEqual([[[id, '2'], [id, '0']]])   // length isn't an item
  })
})

describe('loop variables in closures', () => {
  it('gives each turn of a for loop its own let, and all of them one var, as JavaScript does', () => {
    const code = [
      'const own = [], shared = [], moved = [];',
      'for (let i = 0; i < 3; i++) own.push(() => i);',
      'for (var j = 0; j < 3; j++) shared.push(() => j);',
      'for (let k = 0; k < 6; k++) { const now = () => k; k++; moved.push(now); }',
      'const all = (fs) => fs.map((f) => f()).join(",");',
      'console.log(all(own), all(shared), all(moved));',
    ].join('\n')
    const said = []
    new Function('console', code)({ log: (...a) => said.push(a.join(' ')) })
    const result = run(code)
    expect(result.error).toBeNull()
    expect(result.output).toEqual(said)
    expect(said).toEqual(['0,1,2 3,3,3 1,3,5'])
  })
})

describe('numbers as object keys', () => {
  it('finds what is stored under a number, written in any way', () => {
    const result = run('const names = { 0: "none", 2: "two", 0b11: "three" };\nconst n = 2;\nconsole.log(names[0], names[n], names[3], Object.keys(names).join());')
    expect(result.error).toBeNull()
    expect(result.output).toEqual(['none two three 0,2,3'])
  })
})

describe('for...of over an array that changes', () => {
  it('visits what the loop adds, and not what it takes away', () => {
    const result = run('const a = [1, 2];\nfor (const n of a) if (n < 5) a.push(n + 2);\nconst b = [1, 2, 3];\nlet seen = 0;\nfor (const n of b) { seen++; b.pop(); }\nconsole.log(a.join(), seen);')
    expect(result.error).toBeNull()
    expect(result.output).toEqual(['1,2,3,4,5,6 2'])
  })
})

describe('an error that leaves a function', () => {
  it('stops the work it was thrown in, wherever the call stands', () => {
    const code = [
      'class FormulaError extends Error {',
      '  constructor(message, position) { super(message); this.position = position; }',
      '}',
      'class Plain extends FormulaError {}',
      'class Strict { constructor(n) { if (n < 0) { throw new RangeError("below 0"); } this.n = n; } }',
      'function fail() { throw new FormulaError("too early", 3); }',
      'function show(work) {',
      '  try { return "gave " + work(); }',
      '  catch (e) { return [e instanceof FormulaError, e instanceof Error, e.name, e.message, e.position].join(" "); }',
      '  finally { console.log("done"); }',
      '}',
      'console.log(show(() => 7));',
      'console.log(show(() => 1 + fail()));',
      'console.log(show(() => [fail(), console.log("never")]));',
      'console.log(show(() => { throw new Plain("plain", 1); }));',
      'console.log(show(() => new Strict(-1).n));',
      'function deep(n) { return n === 0 ? fail() : deep(n - 1) + 1; }',
      'for (let i = 0; i < 40; i++) { try { deep(20); } catch (e) { if (i === 39) console.log(e.message); } }',
    ].join('\n')
    const said = []
    new Function('console', code)({ log: (...a) => said.push(a.join(' ')) })
    const result = run(code)
    expect(result.error).toBeNull()
    expect(result.output).toEqual(said)
    expect(said).toContain('true true Error too early 3')
  })

  it('is reported with its message when nothing catches it', () => {
    const result = run('function f() { throw new TypeError("no such cell"); }\nconst x = 1 + f();\nconsole.log(x);')
    expect(result.error).toMatchObject({ type: 'TypeError', message: 'no such cell' })
    expect(result.output).toEqual([])
  })
})

describe('searching from a place', () => {
  it('starts where it is told to, in text and in lists', () => {
    const code = 'console.log(\'"hi"+1\'.indexOf(\'"\', 1), "abcabc".lastIndexOf("b", 3), "abc".includes("a", 1), [5, 6, 5].indexOf(5, 1), [5, 6].includes(5, 1));'
    expect(run(code).output).toEqual(['3 1 false 2 false'])
  })
})

describe('typeof', () => {
  it('calls functions and classes functions, and lists and objects objects', () => {
    const code = 'class A {}\nconst f = () => 1;\nconsole.log(typeof f, typeof A, typeof parseInt, typeof [], typeof {}, typeof null, typeof missing, typeof "x", typeof new A());'
    expect(run(code).output).toEqual(['function function function object object object undefined string object'])
  })
})

describe('values as text', () => {
  it('joins a list, names an object, and spells out null and undefined', () => {
    const code = 'const a = [1, [2, 3], null];\nconsole.log(String(a));\nconsole.log("" + a);\nconsole.log(`${a} ${{}} ${undefined} ${null}`);\nconsole.log([[1, 2], [3]].join(" / "));\nclass P { toString() { return "P!"; } }\nconsole.log(`${new P()}`);'
    expect(run(code).output).toEqual(['1,2,3,', '1,2,3,', '1,2,3, [object Object] undefined null', '1,2 / 3', 'P!'])
  })
  it("has no list methods on something that isn't a list", () => {
    const code = 'try { ({ flour: 2 }).map((x) => x); } catch (error) { console.log(error.name); }\nconsole.log(new Set([1, 2]).map, new Map([[1, 2]]).get(1));'
    expect(run(code).output).toEqual(['TypeError', 'undefined 2'])
  })
})
