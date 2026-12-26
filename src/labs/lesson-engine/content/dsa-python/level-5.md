---
series: dsa-python
level: 5
title: Linked Lists
lang: python
---

# Linked Lists

Picture a treasure hunt. Each note holds a word and the place of the next note. You can't jump to the seventh note, because only the sixth one knows where it is. But adding a note in the middle is easy: change what one note says, and nothing else has to move.

That is a *linked list*. A Python list is the opposite: jumping anywhere is easy, and adding in the middle shifts everything after it. You'll rarely write linked lists at work, but trees, graphs, hash tables and caches are all built from the same part: **an object that points to other objects**.

## Nodes

Each note in the hunt is a *node*: a value, and a reference to the next node. The last one points to `None`. To hold the whole list, you only need the first node, the *head*.

```python
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

head = Node("oak", Node("well", Node("barn")))

current = head
while current is not None:
    print(current.value)
    current = current.next

print(head.next.next.value)
```

```output
oak
well
barn
barn
```

The loop is worth learning by heart: start at the head, do something, step to `next`, stop at `None`. Nearly every linked list algorithm is this loop with a small twist. Forget the line `current = current.next` and it runs forever.

## Challenge: list sum

Write `list_sum(head)` that returns the sum of all values in a linked list. An empty list is just `None`, and its sum is 0.

```challenge
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

def list_sum(head):
    pass
```

```hint
Use the loop from the lesson. What do you do with each value instead of printing it?
---
Start with `total = 0` and `current = head`. The loop doesn't run at all for an empty list, so 0 comes out by itself.
---
In the loop: `total += current.value`, then `current = current.next`. After the loop, `return total`.
```

```test
assert list_sum(None) == 0
assert list_sum(Node(5)) == 5
assert list_sum(Node(1, Node(2, Node(3)))) == 6
assert list_sum(Node(-1, Node(0, Node(1, Node(4))))) == 4
```

```solution
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

def list_sum(head):
    total = 0
    current = head
    while current is not None:
        total += current.value
        current = current.next
    return total
```

## Changing the chain

To insert after a node, two references change. The order matters: **first tie the new node to the rest, then let go of the old link.**

```python
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

def show(head):
    parts = []
    while head is not None:
        parts.append(head.value)
        head = head.next
    print(" -> ".join(parts))

def insert_after(node, value):
    node.next = Node(value, node.next)    # the new node points to the rest first

def remove_after(node):
    if node.next is not None:
        node.next = node.next.next        # step over one node

head = Node("oak", Node("well", Node("barn")))
insert_after(head, "gate")
show(head)
remove_after(head.next)
show(head)
head = Node("start", head)                # insert at the front: O(1)
show(head)
```

```output
oak -> gate -> well -> barn
oak -> gate -> barn
start -> oak -> gate -> barn
```

| | Python list | linked list |
|---|---|---|
| read item number i | O(1) | O(i): walk there |
| insert or remove at the front | O(n) | O(1) |
| insert after a node you already hold | O(n) | O(1) |
| find a value | O(n) | O(n) |
| memory per item | one reference | a whole object |

Watch the third row. "O(1) insert in the middle" is only true if you already hold the node. If you have to walk there first, the walk costs O(n), and in practice a Python list often wins: its boxes lie side by side, and computers read neighbouring memory much faster than scattered memory.

```check
You keep the tasks of the day in a linked list, and hold only the head. How expensive is adding a task at the END?
- [ ] O(1), because linked lists are quick at inserting :: The insertion itself is quick, but you first have to get to the last node.
- [x] O(n), unless you also keep a reference to the last node :: Right. Keeping a `tail` reference as well makes it O(1), and that's why queue classes store both ends.
- [ ] O(n), because all nodes move one place :: Nothing moves in a linked list. The cost is in the walk.
- [ ] O(log n) :: Halving needs a way to jump to the middle, and a linked list has none.
```

## Challenge: reverse a list

Write `reverse(head)` that turns the arrows around, so that the last node becomes the head, and returns the new head. Reuse the same nodes: don't create any, and don't copy the values into a Python list.

```text
before:   1 -> 2 -> 3 -> None
after:    None <- 1 <- 2 <- 3          the new head is 3
```

```challenge
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

def reverse(head):
    return head
```

