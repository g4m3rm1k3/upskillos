// The words CodeLens's panels use (heap, frame, #1, (global), …), each with a short meaning for
// a hover (Term.tsx) and, for the bigger ideas, a longer explanation with a small example for
// the Words dialog. Written per language where the idea differs: Python has None, not null; its
// top level is a module; every Python value is an object on the heap.

export type GlossaryId =
  | 'step' | 'stack-strip' | 'depth' | 'call-stack' | 'frame' | 'global' | 'line' | 'current'
  | 'heap' | 'object-id' | 'reference' | 'new-object' | 'mutated' | 'existing'
  | 'scope-chain' | 'closure' | 'call-tree' | 'current-call' | 'call-path' | 'completed'
  | 'returns' | 'value-kind' | 'changed' | 'event-kind' | 'plain-terms'

export interface GlossaryEntry {
  id: GlossaryId
  /** The word as the panels show it. */
  term: string
  /** One or two sentences: what it means, for a hover. */
  short: string
  /** The idea in full, for the Words dialog. Paragraphs are separated by blank lines. */
  more?: string
  /** A small program that shows it, in the chosen language. */
  example?: string
}

type Lang = string | undefined

const isPython = (lang: Lang) => lang === 'py'
const isC = (lang: Lang) => lang === 'c' || lang === 'cpp'
const languageName = (lang: Lang) =>
  lang === 'py' ? 'Python' : lang === 'ts' ? 'TypeScript' : lang === 'c' ? 'C' : lang === 'cpp' ? 'C++'
    : lang === 'cs' ? 'C#' : lang === 'go' ? 'Go' : 'JavaScript'
const nothing = (lang: Lang) => isPython(lang) ? 'None' : isC(lang) ? 'nothing (void)' : lang === 'cs' ? 'null' : 'undefined'

/** The order the Words dialog lists them in: from what you see first to the deeper ideas. */
export const GLOSSARY_ORDER: GlossaryId[] = [
  'step', 'event-kind', 'plain-terms', 'line',
  'call-stack', 'frame', 'global', 'current', 'stack-strip', 'depth',
  'value-kind', 'changed', 'heap', 'reference', 'object-id', 'new-object', 'mutated', 'existing',
  'scope-chain', 'closure',
  'call-tree', 'current-call', 'call-path', 'completed', 'returns',
]

