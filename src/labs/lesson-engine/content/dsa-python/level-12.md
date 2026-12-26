---
series: dsa-python
level: 12
title: Inside a Hash Table
lang: python
---

# Inside a Hash Table

You've used `dict` since level 2 and trusted it to be fast. Now you'll build one. Why bother, when Python's is better than anything you or I would write? Because after this you can answer questions such as "why did it suddenly get slow?", "why can't a list be a key?" and "why does my own class get lost in a dict?"

## From key to bucket

Imagine a cloakroom with 8 hooks. You could search all the hooks for a coat. Or you agree on a rule that turns the ticket number into a hook: number modulo 8.

```python
def bucket_of(key, size):
    return hash(key) % size

for key in [3, 11, 20, 1000]:
    print(key, "-> bucket", bucket_of(key, 8))

print(hash(42), hash(3.0) == hash(3))
```

```output
3 -> bucket 3
11 -> bucket 3
20 -> bucket 4
1000 -> bucket 0
42 True
```

`hash` turns a key into a whole number, and `% size` turns this number into a position that exists. For small whole numbers, `hash` simply returns the number. For text, it stirs all the characters into a large number that looks random.

3 and 11 both want bucket 3: a *collision*. How likely is that? More than you'd think. With 23 keys in 365 buckets, the chance of at least one collision is already over 50%. (That's the birthday problem: 23 people in a room, and two probably share a birthday.) So collisions aren't an accident. They are normal, and the table has to live with them.

## Chaining: several coats on a hook

The simplest answer: each bucket is a small list of `(key, value)` pairs. To look something up, go to the bucket and search **only there**.

```python
buckets = [[] for _ in range(4)]
steps = 0

def put(key, value):
    buckets[hash(key) % len(buckets)].append((key, value))

def get(key):
    global steps
    for k, v in buckets[hash(key) % len(buckets)]:
        steps += 1
        if k == key:
            return v

for number in [10, 14, 7, 22, 9]:
    put(number, f"coat {number}")

for i, bucket in enumerate(buckets):
    print(i, bucket)
print(get(22), "after", steps, "comparisons")
```

```output
0 []
1 [(9, 'coat 9')]
2 [(10, 'coat 10'), (14, 'coat 14'), (22, 'coat 22')]
3 [(7, 'coat 7')]
coat 22 after 3 comparisons
```

Two things to notice:

- The pair stores the **key** too, and not just the value. Without it, you couldn't tell 10, 14 and 22 apart in bucket 2.
- The bucket is chosen with `hash`, and the key within the bucket is found with `==`. A key needs both.

```check
Why can't a list be used as a key in a dict?
- [ ] Lists are too long to be hashed :: Long tuples and long strings are hashed without trouble.
- [ ] Two lists can never be equal :: They can: `[1, 2] == [1, 2]` is true.
- [x] A list can change. Its hash would change too, and the table would then look in the wrong bucket :: Right. The entry would still be in the table, but no one would find it. Python prevents this by refusing to hash lists.
- [ ] Lists have no `==` :: They do. What they don't have is a hash that stays the same.
```

## Challenge: build a hash map

Write a class `HashMap` with chaining. It has a fixed number of buckets for now.

- `put(key, value)` stores a pair. If the key is already there, its value is replaced.
- `get(key, default=None)` returns the value, or the default.
- `remove(key)` returns `True` if the key was there and is now gone, and `False` otherwise.
- `len(table)` is the number of keys.

No dict and no set inside, please.

```challenge
class HashMap:
    def __init__(self, size=8):
        self.buckets = [[] for _ in range(size)]
        self.count = 0

    def __len__(self):
        return self.count

    def _bucket(self, key):
        return self.buckets[hash(key) % len(self.buckets)]

    def put(self, key, value):
        pass

    def get(self, key, default=None):
        pass

    def remove(self, key):
        pass
```

```hint
Every method begins the same way: `bucket = self._bucket(key)`, and then a loop over what's in it.
---
`put`: loop with `for i, (k, _) in enumerate(bucket):`. If `k == key`, replace the pair with `bucket[i] = (key, value)` and return. If the loop ends without a match, append the pair and add 1 to the count.
---
`remove`: find the position in the same way, then `bucket.pop(i)`, lower the count and `return True`. You leave the loop at once, so changing the list is safe here.
```

```test
table = HashMap(4)
table.put("tea", 3); table.put("milk", 0); table.put("tea", 5)
assert (table.get("tea"), table.get("milk"), len(table)) == (5, 0, 2)
assert table.get("salt") == None and table.get("salt", 9) == 9
for n in range(20):
    table.put(n, n * n)
assert [table.get(n) for n in range(20)] == [n * n for n in range(20)] and len(table) == 22
assert (table.remove(7), table.remove(7), table.get(7), len(table)) == (True, False, None, 21)
assert table.get(3) == 9 and table.get(11) == 121
assert len(table.buckets) == 4 and sum(len(bucket) for bucket in table.buckets) == 21
```

