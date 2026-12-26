# Truth tables and Boolean algebra

The previous lesson checked logical statements by listing every case. In 1854 George Boole showed that the same statements obey an algebra: variables that take the values 0 and 1, with *and* acting like multiplication, *or* like a kind of addition, and *not* like 1 − x. The laws of this algebra let a formula be rewritten into simpler forms that are guaranteed equivalent. Eighty years later Claude Shannon's master's thesis showed that switching circuits obey the same algebra. That idea is the foundation of every digital chip: each logic gate computes a Boolean operation, and simplifying a formula means building a cheaper circuit.

This lesson treats a truth table as a number, so a whole table can be computed in a single operation, and shows that one gate type, NAND, can build every function; checks the laws of Boolean algebra against every case and catches a false one; builds the two standard **normal forms** and finds a function whose normal form must be huge; simplifies a seven-segment display decoder with the Quine–McCluskey method; and builds an adder from gates and verifies it against ordinary arithmetic.

Prerequisites: [logic and propositions](#/notebook-lab?lesson=math-logic-and-propositions). The lesson assumes you can read numbers in binary and know Python's bitwise operators &, |, ^ and >>. Run the demos in order: the first one defines the helpers the rest use.

## 1. A truth table is a number

A Boolean function of n inputs has 2ⁿ rows in its truth table, and each row's output is a bit. Read the outputs as the bits of an integer and the whole table becomes one number. Row i corresponds to the inputs given by the binary digits of i. The variable x_k is then the integer whose bit i is bit k of i, and the bitwise operators &, | and ^ applied to such integers compute *and*, *or* and *xor* for all 2ⁿ rows at once, with NOT x = (2^{2ⁿ} − 1) ^ x. So there are exactly 2^{2ⁿ} functions of n inputs: 16 of two inputs, 256 of three. A set of gates is **functionally complete** if it can build all of them. AND, OR and NOT are complete, because any truth table can be written as an OR of ANDs. NAND alone is also complete: NOT x = x NAND x, and AND and OR follow. That is why a chip can be built from millions of copies of a single gate.

::: math
\[ x_k = \sum_{i:\,\text{bit}_k(i) = 1} 2^i, \qquad \neg f = (2^{2^n} - 1) \oplus f, \qquad \#\{\text{functions of } n \text{ inputs}\} = 2^{2^n}, \qquad \text{NAND}(a, b) = \neg(a \wedge b) \]
In code: represent the two-input functions as 4-bit integers, name the 16 functions, and starting from x and y alone, find the fewest NAND gates needed to build each function as a circuit, in which a gate's output may feed several later gates, by a breadth-first search over the sets of functions a circuit has computed so far.
:::

Predict before running: NOT takes one NAND gate and AND takes two. How many does XOR take?

```python type
import itertools
import math
import random
import re
import numpy as np
import pandas as pd

def variables(n):
    """Truth-table integers of x0..x(n-1) for n inputs, plus the all-ones mask."""
    rows = 1 << n
    return [sum(1 << i for i in range(rows) if (i >> k) & 1) for k in range(n)], (1 << rows) - 1

(x, y), FULL2 = variables(2)
names = {0: "FALSE", x & y: "x AND y", x & (FULL2 ^ y): "x AND NOT y", x: "x", (FULL2 ^ x) & y: "NOT x AND y", y: "y",
         x ^ y: "x XOR y", x | y: "x OR y", FULL2 ^ (x | y): "NOR", FULL2 ^ (x ^ y): "XNOR (x = y)", FULL2 ^ y: "NOT y",
         x | (FULL2 ^ y): "y -> x", FULL2 ^ x: "NOT x", (FULL2 ^ x) | y: "x -> y", FULL2 ^ (x & y): "NAND", FULL2: "TRUE"}
print(f"x = {x:04b}, y = {y:04b} (bit i is the output on row i)")
print("all 16 two-input functions named:", len(names) == 16)

nand = lambda a, b: FULL2 ^ (a & b)
cost = {x: 0, y: 0}
level = {frozenset([x, y])}                 # every circuit so far, as the set of functions it has computed
for gates in range(1, 7):
    nxt = set()
    for have in level:
        for a, b in itertools.combinations_with_replacement(sorted(have), 2):
            f = nand(a, b)
            if f not in have:
                nxt.add(have | {f})
                cost.setdefault(f, gates)   # breadth-first, so the first time is the fewest gates
    level = nxt
rows = sorted(({"function": names[f], "truth table": f"{f:04b}", "NAND gates": c} for f, c in cost.items()), key=lambda r: r["NAND gates"])
print(pd.DataFrame(rows).to_string(index=False))
print(f"\nfunctions reachable from NAND alone: {len(cost)} of 16")
```

```output
x = 1010, y = 1100 (bit i is the output on row i)
all 16 two-input functions named: True
    function truth table  NAND gates
           x        1010           0
           y        1100           0
       NOT x        0101           1
        NAND        0111           1
       NOT y        0011           1
     x AND y        1000           2
      x -> y        1101           2
      y -> x        1011           2
        TRUE        1111           2
      x OR y        1110           3
 NOT x AND y        0100           3
       FALSE        0000           3
 x AND NOT y        0010           3
         NOR        0001           4
     x XOR y        0110           4
XNOR (x = y)        1001           5

functions reachable from NAND alone: 16 of 16
```

All 16 functions of two inputs are reachable from NAND alone, so NAND is functionally complete. The costs show the structure. NOT x is x NAND x, one gate; AND is a NAND followed by a NOT, two gates; OR is NAND applied to the two negated inputs, three gates. The constants come out too: x NAND (NOT x) is always TRUE, two gates, and FALSE is its negation, three. XOR needs 4 gates, and only because the circuit can share: the first gate, n = x NAND y, feeds two more gates, x NAND n and y NAND n, whose NAND is x XOR y. Written as a formula without sharing, n would have to be built twice. XNOR is the most expensive two-input function, at 5 gates, an XOR followed by a NOT. Even for two inputs the search had to try thousands of partial circuits, and finding minimum circuits for larger functions is a hard search problem. With integers as truth tables, though, every equivalence is a single comparison.

::: challenge Truth table as an integer [easy]
Write `truth_table(f, n)` returning the integer whose bit i is f applied to the n bits of i, with bit 0 of i as the first argument: f(bit0, bit1, …, bit(n−1)), each 0 or 1, returning a truthy or falsy value.
```python starter
def truth_table(f, n):
    return sum(1 << i for i in range(n) if f(*[(i >> k) & 1 for k in range(n)]))
```
```python solution
def truth_table(f, n):
    return sum(1 << i for i in range(1 << n) if f(*[(i >> k) & 1 for k in range(n)]))
```
```python test
assert truth_table(lambda a, b: a and b, 2) == 0b1000, "AND is true only on row 3."
assert truth_table(lambda a, b: a or b, 2) == 0b1110, "OR is false only on row 0."
assert truth_table(lambda a, b, c: (a + b + c) % 2, 3) == 0b10010110, "Three-input parity."
"SUCCESS: You turned a truth table into a number."
```
Hint: there are 2ⁿ rows, numbered 0 to 2ⁿ − 1, not n.
:::

## 2. The laws, checked

Boolean algebra has laws much like ordinary algebra, plus some surprises. *And* and *or* are commutative and associative, and each distributes over the other: x(y + z) = xy + xz as in ordinary algebra, but also x + yz = (x + y)(x + z), which fails for numbers. **De Morgan's laws** turn a negated *and* into an *or* of negations and vice versa. **Absorption**, x + xy = x, has no numerical counterpart. Each law is an identity between two functions, so with truth tables as integers each one is checked by a single comparison over all rows. The same check exposes plausible but false laws, such as "not (x xor y) = not x xor not y".

::: math
\[ \overline{x \wedge y} = \bar x \vee \bar y, \quad \overline{x \vee y} = \bar x \wedge \bar y, \quad x \vee (y \wedge z) = (x \vee y) \wedge (x \vee z), \quad x \vee (x \wedge y) = x \]
In code: check ten laws over three variables with bitwise operations; for any that fail, print the rows where the two sides differ.
:::

Predict before running: is xor distributive over and, x ⊕ (y ∧ z) = (x ⊕ y) ∧ (x ⊕ z)?

```python type
(a, b, c), FULL3 = variables(3)
NOT = lambda f: FULL3 ^ f
laws = {
    "De Morgan: ~(a&b) = ~a|~b": (NOT(a & b), NOT(a) | NOT(b)),
    "De Morgan: ~(a|b) = ~a&~b": (NOT(a | b), NOT(a) & NOT(b)),
    "and distributes: a&(b|c) = a&b | a&c": (a & (b | c), (a & b) | (a & c)),
    "or distributes: a|(b&c) = (a|b)&(a|c)": (a | (b & c), (a | b) & (a | c)),
    "absorption: a|(a&b) = a": (a | (a & b), a),
    "absorption: a&(a|b) = a": (a & (a | b), a),
    "and distributes over xor: a&(b^c) = a&b ^ a&c": (a & (b ^ c), (a & b) ^ (a & c)),
    "consensus: ab | ~ac | bc = ab | ~ac": ((a & b) | (NOT(a) & c) | (b & c), (a & b) | (NOT(a) & c)),
    "FALSE? ~(a^b) = ~a ^ ~b": (NOT(a ^ b), NOT(a) ^ NOT(b)),
    "FALSE? a^(b&c) = (a^b)&(a^c)": (a ^ (b & c), (a ^ b) & (a ^ c)),
}
for name, (lhs, rhs) in laws.items():
    if lhs == rhs:
        print(f"holds   {name}")
    else:
        bad = [i for i in range(8) if ((lhs ^ rhs) >> i) & 1]
        print(f"FAILS   {name}: differs on rows (a,b,c) = {[(i & 1, (i >> 1) & 1, (i >> 2) & 1) for i in bad]}")
```

```output
holds   De Morgan: ~(a&b) = ~a|~b
holds   De Morgan: ~(a|b) = ~a&~b
holds   and distributes: a&(b|c) = a&b | a&c
holds   or distributes: a|(b&c) = (a|b)&(a|c)
holds   absorption: a|(a&b) = a
holds   absorption: a&(a|b) = a
holds   and distributes over xor: a&(b^c) = a&b ^ a&c
holds   consensus: ab | ~ac | bc = ab | ~ac
FAILS   FALSE? ~(a^b) = ~a ^ ~b: differs on rows (a,b,c) = [(0, 0, 0), (1, 0, 0), (0, 1, 0), (1, 1, 0), (0, 0, 1), (1, 0, 1), (0, 1, 1), (1, 1, 1)]
FAILS   FALSE? a^(b&c) = (a^b)&(a^c): differs on rows (a,b,c) = [(1, 1, 0), (1, 0, 1)]
```

All the standard laws hold on every row: both De Morgan laws, distribution of *and* over *or* and of *or* over *and*, both absorption laws and the **consensus theorem**, which says the term bc is redundant whenever ab and āc are present, since b and c together cover both cases of a. *And* also distributes over *xor*, which makes {0, 1} with *xor* as addition and *and* as multiplication into arithmetic modulo 2, used in error-correcting codes and cryptography. The two false laws fail. "Not" of an xor is not the xor of the nots, which differ on every row, since negating both inputs leaves an xor unchanged. *Xor* does not distribute over *and*, and the failing rows show exactly which inputs break it. A plausible algebraic step that has not been checked is the commonest source of logic bugs.

## 3. Normal forms

Every Boolean function can be written in two standard ways. Its **disjunctive normal form** (DNF) is an OR of **minterms**, one for each row where the output is 1, each minterm being the AND of every variable or its negation that picks out that row. Its **conjunctive normal form** (CNF) is an AND of **maxterms**, one for each row where the output is 0, each ruling out that row. Both can be read straight off the truth table, which is why AND, OR and NOT are complete. But the normal forms can be enormous. The parity function, which is 1 when an odd number of inputs are 1, needs all 2ⁿ⁻¹ of its minterms in any DNF: no two of its true rows can share a smaller term, because changing any one input flips the output. Much shorter formulas exist using xor, so the choice of gates matters.

::: math
\[ f = \bigvee_{i:\,f(i) = 1} m_i, \quad m_i = \bigwedge_k \ell_k, \;\; \ell_k = \begin{cases} x_k & \text{bit}_k(i) = 1 \\ \bar x_k & \text{bit}_k(i) = 0 \end{cases}; \qquad \text{parity}_n \text{ needs } 2^{n-1} \text{ terms in DNF} \]
In code: build the DNF and CNF of the three-input majority function as strings and verify each by evaluating it back into a truth table; then count the minterms of parity for n = 2 to 10, and check that its smallest possible DNF cannot merge any two of them.
:::

Predict before running: the majority of three inputs is 1 when at least two are 1. How many minterms does its DNF have?

```python type
def literal(k, positive):
    return f"x{k}" if positive else f"~x{k}"

def dnf(table, n):
    return " | ".join("(" + " & ".join(literal(k, (i >> k) & 1) for k in range(n)) + ")"
                      for i in range(1 << n) if (table >> i) & 1) or "FALSE"

def cnf(table, n):
    return " & ".join("(" + " | ".join(literal(k, not (i >> k) & 1) for k in range(n)) + ")"
                      for i in range(1 << n) if not (table >> i) & 1) or "TRUE"

def evaluate(expr, n):
    xs, full = variables(n)
    env = {f"x{k}": xs[k] for k in range(n)}
    code = re.sub(r"~(x\d+)", r"(FULL ^ \1)", expr)      # ~x3 becomes (FULL ^ x3), keeping precedence right
    return eval(code, {"FULL": full, **env})

(x0, x1, x2), F3 = variables(3)
majority = (x0 & x1) | (x0 & x2) | (x1 & x2)
print("majority truth table:", f"{majority:08b}")
print("DNF:", dnf(majority, 3)); print("CNF:", cnf(majority, 3))
print("both evaluate back to the same table:", evaluate(dnf(majority, 3), 3) == majority == evaluate(cnf(majority, 3), 3))

rows = []
for n in range(2, 11):
    xs, full = variables(n)
    parity = 0
    for v in xs:
        parity ^= v
    minterms = [i for i in range(1 << n) if (parity >> i) & 1]
    mergeable = any(bin(i ^ j).count("1") == 1 for i, j in itertools.combinations(minterms[:64], 2))
    rows.append({"n": n, "parity minterms": len(minterms), "2^(n-1)": 2 ** (n - 1), "any two differ in one bit (mergeable)": mergeable})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
majority truth table: 11101000
DNF: (x0 & x1 & ~x2) | (x0 & ~x1 & x2) | (~x0 & x1 & x2) | (x0 & x1 & x2)
CNF: (x0 | x1 | x2) & (~x0 | x1 | x2) & (x0 | ~x1 | x2) & (x0 | x1 | ~x2)
both evaluate back to the same table: True
 n  parity minterms  2^(n-1)  any two differ in one bit (mergeable)
 2                2        2                                  False
 3                4        4                                  False
 4                8        8                                  False
 5               16       16                                  False
 6               32       32                                  False
 7               64       64                                  False
 8              128      128                                  False
 9              256      256                                  False
10              512      512                                  False
```

The majority function has four minterms, one for each row with at least two 1s, and four maxterms, one for each row with at most one 1. Both strings, evaluated back with bitwise operations, give the same truth table as the original. The DNF has 12 literals, while the formula x₀x₁ + x₀x₂ + x₁x₂ needs only 6: normal forms are a starting point, not an answer. Parity is the extreme case. Its minterm count doubles with every input, 512 for ten inputs, and no two of its minterms differ in only one variable, so none can be merged into a shorter term. Any DNF for parity is therefore exponentially long, while a chain of n − 1 xor gates computes it. That is one of the first examples of a lower bound in circuit complexity: the restriction to AND, OR and NOT in two layers provably costs exponential size for some functions.

## 4. Simplifying: Quine–McCluskey

Two minterms that differ in one variable merge into a shorter term: x̄₀x₁x₂ + x₀x₁x₂ = x₁x₂. Repeating the merging until no more is possible yields the **prime implicants**, the terms that cannot be shortened further. A minimal DNF then picks the fewest prime implicants that together cover every true row. This is the **Quine–McCluskey** method; a Karnaugh map does the same merging by eye for up to four or five variables. Real designs often have **don't-care** rows, inputs that can never occur, and treating them as 0 or 1, whichever helps, gives smaller circuits. A seven-segment display decoder is the classic example: its inputs are four bits representing a digit from 0 to 9, so the six codes 10–15 never occur.

::: math
\[ \bar x_0 x_1 x_2 \vee x_0 x_1 x_2 = x_1 x_2, \qquad \text{prime implicant: a term that implies } f \text{ and cannot lose a literal}, \qquad f = \text{cover of all true rows by prime implicants} \]
In code: implement prime-implicant generation by repeated merging and a cover that takes essential primes first and then the term covering the most remaining rows; apply it to segment a of a seven-segment display (lit for digits 0, 2, 3, 5, 6, 7, 8, 9), first treating codes 10–15 as off and then as don't-cares; compare the number of terms and literals with the raw DNF and verify each result.
:::

Predict before running: how much will allowing the six impossible codes shrink the circuit?

```python type
def prime_implicants(ones, n):
    terms = {(m, 0) for m in ones}                 # (value bits, mask of eliminated variables)
    primes = set()
    while terms:
        merged, used = set(), set()
        for (v1, m1), (v2, m2) in itertools.combinations(terms, 2):
            d = v1 ^ v2
            if m1 == m2 and d and d & (d - 1) == 0:
                merged.add((v1 & ~d, m1 | d)); used |= {(v1, m1), (v2, m2)}
        primes |= terms - used
        terms = merged
    return primes

def covers(term, m):
    v, mask = term
    return (m & ~mask) == v

def minimal_cover(primes, required):
    chosen, left = [], set(required)
    for m in sorted(required):                      # essential primes: the only cover of some row
        options = [p for p in primes if covers(p, m)]
        if len(options) == 1 and options[0] not in chosen:
            chosen.append(options[0])
    left -= {m for m in required if any(covers(p, m) for p in chosen)}
    while left:
        best = max(primes, key=lambda p: sum(covers(p, m) for m in left))
        chosen.append(best); left -= {m for m in left if covers(best, m)}
    return chosen

letters = "ABCD"                                    # A = 8s bit, ..., D = 1s bit
def term_str(term, n=4):
    v, mask = term
    return "".join(letters[n - 1 - k] + ("" if (v >> k) & 1 else "'") for k in reversed(range(n)) if not (mask >> k) & 1) or "1"

segment_a = [0, 2, 3, 5, 6, 7, 8, 9]
dont_care = list(range(10, 16))
for label, allowed in (("codes 10-15 off", []), ("codes 10-15 don't care", dont_care)):
    primes = prime_implicants(segment_a + allowed, 4)
    cover = minimal_cover(primes, segment_a)
    ok = all((any(covers(t, m) for t in cover)) == (m in segment_a) for m in range(10))
    literals = sum(4 - bin(t[1]).count("1") for t in cover)
    print(f"{label:24s}: a = {' + '.join(term_str(t) for t in sorted(cover))}")
    print(f"{'':26s}{len(cover)} terms, {literals} literals, correct on digits 0-9: {ok}")
print(f"raw DNF: {len(segment_a)} minterms, {4 * len(segment_a)} literals")
```

```output
codes 10-15 off         : a = A'B'D' + A'C + A'BD + AB'C'
                          4 terms, 11 literals, correct on digits 0-9: True
codes 10-15 don't care  : a = B'D' + C + BD + A
                          4 terms, 6 literals, correct on digits 0-9: True
raw DNF: 8 minterms, 32 literals
```

The raw DNF needs eight minterms with 32 literals. Merging with codes 10–15 treated as off gives four terms with 11 literals, already a large saving. Allowing the don't-cares shrinks it further, to the textbook a = A + C + BD + B'D' with only six literals: the single letter A covers digits 8 and 9 because codes 10–15, which A would also switch on, never occur. Both covers light segment a exactly for the right digits. The cover step used here picks essential prime implicants first and then greedy choices, which is usually but not always minimal. Finding the true minimum is a set-cover problem, NP-hard in general. Modern logic-synthesis tools use heuristics like this on functions with hundreds of inputs.

## 5. Building an adder from gates

Addition is a Boolean function. Adding two bits gives a sum bit s = a ⊕ b and a carry c = a ∧ b, a **half adder**. Adding two bits and an incoming carry gives s = a ⊕ b ⊕ c_in and c_out = majority(a, b, c_in), a **full adder**, built from two half adders and an OR. Chaining n full adders, each passing its carry to the next, makes a **ripple-carry adder** for n-bit numbers. Its weakness is speed. The last sum bit cannot settle until the carry has rippled through every stage, so the delay grows in proportion to n. Faster designs (carry-lookahead adders) compute the carries in parallel with more gates, a trade-off between size and depth that runs through all of circuit design.

::: math
\[ s = a \oplus b \oplus c_{\text{in}}, \qquad c_{\text{out}} = ab \vee c_{\text{in}}(a \oplus b), \qquad \text{ripple delay} \propto n \]
In code: build a full adder from AND, OR and XOR, verify it on all 8 rows, chain eight of them into an 8-bit adder, and check it against Python's integer addition for all 65,536 pairs of 8-bit numbers; then count gates and the longest chain of gates a signal passes through.
:::

Predict before running: the 8-bit adder uses 8 full adders of 5 gates each. How many gate delays does the worst-case carry pass through?

```python type
def full_adder(a, b, cin):
    p = a ^ b                    # propagate
    return p ^ cin, (a & b) | (cin & p)

rows = [(a, b, c, *full_adder(a, b, c)) for a, b, c in itertools.product((0, 1), repeat=3)]
print(pd.DataFrame(rows, columns=["a", "b", "cin", "sum", "cout"]).to_string(index=False))
print("full adder matches a + b + cin = 2 cout + sum on every row:", all(a + b + c == 2 * co + s for a, b, c, s, co in rows))

def ripple_add(A, B, n=8):
    carry, total = 0, 0
    for k in range(n):
        s, carry = full_adder((A >> k) & 1, (B >> k) & 1, carry)
        total |= s << k
    return total | (carry << n)

errors = sum(ripple_add(A, B) != A + B for A in range(256) for B in range(256))
print(f"\n8-bit ripple adder checked on all 65,536 pairs: {errors} errors")

# gate depth: the carry path through one full adder is XOR (for p), AND, OR in the worst case
depth = {"a,b inputs": 0}
carry_depth, sum_depths = 0, []
for k in range(8):
    p_depth = 1                                   # p = a ^ b, ready after one gate
    sum_depths.append(max(p_depth, carry_depth) + 1)
    carry_depth = max(1, max(carry_depth, p_depth) + 1) + 1   # (a&b) | (cin & p)
print(f"gates: {8 * 5}; worst-case depth of the final carry: {carry_depth} gate delays; of the top sum bit: {sum_depths[-1]}")
print("with 64 bits the final carry would take", 2 * 64 + 1, "gate delays, against about", 2 * math.ceil(math.log2(64)) + 2, "for a carry-lookahead tree")
```

```output
 a  b  cin  sum  cout
 0  0    0    0     0
 0  0    1    1     0
 0  1    0    1     0
 0  1    1    0     1
 1  0    0    1     0
 1  0    1    0     1
 1  1    0    0     1
 1  1    1    1     1
full adder matches a + b + cin = 2 cout + sum on every row: True

8-bit ripple adder checked on all 65,536 pairs: 0 errors
gates: 40; worst-case depth of the final carry: 17 gate delays; of the top sum bit: 16
with 64 bits the final carry would take 129 gate delays, against about 14 for a carry-lookahead tree
```

The full adder's sum and carry satisfy a + b + c_in = 2c_out + s on every row, which is exactly the definition of adding three bits. Chained eight times, the adder agrees with Python's integer addition on all 65,536 pairs of 8-bit numbers, with no errors: a complete proof by enumeration, which is how hardware designers verify small blocks. The ripple design uses only 40 gates, but its final carry passes through 17 gate delays: one XOR to form the propagate signals, then an AND and an OR in every stage. At 64 bits that becomes 129 delays, too slow for a processor running billions of cycles per second, so real processors use carry-lookahead or similar trees that compute all the carries in a number of delays that grows with log₂ n, at the cost of more gates. The next lesson moves from truth values to collections of objects: sets and their operations, whose algebra turns out to be this same Boolean algebra.

::: challenge A ripple-carry adder on bit lists [medium]
Write `add_bits(a_bits, b_bits)` returning the list of sum bits of two equal-length bit lists, least significant bit first, including the final carry as an extra last bit. Use a full adder at each position: s = a ⊕ b ⊕ c and carry = ab ∨ c(a ⊕ b).
```python starter
def add_bits(a_bits, b_bits):
    return [a ^ b for a, b in zip(a_bits, b_bits)] + [0]
```
```python solution
def add_bits(a_bits, b_bits):
    out, carry = [], 0
    for a, b in zip(a_bits, b_bits):
        p = a ^ b
        out.append(p ^ carry)
        carry = (a & b) | (carry & p)
    return out + [carry]
```
```python test
assert add_bits([1, 1, 0], [1, 0, 0]) == [0, 0, 1, 0], "3 + 1 = 4."
assert add_bits([1, 1, 1, 1], [1, 0, 0, 0]) == [0, 0, 0, 0, 1], "15 + 1 = 16 needs the final carry."
_bits = lambda v, n: [(v >> k) & 1 for k in range(n)]
assert all(add_bits(_bits(p, 5), _bits(q, 5)) == _bits(p + q, 6) for p in range(32) for q in range(32)), "Must match integer addition on all 5-bit pairs."
"SUCCESS: You built a ripple-carry adder."
```
Hint: keep a carry variable that starts at 0, and update it after computing each sum bit.
:::

## Reference: truth tables and Boolean algebra

- Truth table as integer: bit i is the output on row i; bitwise &, |, ^ evaluate every row at once; 2^{2ⁿ} functions of n inputs.
- NAND alone is functionally complete; so are {AND, OR, NOT}; gate count with shared outputs is the true circuit size.
- Laws: De Morgan, both distributive laws, absorption, consensus; check identities by comparing truth tables.
- DNF = OR of minterms (true rows), CNF = AND of maxterms (false rows); parity needs 2ⁿ⁻¹ terms in DNF.
- Quine–McCluskey: merge terms differing in one variable into prime implicants, then cover; don't-cares can shrink circuits.
- Full adder: s = a ⊕ b ⊕ c, c_out = majority; ripple carry has delay ∝ n; carry-lookahead ∝ log n.

As a transfer task, design the logic for segment e of the seven-segment display (lit for digits 0, 2, 6 and 8) with and without don't-cares, build it from NAND gates only, and verify the NAND circuit against the truth table for all ten digits. The next lesson is sets and set operations.
