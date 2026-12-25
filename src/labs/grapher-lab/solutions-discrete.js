// Help ladders for the discrete-maths problems (problems-discrete.js): a nudge, the method, then the
// whole working by hand ending in the bold answer. solutions.js merges these in.
const t = String.raw

export const DISCRETE_SOLUTIONS = {
  'p-d-lg-rows': {
    hints: [t`Each letter can be true or false, independently of the others.`, t`Count the letters: p, q, r, s.`],
    solution: t`Four letters, two choices each: $2^4 = 16$ rows. **16.**`,
  },
  'p-d-lg-chain': {
    hints: [t`An implication is false only when its left side is true and its right side false.`, t`The formula fails if p is true with q false, or q true with r false. Go through the 8 rows (p, q, r).`],
    solution: t`True rows: FFF, FFT, FTT, TTT; the other four break one of the implications (TFF, TFT break p → q; FTF, TTF break q → r). **4** rows.`,
  },
  'p-d-lg-counter': {
    hints: [t`A counterexample row makes every premise true and the conclusion false.`, t`"not q" is false exactly when q is true, and the premise "p" forces p true.`],
    solution: t`We need p true and q true. Then p or q is true too, so that row is a counterexample: the argument is invalid (p or q allows both). **1** row.`,
  },
  'p-d-st-power': {
    hints: [t`Building a subset means deciding, for each element, in or out.`, t`Five independent yes/no choices.`],
    solution: t`$2^5 = 32$ subsets, from ∅ to the whole set. **32.**`,
  },
  'p-d-st-union': {
    hints: [t`Adding |A| and |B| counts the elements in both twice.`, t`A ∩ B is the multiples of 6 up to 20.`],
    solution: t`|A| = 10, |B| = 6, |A ∩ B| = |{6, 12, 18}| = 3. So |A ∪ B| = 10 + 6 − 3 = **13**.`,
  },
  'p-d-st-classes': {
    hints: [t`Two numbers are related exactly when they leave the same remainder on division by 4.`, t`The possible remainders are 0, 1, 2, 3.`],
    solution: t`The classes are {0, 4, 8}, {1, 5, 9}, {2, 6, 10} and {3, 7, 11}: one per remainder. **4.**`,
  },
  'p-d-nt-gcd': {
    hints: [t`gcd(a, b) = gcd(b, a mod b): keep replacing the pair until the remainder is 0.`, t`1071 = 2·462 + 147.`],
    solution: t`1071 = 2·462 + 147; 462 = 3·147 + 21; 147 = 7·21 + 0. The last non-zero remainder is **21**.`,
  },
  'p-d-nt-inverse': {
    hints: [t`Run Euclid on 26 and 7, then work backwards to write 1 = 7x + 26y.`, t`26 = 3·7 + 5, 7 = 1·5 + 2, 5 = 2·2 + 1.`],
    solution: t`Back-substitute: 1 = 5 − 2·2 = 5 − 2(7 − 5) = 3·5 − 2·7 = 3(26 − 3·7) − 2·7 = 3·26 − 11·7. So 7·(−11) ≡ 1, and −11 ≡ 15 (mod 26). Check: 7·15 = 105 = 4·26 + 1. **15.**`,
  },
  'p-d-nt-rsa': {
    hints: [t`d is the inverse of e modulo φ = (p − 1)(q − 1).`, t`φ = 4·10 = 40. Find d with 3d ≡ 1 (mod 40).`],
    solution: t`3d = 1 + 40k: k = 2 gives 81 = 3·27. So d = **27**, and n = 55.`,
  },
  'p-d-nt-powmod': {
    hints: [t`13 is prime and does not divide 2, so $2^{12} \equiv 1 \pmod{13}$.`, t`100 = 8·12 + 4.`],
    solution: t`$2^{100} = (2^{12})^8 \cdot 2^4 \equiv 1 \cdot 16 \equiv 3 \pmod{13}$. **3.**`,
  },
  'p-d-rc-hanoi': {
    hints: [t`Moving n discs: move n − 1 out of the way, move the biggest, move the n − 1 back on top. So $M(n) = 2M(n-1) + 1$.`, t`The pattern 1, 3, 7, 15 is $2^n - 1$, proved by induction.`],
    solution: t`$M(6) = 2^6 - 1 = 63$. **63** moves.`,
  },
  'p-d-rc-calls': {
    hints: [t`C(n) = 1 + C(n − 1) + C(n − 2), with C(0) = C(1) = 1.`, t`C(2) = 3, C(3) = 5, C(4) = 9, …`],
    solution: t`Continue: C(5) = 15, C(6) = 25, C(7) = 41, C(8) = 67, C(9) = 109, C(10) = 1 + 109 + 67 = 177. (In general C(n) = 2F(n + 1) − 1.) **177.**`,
  },
  'p-d-rc-stamps': {
    hints: [t`stamps(n) uses stamps(n − 4) and adds a 4, until n is one of the base cases 12–15.`, t`23 → 19 → 15.`],
    solution: t`stamps(15) = [5, 5, 5], then two 4s are added: 5 + 5 + 5 + 4 + 4 = 23. **3** fives.`,
  },
  'p-d-ct-committee': {
    hints: [t`Order does not matter in a committee: use $\binom{n}{r}$.`, t`$\binom{10}{3} = \dfrac{10 \cdot 9 \cdot 8}{3!}$.`],
    solution: t`$720 / 6 = 120$. **120.**`,
  },
  'p-d-ct-level': {
    hints: [t`If all five letters were different there would be 5! arrangements.`, t`Swapping the two Ls or the two Es gives the same word: divide by 2!·2!.`],
    solution: t`$5!/(2!\,2!) = 120/4 = 30$. **30.**`,
  },
  'p-d-ct-sieve': {
    hints: [t`Add the multiples of each number, subtract those of each pair, add back those of all three.`, t`⌊100/2⌋ = 50, ⌊100/3⌋ = 33, ⌊100/5⌋ = 20; pairs: 16, 10, 6; all three: 3.`],
    solution: t`50 + 33 + 20 − 16 − 10 − 6 + 3 = **74**.`,
  },
  'p-d-ct-sweets': {
    hints: [t`Stars and bars: line up 10 sweets and 3 dividers.`, t`Choose which 3 of the 13 places hold dividers.`],
    solution: t`$\binom{13}{3} = \dfrac{13 \cdot 12 \cdot 11}{6} = 286$. **286.**`,
  },
  'p-d-pb-dice': {
    hints: [t`There are 36 equally likely ordered pairs.`, t`List the pairs that make 8: (2, 6), (3, 5), ….`],
    solution: t`(2, 6), (3, 5), (4, 4), (5, 3), (6, 2): 5 pairs. Probability **5/36**.`,
  },
  'p-d-pb-bayes': {
    hints: [t`P(has it | positive) = P(positive and has it) / P(positive).`, t`P(positive) = 0.9·0.01 + 0.05·0.99.`],
    solution: t`Numerator 0.009; P(positive) = 0.009 + 0.0495 = 0.0585. So 0.009/0.0585 ≈ **0.1538**: most positives are false alarms.`,
  },
  'p-d-pb-mean': {
    hints: [t`Each toss adds 1 head with probability 0.3.`, t`Expectation adds up: E[X₁ + … + X₁₀] = 10·E[X₁].`],
    solution: t`$10 \times 0.3 = 3$. **3** heads.`,
  },
  'p-d-pb-birthday': {
    hints: [t`Find the chance that all 23 birthdays are different, then subtract from 1.`, t`All different: $\dfrac{365}{365}\cdot\dfrac{364}{365}\cdots\dfrac{343}{365}$.`],
    solution: t`The product is about 0.4927, so the chance of a shared birthday is 1 − 0.4927 ≈ **0.5073**, just over a half.`,
  },
  'p-d-rr-closed': {
    hints: [t`The characteristic equation is $r^2 - 5r + 6 = 0$.`, t`Roots 2 and 3, so $a_n = \alpha 3^n + \beta 2^n$; fit $a_0 = 0$, $a_1 = 1$.`],
    solution: t`α + β = 0 and 3α + 2β = 1 give α = 1, β = −1: $a_n = 3^n - 2^n$. $a_6 = 729 - 64 = 665$. **665.**`,
  },
  'p-d-rr-merge': {
    hints: [t`For n = 2ᵏ, each of the k levels of splitting costs n in total.`, t`64 = 2⁶, so there are 6 levels of halving.`],
    solution: t`$T(64) = 64 \cdot \log_2 64 = 64 \cdot 6 = 384$. **384.**`,
  },
  'p-d-rr-coins': {
    hints: [t`Fix the number of 5p coins, then the number of 2p coins; 1p coins fill the rest in one way.`, t`With c fives, the 2p coins can be 0 up to ⌊(12 − 5c)/2⌋.`],
    solution: t`No fives: 2p count 0–6, 7 ways. One five: 0–3, 4 ways. Two fives: 0–1, 2 ways. Total 7 + 4 + 2 = **13**.`,
  },
  'p-d-rr-fib': {
    hints: [t`The power is $\begin{pmatrix}F_{41}&F_{40}\\F_{40}&F_{39}\end{pmatrix}$: read F(40) off the corner.`, t`Square repeatedly: 40 = 32 + 8, so you need the powers 8 and 32.`],
    solution: t`Iterating, or squaring: F(40) = **102334155**.`,
  },
  'p-d-gt-handshake': {
    hints: [t`Each edge adds 1 to the degree of each of its two ends.`, t`So the degrees add up to twice the number of edges.`],
    solution: t`4 + 3 + 3 + 2 + 2 = 14 = 2|E|, so |E| = **7**.`,
  },
  'p-d-gt-shortest': {
    hints: [t`Dijkstra: settle A (0), then the nearest unsettled town, relaxing its roads each time.`, t`Settle in order: A 0, B 7, C 9, F 11 (through C).`],
    solution: t`From F (11): E gets 11 + 9 = 20; from C, D gets 9 + 11 = 20; from D (20), E stays at 20 since 26 is longer. So A → C → F → E, **20**.`,
  },
  'p-d-gt-mst': {
    hints: [t`Kruskal: take the shortest roads first, skipping any that close a loop.`, t`Sorted: C-F 2, D-E 6, A-B 7, A-C 9, E-F 9, B-C 10, ….`],
    solution: t`Take C-F 2, D-E 6, A-B 7, A-C 9, E-F 9: five roads join all six towns (B-C 10 would close a loop). Total 2 + 6 + 7 + 9 + 9 = **33**.`,
  },
  'p-d-gt-walks': {
    hints: [t`Count walks with matrix powers, or by hand: each step moves to one of two neighbours.`, t`After 2 steps from A you are at A (2 ways) or C (2 ways).`],
    solution: t`From A: after 2 steps, A in 2 ways and C in 2 ways. From A or from C, 2 more steps return to A in 2 ways. Total 2·2 + 2·2 = **8**.`,
  },
}
