---
series: dsa-python
level: 18
title: Tries
lang: python
---

# Tries

You type "al" into the search box, and at once it suggests "alarm", "album" and "algebra". The dictionary behind it has 400,000 words, and you're waiting for the answer after *each* key you press.

A set can say whether "album" is a word. But "which words begin with al?" is a question it can't answer without going through all of them. What helps is a tree in which words with the same beginning **share the same path**. It's called a *trie*, from re**trie**val, and usually pronounced "try".

## A path for each word

```text
(root)
  └─ c
     ├─ a
     │  ├─ r •            car
     │  │  └─ t •         cart
     │  └─ t •            cat
     └─ o
        └─ w •            cow
```

Each step down is a letter. The dot says "a word ends here". It is needed because "car" is a word although the path goes on, while "ca" is a path without being a word.

In Python, a node can be a dict from letter to child node:

```python
END = "•"

def add(root, word):
    node = root
    for letter in word:
        node = node.setdefault(letter, {})     # go down, making the step if it's missing
    node[END] = True

root = {}
for word in ["car", "cat", "cow"]:
    add(root, word)
print(root)

node = root
for letter in "ca":
    node = node[letter]
print("after 'ca' can come:", list(node))
```

```output
{'c': {'a': {'r': {'•': True}, 't': {'•': True}}, 'o': {'w': {'•': True}}}}
after 'ca' can come: ['r', 't']
```

Looking up a word with 5 letters takes 5 steps, whether the trie holds ten words or ten million. The time depends on the **length of the word**, not on the number of words.

```check
A trie holds only the word "carpet". What do you find if you walk along the letters of "car"?
- [ ] The way ends, because "car" was never added :: The path c, a, r exists: it's part of "carpet".
- [x] A node, but without the mark for the end of a word :: Right. So "is there a word that begins with car?" gets a yes, and "is car a word?" gets a no. Mixing these two up is the classic bug.
- [ ] The word "car" :: Nobody added it. A path alone doesn't make a word.
- [ ] An error :: Every step exists, so there's nothing to go wrong.
```

## Challenge: trie

Write a class `Trie`:

- `add(word)` adds a word
- `word in trie` says whether exactly this word was added
- `starts_with(prefix)` says whether at least one word begins with the prefix. Every word begins with `""`, so for an empty prefix the answer is `True` as soon as there's a word.
- `len(trie)` is the number of different words

```challenge
class Trie:
    def __init__(self):
        self.root = {}
        self.count = 0

    def __len__(self):
        return self.count

    def add(self, word):
        pass

    def __contains__(self, word):
        return False

    def starts_with(self, prefix):
        return False
```

```hint
Three methods walk along the letters. Write a helper `_find(text)` that returns the node at the end of the path, or `None` if a step is missing.
---
`in`: the node exists **and** has the end mark. `starts_with`: the node exists. An empty trie needs care: its root exists, but no word does.
---
In `add`, only count the word if the end mark isn't there yet. For the mark, use a key that can't be a letter, such as `None`.
```

```test
trie = Trie()
assert (len(trie), trie.starts_with(""), "" in trie) == (0, False, False)
for word in ["car", "cart", "cat", "cow", "car"]:
    trie.add(word)
assert len(trie) == 4
assert "car" in trie and "cart" in trie and "ca" not in trie and "cards" not in trie
assert trie.starts_with("ca") and trie.starts_with("cart") and trie.starts_with("") and not trie.starts_with("cx") and not trie.starts_with("carts")
trie.add("")
assert "" in trie and len(trie) == 5
```

```solution
class Trie:
    def __init__(self):
        self.root = {}
        self.count = 0

    def __len__(self):
        return self.count

    def _find(self, text):
        node = self.root
        for letter in text:
            node = node.get(letter)
            if node is None:
                return None
        return node

    def add(self, word):
        node = self.root
        for letter in word:
            node = node.setdefault(letter, {})
        if None not in node:
            node[None] = True
            self.count += 1

    def __contains__(self, word):
        node = self._find(word)
        return node is not None and None in node

    def starts_with(self, prefix):
        node = self._find(prefix)
        return node is not None and len(node) > 0
```

## From a prefix to its words

To collect all the words below a node, walk through the subtree, and carry the letters of the path along. If you visit the children in alphabetical order, the words come out in alphabetical order as well, without any sorting at the end.

```python
END = ""

def add(root, word):
    node = root
    for letter in word:
        node = node.setdefault(letter, {})
    node[END] = True

def words_below(node, path):
    for letter in sorted(node):          # END is "", and that sorts before every letter
        if letter == END:
            yield path
        else:
            yield from words_below(node[letter], path + letter)

root = {}
for word in ["cow", "cart", "car", "cat"]:
    add(root, word)

print(list(words_below(root["c"]["a"], "ca")))
print(list(words_below(root, "")))
```

```output
['car', 'cart', 'cat']
['car', 'cart', 'cat', 'cow']
```

It's the pre-order walk of level 9: first the word that ends here, then everything that goes on from here. That's why "car" comes before "cart".

It's a generator, so you can stop after the first ten suggestions, and the rest of the subtree is never visited.

## Challenge: suggestions

Good suggestions show the *most popular* words first. Write a class `Suggester`:

- `add(word, times=1)` counts how often a word was searched for. If the word is already there, `times` is added to its count.
- `suggest(prefix, limit)` returns up to `limit` words that begin with the prefix: the most searched ones first, and in alphabetical order if the counts are equal.

```challenge
class Suggester:
    def __init__(self):
        self.root = {}

    def add(self, word, times=1):
        pass

    def suggest(self, prefix, limit):
        return []
```