```hint
At each node, `next` must point to the node *before* it. So you have to carry the previous node along.
---
As soon as you change `current.next`, you lose the way to the rest. Save it first: `rest = current.next`.
---
Four lines in the loop: save the rest, point back to `previous`, move `previous` to `current`, move `current` to the rest. At the end, `previous` is the new head.
```

```test
nodes = [Node(n) for n in (1, 2, 3, 4)]
for a, b in zip(nodes, nodes[1:]):
    a.next = b
assert reverse(nodes[0]) is nodes[3]
assert [n.next.value if n.next else None for n in nodes] == [None, 1, 2, 3]
assert [n.value for n in nodes] == [1, 2, 3, 4]
assert reverse(None) == None
one = Node(7)
assert reverse(one) is one and one.next == None
```

```solution
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

def reverse(head):
    previous = None
    current = head
    while current is not None:
        rest = current.next
        current.next = previous
        previous = current
        current = rest
    return previous
```

## A slow walker and a fast one

How do you find the middle of a linked list? You could count the nodes, then walk again to half of the count. Or let two walkers start together, one taking **two** steps whenever the other takes one. When the fast one reaches the end, the slow one is in the middle.

```python
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

def middle(head):
    slow = fast = head
    while fast is not None and fast.next is not None:
        slow = slow.next
        fast = fast.next.next
    return slow.value

print(middle(Node(1, Node(2, Node(3, Node(4, Node(5)))))))
print(middle(Node(1, Node(2, Node(3, Node(4))))))
```

```output
3
3
```

The condition checks `fast` **and** `fast.next`, in that order. The fast walker takes two steps, so both must exist. With an even number of nodes, this version gives the second of the two in the middle.

Now a nastier problem. Because of a bug, some node points back to an earlier one. The normal loop would walk in circles forever. You could store every visited node in a set, which costs O(n) memory. The two walkers do it with none. On a round track, a runner who is twice as fast always catches the slow one. On a straight road, the fast one simply arrives.

Can the fast walker jump *over* the slow one? No. Once both are on the loop, the gap between them shrinks by exactly 1 in every round: 5, 4, 3, 2, 1, 0. It can't skip the 0.

## Challenge: has cycle

Write `has_cycle(head)` that returns `True` if following `next` would go round forever, and `False` if the list ends. Use O(1) extra memory: no set, no list, and don't change the nodes.

```challenge
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

def has_cycle(head):
    pass
```

```hint
Take the two walkers from `middle`. What does it mean if the fast one gets to `None`? What does it mean if they meet?
---
They start at the same node, so compare them *after* they have moved, not before.
---
Ask "are these the same node?" with `slow is fast`. Two different nodes may hold equal values.
```

```test
assert has_cycle(None) == False and has_cycle(Node(1)) == False
assert has_cycle(Node(1, Node(1, Node(1, Node(1))))) == False
def ring(n, back_to):
    nodes = [Node(0) for _ in range(n)]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    nodes[-1].next = nodes[back_to]
    return nodes[0]
assert has_cycle(ring(3, 0)) == True and has_cycle(ring(2, 0)) == True
assert has_cycle(ring(1, 0)) == True
assert has_cycle(ring(50, 47)) == True and has_cycle(ring(50, 49)) == True
assert not {"set", "id", "append", "value", "add"} & set(has_cycle.__code__.co_names)
```

```solution
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

def has_cycle(head):
    slow = fast = head
    while fast is not None and fast.next is not None:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False
```

## Where linked lists earn their keep

A browser keeps recently used images in memory. There's room for only so many, so when a new one arrives, the one that hasn't been used **for the longest time** is thrown out. This is an *LRU cache* (least recently used), and you'll find one in databases, processors and web servers.

It needs two things to be fast at once:

1. find an entry by its key: a **dict** does that
2. move an entry to the "just used" end, from anywhere: a **linked list** does that, if every node also knows the node *before* it

A list whose nodes point both ways is *doubly linked*. A node can then take itself out:

```text
node.before.after = node.after
node.after.before = node.before
```

Empty lists and ends make this messy: what if there is no node before? A neat trick is to add two dummy nodes, called *sentinels*, that are always there: one before the first real node, and one after the last. Then every real node has two neighbours, and the special cases disappear.

```check
In an LRU cache, why does the dict store the *nodes* and not just the values?
- [ ] To save memory :: It costs more memory: a node with two references for each entry.
- [ ] Because a dict can't store plain values :: It can. But the value alone doesn't say where its node is in the list.
- [x] So that a lookup gives the node, which can be unlinked without walking the list :: Right. Finding it is O(1) thanks to the dict, and moving it is O(1) thanks to the two links. Neither structure could do both.
- [ ] So that the entries stay sorted by key :: Nothing here is sorted by key. The list is ordered by last use.
```

