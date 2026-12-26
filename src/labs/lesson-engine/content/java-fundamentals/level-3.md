---
series: java-fundamentals
level: 3
title: Loops
lang: java
---

# Loops

Level 2's own `for (int i = 0; i < literal.length; i++)` already used a loop without naming it directly. This lesson names every loop shape Java has, and the two statements — `break` and `continue` — that change a loop's normal path through its own body.

## while and do-while

```java
public class Main {
    public static void main(String[] args) {
        int i = 0;
        while (i < 3) {
            System.out.println(i);
            i++;
        }

        int j = 0;
        do {
            System.out.println("j=" + j);
            j++;
        } while (j < 3);
    }
}
```

```text
0
1
2
j=0
j=1
j=2
```

`while (i < 3) { ... }` — checks `i < 3` **before** every iteration, including the first; if the condition starts out `false`, the body never runs at all.

`do { ... } while (j < 3);` — checks `j < 3` **after** every iteration instead. The body always runs at least once, even if `j < 3` were `false` from the start — the one real, structural difference between the two.

`i++` — post-increment: adds `1` to `i`. Without it here, `i < 3` would never become `false`, and the loop would run forever — an **infinite loop**, one of the most common real bugs a loop can have.

```check
How many times does the body of `do { ... } while (false);` run?
- [x] Once: a `do`-`while` checks its condition after the body :: Use it when the body must run at least once, such as asking for input until it's valid.
- [ ] Zero times :: That's a `while (false)` loop, which checks first.
- [ ] Forever :: The condition is false, so it stops after the first pass.
```

```check
A `break` runs inside the inner loop of two nested loops. What does it end?
- [ ] Both loops :: Only with a labelled break: `outer: for (...)` then `break outer;`.
- [x] Only the inner loop; the outer loop carries on with its next pass :: `break` leaves the closest enclosing loop.
- [ ] The whole method :: That's `return`.
```

## for and Nested Loops

```java
public class Main {
    public static void main(String[] args) {
        for (int i = 0; i < 5; i++) {
            if (i == 3) continue;
            if (i == 4) break;
            System.out.println(i);
        }

        for (int r = 0; r < 2; r++) {
            for (int c = 0; c < 2; c++) {
                System.out.println(r + "," + c);
            }
        }
    }
}
```

```text
0
1
2
0,0
0,1
1,0
1,1
```

`for (int i = 0; i < 5; i++) { ... }` — a `for` loop packages initialization (`int i = 0`), condition (`i < 5`), and increment (`i++`) into one line, run in that order: initialize once, then repeat check-body-increment until the condition is `false`.

`continue;` — skips the rest of *this* iteration's body and jumps straight to the increment step, without exiting the loop. `i == 3` — `3` is printed nowhere in the output because `continue` skipped `System.out.println(i)` for that one iteration only; the loop kept going afterward.

`break;` — exits the loop entirely, right now, skipping every remaining iteration. `i == 4` — the loop stops here permanently; `4` never gets checked against `continue`, and no higher value is ever reached.

Execution trace for the first loop:

1. `i=0` — neither `if` matches, `0` prints, `i` becomes `1`.
2. `i=1` — neither `if` matches, `1` prints, `i` becomes `2`.
3. `i=2` — neither `if` matches, `2` prints, `i` becomes `3`.
4. `i=3` — `i == 3` is `true`, `continue` skips the print, `i` becomes `4`.
5. `i=4` — `i == 4` is `true`, `break` exits the loop immediately; nothing after this line in the loop body runs.

`for (int r = 0; r < 2; r++) { for (int c = 0; c < 2; c++) { ... } }` — a **nested loop**: the entire inner `for` runs to completion for every single iteration of the outer one. Outer `r=0` runs the whole inner loop (`c=0`, then `c=1`), *then* outer advances to `r=1` and the inner loop runs again from `c=0`. `4` total inner-body executions for `2` outer iterations × `2` inner iterations each.

**SE lens:** `while` reads best when the number of iterations genuinely isn't known ahead of time (waiting for real user input, reading a file until it runs out of lines). `for` reads best when the iteration count *is* known or computable up front (looping exactly `array.length` times). Choosing the shape that matches the real situation, rather than defaulting to one everywhere, is itself part of writing readable code — a `for` loop with no real counter, or a `while` loop manually re-deriving what a `for` loop states in one line, both signal to a reader that something doesn't quite fit.

## Challenge: count_vowels

Write two methods that look at a string one character at a time with `s.length()` and `s.charAt(i)`:

- `static int countVowels(String s)`: how many characters are vowels (`a e i o u`, upper or lower case).
- `static int countConsonants(String s)`: how many are letters that are **not** vowels. Digits, spaces and punctuation are neither: `"hello world 42"` has 3 vowels and 7 consonants.

