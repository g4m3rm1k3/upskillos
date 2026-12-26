# Automata and regular languages

What can a machine compute if it has only a fixed, finite memory? A **finite automaton** reads a string one symbol at a time, keeps nothing but its current **state**, one of finitely many, and at the end answers yes or no. It sounds feeble, yet automata are everywhere: in the lexer that splits source code into tokens, in regular-expression search, in network protocol handlers, vending machines, traffic lights and the control units of processors. The sets of strings that automata recognise, the **regular languages**, have three equivalent descriptions, as deterministic automata, as nondeterministic ones and as regular expressions, and a sharp limit: anything that requires counting without bound is beyond them.

This lesson builds deterministic automata, including one that tests divisibility of binary numbers using remainders; converts nondeterministic automata into deterministic ones and sees the number of states explode; checks a regular expression against an automaton and counts the strings of each length in a language with matrix powers; minimises automata by merging indistinguishable states; and proves that some languages, such as balanced brackets, are not regular.

Prerequisites: [modular arithmetic](#/notebook-lab?lesson=math-modular-arithmetic), [relations and equivalence classes](#/notebook-lab?lesson=math-relations), [sets](#/notebook-lab?lesson=math-sets) and [matrix multiplication](#/notebook-lab?lesson=math-matrix-multiplication). Run the demos in order: the first one imports the libraries the rest use.

## 1. Deterministic finite automata

A **deterministic finite automaton** (DFA) has a finite set of states, a start state, a set of accepting states and a **transition function** δ(q, a) giving the next state for each state q and symbol a. It reads the input left to right, following one transition per symbol, and accepts if it ends in an accepting state. The set of accepted strings is its **language**. The state is the machine's entire memory, so designing a DFA means deciding what must be remembered about the input so far. To decide whether a binary number is divisible by 3, remember only its remainder mod 3. Reading another bit doubles the number and adds the bit, so the remainder r becomes (2r + bit) mod 3. Three states suffice, however long the number. To detect the substring 101, remember how much of it has just been seen.

::: math
\[ \delta: Q \times \Sigma \to Q, \qquad \text{binary divisibility by } m: \ \delta(r, b) = (2r + b) \bmod m, \quad \text{start } 0, \quad \text{accept } \{0\} \]
In code: build the divisibility automaton for any modulus and base, trace it on 1101, and check it against Python's own arithmetic on every binary string up to length 12 and on random decimal numbers; then build a four-state automaton for "contains 101" and check it on every string up to length 12.
:::

Predict before running: the automaton for divisibility by 7 in base 10 needs how many states, whatever the length of the number?

```python type
import itertools
import random
import re
import numpy as np
import pandas as pd

def run_dfa(delta, start, accept, s, trace=False):
    q, path = start, [start]
    for ch in s:
        q = delta[(q, ch)]
        path.append(q)
    if trace:
        print(f"  {s}: states {' -> '.join(map(str, path))}, {'accept' if q in accept else 'reject'}")
    return q in accept

def divisibility_dfa(m, base=2):
    digits = "0123456789"[:base]
    return {(r, d): (r * base + int(d)) % m for r in range(m) for d in digits}

div3 = divisibility_dfa(3)
print("transitions for divisibility by 3:", div3)
run_dfa(div3, 0, {0}, "1101", trace=True)
run_dfa(div3, 0, {0}, "1111", trace=True)
all_strings = ["".join(t) for n in range(1, 13) for t in itertools.product("01", repeat=n)]
print(f"agrees with int(s, 2) % 3 == 0 on all {len(all_strings):,} binary strings up to length 12: {all(run_dfa(div3, 0, {0}, s) == (int(s, 2) % 3 == 0) for s in all_strings)}")
div7 = divisibility_dfa(7, base=10)
rng = random.Random(1)
nums = [str(rng.randrange(10 ** 40)) for _ in range(2000)]
print(f"divisibility by 7 in base 10 with {len({q for q, _ in div7})} states agrees on 2,000 forty-digit numbers: {all(run_dfa(div7, 0, {0}, s) == (int(s) % 7 == 0) for s in nums)}")

contains101 = {(0, "0"): 0, (0, "1"): 1,       # state = length of the longest suffix that starts 101
               (1, "0"): 2, (1, "1"): 1,
               (2, "0"): 0, (2, "1"): 3,
               (3, "0"): 3, (3, "1"): 3}
run_dfa(contains101, 0, {3}, "1001011", trace=True)
print(f"'contains 101' automaton agrees with Python's 'in' on every string up to length 12: {all(run_dfa(contains101, 0, {3}, s) == ('101' in s) for s in all_strings)}")
```

```output
transitions for divisibility by 3: {(0, '0'): 0, (0, '1'): 1, (1, '0'): 2, (1, '1'): 0, (2, '0'): 1, (2, '1'): 2}
  1101: states 0 -> 1 -> 0 -> 0 -> 1, reject
  1111: states 0 -> 1 -> 0 -> 1 -> 0, accept
agrees with int(s, 2) % 3 == 0 on all 8,190 binary strings up to length 12: True
divisibility by 7 in base 10 with 7 states agrees on 2,000 forty-digit numbers: True
  1001011: states 0 -> 1 -> 2 -> 0 -> 1 -> 2 -> 3 -> 3, accept
'contains 101' automaton agrees with Python's 'in' on every string up to length 12: True
```

On 1101, which is 13, the divisibility automaton moves through the states 0, 1, 0, 0, 1, the remainders of the prefixes 1, 11, 110 and 1101 (that is, 1, 3, 6 and 13) mod 3, and rejects. On 1111, which is 15, it ends in state 0 and accepts. It agrees with Python's arithmetic on all 8,190 binary strings up to length 12, and the base-10 version for 7, with just 7 states, agrees on forty-digit numbers that are far too long for a person to check by hand. The machine never stores the number, only its remainder, which is all that divisibility depends on. The "contains 101" automaton remembers how much of the pattern it has just seen: nothing, "1" or "10". Once it has seen 101 it moves to state 3 and stays there. On 1001011 it reaches state 3 at the sixth symbol. This is exactly the structure that text-search tools build for a fixed pattern.

::: challenge Running an automaton [easy]
Write `accepts(delta, start, accepting, s)` where `delta` is a dict from (state, symbol) pairs to states. Starting in `start`, follow one transition per symbol of the string `s`, and return True if the final state is in the set `accepting`.
```python starter
def accepts(delta, start, accepting, s):
    return start in accepting
```
```python solution
def accepts(delta, start, accepting, s):
    q = start
    for ch in s:
        q = delta[(q, ch)]
    return q in accepting
```
```python test
_even_a = {("e", "a"): "o", ("e", "b"): "e", ("o", "a"): "e", ("o", "b"): "o"}
assert accepts(_even_a, "e", {"e"}, "") and accepts(_even_a, "e", {"e"}, "abba"), "Even numbers of a."
assert not accepts(_even_a, "e", {"e"}, "ab") and not accepts(_even_a, "e", {"e"}, "aaab"), "Odd numbers of a."
_d3 = {(r, b): (2 * r + int(b)) % 3 for r in range(3) for b in "01"}
assert all(accepts(_d3, 0, {0}, format(_n, "b")) == (_n % 3 == 0) for _n in range(1, 500)), "Divisibility by 3."
"SUCCESS: You ran a finite automaton."
```
Hint: keep one variable for the current state and replace it with `delta[(q, ch)]` for each symbol.
:::

## 2. Nondeterminism and the subset construction

A **nondeterministic automaton** (NFA) may have several possible moves for a state and symbol, or none. It accepts if *some* sequence of choices ends in an accepting state, as if it could guess correctly. NFAs are often much easier to design. For "the k-th symbol from the end is 1", an NFA waits in its start state, guesses when it is reading that symbol, and then checks that exactly k − 1 more symbols follow, using k + 1 states. A computer can simulate an NFA by tracking the *set* of states it could be in. The **subset construction** turns that into a DFA whose states are those sets, so NFAs recognise no more languages than DFAs. But the cost can be exponential. For "k-th from the end", the DFA must remember the last k symbols, and it needs 2^k states. The **Myhill–Nerode** argument proves that no DFA can do with fewer: any two different strings of length k disagree at some position, and appending the right number of 0s brings that position to k-th from the end, where one is accepted and the other is not, so they must lead to different states.

::: math
\[ \text{NFA } N \;\to\; \text{DFA with states } S \subseteq Q_N, \quad \delta'(S, a) = \bigcup_{q \in S} \delta(q, a), \qquad L_k = \{ w : w_{|w|-k+1} = 1 \}: \ k + 1 \text{ NFA states}, \ 2^k \text{ DFA states} \]
In code: build the NFA for "k-th symbol from the end is 1", apply the subset construction and count the reachable sets for k = 1 to 10; check the resulting DFA on random strings; and verify the Myhill–Nerode argument by finding a distinguishing suffix for every pair of strings of length 8.
:::

Predict before running: for k = 10, how many states does the deterministic automaton need, compared with 11 for the nondeterministic one?

```python type
def kth_from_end_nfa(k):
    delta = {(0, "0"): {0}, (0, "1"): {0, 1}}
    for i in range(1, k):
        delta[(i, "0")] = {i + 1}
        delta[(i, "1")] = {i + 1}
    return delta, 0, {k}

def subset_construction(nfa_delta, start, accept, alphabet="01"):
    start_set = frozenset([start])
    dfa, todo, seen = {}, [start_set], {start_set}
    while todo:
        S = todo.pop()
        for a in alphabet:
            T = frozenset(q2 for q in S for q2 in nfa_delta.get((q, a), ()))
            dfa[(S, a)] = T
            if T not in seen:
                seen.add(T); todo.append(T)
    return dfa, start_set, {S for S in seen if S & accept}, seen

rows = []
rng2 = random.Random(2)
for k in range(1, 11):
    nfa, s0, acc = kth_from_end_nfa(k)
    dfa, d0, dacc, states = subset_construction(nfa, s0, acc)
    tests = ["".join(rng2.choice("01") for _ in range(rng2.randint(k, 30))) for _ in range(300)]
    ok = all(run_dfa(dfa, d0, dacc, s) == (s[-k] == "1") for s in tests)
    rows.append({"k": k, "NFA states": k + 1, "DFA states (reachable subsets)": len(states), "2^k": 2 ** k, "DFA correct on 300 strings": ok})
print(pd.DataFrame(rows).to_string(index=False))

k = 8
nfa, s0, acc = kth_from_end_nfa(k)
dfa, d0, dacc, _ = subset_construction(nfa, s0, acc)
words = ["".join(t) for t in itertools.product("01", repeat=k)]
def distinguishing_suffix(u, v):
    i = next(j for j in range(k) if u[j] != v[j])
    return "0" * i
pairs_ok = all(run_dfa(dfa, d0, dacc, u + distinguishing_suffix(u, v)) != run_dfa(dfa, d0, dacc, v + distinguishing_suffix(u, v))
               for u, v in itertools.combinations(words, 2))
print(f"\nk = 8: all {len(words) * (len(words) - 1) // 2:,} pairs of length-8 strings are told apart by a suffix of 0s: {pairs_ok}, so no DFA has fewer than {len(words)} states")
```

```output
 k  NFA states  DFA states (reachable subsets)  2^k  DFA correct on 300 strings
 1           2                               2    2                        True
 2           3                               4    4                        True
 3           4                               8    8                        True
 4           5                              16   16                        True
 5           6                              32   32                        True
 6           7                              64   64                        True
 7           8                             128  128                        True
 8           9                             256  256                        True
 9          10                             512  512                        True
10          11                            1024 1024                        True

k = 8: all 32,640 pairs of length-8 strings are told apart by a suffix of 0s: True, so no DFA has fewer than 256 states
```

The nondeterministic automaton grows by one state for each step of k, but the subset construction produces exactly 2^k reachable sets: 2 for k = 1, 1,024 for k = 10. Each deterministic state is the set of positions the guessing machine might be at, which amounts to remembering the last k symbols, and the deterministic machine answers correctly on every random test string. The Myhill–Nerode check shows that the blow-up is not the construction's fault. All 32,640 pairs of strings of length 8 are told apart by appending a run of 0s that moves their first difference to the 8th position from the end. So any deterministic automaton must send all 256 strings to different states. Nondeterminism adds no recognising power, but it can make a description exponentially shorter, which is why regular-expression engines often simulate the set of NFA states directly instead of building the full DFA.

## 3. Regular expressions and counting

A **regular expression** describes a language with three operations: union (a|b), concatenation (ab) and repetition (a*, any number of copies, including none). **Kleene's theorem** (1956) says regular expressions describe exactly the languages recognised by finite automata. Each operation can be built from automata, and each automaton can be turned into an expression by eliminating states one at a time. The divisible-by-3 automaton, converted this way, gives the expression (0|1(01*0)*1)*. Automata also count. If A is the matrix whose entry A[i][j] is the number of symbols leading from state i to state j, then (Aⁿ)[start][q] counts the strings of length n leading to q. The number of strings of length n in a regular language is therefore a sum of entries of Aⁿ, and it grows like λⁿ, where λ is the largest eigenvalue of A. For binary strings with no two 1s in a row the counts are Fibonacci numbers and λ is the golden ratio.

::: math
\[ \#\{w \in L : |w| = n\} = e_{\text{start}}^{\top} A^n \mathbf{1}_{F}, \qquad A_{ij} = \#\{a : \delta(i, a) = j\}, \qquad \text{growth} \sim \lambda_{\max}(A)^n \]
In code: check the expression (0|1(01*0)*1)* against the divisibility automaton on every binary string up to length 14; count strings with no "11" by matrix powers and compare with brute force and Fibonacci numbers; and count, for length 100, the strings avoiding "101" and the multiples of 3.
:::

Predict before running: about what fraction of binary strings of length 100 avoid the pattern 101?

```python type
pattern = re.compile(r"(0|1(01*0)*1)*")
strings14 = ["".join(t) for n in range(1, 15) for t in itertools.product("01", repeat=n)]
print(f"(0|1(01*0)*1)* matches exactly the multiples of 3 among {len(strings14):,} strings up to length 14: "
      f"{all((pattern.fullmatch(s) is not None) == (int(s, 2) % 3 == 0) for s in strings14)}")

def transfer_matrix(delta, states):
    idx = {q: i for i, q in enumerate(states)}
    A = np.zeros((len(states), len(states)), dtype=object)
    for (q, a), q2 in delta.items():
        A[idx[q], idx[q2]] += 1
    return A, idx

def count_strings(delta, states, start, accept, n):
    A, idx = transfer_matrix(delta, states)
    v = np.zeros(len(states), dtype=object); v[idx[start]] = 1
    for _ in range(n):
        v = v.dot(A)
    return sum(v[idx[q]] for q in accept)

no11 = {("a", "0"): "a", ("a", "1"): "b", ("b", "0"): "a", ("b", "1"): "dead", ("dead", "0"): "dead", ("dead", "1"): "dead"}
counts = [count_strings(no11, ["a", "b", "dead"], "a", {"a", "b"}, n) for n in range(1, 16)]
brute = [sum("11" not in "".join(t) for t in itertools.product("01", repeat=n)) for n in range(1, 16)]
print(f"\nstrings with no '11', lengths 1-15: {counts}\n  brute force agrees: {counts == brute}")
A_live = np.array([[1, 1], [1, 0]], dtype=float)
print(f"  ratio of successive counts at n = 15: {counts[-1] / counts[-2]:.6f};  largest eigenvalue {max(np.linalg.eigvals(A_live).real):.6f};  golden ratio {(1 + 5 ** 0.5) / 2:.6f}")

n100 = 100
avoid101 = count_strings(contains101, [0, 1, 2, 3], 0, {0, 1, 2}, n100)
mult3 = count_strings(div3, [0, 1, 2], 0, {0}, n100)
lam = max(abs(np.linalg.eigvals(np.array([[1, 1, 0], [0, 1, 1], [1, 0, 0]], dtype=float))))
print(f"\nlength 100: {avoid101:,} strings avoid '101', a fraction {avoid101 / 2 ** n100:.3e} of all 2^100;  growth rate {lam:.4f} per symbol")
print(f"length 100: {mult3:,} strings are multiples of 3;  equals (2^100 + 2) / 3: {mult3 == (2 ** n100 + 2) // 3}")
```

```output
(0|1(01*0)*1)* matches exactly the multiples of 3 among 32,766 strings up to length 14: True

strings with no '11', lengths 1-15: [2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597]
  brute force agrees: True
  ratio of successive counts at n = 15: 1.618034;  largest eigenvalue 1.618034;  golden ratio 1.618034

length 100: 3,369,330,132,830,154,403,868,732 strings avoid '101', a fraction 2.658e-06 of all 2^100;  growth rate 1.7549 per symbol
length 100: 422,550,200,076,076,467,165,567,735,126 strings are multiples of 3;  equals (2^100 + 2) / 3: True
```

The regular expression and the automaton accept exactly the same strings, all 32,766 of them up to length 14, as Kleene's theorem promises: the expression reads "any number of 0s, or of excursions that start with 1, wander between the other two states and return with 1". The counts of strings with no two 1s in a row are 2, 3, 5, 8, 13, …, Fibonacci numbers, matching brute force, and the ratio of successive counts approaches the golden ratio 1.618, the largest eigenvalue of the automaton's matrix. Counting by matrix powers handles length 100 instantly, where brute force would need 2¹⁰⁰ strings. Strings avoiding 101 grow like 1.7549ⁿ instead of 2ⁿ, so only about one string of length 100 in 376,000 avoids the pattern, which is why random long strings contain every short pattern. Multiples of 3 make up a third of the strings, as expected: the count is exactly (2¹⁰⁰ + 2)/3, counting the all-zero string as the multiple 0.

::: challenge Counting accepted strings [medium]
Write `count_accepted(delta, start, accepting, alphabet, n)` returning the number of strings of length exactly n over `alphabet` that the automaton accepts. Do not list the strings: keep a dict from each state to the number of strings of the current length reaching it, and update it n times.
```python starter
def count_accepted(delta, start, accepting, alphabet, n):
    return len(alphabet) ** n // 2
```
```python solution
def count_accepted(delta, start, accepting, alphabet, n):
    ways = {start: 1}
    for _ in range(n):
        nxt = {}
        for q, c in ways.items():
            for a in alphabet:
                q2 = delta[(q, a)]
                nxt[q2] = nxt.get(q2, 0) + c
        ways = nxt
    return sum(c for q, c in ways.items() if q in accepting)
```
```python test
import itertools as _it
_no11 = {("a", "0"): "a", ("a", "1"): "b", ("b", "0"): "a", ("b", "1"): "x", ("x", "0"): "x", ("x", "1"): "x"}
assert [count_accepted(_no11, "a", {"a", "b"}, "01", _n) for _n in range(1, 8)] == [2, 3, 5, 8, 13, 21, 34], "Fibonacci counts."
assert count_accepted(_no11, "a", {"a", "b"}, "01", 0) == 1, "The empty string."
_d3 = {(r, b): (2 * r + int(b)) % 3 for r in range(3) for b in "01"}
assert count_accepted(_d3, 0, {0}, "01", 10) == sum(int("".join(_t), 2) % 3 == 0 for _t in _it.product("01", repeat=10)), "Multiples of 3."
assert count_accepted(_no11, "a", {"a", "b"}, "01", 90) == 7540113804746346429, "Length 90 needs counting, not listing."
"SUCCESS: You counted the strings in a regular language."
```
Hint: start with `{start: 1}`; at each step, every count c in state q adds c to the state `delta[(q, a)]` for each symbol a.
:::

## 4. Minimising automata

Different automata can recognise the same language, and every regular language has a unique smallest DFA. Two states are **equivalent** if every suffix leads both to acceptance or both to rejection, and merging equivalent states never changes the language. **Moore's algorithm** finds them by refinement. Start by splitting the states into accepting and rejecting. Then split any group whose members, on some symbol, move into different groups. Repeat until nothing changes, and each final group becomes one state. For divisibility, the remainder automaton for m in base 2 has m states, but not all are always needed. Divisibility by 2 only depends on the last bit, so the remainder automaton for 6 contains redundancy. The minimal sizes follow a pattern: writing m = 2^k · j with j odd, the minimal automaton has j + k states.

::: math
\[ p \sim q \iff \forall w:\ \delta^*(p, w) \in F \Leftrightarrow \delta^*(q, w) \in F, \qquad \text{refine } P_{i+1}: p, q \text{ together iff together in } P_i \text{ and } \delta(p, a), \delta(q, a) \text{ together in } P_i \ \forall a \]
In code: implement Moore's algorithm and minimise the binary remainder automata for m = 1 to 16, comparing the minimal sizes with j + k; and build the product automaton for "divisible by 2 and by 3", with 6 states, and minimise it.
:::

Predict before running: how many states does the smallest automaton for binary multiples of 8 need?

```python type
def minimise(delta, start, accept, alphabet="01"):
    reach, stack = {start}, [start]
    while stack:
        q = stack.pop()
        for a in alphabet:
            if delta[(q, a)] not in reach:
                reach.add(delta[(q, a)]); stack.append(delta[(q, a)])
    group = {q: int(q in accept) for q in reach}
    while True:
        signature = {q: (group[q],) + tuple(group[delta[(q, a)]] for a in alphabet) for q in reach}
        ids = {}
        new_group = {q: ids.setdefault(signature[q], len(ids)) for q in sorted(reach, key=str)}
        if len(ids) == len(set(group.values())):
            return len(ids), new_group
        group = new_group

rows = []
for m in range(1, 17):
    size, groups = minimise(divisibility_dfa(m), 0, {0})
    k, j = 0, m
    while j % 2 == 0:
        j //= 2; k += 1
    rows.append({"m": m, "remainder states": m, "minimal states": size, "m = 2^k * j": f"2^{k} * {j}", "j + k": j + k})
table = pd.DataFrame(rows)
print(table.to_string(index=False))
print("minimal size equals j + k for every m:", bool((table["minimal states"] == table["j + k"]).all()))
print("merged groups for m = 6 (remainder -> group):", minimise(divisibility_dfa(6), 0, {0})[1])

d2, d3 = divisibility_dfa(2), divisibility_dfa(3)
product = {((r2, r3), b): (d2[(r2, b)], d3[(r3, b)]) for r2 in range(2) for r3 in range(3) for b in "01"}
size, groups = minimise(product, (0, 0), {(0, 0)})
print(f"\nproduct automaton for 'divisible by 2 and by 3': 6 states, minimal {size}; same as the minimal automaton for 6: {size == minimise(divisibility_dfa(6), 0, {0})[0]}")
```

```output
 m  remainder states  minimal states m = 2^k * j  j + k
 1                 1               1     2^0 * 1      1
 2                 2               2     2^1 * 1      2
 3                 3               3     2^0 * 3      3
 4                 4               3     2^2 * 1      3
 5                 5               5     2^0 * 5      5
 6                 6               4     2^1 * 3      4
 7                 7               7     2^0 * 7      7
 8                 8               4     2^3 * 1      4
 9                 9               9     2^0 * 9      9
10                10               6     2^1 * 5      6
11                11              11    2^0 * 11     11
12                12               5     2^2 * 3      5
13                13              13    2^0 * 13     13
14                14               8     2^1 * 7      8
15                15              15    2^0 * 15     15
16                16               5     2^4 * 1      5
minimal size equals j + k for every m: True
merged groups for m = 6 (remainder -> group): {0: 0, 1: 1, 2: 2, 3: 3, 4: 1, 5: 2}

product automaton for 'divisible by 2 and by 3': 6 states, minimal 4; same as the minimal automaton for 6: True
```

The refinement confirms the pattern for every m up to 16: odd moduli need all m remainders, while each factor of 2 costs only one extra state instead of doubling the count. Multiples of 8 need only 4 states, not 8, because divisibility by 8 depends only on the last three bits: the minimal automaton just counts trailing zeros up to three. For m = 6 the six remainders merge into four groups. Remainders 0 and 3 must stay apart, since 0 is accepting and 3 is not, but some pairs such as 1 and 4 behave identically on every suffix, because what matters is the remainder mod 3 and whether the last bit was 0. The product automaton for "divisible by 2 and by 3" is built by running both machines side by side, and it also minimises to 4 states, the same as for divisibility by 6. Products like this show that regular languages are closed under intersection, and swapping accepting and rejecting states shows they are closed under complement.

## 5. What automata cannot do

A DFA with k states cannot count past k. The language {aⁿbⁿ : n ≥ 0} of some a's followed by the same number of b's needs to remember n exactly. Among the k + 1 prefixes a⁰, a¹, …, aᵏ, two must lead to the same state, by the pigeonhole principle. Say aⁱ and aʲ with i ≠ j. Then aⁱbⁱ and aʲbⁱ also end in the same state, and the machine accepts both or rejects both, although only one belongs. So no DFA recognises the language: it is **not regular**. The same argument rules out balanced brackets, palindromes and arithmetic expressions with nested parentheses. These need a stack, which is the next level of machine, the **pushdown automaton**. The **Myhill–Nerode theorem** turns the argument into a test: a language is regular exactly when its prefixes fall into finitely many classes, where two prefixes are in the same class if exactly the same suffixes complete both into the language.

::: math
\[ L \text{ regular} \iff \text{the relation } u \equiv_L v \ (\forall w: uw \in L \Leftrightarrow vw \in L) \text{ has finitely many classes}, \qquad a^i \not\equiv a^j \text{ for } i \ne j \text{ in } \{a^n b^n\} \]
In code: estimate the number of Myhill–Nerode classes of several languages by grouping all prefixes up to length L by the set of suffixes up to length L that complete them, for growing L; and show a 6-state "best attempt" at aⁿbⁿ failing exactly where pigeonhole says it must.
:::

Predict before running: as L grows, how will the number of classes found for balanced brackets behave, compared with divisibility by 3?

```python type
def classes(member, alphabet, L):
    words = [""] + ["".join(t) for n in range(1, L + 1) for t in itertools.product(alphabet, repeat=n)]
    suffixes = words
    signatures = {frozenset(w for w in suffixes if member(u + w)) for u in words}
    return len(signatures)

def balanced(s):
    depth = 0
    for ch in s:
        depth += 1 if ch == "(" else -1
        if depth < 0:
            return False
    return depth == 0

languages = {
    "binary multiples of 3": (lambda s: s != "" and int(s, 2) % 3 == 0, "01"),
    "no '11'": (lambda s: "11" not in s, "01"),
    "a^n b^n": (lambda s: s == "a" * (len(s) // 2) + "b" * (len(s) // 2), "ab"),
    "balanced brackets": (balanced, "()"),
}
rows = []
for name, (member, alphabet) in languages.items():
    rows.append({"language": name, **{f"L = {L}": classes(member, alphabet, L) for L in (2, 4, 6, 8)}})
print(pd.DataFrame(rows).to_string(index=False))

k = 6
attempt = {}                                     # counts a's up to 5, then b's back down; state 6 = dead
for i in range(k):
    attempt[((("a", i)), "a")] = ("a", min(i + 1, k - 1))
    attempt[((("a", i)), "b")] = ("b", i - 1) if i > 0 else "dead"
    attempt[((("b", i)), "a")] = "dead"
    attempt[((("b", i)), "b")] = ("b", i - 1) if i > 0 else "dead"
attempt[("dead", "a")] = attempt[("dead", "b")] = "dead"
accept_states = {("a", 0), ("b", 0)}
def attempt_accepts(s):
    q = ("a", 0)
    for ch in s:
        q = attempt[(q, ch)]
    return q in accept_states
print(f"\na {k}-state counter (plus a dead state) on a^n b^n:")
for n in range(0, 9):
    good, bad = "a" * n + "b" * n, "a" * n + "b" * (n - 1) if n else "b"
    print(f"  n = {n}: accepts a^{n}b^{n}: {attempt_accepts(good)!s:5}   accepts the wrong a^{n}b^{max(n - 1, 0) if n else 1}: {attempt_accepts(bad)}")
```

```output
             language  L = 2  L = 4  L = 6  L = 8
binary multiples of 3      4      4      4      4
              no '11'      3      3      3      3
              a^n b^n      5      9     13     17
    balanced brackets      4      6      8     10

a 6-state counter (plus a dead state) on a^n b^n:
  n = 0: accepts a^0b^0: True    accepts the wrong a^0b^1: False
  n = 1: accepts a^1b^1: True    accepts the wrong a^1b^0: False
  n = 2: accepts a^2b^2: True    accepts the wrong a^2b^1: False
  n = 3: accepts a^3b^3: True    accepts the wrong a^3b^2: False
  n = 4: accepts a^4b^4: True    accepts the wrong a^4b^3: False
  n = 5: accepts a^5b^5: True    accepts the wrong a^5b^4: False
  n = 6: accepts a^6b^6: False   accepts the wrong a^6b^5: True
  n = 7: accepts a^7b^7: False   accepts the wrong a^7b^6: False
  n = 8: accepts a^8b^8: False   accepts the wrong a^8b^7: False
```

For the two regular languages the number of classes stops growing: binary multiples of 3 settle at a small fixed number (the three remainders, plus the empty prefix, which is not itself a multiple of 3), and "no 11" at 3 (last symbol 0, last symbol 1, or already failed). For aⁿbⁿ and balanced brackets the count keeps rising as L grows, because every extra level of unmatched a's or open brackets is a new class that must be remembered. By Myhill–Nerode, no finite automaton suffices. The counter with six levels shows where any finite attempt breaks. It handles aⁿbⁿ correctly up to n = 5, but at n = 6 its count saturates, so it loses track. From then on it accepts strings with the wrong number of b's, or rejects correct ones, exactly as pigeonhole requires. This is why regular expressions cannot match nested brackets in general, and why compilers use a finite automaton to split code into tokens but a parser with a stack to check its structure. The next lesson climbs to the top of the hierarchy of machines: computability and complexity.

## Reference: automata and regular languages

- DFA: states, start, accepting set, transition δ(q, a); the state is all the memory. Binary divisibility by m: δ(r, b) = (2r + b) mod m.
- NFA: several or no moves; subset construction gives an equivalent DFA, sometimes with 2^k states ("k-th from the end").
- Kleene: regular expressions ⇔ finite automata. Counting strings of length n: powers of the transfer matrix, growth λ_max(A)ⁿ.
- Minimisation by partition refinement (Moore); the minimal DFA is unique. Binary divisibility by 2ᵏ·j (j odd) needs j + k states.
- Regular languages are closed under union, intersection, complement; {aⁿbⁿ}, balanced brackets and palindromes are not regular (pigeonhole, Myhill–Nerode).

As a transfer task, design an automaton that checks whether a decimal number is divisible by 4 by looking at as few states as possible, minimise the remainder automaton for 4 in base 10 to confirm your design, and then count with matrix powers how many 20-digit strings of decimal digits are divisible by 4. The next lesson is computability and complexity.