## Challenge: least recently used

Write a class `LRUCache`:

- `LRUCache(capacity)` holds at most `capacity` entries (1 or more).
- `get(key)` returns the value, or `None` if the key isn't there. The entry now counts as just used.
- `put(key, value)` stores or replaces a value. The entry now counts as just used. If there are too many entries, the least recently used one goes.
- `keys()` returns the keys from least recently to most recently used.

`_unlink` and `_add_last` are the two moves that you need. Fill them in first.

```challenge
class Node:
    def __init__(self, key=None, value=None):
        self.key = key
        self.value = value
        self.before = None
        self.after = None

class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.nodes = {}                  # key -> node
        self.first = Node()              # sentinel before the oldest
        self.last = Node()               # sentinel after the newest
        self.first.after = self.last
        self.last.before = self.first

    def _unlink(self, node):
        pass

    def _add_last(self, node):
        pass

    def get(self, key):
        pass

    def put(self, key, value):
        pass

    def keys(self):
        found = []
        node = self.first.after
        while node is not self.last:
            found.append(node.key)
            node = node.after
        return found
```

```hint
`_unlink` is the two lines from the lesson. `_add_last` puts a node between `self.last.before` and `self.last`, so four references change.
---
`get`: find the node in `self.nodes`. If it's there, unlink it, add it last, and return its value. `put` for a known key does the same, and also changes the value.
---
For a new key: make a node, store it in the dict, add it last. If `len(self.nodes)` is now more than the capacity, the oldest is `self.first.after`: unlink it **and** delete its key from the dict. That's why a node also stores its key.
```

```test
cache = LRUCache(2)
cache.put("a", 1); cache.put("b", 2)
assert (cache.get("a"), cache.keys()) == (1, ["b", "a"])
cache.put("c", 3)
assert (cache.get("b"), cache.keys()) == (None, ["a", "c"])
cache.put("a", 10); cache.put("d", 4)
assert (cache.keys(), cache.get("a"), cache.get("c")) == (["a", "d"], 10, None)
assert len(cache.nodes) == 2
tiny = LRUCache(1)
tiny.put("x", 0); tiny.put("x", 5); tiny.put("y", 6)
assert (tiny.keys(), tiny.get("y"), tiny.get("x")) == (["y"], 6, None)
assert [n.key for n in (cache.last.before, cache.last.before.before)] == ["a", "d"]
```

```solution
class Node:
    def __init__(self, key=None, value=None):
        self.key = key
        self.value = value
        self.before = None
        self.after = None

class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.nodes = {}                  # key -> node
        self.first = Node()              # sentinel before the oldest
        self.last = Node()               # sentinel after the newest
        self.first.after = self.last
        self.last.before = self.first

    def _unlink(self, node):
        node.before.after = node.after
        node.after.before = node.before

    def _add_last(self, node):
        newest = self.last.before
        newest.after = node
        node.before = newest
        node.after = self.last
        self.last.before = node

    def get(self, key):
        node = self.nodes.get(key)
        if node is None:
            return None
        self._unlink(node)
        self._add_last(node)
        return node.value

    def put(self, key, value):
        node = self.nodes.get(key)
        if node is not None:
            node.value = value
            self._unlink(node)
            self._add_last(node)
            return
        node = Node(key, value)
        self.nodes[key] = node
        self._add_last(node)
        if len(self.nodes) > self.capacity:
            oldest = self.first.after
            self._unlink(oldest)
            del self.nodes[oldest.key]

    def keys(self):
        found = []
        node = self.first.after
        while node is not self.last:
            found.append(node.key)
            node = node.after
        return found
```

In your own projects, Python has this ready: `functools.lru_cache` for functions, and `collections.OrderedDict` with its `move_to_end` method. Now you know what is inside.

**Common mistakes**

- Losing the rest of the list by changing `next` before saving it.
- Using `==` where you mean "the same node". Use `is`.
- Forgetting the empty list and the list with one node.
- In an LRU cache: unlinking a node but leaving its key in the dict. The cache then grows forever.

**Debug tip:** draw boxes and arrows on paper and carry out the code line by line, moving the arrows. For linked lists, two minutes of drawing beats an hour of staring.