```solution
class HashMap:
    def __init__(self, size=8):
        self.buckets = [[] for _ in range(size)]
        self.count = 0

    def __len__(self):
        return self.count

    def _bucket(self, key):
        return self.buckets[hash(key) % len(self.buckets)]

    def put(self, key, value):
        bucket = self._bucket(key)
        for i, (k, _) in enumerate(bucket):
            if k == key:
                bucket[i] = (key, value)
                return
        bucket.append((key, value))
        self.count += 1

    def get(self, key, default=None):
        for k, value in self._bucket(key):
            if k == key:
                return value
        return default

    def remove(self, key):
        bucket = self._bucket(key)
        for i, (k, _) in enumerate(bucket):
            if k == key:
                bucket.pop(i)
                self.count -= 1
                return True
        return False
```

## When it gets crowded

With 8 buckets and 8 keys, a bucket holds one pair on average. With 8 buckets and 8,000 keys, it's 1,000 pairs, and each lookup walks through one of these long lists. That's O(n) again.

The number of keys divided by the number of buckets is called the *load factor*. Look at what it does to the work:

```python
from zlib import crc32          # a hash that is the same in every run

def average_steps(keys, size):
    buckets = [0] * size
    steps = 0
    for key in keys:
        spot = crc32(key.encode()) % size
        buckets[spot] += 1
        steps += buckets[spot]                        # the position in its bucket
    return steps / len(keys)

keys = [f"user {n}" for n in range(1000)]
for size in [8, 64, 512, 1024, 2048]:
    print(f"{size:>5} buckets, load {1000 / size:>6.2f}: {average_steps(keys, size):5.2f} steps")
```

```output
    8 buckets, load 125.00: 63.00 steps
   64 buckets, load  15.62:  8.36 steps
  512 buckets, load   1.95:  1.80 steps
 1024 buckets, load   0.98:  1.31 steps
 2048 buckets, load   0.49:  1.09 steps
```

As long as the load factor stays below about 1, a lookup takes one or two steps, **no matter how many keys there are**. So when it gets crowded, get more buckets.

But careful: the bucket of a key depends on the number of buckets. 11 % 8 is 3, and 11 % 16 is 11. So you can't just add buckets at the end. **Every key has to be put in its place again**: that's *rehashing*, and it costs O(n). If you double each time, it happens so rarely that a `put` is still O(1) amortised. It's the same calculation as for `append` in level 0.

## Challenge: let it grow

Extend the table. After a **new** key has been added, check: if there are now more keys than 3/4 of the number of buckets, double the number of buckets and put every pair in its new place. Replacing a value never makes the table grow.

`moves` counts how many pairs have been moved to a new table, over the whole life of the table.

```challenge
class HashMap:
    def __init__(self, size=8):
        self.buckets = [[] for _ in range(size)]
        self.count = 0
        self.moves = 0

    def get(self, key, default=None):
        for k, value in self.buckets[hash(key) % len(self.buckets)]:
            if k == key:
                return value
        return default

    def put(self, key, value):
        bucket = self.buckets[hash(key) % len(self.buckets)]
        for i, (k, _) in enumerate(bucket):
            if k == key:
                bucket[i] = (key, value)
                return
        bucket.append((key, value))
        self.count += 1

    def _grow(self):
        pass
```

```hint
In `put`, after counting the new key: `if self.count > len(self.buckets) * 3 / 4: self._grow()`.
---
In `_grow`: keep the old buckets in a variable, make a new list with twice as many empty ones, then go through all the old pairs.
---
For each old pair, append it to `self.buckets[hash(key) % len(self.buckets)]`, with the **new** length, and add 1 to `self.moves`. If you call `put` for this, the count would go up again.
```

```test
table = HashMap(8)
for n in range(6):
    table.put(n * 8, n)
assert (len(table.buckets), table.moves) == (8, 0)
table.put(0, "zero")
assert (len(table.buckets), table.count) == (8, 6)
table.put(48, 6)
assert (len(table.buckets), table.count, table.moves) == (16, 7, 7)
assert [table.get(n * 8) for n in range(7)] == ["zero", 1, 2, 3, 4, 5, 6]
for n in range(1000):
    table.put(("item", n), n)
assert all(table.get(("item", n)) == n for n in range(1000)) and table.count == 1007
assert len(table.buckets) == 2048 and table.moves < 2 * table.count and max(map(len, table.buckets)) < 12
```