```hint
Store the count at the end mark instead of `True`: `node[END] = node.get(END, 0) + times`.
---
In `suggest`: walk to the node of the prefix. If a step is missing, return `[]`. Then collect `(count, word)` for everything below.
---
Sort with the key `(-count, word)` and cut off at the limit.
```

```test
box = Suggester()
for word, times in [("album", 3), ("alarm", 9), ("algebra", 3), ("ale", 1), ("beach", 50)]:
    box.add(word, times)
assert box.suggest("al", 3) == ["alarm", "album", "algebra"]
box.add("ale"); box.add("ale", 8)
assert box.suggest("al", 2) == ["ale", "alarm"]
assert box.suggest("", 1) == ["beach"] and box.suggest("alb", 5) == ["album"] and box.suggest("ale", 5) == ["ale"]
assert box.suggest("x", 5) == [] and box.suggest("albums", 5) == [] and Suggester().suggest("", 5) == []
```

```solution
END = ""

class Suggester:
    def __init__(self):
        self.root = {}

    def add(self, word, times=1):
        node = self.root
        for letter in word:
            node = node.setdefault(letter, {})
        node[END] = node.get(END, 0) + times

    def suggest(self, prefix, limit):
        node = self.root
        for letter in prefix:
            if letter not in node:
                return []
            node = node[letter]
        found = []
        waiting = [(node, prefix)]
        while waiting:
            node, path = waiting.pop()
            for letter, below in node.items():
                if letter == END:
                    found.append((-below, path))
                else:
                    waiting.append((below, path + letter))
        return [word for _, word in sorted(found)[:limit]]
```

For very short prefixes, thousands of words lie below. Real search boxes therefore store the best ten suggestions in **each** node. Then there's nothing left to collect. It costs memory and makes adding slower. It's the trade from level 2 again: space for time.

```check
You have 400,000 words that never change, and only need "all words with this prefix". What works about as well as a trie, with less memory?
- [ ] A set of the words :: A set can't find anything by its beginning.
- [ ] A heap :: A heap only knows the smallest item.
- [x] A sorted list and binary search :: Right. Words with the same beginning are next to each other. `bisect_left(words, "al")` gives the first one, and from there you read on. A trie wins when words are added all the time, or when you follow several paths at once, as in the next challenge.
- [ ] A dict from the first letter to its words :: That helps a little, but there would still be about 20,000 words under "a".
```

## Follow many paths at once

A crossword: you have `c?t`, where `?` stands for any letter. In a trie, `?` simply means: try **all** the children. If one path leads nowhere, only this path ends. That is backtracking (level 16) on a tree that contains only real words, so hopeless letters aren't even tried.

## Challenge: crossword search

Write `match(words, pattern)` that returns a sorted list of the words that fit the pattern. `?` stands for exactly one letter, and `*` for any number of letters, including none. All other characters stand for themselves.

The last test has more than a thousand words. Build a trie of the words and walk down it with the pattern. Each word may appear only once in the result, even if `*` can fit it in several ways. Don't use the `re` or `fnmatch` modules.

```challenge
def match(words, pattern):
    return []
```

```hint
Write a function `walk(node, i, path)`: we're at `node`, and `pattern[i:]` is still to be matched. If `i == len(pattern)`, the word counts if it ends here.
---
A letter: go on to that child, if there is one. `?`: go on to every child, with `i + 1`.
---
`*` has two options at each node: it's finished (stay at this node, `i + 1`), or it swallows one more letter (go to every child, keep `i`). Put the results in a set, because several ways may lead to the same word.
```

```test
words = ["cat", "cut", "cart", "coat", "act", "cast", "at", "c", "catcat"]
assert match(words, "c?t") == ["cat", "cut"]
assert match(words, "c*t") == ["cart", "cast", "cat", "catcat", "coat", "cut"]
assert match(words, "*at") == ["at", "cat", "catcat", "coat"] and match(words, "c") == ["c"] and match(words, "ca") == []
assert match(words, "*a*t*") == ["act", "at", "cart", "cast", "cat", "catcat", "coat"]
assert match(words, "????") == ["cart", "cast", "coat"] and match(words, "") == [] and match(["", "a"], "*") == ["", "a"]
many = [a + b + c + d for a in "bcdfg" for b in "aeiou" for c in "lmnrst" for d in "aeioukpt"]
assert match(many, "b?l*") == sorted(w for w in many if w[0] == "b" and w[2] == "l") and match(many, "*zz*") == []
```

```solution
def match(words, pattern):
    end = ""
    root = {}
    for word in words:
        node = root
        for letter in word:
            node = node.setdefault(letter, {})
        node[end] = True

    found = set()

    def walk(node, i, path):
        if i == len(pattern):
            if end in node:
                found.add(path)
            return
        sign = pattern[i]
        if sign == "*":
            walk(node, i + 1, path)
        for letter, below in node.items():
            if letter == end:
                continue
            if sign == "*":
                walk(below, i, path + letter)
            elif sign == "?" or sign == letter:
                walk(below, i + 1, path + letter)

    walk(root, 0, "")
    return sorted(found)
```

## Not only for letters

A trie works for anything that consists of a series of parts: the folders in a path, the digits of a phone number, the bits of an internet address. Routers use one to find the **longest** matching beginning of an address, among a million rules, for every single packet.

The price is memory. Each letter is a node of its own, and in Python that's a whole dict. A *compressed trie* merges chains with no branches into one step.

**Common mistakes**

- Forgetting the end mark, or using a letter as the mark that could appear in a word.
- Answering `starts_with` with the rule for whole words, or the other way round.
- Using a trie just to check for whole words. A set does that faster and with less memory.

**Debug tip:** print the trie for three short words, two of which share a beginning. The nested dicts can be read directly, as in the first example. A missing end mark stands out at once.
