---
series: java-fundamentals
level: 4
title: Strings Deep Dive
lang: java
---

# Strings Deep Dive

Level 0 already used `String` as a type; this lesson treats it as a real, deep API — the methods every Java program leans on for real text processing, plus the one structural fact (immutability) that changes how string code has to be written.

## String Methods

```java
public class Main {
    public static void main(String[] args) {
        String s = "  Hello, World!  ";
        System.out.println(s.trim());
        System.out.println(s.trim().toUpperCase());
        System.out.println(s.trim().toLowerCase());
        System.out.println(s.trim().length());
        System.out.println(s.trim().substring(7));
        System.out.println(s.trim().indexOf("World"));
        System.out.println(s.trim().replace("World", "Java"));
        System.out.println(s.trim().contains("Hello"));
    }
}
```

```text
Hello, World!
HELLO, WORLD!
hello, world!
13
World!
7
Hello, Java!
true
```

`s.trim()` — returns a new string with leading and trailing whitespace removed; `s` itself is untouched (the next section proves exactly why).

`.toUpperCase()` / `.toLowerCase()` — case conversion. `.length()` — character count (note the parentheses — a method call, unlike an array's plain `.length` field from Level 2). `.substring(7)` — everything from index `7` onward. `.indexOf("World")` — the starting index of the first match, or `-1` if not found. `.replace("World", "Java")` — every occurrence of the first argument replaced with the second. `.contains("Hello")` — `true`/`false` for whether the substring appears anywhere.

Every one of these methods is chained directly off `s.trim()` — proof that each call *returns* a new `String`, which the next call in the chain immediately operates on.

## Strings Are Immutable

```java
public class Main {
    public static void main(String[] args) {
        String a = "hello";
        String b = a.toUpperCase();
        System.out.println(a);
        System.out.println(b);
        System.out.println(a == b);
    }
}
```

```text
hello
HELLO
false
```

`a.toUpperCase()` does not change `a` — `a` still prints `"hello"` afterward. Every `String` method that looks like it "changes" a string actually leaves the original completely alone and returns a brand-new `String` object instead — this is what **immutable** means: once created, a `String`'s own characters can never change.

`a == b` — `false`, because `a` and `b` are two genuinely different `String` objects in memory (`==` on objects compares identity, not content — a real trap this lesson names directly so Level 7's own object-equality material has firm ground to build on). `.equals()`, not `==`, is the correct way to compare two strings' actual contents — used throughout this course's own `assert` lines already, for exactly this reason.

**CS lens:** Immutability is why `String` is safe to share freely — if ten different parts of a program all hold a reference to the same `String`, none of them can ever corrupt it for the others, because none of them can change it at all. This is also *why* string-building methods return new objects instead of mutating in place — the next section's `StringBuilder` exists specifically for the situation where that becomes genuinely expensive.

```check
`String s = "java"; s.toUpperCase();` What is `s` now?
- [x] Still `"java"`: strings are immutable, and `toUpperCase()` returns a new string that was thrown away :: Write `s = s.toUpperCase();` to keep it.
- [ ] `"JAVA"` :: The method can't change the string it was called on.
- [ ] It doesn't compile :: Ignoring a return value is allowed.
```

```check
`new String("hi") == "hi"`: true or false?
- [ ] True: same characters :: `==` on objects compares references.
- [x] False: `new String` makes a separate object, and `==` asks "the same object?" :: Compare text with `equals`, always.
- [ ] It depends on the computer :: For `new String` it's always false.
```

## StringBuilder — Building Strings Efficiently

```java
public class Main {
    public static void main(String[] args) {
        StringBuilder sb = new StringBuilder();
        sb.append("Hello");
        sb.append(", ");
        sb.append("World!");
        System.out.println(sb.toString());
        System.out.println(sb.length());
        sb.reverse();
        System.out.println(sb.toString());
    }
}
```

```text
Hello, World!
13
!dlroW ,olleH
```

`new StringBuilder()` — unlike `String`, `StringBuilder` is **mutable**: its own internal character buffer really does grow and change in place. `.append(...)` — adds text onto the end, modifying `sb` itself, not creating a new object each time. `.reverse()` — reverses the characters in place. `.toString()` — converts back to a real, immutable `String` once building is done.

**SE lens:** `"a" + "b" + "c"` repeated inside a loop silently creates a brand-new `String` object on *every single concatenation* — each one immediately discarded except the last, real, wasted allocation. `StringBuilder` exists precisely for that situation: building a string piece by piece, especially inside a loop, should use `.append()`, reserving plain `+` concatenation (Level 0's own `"Name: " + name`) for the rare, one-shot case where performance was never actually at stake.

## Splitting and Joining

```java
public class Main {
    public static void main(String[] args) {
        String csv = "a,b,c,d";
        String[] parts = csv.split(",");
        for (String p : parts) System.out.println(p);
        System.out.println(String.join("-", parts));
        System.out.println("".split(",").length);
    }
}
```

```text
a
b
c
d
a-b-c-d
1
```

`csv.split(",")` — breaks a string into a `String[]` wherever the given delimiter appears. `String.join("-", parts)` — the reverse: combines an array of strings into one, with `"-"` placed between each element.

`"".split(",")` — a real trap: an empty string split on anything still returns an array with **one** element (`[""]`), not zero — `.length` here is `1`, not `0`. Any code counting words or fields by calling `.split()` needs to handle this explicitly, usually with an `isEmpty()` check on the original string first.

## Comparing Strings

```java
public class Main {
    public static void main(String[] args) {
        String a = "apple";
        String b = "banana";
        System.out.println(a.compareTo(b));
        System.out.println(a.equals("apple"));
        System.out.println(a.equalsIgnoreCase("APPLE"));
    }
}
```

```text
-1
true
true
```

`a.compareTo(b)` — lexicographic (dictionary-order) comparison: negative when `a` sorts before `b`, positive when after, `0` when equal. The exact negative number isn't meaningful on its own — only its sign is.

`.equals(...)` — content equality, the correct choice for comparing two strings' actual characters (never `==`, per the previous section). `.equalsIgnoreCase(...)` — the same comparison, case-insensitively.

## Challenge: reverse_words

Write `static String reverseWords(String s)` that reverses the **order** of the words, not the letters inside them: `"hello world"` → `"world hello"`.

Real input is messy: ignore spaces at the start and end, and treat several spaces in a row as one separator, so `"  hello   world "` → `"world hello"`. An empty or all-spaces string gives `""`. Build the result with a `StringBuilder`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`s.trim()` removes the outer spaces. Then `split(" +")` splits on runs of one or more spaces; a plain `split(" ")` would produce empty "words" between double spaces.
---
`"".split(" +")` still gives one empty word, so return `""` early when the trimmed string is empty.
---
Walk the words backwards: `for (int i = words.length - 1; i >= 0; i--) { sb.append(words[i]); if (i > 0) sb.append(' '); }`.
```

```challenge
static String reverseWords(String s) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert reverseWords("hello world").equals("world hello") && reverseWords("a b c").equals("c b a") && reverseWords("single").equals("single")
assert reverseWords("one two three four").equals("four three two one")
assert reverseWords("  hello   world ").equals("world hello") && reverseWords("x  y").equals("y x")
assert reverseWords("").equals("") && reverseWords("   ").equals("")
```

```solution
static String reverseWords(String s) {
    String trimmed = s.trim();
    if (trimmed.isEmpty()) return "";
    String[] words = trimmed.split(" +");
    StringBuilder sb = new StringBuilder();
    for (int i = words.length - 1; i >= 0; i--) {
        sb.append(words[i]);
        if (i > 0) sb.append(' ');
    }
    return sb.toString();
}
```

## Challenge: palindrome_and_capitalize

Write two string methods:

- `static boolean isPalindrome(String s)`: whether `s` reads the same backwards, counting only letters and digits and ignoring case: `"A man, a plan, a canal: Panama"` is one.
- `static String capitalizeWords(String s)`: each word starts with a capital and continues in lower case; spaces stay exactly as they were: `"hello wORLD  java"` → `"Hello World  Java"`.

Careful with `StringBuilder.reverse()`: unlike `String` methods, it **changes the builder itself** (and returns it). Read the forward text out before you reverse.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep only letters and digits: `if (Character.isLetterOrDigit(ch)) cleaned.append(Character.toLowerCase(ch));`.
---
`String forward = cleaned.toString(); return forward.equals(cleaned.reverse().toString());`. Swap those two steps round and you'd compare the reversed text with itself.
---
For `capitalizeWords`, remember whether the next letter starts a word: `startOfWord` is true at the beginning and after every space.
```

```challenge
static boolean isPalindrome(String s) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static String capitalizeWords(String s) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert isPalindrome("A man, a plan, a canal: Panama") && isPalindrome("No 'x' in Nixon") && isPalindrome("") && isPalindrome("12321")
assert !isPalindrome("hello") && !isPalindrome("ab") && !isPalindrome("race a car")
assert capitalizeWords("hello wORLD  java").equals("Hello World  Java") && capitalizeWords("a").equals("A") && capitalizeWords("").equals("")
assert capitalizeWords(" leading space").equals(" Leading Space") && capitalizeWords("ALL CAPS").equals("All Caps")
```

```solution
static boolean isPalindrome(String s) {
    StringBuilder cleaned = new StringBuilder();
    for (char ch : s.toCharArray()) {
        if (Character.isLetterOrDigit(ch)) cleaned.append(Character.toLowerCase(ch));
    }
    String forward = cleaned.toString();
    return forward.equals(cleaned.reverse().toString());
}

static String capitalizeWords(String s) {
    StringBuilder sb = new StringBuilder(s.length());
    boolean startOfWord = true;
    for (char ch : s.toCharArray()) {
        if (ch == ' ') {
            startOfWord = true;
            sb.append(ch);
        } else {
            sb.append(startOfWord ? Character.toUpperCase(ch) : Character.toLowerCase(ch));
            startOfWord = false;
        }
    }
    return sb.toString();
}
```

## Challenge: string_compare

Write two methods that compare text the right way:

- `static boolean safeEquals(String a, String b)`: whether two strings have the same text, where either may be `null` (two nulls count as equal). `a.equals(b)` throws when `a` is null, and `a == b` compares objects, not text.
- `static int countWord(String text, String word)`: how many times `word` appears in `text` as a **whole word**, ignoring case: in `"The cat sat; the CAT ran. Category!"`, `"cat"` appears twice (`Category` doesn't count).

Lower-case with `toLowerCase(Locale.ROOT)`: with no locale, a Turkish computer turns `"I"` into a dotless `ı`, and words stop matching.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`safeEquals`: `return a == null ? b == null : a.equals(b);`. Or use `Objects.equals(a, b)`, which does exactly that.
---
Split the text on anything that isn't a letter or digit: `text.toLowerCase(Locale.ROOT).split("[^a-z0-9]+")`.
---
Then count the pieces that equal the lower-cased word. A text starting with punctuation gives an empty first piece, which simply never matches.
```

```challenge
static boolean safeEquals(String a, String b) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static int countWord(String text, String word) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert safeEquals(new String("hi"), "hi") && safeEquals(null, null) && !safeEquals(null, "x") && !safeEquals("x", null) && !safeEquals("Hi", "hi")
assert countWord("The cat sat; the CAT ran. Category!", "cat") == 2 && countWord("The cat sat; the CAT ran. Category!", "the") == 2
assert countWord("", "cat") == 0 && countWord("...cat...", "CAT") == 1 && countWord("concatenate", "cat") == 0
assert countWord("one-two one", "one") == 2
```

```solution
static boolean safeEquals(String a, String b) {
    return a == null ? b == null : a.equals(b);
}

static int countWord(String text, String word) {
    String target = word.toLowerCase(Locale.ROOT);
    int count = 0;
    for (String piece : text.toLowerCase(Locale.ROOT).split("[^a-z0-9]+")) {
        if (piece.equals(target)) count++;
    }
    return count;
}
```