```solution
class HashMap:
    def __init__(self, size=8):
        self.buckets = [[] for _ in range(size)]
        self.count = 0
        self.moves = 0

    def get(self, key, default=None):
        for k, value in self.buckets[hash(key) % len(self.buckets)]:
            if k == key:
                return value
        return default

    def put(self, key, value):
        bucket = self.buckets[hash(key) % len(self.buckets)]
        for i, (k, _) in enumerate(bucket):
            if k == key:
                bucket[i] = (key, value)
                return
        bucket.append((key, value))
        self.count += 1
        if self.count > len(self.buckets) * 3 / 4:
            self._grow()

    def _grow(self):
        old = self.buckets
        self.buckets = [[] for _ in range(len(old) * 2)]
        for bucket in old:
            for key, value in bucket:
                self.buckets[hash(key) % len(self.buckets)].append((key, value))
                self.moves += 1
```

```check
A hash map is O(1) "on average". When is it O(n) for a single lookup?
- [ ] Whenever it has more than a million keys :: The number of keys doesn't matter as long as the number of buckets grows with it.
- [x] When very many keys land in the same bucket :: Right. A poor hash function can cause it, and so can an attacker who picks keys that collide on purpose. That's why Python stirs a secret random number into the hash of text.
- [ ] When the key isn't in the table :: Then the one bucket is searched to its end, and it's short.
- [ ] Never :: Average isn't a guarantee. If you need one, use a balanced tree: O(log n) in every case.
```

## Your own classes as keys

Python can put your objects in a dict, but by default only the very same object counts as equal:

```python
class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y

names = {Point(1, 2): "well"}
print(Point(1, 2) in names)
```

```output
False
```

It looks lost, but it was never equal to begin with. To make points with the same values count as the same key, a class needs **two** methods, and they have to agree:

> If `a == b`, then `hash(a) == hash(b)`.

The other direction isn't needed. Unequal keys may have the same hash: that's only a collision.

The easy way to a good hash: put exactly the fields that `__eq__` compares in a tuple, and hash the tuple. A `@dataclass(frozen=True)` writes both methods for you.

## Challenge: a key of your own

A shop's product codes are typed in all sorts of ways: `"AB-12"`, `"ab 12"`, `"ab12"`. They all mean the same product.

Write a class `Code(text)` that can be used as a key in a dict. Two codes are equal if they match after removing spaces and dashes and ignoring upper and lower case. `str(code)` gives the text as it was typed. Compared with something that isn't a `Code`, it's not equal: return `NotImplemented` in that case, and Python takes care of the rest.

```challenge
class Code:
    def __init__(self, text):
        self.text = text
```

```hint
Work out the cleaned text once, in the constructor, and use it in both methods. Then they can't disagree.
---
`self._clean = text.replace(" ", "").replace("-", "").lower()`
---
`__eq__`: `if not isinstance(other, Code): return NotImplemented`, then compare the cleaned texts. `__hash__`: `return hash(self._clean)`.
```

```test
stock = {Code("AB-12"): 7}
assert stock.get(Code("ab 12")) == 7 and Code("a b12") in stock
assert Code("AB-13") not in stock and Code("AB-12") != Code("AB-21")
assert len({Code("x-1"), Code("X1"), Code(" x 1 ")}) == 1
assert str(Code("AB-12")) == "AB-12"
assert (Code("ab12") == "ab12") == False and Code("ab12").__eq__("ab12") is NotImplemented
assert len({hash(Code(f"p{n}")) for n in range(100)}) > 90
```

```solution
class Code:
    def __init__(self, text):
        self.text = text
        self._clean = text.replace(" ", "").replace("-", "").lower()

    def __eq__(self, other):
        if not isinstance(other, Code):
            return NotImplemented
        return self._clean == other._clean

    def __hash__(self):
        return hash(self._clean)

    def __str__(self):
        return self.text
```

## How Python's dict does it

Python doesn't use lists in the buckets. If a place is taken, it tries another place in the same table, following a fixed pattern, until it finds the key or an empty place. That's called *open addressing*. It uses less memory, and neighbouring places are quick to read. Removing gets trickier: a removed entry has to leave a mark, or a search that has to pass over this place would stop too early.

The entries themselves are in a second list, in the order they were added. That's why a dict remembers its order.

**Common mistakes**

- Writing `__eq__` without `__hash__`. Python then refuses to use the object as a key: "unhashable type".
- Changing a field that is part of the hash while the object is in a dict.
- Expecting the same `hash("text")` in the next run of the program. Use `hashlib` when a hash has to be stored.

**Debug tip:** if your own table loses keys, print all the buckets, and next to each key print `hash(key) % size`. A key in the wrong bucket shows itself at once, and most often the cause is a grow that didn't rehash.
