// The Python of the part inside the machine. See tasks.js for how a task is made.
const c = (call, expected, why) => ({ call, expected, why })
const NAND = `
used = 0

def nand(a, b):
    global used
    used = used + 1
    return 0 if a == 1 and b == 1 else 1
`
const COUNTING = `${NAND}
def table(gate):
    """What a gate gives for 00, 01, 10 and 11."""
    return [gate(a, b) for a in (0, 1) for b in (0, 1)]

def nands(gate, *inputs):
    """How many NANDs a gate uses for these inputs."""
    global used
    used = 0
    gate(*inputs)
    return used
`
const GATES = `${NAND}
def not_(a):
    return nand(a, a)

def and_(a, b):
    return not_(nand(a, b))

def or_(a, b):
    return nand(not_(a), not_(b))

def xor_(a, b):
    both = nand(a, b)
    return nand(nand(a, both), nand(both, b))
`
const MACHINE = `
OPS = ["HALT", "SET", "LOAD", "STORE", "ADD", "SUB", "JUMPNZ", "PRINT"]

def assemble(text, size=32):
    """Turns a program in words into the bytes of a memory."""
    lines = []
    names = {}
    address = 0
    for line in text.strip().split("\\n"):
        name, colon, rest = line.rpartition(":")
        words = rest.split()
        if not words:
            continue
        if colon:
            names[name.strip()] = address
        lines.append(words)
        address += 2 if words[0] in OPS else 1
    value = lambda word: names[word] if word in names else int(word)
    memory = []
    for words in lines:
        if words[0] in OPS:
            memory += [OPS.index(words[0]), value(words[1]) if len(words) > 1 else 0]
        else:
            memory.append(value(words[0]))
    return memory + [0] * (size - len(memory))
`
const RUN = `def run(memory):
    memory = list(memory)                  # a copy
    printed = []
    at = 0                                 # the address of the next instruction
    held = 0                               # the number in the hand
    for count in range(10000):             # a wrong program must not run for ever
        op = memory[at]
        n = memory[at + 1]
        at = at + 2
        if op == 0:                        # HALT
            break
        elif op == 1:                      # SET
            held = n
        elif op == 2:                      # LOAD
            held = memory[n]
        elif op == 3:                      # STORE
            memory[n] = held
        elif op == 4:                      # ADD
            held = (held + memory[n]) % 256
        elif op == 5:                      # SUB
            held = (held - memory[n]) % 256
        elif op == 6:                      # JUMPNZ
            if held != 0:
                at = n
        elif op == 7:                      # PRINT
            printed.append(held)
    return printed
`
export const MACHINE_TASKS = {
  gatekit: {
    title: 'Every gate from one',
    prelude: COUNTING,
    prompt: 'You get one gate, `nand(a, b)`. Its inputs and its result are 0 or 1. Build the others **only out of `nand` and what you have built**, without `if`, `and`, `==` or sums.\n\n- `not_(a)`, `and_(a, b)`, `or_(a, b)`, `xor_(a, b)`\n- `choose(a, b, which)`: gives `a` if `which` is 0, and `b` if it is 1. (It\'s how a machine decides which of two wires to listen to.)\n\nThe names have a `_` at the end because `not`, `and` and `or` are words of Python. `table(gate)` gives the results for 00, 01, 10 and 11, and `nands(gate, 1, 0)` counts how many you used.',
    starter: `def not_(a):
    return nand(a, a)


def and_(a, b):
    return nand(a, b)                  # the wrong way round


def or_(a, b):
    return 0


def xor_(a, b):
    return 0


def choose(a, b, which):
    return a
`,
    solution: `def not_(a):
    return nand(a, a)


def and_(a, b):
    return not_(nand(a, b))


def or_(a, b):
    return nand(not_(a), not_(b))


def xor_(a, b):
    both = nand(a, b)
    return nand(nand(a, both), nand(both, b))


def choose(a, b, which):
    return or_(and_(a, not_(which)), and_(b, which))
`,
    hints: ['`and_` is `nand` turned round: `not_(nand(a, b))`.', '`or_`: it is 0 only if both are 0. Turn both round and use `nand`.', '`xor_`: "one of them, but not both" is `and_(or_(a, b), nand(a, b))`. With the drawing you need only four.', '`choose`: let `a` through if `which` is 0, let `b` through if it is 1, and join the two with `or_`.'],
    cases: [c('[not_(0), not_(1)]', [1, 0], 'turned round'), c('table(and_)', [0, 0, 0, 1], 'only if both'), c('table(or_)', [0, 1, 1, 1], 'if at least one'), c('table(xor_)', [0, 1, 1, 0], 'if they are different'), c('[choose(a, b, 0) for a in (0, 1) for b in (0, 1)]', [0, 0, 1, 1], 'listens to a'), c('[choose(a, b, 1) for a in (0, 1) for b in (0, 1)]', [0, 1, 0, 1], 'listens to b'), c('all(nands(g, 1, 0) > 0 for g in (and_, or_, xor_)) and nands(choose, 1, 0, 1) > 0', true, 'made of NANDs')],
  },
  gateadder: {
    title: 'An adder made of gates',
    prelude: GATES,
    prompt: 'You have `not_`, `and_`, `or_` and `xor_` from the last lesson.\n\n- `half(a, b)`: adds two bits and gives `(sum, carry)`.\n- `full(a, b, carry)`: adds three bits, with two `half` and one `or_`. Gives `(sum, carry)`.\n- `add_bytes(a, b, carry=0)`: eight columns, beginning with the one worth 1. Each carry goes into the next column. Gives the byte and the last carry.\n- `subtract(a, b)`: `a − b` as a byte, **with the same adder**: flip every bit of `b` and let the first carry in be 1.\n\n`(a >> place) & 1` takes one bit out, and `bit << place` puts it at its place.',
    starter: `def half(a, b):
    return xor_(a, b), 0                       # when is there a carry?


def full(a, b, carry):
    first, one = half(a, b)
    return first, one                          # and the carry that came in?


def add_bytes(a, b, carry=0):
    total = 0
    for place in range(8):
        bit, carry = full((a >> place) & 1, (b >> place) & 1, carry)
        total = total | (bit << place)
    return total, carry


def subtract(a, b):
    return 0
`,
    solution: `def half(a, b):
    return xor_(a, b), and_(a, b)


def full(a, b, carry):
    first, one = half(a, b)
    total, two = half(first, carry)
    return total, or_(one, two)


def add_bytes(a, b, carry=0):
    total = 0
    for place in range(8):
        bit, carry = full((a >> place) & 1, (b >> place) & 1, carry)
        total = total | (bit << place)
    return total, carry


def subtract(a, b):
    flipped = 0
    for place in range(8):
        flipped = flipped | (not_((b >> place) & 1) << place)
    total, carry = add_bytes(a, flipped, 1)
    return total
`,
    hints: ['1 + 1 = 2, in bits `10`: the sum is 0 and the carry is 1. So the carry is `and_(a, b)`.', 'In `full`: add a and b first, then the carry to that sum. If one of the two steps gave a carry, there is one: `or_`.', '`subtract`: flip the bits of b one by one with `not_`, then `add_bytes(a, flipped, 1)`.'],
    cases: [c('half(1, 1)', [0, 1], '1 + 1 = 10 in bits'), c('[full(a, b, k) for a in (0, 1) for b in (0, 1) for k in (0, 1)]', [[0, 0], [1, 0], [1, 0], [0, 1], [1, 0], [0, 1], [0, 1], [1, 1]], 'all eight'), c('add_bytes(20, 22)', [42, 0], 'it fits'), c('add_bytes(200, 100)', [44, 1], '300 − 256, and the carry falls out'), c('add_bytes(255, 0, 1)', [0, 1], 'a carry runs through all eight columns'), c('subtract(50, 8)', 42, 'the same gates'), c('subtract(3, 5)', 254, '−2 as a byte'), c('all(add_bytes(a, b) == ((a + b) % 256, (a + b) // 256) and subtract(a, b) == (a - b) % 256 for a in range(0, 256, 17) for b in range(0, 256, 15))', true, 'many pairs, compared with Python')],
  },
  addresses: {
    title: 'Remember, and find it again',
    prelude: `${NAND}`,
    prompt: '- `latch(set_, reset, q)`: two NANDs in a loop. `q` is what it held until now, and `set_` and `reset` are 1 while their button is pressed. Gives what it holds afterwards. Use only `nand`.\n- `read(memory, address)`: the byte there, or `None` if there is no such address (also for addresses below 0).\n- `write_number(memory, address, number)`: a number from 0 to 4,294,967,295 in **four** cells, the **small** part first. It changes the list.\n- `read_number(memory, address)`: the number again.\n- `entry(start, i, size)`: the address where entry `i` of a list begins.',
    starter: `def latch(set_, reset, q):
    other = nand(nand(reset, reset), q)        # the lower gate
    return q                                   # and the upper gate?


def read(memory, address):
    return memory[address]


def write_number(memory, address, number):
    memory[address] = number                   # one cell can't hold that much


def read_number(memory, address):
    return memory[address]


def entry(start, i, size):
    return start + i
`,
    solution: `def latch(set_, reset, q):
    other = nand(nand(reset, reset), q)
    for again in range(3):                     # until nothing changes any more
        q = nand(nand(set_, set_), other)
        other = nand(nand(reset, reset), q)
    return q


def read(memory, address):
    if address < 0 or address >= len(memory):
        return None
    return memory[address]


def write_number(memory, address, number):
    for i in range(4):
        memory[address + i] = (number >> (8 * i)) & 255


def read_number(memory, address):
    number = 0
    for i in range(4):
        number = number + (memory[address + i] << (8 * i))
    return number


def entry(start, i, size):
    return start + i * size
`,
    hints: ['The upper gate: `q = nand(nand(set_, set_), other)`. Its output goes to the lower one and back again, so do both a few times.', '`(number >> (8 * i)) & 255` is byte number i, the small part first.', 'In Python, `memory[-1]` is the last one. A machine has no address −1, so check for it.'],
    cases: [c('[latch(1, 0, 0), latch(1, 0, 1)]', [1, 1], 'Set makes it 1'), c('[latch(0, 1, 0), latch(0, 1, 1)]', [0, 0], 'Reset makes it 0'), c('[latch(0, 0, 0), latch(0, 0, 1)]', [0, 1], 'nobody presses: it remembers'), c('[read([7, 8, 9], a) for a in (0, 2, 3, -1)]', [7, 9, null, null], 'two of these addresses don\'t exist'), c('(m := [0] * 6, write_number(m, 1, 1000))[0]', [0, 232, 3, 0, 0, 0], '1,000 = 3 × 256 + 232'), c('(m := [9] * 8, write_number(m, 2, 4000000000), read_number(m, 2))[2]', 4000000000, 'there and back'), c('entry(1000, 5, 4)', 1020, 'five entries come before it')],
  },
  processor: {
    title: 'A processor',
    prelude: MACHINE,
    call: 'run([1, 3, 7, 0, 5, 10, 6, 2, 0, 0, 1])',
    prompt: 'Write `run(memory)`. It follows the program in the list `memory` and gives a list of everything that was printed. Each instruction takes two bytes, a code and a number `n`:\n\n| Code | Name | It does |\n|---|---|---|\n| 0 | HALT | stop |\n| 1 | SET n | the hand holds n |\n| 2 | LOAD n | the hand holds what is **at address** n |\n| 3 | STORE n | address n holds what is in the hand |\n| 4 | ADD n | add what is at address n, `% 256` |\n| 5 | SUB n | take away what is at address n, `% 256` |\n| 6 | JUMPNZ n | if the hand is **not 0**, go on at address n |\n| 7 | PRINT | print the hand (n is not used) |\n\nLeave the given list as it is. `assemble(text)` is the lab\'s and turns words into such bytes.',
    starter: `def run(memory):
    memory = list(memory)                  # a copy
    printed = []
    at = 0                                 # the address of the next instruction
    held = 0                               # the number in the hand
    for count in range(10000):             # a wrong program must not run for ever
        op = memory[at]                    # fetch
        n = memory[at + 1]
        at = at + 2
        if op == 0:                        # HALT
            break
        elif op == 1:                      # SET
            held = n
        elif op == 7:                      # PRINT
            printed.append(held)
        # and the other five?
    return printed
`,
    solution: RUN,
    hints: ['LOAD: `held = memory[n]`. STORE is the other way round.', 'ADD and SUB work with `memory[n]`, not with `n`. Then `% 256`, because the hand is a byte.', 'JUMPNZ: `if held != 0: at = n`. Nothing more. `at` already points to the next instruction if it doesn\'t jump.'],
    cases: [c('run([1, 5, 7, 0, 0, 0])', [5], 'SET 5, PRINT, HALT'), c('run([2, 8, 4, 9, 7, 0, 0, 0, 20, 22])', [42], '20 + 22, from addresses 8 and 9'), c('run([1, 3, 7, 0, 5, 10, 6, 2, 0, 0, 1])', [3, 2, 1], 'a loop: it jumps back until the hand is 0'), c('run([1, 9, 3, 12, 1, 0, 2, 12, 7, 0, 0, 0, 0])', [9], 'stored, forgotten, loaded again'), c('run([2, 8, 4, 9, 7, 0, 0, 0, 200, 100])', [44], 'the hand is a byte'), c('run([1, 0, 5, 10, 7, 0, 0, 0, 0, 0, 1])', [255], '0 − 1'), c('run([1, 42, 3, 5, 1, 0, 7, 0, 0, 0])', [42], 'a program that changes itself: 42 is written over the 0 of the second SET'), c('(p := [1, 9, 3, 5, 0, 7], run(p), p)[2]', [1, 9, 3, 5, 0, 7], 'the list you gave is unchanged')],
  },
  multiply: {
    title: 'A program for your processor',
    prelude: `${MACHINE}
${RUN}`,
    prompt: 'Your processor can\'t multiply. **Write a program for it that does.** 6 × 4 is 6 + 6 + 6 + 6, so it needs a loop.\n\n`times(a, b)` gives the **text** of a program that prints a × b, for b from 1 on. The first lines you get print the wrong thing, but they show how it\'s written:\n\n- One instruction on each line, and at the end the data.\n- `total: 0` puts a 0 into memory and calls its address `total`. Then `LOAD total` finds it.\n- `again: LOAD total` gives a name to a place in the program, for `JUMPNZ again`.\n\nThe lab turns the text into bytes with `assemble` and runs it on the processor from the last task.',
    starter: `def times(a, b):
    return f"""
        LOAD total
        ADD a
        STORE total
        PRINT
        HALT
        a: {a}
        b: {b}
        one: 1
        total: 0
    """
`,
    solution: `def times(a, b):
    return f"""
        again: LOAD total
        ADD a
        STORE total
        LOAD b
        SUB one
        STORE b
        JUMPNZ again
        LOAD total
        PRINT
        HALT
        a: {a}
        b: {b}
        one: 1
        total: 0
    """
`,
    hints: ['One time round: add `a` to `total`. Then take `one` away from `b`, and keep it.', 'After `STORE b` the hand still holds b. So `JUMPNZ again` goes round again until b is 0.', 'At the end the hand holds 0. Load `total` before you print.'],
    cases: [c('run(assemble(times(6, 4)))', [24], '6 + 6 + 6 + 6'), c('run(assemble(times(9, 1)))', [9], 'once round'), c('run(assemble(times(0, 5)))', [0], 'adding 0 five times'), c('run(assemble(times(1, 100)))', [100], 'a hundred times round'), c('run(assemble(times(20, 13)))', [4], '260 − 256: one byte is all it has'), c('[run(assemble(times(a, b)))[0] for a, b in ((3, 7), (7, 3), (12, 12), (15, 17))]', [21, 21, 144, 255], 'more of them')],
  },
}
