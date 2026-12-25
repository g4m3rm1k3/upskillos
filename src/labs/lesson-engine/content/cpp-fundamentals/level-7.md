---
series: cpp-fundamentals
level: 7
title: Strings & the Standard Library
lang: cpp
---

# Strings & the Standard Library

C-style strings (`char[]`) are just arrays of characters terminated by a null byte `\0`. They are error-prone and tedious to work with. C++ provides `std::string` — a class from the standard library that manages its own memory, knows its own length, and supports operators and methods that make string manipulation safe and readable. This lesson also introduces `std::vector`, the standard library's resizable array.

## std::string — The Safe String

```cpp
#include <iostream>
#include <string>
using namespace std;

int main() {
    string name = "Alice";
    string greeting = "Hello, " + name + "!";

    cout << greeting << endl;
    cout << "Length: " << name.length() << endl;
    cout << "First char: " << name[0] << endl;
    cout << "Last char: " << name[name.length() - 1] << endl;

    name += " Smith";
    cout << name << endl;

    return 0;
}
```

```output
Hello, Alice!
Length: 5
First char: A
Last char: e
Alice Smith
```

`#include <string>` — includes the string class. (Some compilers include it implicitly via `<iostream>`, but always include it explicitly.)

`"Hello, " + name` — the `+` operator concatenates strings. At least one operand must be a `std::string`; the other can be a string literal.

`name[0]` — index into a string to get a character. No bounds checking (like arrays). Use `name.at(0)` for bounds-checked access (throws an exception out of range).

`name.length()` — returns the number of characters as a `size_t` (an unsigned integer type).

**CS lens:** `std::string` stores characters in a heap-allocated buffer and tracks the length separately. This is why `length()` is O(1) — it reads a stored integer, not count characters. A C-style `strlen()` is O(n) because it scans for the `\0`. The `std::string` class also handles memory management — when the string grows, it reallocates automatically.

## Common String Methods

```cpp
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s = "Hello, World!";

    cout << s.substr(7, 5)         << endl;
    cout << s.find("World")        << endl;
    cout << (s.find("xyz") == string::npos ? "not found" : "found") << endl;

    string lower = s;
    for (char& c : lower) {
        if (c >= 'A' && c <= 'Z') c += 32;
    }
    cout << lower << endl;

    return 0;
}
```

```output
World
7
not found
hello, world!
```

`s.substr(7, 5)` — returns a new string starting at index 7 with length 5.
`s.find("World")` — returns the index of the first occurrence of the substring. Returns `string::npos` (a very large integer) if not found.
`string::npos` — a sentinel value meaning "not found". Comparing `find()` result to `string::npos` is the standard pattern.

`for (char& c : lower)` — a range-based for loop over the characters. `char&` is a reference, so modifying `c` modifies the character in `lower`. `c += 32` converts uppercase ASCII to lowercase (A is 65, a is 97 — the difference is 32).

```check
`string s = "hi";` What's the difference between `s[10]` and `s.at(10)`?
- [x] `s[10]` doesn't check and is undefined behaviour; `s.at(10)` checks and throws `out_of_range` :: Use `at` when an index might be wrong.
- [ ] Both throw :: `[]` never checks.
- [ ] Both return an empty character :: Neither does that.
```

```check
`vector<int> v; v.push_back(4); v.push_back(9);` What are `v.size()` and `v[1]`?
- [ ] 1 and 4 :: Two values were pushed.
- [x] 2 and 9 :: `push_back` adds to the end; indexes start at 0.
- [ ] 2 and 4 :: `v[0]` is 4.
```

## std::vector — A Resizable Array

`std::vector` is C++'s standard resizable array. It owns its memory, grows automatically, and always knows its size:

```cpp
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> scores;

    scores.push_back(88);
    scores.push_back(92);
    scores.push_back(75);
    scores.push_back(95);

    cout << "Count: " << scores.size() << endl;
    cout << "First: " << scores[0] << endl;

    int total = 0;
    for (int score : scores) {
        total += score;
    }
    cout << "Average: " << total / (int)scores.size() << endl;

    scores.pop_back();
    cout << "After pop: " << scores.size() << endl;

    return 0;
}
```

```output
Count: 4
First: 88
Average: 87
After pop: 3
```

`vector<int>` — a vector of integers. The type in `<>` is the **template parameter** — vectors can hold any type: `vector<string>`, `vector<double>`, `vector<Point>`.

`push_back(value)` — appends to the end. Amortized O(1).
`pop_back()` — removes the last element. O(1).
`scores.size()` — returns the number of elements as `size_t`.
`(int)scores.size()` — cast to `int` to avoid a signed/unsigned comparison warning when dividing.

