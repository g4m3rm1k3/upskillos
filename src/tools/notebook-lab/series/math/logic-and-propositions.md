# Logic and propositions

Every program branches on conditions, every specification states rules, and every proof is a chain of steps that must not leak. Underneath all three is **propositional logic**: statements that are either true or false, combined with *and*, *or*, *not* and *if… then*. The rules are few, but everyday language blurs them. "If it rains, the match is cancelled" says nothing about what happens when it does not rain. "You can have cake or ice cream" usually means not both, while the logical *or* allows both. And people reliably accept arguments that sound right but are not valid. A computer can settle such questions mechanically, because a statement built from n basic propositions has only 2ⁿ cases to check.

This lesson translates rules into logical expressions and checks them against every case; works through the conditional, the connective that trips everyone up, including a famous psychology experiment; decides whether arguments are valid by searching for counterexamples; solves logic puzzles by enumeration; and meets **satisfiability**, the problem of finding any assignment that makes a formula true, whose difficulty sits at the centre of computer science.

Prerequisites: [sets](#/notebook-lab?lesson=math-sets) is helpful but not needed. Some comfort with Python's `and`, `or`, `not` and loops is assumed. Run the demos in order: the first one imports the libraries the rest use.

## 1. Propositions and connectives

A **proposition** is a statement that is true or false: "the door is open", "x > 3" for a given x. Connectives build compound propositions. Negation ¬p is true when p is false. Conjunction p ∧ q (and) is true when both are. Disjunction p ∨ q (inclusive or) is true when at least one is. Exclusive or p ⊕ q is true when exactly one is. A compound proposition is a function from the truth values of its parts to a truth value, so it can be checked by listing every combination, its **truth table**. Translating a rule from English is the hard part. Words like "unless", "only if" and "but" each have a precise logical meaning that differs from their casual use: "A unless B" means "if not B then A", which is A ∨ B, and "but" is just "and".

::: math
\[ \neg p, \quad p \wedge q, \quad p \vee q, \quad p \oplus q = (p \vee q) \wedge \neg(p \wedge q), \qquad \text{“}A \text{ unless } B\text{”} \equiv \neg B \to A \equiv A \vee B \]
In code: a security system's specification says "the alarm sounds when the system is armed and a door or window is open, unless maintenance mode is on". Write two programmers' translations, list every one of the 16 cases, and find where they disagree.
:::

Predict before running: programmer B wrote `armed and door or window and not maint`. In how many of the 16 cases does it give the wrong answer?

```python type
import itertools
import math
import random
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

def spec(armed, door, window, maint):
    return armed and (door or window) and not maint

def programmer_b(armed, door, window, maint):
    return armed and door or window and not maint      # Python: 'and' binds tighter than 'or'

rows = []
for armed, door, window, maint in itertools.product([False, True], repeat=4):
    a, b = spec(armed, door, window, maint), programmer_b(armed, door, window, maint)
    rows.append({"armed": int(armed), "door": int(door), "window": int(window), "maint": int(maint),
                 "spec": int(a), "programmer B": int(b), "differs": "<--" if a != b else ""})
table = pd.DataFrame(rows)
print(table.to_string(index=False))
print(f"\nB is wrong in {int((table['spec'] != table['programmer B']).sum())} of 16 cases")
print("B actually computes: (armed and door) or (window and not maint)")
```

```output
 armed  door  window  maint  spec  programmer B differs
     0     0       0      0     0             0
     0     0       0      1     0             0
     0     0       1      0     0             1     <--
     0     0       1      1     0             0
     0     1       0      0     0             0
     0     1       0      1     0             0
     0     1       1      0     0             1     <--
     0     1       1      1     0             0
     1     0       0      0     0             0
     1     0       0      1     0             0
     1     0       1      0     1             1
     1     0       1      1     0             0
     1     1       0      0     1             1
     1     1       0      1     0             1     <--
     1     1       1      0     1             1
     1     1       1      1     0             1     <--

B is wrong in 4 of 16 cases
B actually computes: (armed and door) or (window and not maint)
```

Programmer B's version is wrong in 4 of the 16 cases, in two different ways. Python, like most languages and like the usual convention in logic, gives *and* higher precedence than *or*, so the expression groups as (armed ∧ door) ∨ (window ∧ ¬maint). An open window then sets off the alarm even when the system is disarmed, which accounts for two of the wrong cases. In the other two, an open door with the system armed sets off the alarm during maintenance mode, because the "unless" only attached to the window. Each error is the kind that passes a casual test, since many cases agree. Enumerating every case catches them all, and with four propositions there are only 16 cases. Bracketing explicitly, `armed and (door or window) and not maint`, matches the specification exactly.

## 2. The conditional

The conditional p → q, "if p then q", is false in exactly one case: p true and q false. When p is false the conditional is true whatever q is, which is called **vacuously true**: the promise "if you finish your homework, you can go out" is not broken by a child who did not finish and stayed in, or by one who did not finish and went out anyway. Three related statements are easily confused. The **converse** q → p and the **inverse** ¬p → ¬q are not equivalent to p → q, but the **contrapositive** ¬q → ¬p always is, and the converse and inverse are equivalent to each other. "Only if" reverses the direction: "p only if q" means p → q, and "p if and only if q", p ↔ q, means both directions.

In the Wason selection task (1966), people are shown four cards that each have a letter on one side and a number on the other, showing E, K, 4 and 7, and are asked which cards they must turn over to test the rule "if a card has a vowel on one side, it has an even number on the other". Most people choose E and 4. Fewer than one in ten choose correctly.

::: math
\[ p \to q \equiv \neg p \vee q \equiv \neg q \to \neg p, \qquad q \to p \equiv \neg p \to \neg q, \qquad p \leftrightarrow q \equiv (p \to q) \wedge (q \to p) \]
In code: tabulate p → q with its converse, inverse and contrapositive and check which pairs are equivalent; then solve the Wason task by brute force: a card must be turned exactly when some possible hidden side would break the rule.
:::

Predict before running: which cards must be turned, and why is 4 not one of them?

```python type
implies = lambda p, q: (not p) or q
forms = {
    "p -> q": lambda p, q: implies(p, q),
    "converse q -> p": lambda p, q: implies(q, p),
    "inverse ~p -> ~q": lambda p, q: implies(not p, not q),
    "contrapositive ~q -> ~p": lambda p, q: implies(not q, not p),
}
cases = list(itertools.product([False, True], repeat=2))
print(pd.DataFrame([{"p": int(p), "q": int(q), **{k: int(f(p, q)) for k, f in forms.items()}} for p, q in cases]).to_string(index=False))
names = list(forms)
for i in range(4):
    for j in range(i + 1, 4):
        same = all(forms[names[i]](p, q) == forms[names[j]](p, q) for p, q in cases)
        if same:
            print(f"equivalent: {names[i]}  and  {names[j]}")

letters, numbers = "AEIOUKBMXZ", range(10)
is_vowel = lambda c: c in "AEIOU"
rule = lambda letter, number: implies(is_vowel(letter), number % 2 == 0)
print("\nWason task: rule 'vowel -> even'")
for card in ["E", "K", "4", "7"]:
    hidden = numbers if card.isalpha() else letters
    breakers = [h for h in hidden if not (rule(card, h) if card.isalpha() else rule(h, int(card)))]
    print(f"card {card}: {'TURN IT' if breakers else 'no need'}" + (f"  (a hidden {breakers[0]} would break the rule)" if breakers else ""))
```

```output
 p  q  p -> q  converse q -> p  inverse ~p -> ~q  contrapositive ~q -> ~p
 0  0       1                1                 1                        1
 0  1       1                0                 0                        1
 1  0       0                1                 1                        0
 1  1       1                1                 1                        1
equivalent: p -> q  and  contrapositive ~q -> ~p
equivalent: converse q -> p  and  inverse ~p -> ~q

Wason task: rule 'vowel -> even'
card E: TURN IT  (a hidden 1 would break the rule)
card K: no need
card 4: no need
card 7: TURN IT  (a hidden A would break the rule)
```

The table shows p → q false only in the row p = 1, q = 0. The contrapositive has the same column, and so do the converse and inverse as a pair, but the two pairs differ: knowing that p → q tells you nothing about q → p. The Wason task follows directly. The rule can only be broken by a card with a vowel and an odd number. E must be turned, because an odd number on the back would break the rule. So must 7, because a vowel on its back would break it: that is the contrapositive at work, "odd → consonant". K cannot break the rule, since a rule about vowels says nothing about consonants. The tempting 4 cannot break it either, since an even number may have any letter behind it: checking 4 tests the converse. Brute force finds this instantly. People find it hard because the abstract conditional is unfamiliar. When the same task is framed as a social rule, "if someone is drinking beer, they must be over 18", most people choose correctly.

::: challenge The conditional [easy]
Write `implies(p, q)` returning the truth value of p → q for booleans p and q.
```python starter
def implies(p, q):
    return p and q
```
```python solution
def implies(p, q):
    return (not p) or q
```
```python test
assert implies(True, True) is True and implies(True, False) is False, "A true premise needs a true conclusion."
assert implies(False, True) is True and implies(False, False) is True, "A false premise makes the conditional vacuously true."
"SUCCESS: You implemented the conditional."
```
Hint: the only false case is a true premise with a false conclusion, so p → q is the same as ¬p ∨ q.
:::

## 3. Valid arguments

An argument is a list of premises and a conclusion. It is **valid** when the conclusion is true in every case where all the premises are true. Validity is about form, not content: a valid argument with a false premise can have a false conclusion, but it can never lead from true premises to a false conclusion. To check validity, search all assignments for a **counterexample**, a case with every premise true and the conclusion false. If none exists, the argument is valid. Two classic valid forms are **modus ponens** (p → q, p, so q) and **modus tollens** (p → q, ¬q, so ¬p). Two classic fallacies imitate them: **affirming the consequent** (p → q, q, so p) and **denying the antecedent** (p → q, ¬p, so ¬q). Both are common in arguments that sound convincing.

::: math
\[ \text{valid} \iff (P_1 \wedge P_2 \wedge \dots \wedge P_k) \to C \text{ is true in every case} \iff \text{no case has all } P_i \text{ true and } C \text{ false} \]
In code: write a validity checker that tries every assignment, and test six argument forms, printing a counterexample for each invalid one; then check a three-variable chain argument.
:::

Predict before running: "If the server is down, the site is slow. The site is slow. So the server is down." Which named form is that, and is it valid?

```python type
def check(premises, conclusion, n):
    for vals in itertools.product([False, True], repeat=n):
        if all(P(*vals) for P in premises) and not conclusion(*vals):
            return False, vals
    return True, None

arguments = {
    "modus ponens: p->q, p |- q": ([lambda p, q: implies(p, q), lambda p, q: p], lambda p, q: q),
    "modus tollens: p->q, ~q |- ~p": ([lambda p, q: implies(p, q), lambda p, q: not q], lambda p, q: not p),
    "disjunctive syllogism: p or q, ~p |- q": ([lambda p, q: p or q, lambda p, q: not p], lambda p, q: q),
    "affirming the consequent: p->q, q |- p": ([lambda p, q: implies(p, q), lambda p, q: q], lambda p, q: p),
    "denying the antecedent: p->q, ~p |- ~q": ([lambda p, q: implies(p, q), lambda p, q: not p], lambda p, q: not q),
    "converse error: p->q |- q->p": ([lambda p, q: implies(p, q)], lambda p, q: implies(q, p)),
}
for name, (prem, concl) in arguments.items():
    ok, cex = check(prem, concl, 2)
    print(f"{name:42s} {'VALID' if ok else 'INVALID, counterexample p=%d q=%d' % cex}")
ok, _ = check([lambda p, q, r: implies(p, q), lambda p, q, r: implies(q, r)], lambda p, q, r: implies(p, r), 3)
print(f"\nhypothetical syllogism p->q, q->r |- p->r: {'VALID' if ok else 'INVALID'}")
ok, cex = check([lambda p, q, r: implies(p, q), lambda p, q, r: implies(r, q)], lambda p, q, r: implies(p, r), 3)
print(f"p->q, r->q |- p->r: {'VALID' if ok else 'INVALID, counterexample p=%d q=%d r=%d' % cex}")
```

```output
modus ponens: p->q, p |- q                 VALID
modus tollens: p->q, ~q |- ~p              VALID
disjunctive syllogism: p or q, ~p |- q     VALID
affirming the consequent: p->q, q |- p     INVALID, counterexample p=0 q=1
denying the antecedent: p->q, ~p |- ~q     INVALID, counterexample p=0 q=1
converse error: p->q |- q->p               INVALID, counterexample p=0 q=1

hypothetical syllogism p->q, q->r |- p->r: VALID
p->q, r->q |- p->r: INVALID, counterexample p=1 q=1 r=0
```

Modus ponens, modus tollens and the disjunctive syllogism survive the search: no assignment makes their premises true and their conclusions false. The two fallacies each have a counterexample with p false and q true. The server argument is affirming the consequent: the site may be slow for some other reason, which is exactly the counterexample p = 0, q = 1. Denying the antecedent fails on the same row, and the converse error is the Wason mistake again. Chains of conditionals are valid when the arrows line up (p → q and q → r give p → r) and invalid when they merely share a conclusion: two causes of the same effect say nothing about each other. Checking 2ⁿ cases is mechanical and certain, which is why proof assistants and hardware verifiers rely on it, and why the next challenge matters.

::: challenge A validity checker [medium]
Write `is_valid(premises, conclusion, n)` returning True when the argument is valid: premises is a list of functions and conclusion a function, each taking n booleans. Try all 2ⁿ assignments.
```python starter
def is_valid(premises, conclusion, n):
    for vals in itertools.product([False, True], repeat=n):
        if all(P(*vals) for P in premises) and conclusion(*vals):
            return True
    return False
```
```python solution
def is_valid(premises, conclusion, n):
    for vals in itertools.product([False, True], repeat=n):
        if all(P(*vals) for P in premises) and not conclusion(*vals):
            return False
    return True
```
```python test
_imp = lambda a, b: (not a) or b
assert is_valid([lambda p, q: _imp(p, q), lambda p, q: p], lambda p, q: q, 2), "Modus ponens is valid."
assert not is_valid([lambda p, q: _imp(p, q), lambda p, q: q], lambda p, q: p, 2), "Affirming the consequent is invalid."
assert is_valid([lambda p, q, r: p and not p], lambda p, q, r: r, 3), "Contradictory premises make any conclusion valid."
assert not is_valid([], lambda p: p, 1), "With no premises, only a tautology is valid."
"SUCCESS: You wrote a validity checker."
```
Hint: look for a counterexample: all premises true and the conclusion false. Valid means none exists.
:::

## 4. Logic puzzles by enumeration

On Raymond Smullyan's island of knights and knaves, knights always tell the truth and knaves always lie. If inhabitant A says S, then A is a knight exactly when S is true: A ↔ S. Each statement becomes a constraint, and with n inhabitants there are only 2ⁿ possible casts to check. The same method solves the logic-grid puzzles in newspapers, scheduling rules and configuration problems: write each clue as a proposition about the unknowns and enumerate the possibilities that satisfy all of them. A puzzle is well posed when exactly one possibility survives, and the enumeration checks that too.

::: math
\[ A \text{ says } S \;\Longrightarrow\; A \leftrightarrow S, \qquad \text{solutions} = \{\text{assignments satisfying every constraint}\} \]
In code: solve three knights-and-knaves puzzles by trying every cast, and report the number of solutions for each; then solve a five-suspect alibi puzzle in which exactly one suspect is guilty and exactly one statement is false.
:::

Predict before running: A says "We are both knaves." What are A and B?

```python type
iff = lambda a, b: a == b
puzzles = {
    "A: 'We are both knaves.'": (2, lambda A, B: iff(A, (not A) and (not B))),
    "A: 'B is a knave.'  B: 'A and I are the same kind.'": (2, lambda A, B: iff(A, not B) and iff(B, A == B)),
    "A: 'B or C is a knave.'  B: 'A is a knave.'  C: 'B is a knight or I am a knave.'":
        (3, lambda A, B, C: iff(A, (not B) or (not C)) and iff(B, not A) and iff(C, B or not C)),
}
for text, (n, constraint) in puzzles.items():
    sols = [vals for vals in itertools.product([False, True], repeat=n) if constraint(*vals)]
    print(text)
    print("   solutions:", ["".join("K" if v else "N" for v in s) for s in sols], "(K = knight, N = knave)")

suspects = ["Ada", "Ben", "Cy", "Di", "Ed"]
statements = {
    "Ada": lambda g: g != "Ada",                 # "I didn't do it."
    "Ben": lambda g: g in ("Cy", "Di"),          # "It was Cy or Di."
    "Cy":  lambda g: g != "Ed",                  # "Ed is innocent."
    "Di":  lambda g: g not in ("Ben", "Cy"),     # "Neither Ben nor Cy did it."
    "Ed":  lambda g: g in ("Ada", "Ben"),        # "It was Ada or Ben."
}
print("\nalibi puzzle: exactly one guilty, exactly one statement false")
for g in suspects:
    false_ones = [s for s, st in statements.items() if not st(g)]
    if len(false_ones) == 1:
        print(f"   consistent: {g} guilty, the liar is {false_ones[0]}")
```

```output
A: 'We are both knaves.'
   solutions: ['NK'] (K = knight, N = knave)
A: 'B is a knave.'  B: 'A and I are the same kind.'
   solutions: ['KN'] (K = knight, N = knave)
A: 'B or C is a knave.'  B: 'A is a knave.'  C: 'B is a knight or I am a knave.'
   solutions: ['NKK'] (K = knight, N = knave)

alibi puzzle: exactly one guilty, exactly one statement false
   consistent: Di guilty, the liar is Ed
```

"We are both knaves" has one solution: A is a knave and B a knight. A knight could not say it, since it would be a lie, so A is a knave. The statement is then false, so they are not both knaves, and B must be a knight. The second puzzle also has exactly one consistent cast, which the enumeration finds without any of the case-by-case reasoning such puzzles usually demand. The third has a unique solution too: A a knave, B and C knights. By hand, start from C's self-referential statement. A knave could not say "B is a knight or I am a knave", because the second half would make it true. So C is a knight, and then B must be a knight. B's claim makes A a knave, and A's claim, "B or C is a knave", is false, as a knave's must be. The alibi puzzle leaves exactly one scenario with a single false statement. If a clue had been left out, the enumeration would report several solutions. If the clues contradicted each other, it would report none. Puzzle setters run exactly this check. For a handful of unknowns enumeration is instant, but each extra unknown doubles the work, which leads to the last question.

## 5. Satisfiability and search

A formula is **satisfiable** if some assignment makes it true. Many problems reduce to this: colouring a map, scheduling exams, verifying a chip, planning moves. Formulas are usually written in **conjunctive normal form**, an *and* of clauses, each an *or* of literals (variables or their negations). Brute force tries all 2ⁿ assignments, hopeless beyond about 40 variables. The **DPLL** algorithm (1962) searches far more cleverly. It picks a variable, tries a value, and simplifies: any clause with a single remaining literal forces that literal (**unit propagation**), and any clause made false triggers backtracking. Modern SAT solvers built on DPLL handle millions of variables in practice, yet no algorithm is known that is fast on every formula. Satisfiability was the first problem proved NP-complete (Cook, 1971). Random 3-SAT formulas show where the hard ones live: with few clauses per variable nearly all are satisfiable, with many nearly none are, and the switch happens sharply near 4.27 clauses per variable, where the search is slowest.

::: math
\[ (x_1 \vee \neg x_2 \vee x_3) \wedge (\neg x_1 \vee x_4) \wedge \cdots, \qquad \text{unit propagation: a clause } (\ell) \text{ forces } \ell = \text{true}, \qquad \alpha_c \approx 4.27 \text{ for random 3-SAT} \]
In code: write a small DPLL solver with unit propagation; encode the 3-colouring of a ten-region map as CNF and solve it, counting the solver's decisions against the 3¹⁰ colourings brute force would face; then generate random 3-SAT formulas with 20 variables at several clause ratios and record the fraction satisfiable and the average number of decisions.
:::

Predict before running: at which clause ratio will the solver need the most decisions?

```python type
def dpll(clauses, assignment=None, stats=None):
    assignment = dict(assignment or {}); stats = stats if stats is not None else {"decisions": 0}
    while True:                                   # unit propagation and simplification
        simplified, unit = [], None
        for c in clauses:
            if any(assignment.get(abs(l)) == (l > 0) for l in c):
                continue                          # clause already satisfied
            rest = [l for l in c if abs(l) not in assignment]
            if not rest:
                return None, stats                # clause falsified: backtrack
            if len(rest) == 1:
                unit = rest[0]
            simplified.append(rest)
        clauses = simplified
        if unit is None:
            break
        assignment[abs(unit)] = unit > 0
    if not clauses:
        return assignment, stats
    var = abs(clauses[0][0])
    for value in (True, False):
        stats["decisions"] += 1
        result, _ = dpll(clauses, {**assignment, var: value}, stats)
        if result is not None:
            return result, stats
    return None, stats

regions = 10
strip = [(i, i + 1) for i in range(9)] + [(i, i + 2) for i in range(8)]     # a strip of triangles
var = lambda region, colour: 3 * region + colour + 1

def colouring_cnf(edges):
    cnf = []
    for r in range(regions):
        cnf.append([var(r, c) for c in range(3)])                                   # at least one colour
        cnf += [[-var(r, a), -var(r, b)] for a in range(3) for b in range(a + 1, 3)]  # at most one colour
    for a, b in edges:
        cnf += [[-var(a, c), -var(b, c)] for c in range(3)]                         # neighbours differ
    return cnf

for extra in [(0, 8), (0, 9)]:
    edges = strip + [extra]
    cnf = colouring_cnf(edges)
    sol, st = dpll(cnf)
    print(f"strip plus border {extra}: {len(cnf)} clauses over {3 * regions} variables, {st['decisions']} decisions (brute force: up to 3^10 = {3**10})")
    if sol is None:
        print("   no 3-colouring exists")
    else:
        colours = [next(c for c in range(3) if sol.get(var(r, c))) for r in range(regions)]
        print("   colours:", colours, " all neighbours differ:", all(colours[a] != colours[b] for a, b in edges))

rng = random.Random(1)
n_vars, trials = 20, 40
rows = []
for ratio in (2.0, 3.0, 4.0, 4.3, 5.0, 6.0, 8.0):
    sat, decisions = 0, []
    for _ in range(trials):
        f = [[v * rng.choice((1, -1)) for v in rng.sample(range(1, n_vars + 1), 3)] for _ in range(int(ratio * n_vars))]
        s, st = dpll(f)
        sat += s is not None; decisions.append(st["decisions"])
    rows.append({"clauses per variable": ratio, "fraction satisfiable": sat / trials, "mean decisions": round(float(np.mean(decisions)), 1)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
strip plus border (0, 8): 94 clauses over 30 variables, 2 decisions (brute force: up to 3^10 = 59049)
   colours: [0, 1, 2, 0, 1, 2, 0, 1, 2, 0]  all neighbours differ: True
strip plus border (0, 9): 94 clauses over 30 variables, 10 decisions (brute force: up to 3^10 = 59049)
   no 3-colouring exists
 clauses per variable  fraction satisfiable  mean decisions
                  2.0                 1.000             8.7
                  3.0                 1.000            11.6
                  4.0                 0.875            14.4
                  4.3                 0.750            20.7
                  5.0                 0.200            24.4
                  6.0                 0.100            19.4
                  8.0                 0.000            13.7
```

The map is a strip of triangles: each region borders the next two. Its colouring takes 94 clauses over 30 variables, and DPLL finds a valid colouring with only 2 decisions, because unit propagation does the rest. Once region 0's colour is chosen, every triangle forces the next region's colour, and the colours repeat 0, 1, 2 along the strip. Brute force would face up to 59,049 colourings. That pattern also explains the second map: a border between regions 0 and 9 joins two regions that the strip forces to the same colour, so no 3-colouring exists, and the solver proves it with 10 decisions instead of checking all 59,049 cases. The random formulas show the phase transition. At 2 or 3 clauses per variable nearly every formula is satisfiable and the solver finds an assignment almost straight away. At 6 or 8 nearly none are, and contradictions appear so quickly that proving it takes little search. In between, the fraction satisfiable drops through one half, between 4.3 and 5 here, and the number of decisions peaks at 5. These formulas are on the edge between satisfiable and unsatisfiable, so the solver must explore many partial assignments before it can decide. With only 20 variables the transition is blurred and sits a little above its large-formula value of 4.27; with hundreds of variables it sharpens and moves towards 4.27. Hard instances of NP-complete problems tend to sit at such boundaries. The next lesson turns from searching truth tables to calculating with them: Boolean algebra, normal forms and the circuits they describe.

## Reference: logic and propositions

- Connectives: ¬, ∧, ∨, ⊕, →, ↔; *and* binds tighter than *or*; "A unless B" ≡ A ∨ B; "p only if q" ≡ p → q.
- p → q is false only when p is true and q false; ≡ ¬p ∨ q ≡ ¬q → ¬p (contrapositive); converse ≡ inverse, neither ≡ the original.
- Valid argument: no assignment makes all premises true and the conclusion false; modus ponens and tollens valid; affirming the consequent and denying the antecedent invalid.
- Puzzles: encode "A says S" as A ↔ S; enumerate all 2ⁿ cases; a well-posed puzzle has exactly one solution.
- SAT: CNF; brute force 2ⁿ; DPLL with unit propagation; NP-complete; random 3-SAT hardest near 4.27 clauses per variable.

As a transfer task, encode a 4 × 4 Sudoku (digits 1–4, each row, column and 2 × 2 box containing each digit once) as CNF with 64 variables, give the DPLL solver a puzzle with six clues, and count how many solutions it has by adding a clause that forbids each solution found and solving again. The next lesson is truth tables and Boolean algebra.