`Character.isLetter(ch)` tells you whether a character is a letter at all.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A string of all the vowels makes the test short: `"aeiouAEIOU".indexOf(ch) >= 0` is true when `ch` is one of them.
---
`for (int i = 0; i < s.length(); i++) { char ch = s.charAt(i); ... }`
---
A consonant is `Character.isLetter(ch) && "aeiouAEIOU".indexOf(ch) < 0`.
```

```challenge
static int countVowels(String s) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static int countConsonants(String s) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert countVowels("hello") == 2 && countVowels("HELLO") == 2 && countVowels("xyz") == 0 && countVowels("") == 0 && countVowels("AEIOU") == 5
assert countVowels("hello world 42") == 3 && countConsonants("hello world 42") == 7
assert countConsonants("") == 0 && countConsonants("aeiou") == 0 && countConsonants("Rhythm!") == 6 && countConsonants("123 ...") == 0
assert countVowels("Queueing") == 5 && countConsonants("Queueing") == 3
```

```solution
static int countVowels(String s) {
    int count = 0;
    for (int i = 0; i < s.length(); i++) {
        if ("aeiouAEIOU".indexOf(s.charAt(i)) >= 0) count++;
    }
    return count;
}

static int countConsonants(String s) {
    int count = 0;
    for (int i = 0; i < s.length(); i++) {
        char ch = s.charAt(i);
        if (Character.isLetter(ch) && "aeiouAEIOU".indexOf(ch) < 0) count++;
    }
    return count;
}
```

## Challenge: digit_loops

Write two methods that take numbers apart with `% 10` (the last digit) and `/ 10` (drop the last digit):

- `static int digitSum(long n)`: the sum of the digits, ignoring the sign: `digitSum(-472)` is 13. It must work for every `long`, including `Long.MIN_VALUE`.
- `static boolean isPalindromeNumber(int n)`: whether the digits read the same backwards: 12321 and 7 are; 123 is not; negative numbers never are.

The trap in `digitSum`: `Math.abs(Long.MIN_VALUE)` is still negative, because the positive value is one too big for a `long`. Don't make the number positive first; take the absolute value of each **digit** instead.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Loop while there are digits left: `while (n != 0) { sum += Math.abs(n % 10); n /= 10; }`. For a negative `n`, `n % 10` is a negative digit, which `Math.abs` fixes, one digit at a time.
---
For the palindrome, build the reversed number: `reversed = reversed * 10 + n % 10; n /= 10;`, then compare with the original.
---
Keep a copy of the original before the loop changes `n`.
```

```challenge
static int digitSum(long n) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static boolean isPalindromeNumber(int n) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert digitSum(472) == 13 && digitSum(-472) == 13 && digitSum(0) == 0 && digitSum(9) == 9
assert digitSum(Long.MAX_VALUE) == 88 && digitSum(Long.MIN_VALUE) == 89
assert isPalindromeNumber(12321) && isPalindromeNumber(7) && isPalindromeNumber(0) && isPalindromeNumber(1221)
assert !isPalindromeNumber(123) && !isPalindromeNumber(-121) && !isPalindromeNumber(10)
```

```solution
static int digitSum(long n) {
    int sum = 0;
    while (n != 0) {
        sum += Math.abs(n % 10);
        n /= 10;
    }
    return sum;
}

static boolean isPalindromeNumber(int n) {
    if (n < 0) return false;
    int original = n;
    int reversed = 0;
    while (n > 0) {
        reversed = reversed * 10 + n % 10;
        n /= 10;
    }
    return reversed == original;
}
```

## Challenge: primes_up_to

Write `static List<Integer> primesUpTo(int n)`: every prime from 2 up to **and including** `n`, in order. Below 2 there are none, so return an empty list.

Use the **sieve of Eratosthenes**, two nested loops: keep a `boolean[]` marking numbers already known to be composite; for each number not yet marked, it's prime, so mark all its multiples. Trial division of every number would be far slower: the tests ask for every prime below 100,000.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`boolean[] composite = new boolean[n + 1];` gives one flag per number 0..n, all `false` to start.
---
For each `i` from 2 to `n`: if `composite[i]` is false, `i` is prime; add it, then mark `i*i, i*i + i, ...` as composite. Smaller multiples were already marked by smaller primes.
---
`i * i` overflows an `int` once `i` passes 46,340, so do it in `long`: `for (long j = (long) i * i; j <= n; j += i) composite[(int) j] = true;`.
```

```challenge
static List<Integer> primesUpTo(int n) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert primesUpTo(30).equals(List.of(2, 3, 5, 7, 11, 13, 17, 19, 23, 29))
assert primesUpTo(2).equals(List.of(2)) && primesUpTo(1).isEmpty() && primesUpTo(-5).isEmpty() && primesUpTo(0).isEmpty()
assert primesUpTo(97).get(primesUpTo(97).size() - 1) == 97 && primesUpTo(96).get(primesUpTo(96).size() - 1) == 89
assert primesUpTo(100000).size() == 9592
```

```solution
static List<Integer> primesUpTo(int n) {
    List<Integer> primes = new ArrayList<>();
    if (n < 2) return primes;
    boolean[] composite = new boolean[n + 1];
    for (int i = 2; i <= n; i++) {
        if (composite[i]) continue;
        primes.add(i);
        for (long j = (long) i * i; j <= n; j += i) {
            composite[(int) j] = true;
        }
    }
    return primes;
}
```