export function glossary(id: GlossaryId, lang: Lang): GlossaryEntry {
  const py = isPython(lang)
  const name = languageName(lang)
  switch (id) {
    case 'step': return {
      id, term: 'Step',
      short: 'One recorded moment of the run. 12/167 means you are looking at moment 12 of 167.',
      more: `CodeLens runs your program once and records it as a list of small moments: a line about to run, a function being called, a function returning, the program ending. Back and Step move through that recording one moment at a time, and the slider jumps anywhere in it.

Nothing runs again when you step. You are replaying what already happened, so stepping back is always safe, and your files and database are never touched.`,
    }
    case 'event-kind': return {
      id, term: 'Kind of step',
      short: 'What happens at this step: a line about to run, a call, a return, an error, the program ending.',
    }
    case 'plain-terms': return {
      id, term: 'Plain terms',
      short: 'The same step said again in everyday words, without the technical ones.',
    }
    case 'line': return {
      id, term: 'L13',
      short: 'Line 13 of the file named next to it. L stands for line.',
    }
    case 'call-stack': return {
      id, term: 'Call stack',
      short: 'The function calls running right now, newest on top. A call adds one; a return takes it off.',
      more: `When one function calls another, the first one waits until the second is finished. If \`login\` calls \`check_password\`, both are running at once: \`login\` is paused on the line that made the call, and \`check_password\` is doing the work.

The call stack is that line of waiting calls, stacked like plates. The newest call is on top, and it is the only one actually running. When it returns, it is taken off, and the call under it carries on from the line where it was paused, with the returned value in hand.

Each plate is a frame (see Frame). An error message's "Traceback" is the call stack at the moment it went wrong, oldest call first.`,
      example: py ? `def check_password(pw):
    return pw == "pizza123"     # stack: (global), login, check_password

def login(pw):
    ok = check_password(pw)     # stack: (global), login
    return ok

login("pizza123")               # stack: (global)` : undefined,
    }
    case 'frame': return {
      id, term: 'Frame',
      short: 'One function call\'s own box of variables. Each call gets a new one, and it is thrown away when the call returns.',
      more: `Every time a function is called, ${name} makes a frame for that call. The call's parameters and the variables it creates live in its frame.

Two calls to the same function get two separate frames. That is why a variable in one call never changes the same-named variable in another call, and why recursion works.

When the call returns, its frame is removed and its variables are gone. Objects they pointed to can live on if something else still points to them (see Heap). The call stack is the stack of frames that exist right now.`,
      example: py ? `def double(n):
    result = n * 2    # n and result live in this call's frame
    return result

a = double(3)         # frame for this call: n=3, result=6, then removed
b = double(5)         # a new frame: n=5, result=10` : undefined,
    }
    case 'global': return py ? {
      id, term: '(global)',
      short: 'Your file\'s top level, outside every function. Python calls it the module (shown as <module> in tracebacks).',
      more: `Code that isn't inside a \`def\` runs in the global frame. It is the first frame on the call stack and the last to go: variables made there, like \`root\` and \`app\` in a main.py, last until the program ends, and every function in that file can read them.

Each file you import has its own global names. That is why you write \`db.connect()\`: \`connect\` is a global name of the db module, not of your file.`,
    } : {
      id, term: '(global)',
      short: 'The program\'s top level, outside every function. Its variables last until the program ends.',
    }
    case 'current': return {
      id, term: 'current',
      short: 'The frame whose code is running at this step: the top of the call stack.',
    }
    case 'stack-strip': return {
      id, term: 'Stack strip',
      short: 'The call stack over the whole run. Each thin bar is one step; taller means more calls waiting on each other. Click or drag to jump.',
    }
    case 'depth': return {
      id, term: 'Depth',
      short: '1/7 means 1 frame is on the call stack at this step, and the most there ever were at once in this run is 7.',
    }
    case 'value-kind': return {
      id, term: 'Kind of value',
      short: py
        ? 'num: a number. str: text. bool: True or False. None: no value. class, func: a class or function. ref: an arrow to an object (see Heap).'
        : 'num: a number. str: text. bool: true or false. null / undef: no value. class, func: a class or function. ref: an arrow to an object (see Heap).',
    }
    case 'changed': return {
      id, term: 'changed',
      short: 'Variables that got a new value at this step: the old value crossed out, then the new one. "new" means the variable didn\'t exist before.',
    }
    case 'heap': return {
      id, term: 'Heap',
      short: py
        ? 'Where objects live. A variable doesn\'t hold an object; it holds an arrow (a reference) to it on the heap.'
        : isC(lang) ? 'Memory a program asks for while it runs (malloc / new), which lasts until it is freed.'
        : 'Where objects live. A variable doesn\'t hold an object; it holds an arrow (a reference) to it on the heap.',
      more: py ? `In Python every value is an object: numbers, text, lists, dictionaries, your own class's instances, even functions and classes. Objects live in one shared area of memory called the heap.

A variable in a frame only holds a reference to an object on the heap, an arrow saying "that one". So \`b = a\` copies nothing: both names now point at the same object, and changing the object through one name shows through the other.

An object stays on the heap as long as something still refers to it. When nothing does, Python frees it (this is called garbage collection). That is how an object made inside a function can outlive the function's frame: the function returned it, and now a variable outside points to it.

The Structures tab draws the heap: each box is one object, and an arrow is a reference.` : isC(lang) ? `Local variables live in the function's frame and disappear when it returns. Memory from malloc (C) or new (C++) lives on the heap instead and stays until free or delete gives it back. A pointer is how the program keeps track of where it is.` : `Objects, arrays and functions live in one shared area of memory called the heap. A variable only holds a reference to one, an arrow saying "that one". So \`b = a\` copies nothing: both names now point at the same object, and changing it through one shows through the other.

An object stays as long as something refers to it; after that the garbage collector frees it.`,
      example: py ? `a = ["cheese"]
b = a              # no copy: a and b point at the same list
b.append("ham")
print(a)           # ['cheese', 'ham'], the list that a points to changed` : undefined,
    }
    case 'reference': return {
      id, term: 'ref',
      short: 'This variable holds a reference (an arrow) to an object on the heap, not the object itself. The #number says which object.',
    }
    case 'object-id': return {
      id, term: '#1',
      short: 'A number CodeLens gives each object, in the order it first saw them, so you can tell objects apart. It isn\'t part of your program.',
      more: `\`AppController #1\` and \`LoginView #14\` are two different objects. When two variables show the same number, they point at the same object (see Heap), and changing it through one shows through the other.

The numbers are CodeLens's own labels, counted from 1.${py ? ' Python\'s built-in id() gives a different, much larger number for the same object.' : ''} They can change from one run to the next.`,
    }
    case 'new-object': return {
      id, term: 'new object',
      short: 'An object made at this step, for example by calling a class or writing a list.',
    }
    case 'mutated': return {
      id, term: 'mutated',
      short: py
        ? 'Changed in place at this step: the same object with something different inside, for example after list.append(...) or self.name = ....'
        : 'Changed in place at this step: the same object with something different inside.',
    }
    case 'existing': return {
      id, term: 'existing',
      short: 'An object made at an earlier step and not changed at this one.',
    }
    case 'scope-chain': return {
      id, term: 'Scope',
      short: py
        ? 'Where Python looks for a name: this call\'s variables, then any function it is written inside, then the file\'s global names, then built-ins like print.'
        : `Where ${name} looks for a name: this call's variables first, then the frames it is written inside, out to the global ones.`,
      more: py ? `When code uses a name, Python searches in a fixed order and stops at the first match. It is often remembered as LEGB:

Local: the current call's own variables.
Enclosing: the variables of any function this one is written inside.
Global: the file's top-level names.
Built-in: names Python always has, like print, len and range.

If none of them has the name, you get a NameError. Assigning to a name inside a function makes a new local variable, unless the function says \`global\` or \`nonlocal\`.` : undefined,
      example: py ? `x = "global"

def outer():
    x = "enclosing"
    def inner():
        print(x)      # not local to inner, so found in outer: "enclosing"
    inner()

outer()` : undefined,
    }
    case 'closure': return {
      id, term: 'Closure',
      short: 'A function that keeps using variables of the function it was written inside, even after that function returned.',
      more: `A function written inside another one can use the outer function's variables. If the inner function is returned or saved (for example as a button's command), it keeps those variables with it. That pairing of a function and the variables it remembers is a closure.`,
      example: py ? `def make_greeter(name):
    def greet():
        return "Hi " + name   # uses make_greeter's name
    return greet

hi_sam = make_greeter("Sam")
print(hi_sam())               # Hi Sam, though make_greeter already returned` : undefined,
    }
    case 'call-tree': return {
      id, term: 'Call tree',
      short: 'Every call in the run. A box\'s children are the calls it made, left to right in the order they happened.',
    }
    case 'current-call': return {
      id, term: 'current call',
      short: 'The call running at this step: the top of the call stack.',
    }
    case 'call-path': return {
      id, term: 'call path',
      short: 'The calls that led to the current one, each waiting for the next: the call stack, drawn in the tree.',
    }
    case 'completed': return {
      id, term: 'completed',
      short: 'Calls that already returned.',
    }
    case 'returns': return {
      id, term: '→ returned value',
      short: `The value the call gave back. ${nothing(lang)} means it gave back nothing${py ? ' (it had no return line, or a bare return)' : ''}.`,
    }
  }
}

/** Every entry, in GLOSSARY_ORDER, for the Words dialog. */
export function glossaryEntries(lang: Lang): GlossaryEntry[] {
  return GLOSSARY_ORDER.map(id => glossary(id, lang))
}

/** Splits text around CodeLens's object numbers (#1, #14), so each can be explained on hover. */
export function splitObjectIds(text: string): { text: string; id: boolean }[] {
  const parts: { text: string; id: boolean }[] = []
  let last = 0
  for (const match of text.matchAll(/#\d+\b/g)) {
    if (match.index! > last) parts.push({ text: text.slice(last, match.index), id: false })
    parts.push({ text: match[0], id: true })
    last = match.index! + match[0].length
  }
  if (last < text.length || !parts.length) parts.push({ text: text.slice(last), id: false })
  return parts
}