`for (int score : scores)` — range-based for: iterates over all elements. `score` is a copy. Use `int& score` to modify elements in-place.

**SE lens:** Prefer `std::vector` over raw arrays in almost all new code. It is safer (knows its size), more flexible (resizes), and performs identically to a raw array for random access (both are O(1) index).

## Challenge: word_count

Write `int wordCount(const string& sentence)`: how many words there are, where words are separated by **any number** of spaces. Leading and trailing spaces don't make extra words, and an empty or all-space string has 0 words.

Counting spaces and adding 1 breaks on every one of those cases. Count the start of each word instead: a non-space character that is either first or follows a space.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Loop over the characters with an index, or with `for (char ch : sentence)` while remembering the previous character.
---
A word starts at position `i` when `sentence[i] != ' '` and (`i == 0` or `sentence[i - 1] == ' '`).
---
Count those starts; nothing else needs counting.
```

```challenge
int wordCount(const string& sentence) {
    // TODO: replace this placeholder
    return -1;
}
```

```test
assert wordCount("hello world") == 2 && wordCount("one") == 1
assert wordCount("") == 0 && wordCount("     ") == 0
assert wordCount("  leading and trailing  ") == 3
assert wordCount("many    spaces   between") == 3
assert wordCount("a b c d e") == 5 && wordCount("x ") == 1
```

```solution
int wordCount(const string& sentence) {
    int count = 0;
    for (size_t i = 0; i < sentence.size(); i++) {
        bool startsWord = sentence[i] != ' ' && (i == 0 || sentence[i - 1] == ' ');
        if (startsWord) count++;
    }
    return count;
}
```

## Challenge: title_case

Write `string titleCase(const string& text)`: a copy where the first letter of every word is upper case and every other letter lower case. Spaces stay exactly as they are, and characters that aren't letters stay unchanged.

`toupper` and `tolower` work on one character (from `<cctype>`, already included in the starter). They take and return an `int`; give them an `unsigned char` so characters above 127 can't cause undefined behaviour, and convert the result back to `char`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Copy the string first: `string result = text;`, then change `result[i]` in a loop.
---
A letter starts a word when it's first or the character before it is a space.
---
`result[i] = static_cast<char>(toupper(static_cast<unsigned char>(result[i])));` and the same with `tolower`.
```

```challenge
#include <cctype>

string titleCase(const string& text) {
    // TODO
    return "";
}
```

```test
assert titleCase("hello world") == "Hello World"
assert titleCase("tHE qUICK bROWN") == "The Quick Brown"
assert titleCase("  two  spaces ") == "  Two  Spaces "
assert titleCase("") == "" && titleCase("a") == "A" && titleCase("42 is the answer") == "42 Is The Answer"
string original = "keep me";
string changed = titleCase(original);
assert original == "keep me" && changed == "Keep Me"
```

```solution
#include <cctype>

string titleCase(const string& text) {
    string result = text;
    for (size_t i = 0; i < result.size(); i++) {
        unsigned char ch = static_cast<unsigned char>(result[i]);
        bool startsWord = i == 0 || result[i - 1] == ' ';
        result[i] = static_cast<char>(startsWord ? toupper(ch) : tolower(ch));
    }
    return result;
}
```

## Challenge: running_total

Write `vector<long long> runningTotal(const vector<int>& values)`: a new vector where each element is the sum of all values up to and including that position. `{3, 1, 4}` gives `{3, 4, 8}`; an empty vector gives an empty vector.

Use `push_back` to grow the result, and keep the sum in a `long long`: a long list of large `int`s soon passes the `int` limit.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Start with `vector<long long> totals;` and `long long sum = 0;`.
---
A range-based loop reads every value: `for (int v : values) { sum += v; totals.push_back(sum); }`.
---
Return `totals`. The input is a `const` reference, so it isn't copied and can't be changed.
```

```challenge
vector<long long> runningTotal(const vector<int>& values) {
    // TODO
    return {};
}
```

```test
assert runningTotal({3, 1, 4}) == vector<long long>({3, 4, 8})
assert runningTotal({}).empty() && runningTotal({5}) == vector<long long>({5})
assert runningTotal({-2, 2, -2}) == vector<long long>({-2, 0, -2})
vector<int> big(3, 2000000000);
assert runningTotal(big).back() == 6000000000LL && runningTotal(big).size() == 3
vector<int> source = {1, 2, 3};
assert runningTotal(source) == vector<long long>({1, 3, 6}) && source.size() == 3
```

```solution
vector<long long> runningTotal(const vector<int>& values) {
    vector<long long> totals;
    long long sum = 0;
    for (int v : values) {
        sum += v;
        totals.push_back(sum);
    }
    return totals;
}
```
