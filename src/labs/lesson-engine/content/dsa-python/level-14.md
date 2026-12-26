---
series: dsa-python
level: 14
title: Binary Search Trees
lang: python
---

# Binary Search Trees

An airline keeps its bookings by departure time. It asks things like "What's the next flight after 14:20?" and "Show everything between 9 and 12." New bookings arrive all the time.

- A **hash map** can't do it: it only knows *equal*, not *next*.
- A **sorted list** answers with binary search in O(log n), but each new booking shifts half the list.
- A **heap** only knows the smallest.

What we want is binary search in something that is easy to change. That's a tree with a clever order.

## Smaller left, larger right

In a *binary search tree* (BST), one rule holds at **every** node: everything in the left subtree is smaller, and everything in the right subtree is larger.

```text
              40
            /    \
          20      60
         /  \    /  \
       10   30  50   70
```

To find 50: it's larger than 40, so go right, and the whole left half is out of the game. Smaller than 60: left. Found, after 3 comparisons. It's binary search, with the "middles" already chosen and stored as nodes.

```python
class Node:
    def __init__(self, key, left=None, right=None):
        self.key, self.left, self.right = key, left, right

root = Node(40, Node(20, Node(10), Node(30)), Node(60, Node(50), Node(70)))

def way_to(node, key):
    way = []
    while node is not None:
        way.append(node.key)
        if key == node.key:
            return way, "found"
        node = node.left if key < node.key else node.right
    return way, "not there"

print(way_to(root, 50))
print(way_to(root, 35))
```

```output
([40, 60, 50], 'found')
([40, 20, 30], 'not there')
```

Look at the second search. It ends at the empty place to the right of 30. That's exactly where 35 **would have to be**, so inserting is easy: search, and hang the new node where the search fell out of the tree.

## Challenge: search tree

Write a class `SearchTree`:

- `add(key)` inserts a key. It returns `True` if the key is new, and `False` if it was already there (then nothing changes).
- `key in tree` works, through `__contains__`.
- `for key in tree` gives the keys in sorted order, through `__iter__`.

The last test adds 1,500 keys in sorted order, which makes one long chain. That is too deep for recursion, so walk with loops.

```challenge
class Node:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None

class SearchTree:
    def __init__(self):
        self.root = None

    def add(self, key):
        pass

    def __contains__(self, key):
        return False

    def __iter__(self):
        return iter([])
```

```hint
In `add`, treat the empty tree first: the new node becomes the root. Otherwise walk down. Before you step to a child, check whether it's `None`. If it is, the new node goes there.
---
Sorted order is in-order (level 9): the whole left subtree, then the node, then the whole right subtree. Why is that sorted? Because the rule holds at every node.
---
For `__iter__`, write a generator with your own stack: go left as far as possible and push each node, pop one, `yield` its key, then go on with its right child.
```

```test
tree = SearchTree()
assert 5 not in tree and list(tree) == []
assert [tree.add(k) for k in [40, 20, 60, 10, 30, 50, 20, 35]] == [True] * 6 + [False, True]
assert list(tree) == [10, 20, 30, 35, 40, 50, 60]
assert 35 in tree and 40 in tree and 36 not in tree and 5 not in tree
assert (tree.root.key, tree.root.left.right.key, tree.root.left.right.right.key) == (40, 30, 35)
chain = SearchTree()
for n in range(1500):
    chain.add(n)
assert list(chain) == list(range(1500)) and 1499 in chain
```

```solution
class Node:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None

class SearchTree:
    def __init__(self):
        self.root = None

    def add(self, key):
        if self.root is None:
            self.root = Node(key)
            return True
        node = self.root
        while True:
            if key == node.key:
                return False
            if key < node.key:
                if node.left is None:
                    node.left = Node(key)
                    return True
                node = node.left
            else:
                if node.right is None:
                    node.right = Node(key)
                    return True
                node = node.right

    def __contains__(self, key):
        node = self.root
        while node is not None:
            if key == node.key:
                return True
            node = node.left if key < node.key else node.right
        return False

    def __iter__(self):
        waiting = []
        node = self.root
        while waiting or node is not None:
            while node is not None:
                waiting.append(node)
                node = node.left
            node = waiting.pop()
            yield node.key
            node = node.right
```

## Ranges and neighbours

Now the airline's questions. For everything from 25 to 55, you don't have to walk the whole tree. If a node is smaller than 25, its entire left side is too small as well. Skip it.

```python
class Node:
    def __init__(self, key, left=None, right=None):
        self.key, self.left, self.right = key, left, right

root = Node(40, Node(20, Node(10), Node(30)), Node(60, Node(50), Node(70)))
visited = []

def between(node, low, high):
    if node is None:
        return
    visited.append(node.key)
    if node.key > low:
        yield from between(node.left, low, high)
    if low <= node.key <= high:
        yield node.key
    if node.key < high:
        yield from between(node.right, low, high)

print(list(between(root, 25, 55)))
print("visited:", visited)
```

```output
[30, 40, 50]
visited: [40, 20, 30, 60, 50]
```

10 and 70 were never looked at. In a large, low tree, the cost is O(log n) plus the number of results. An index in a database works in the same way, with a tree in which each node has hundreds of children instead of two.

```check
Is this a binary search tree? The root is 40, its left child is 20, and the right child of 20 is 45.
- [ ] Yes: 20 is smaller than 40, and 45 is larger than 20 :: Each child fits its own parent. But the rule is about the whole subtree.
- [x] No: 45 is in the left subtree of 40, and it's larger than 40 :: Right. A search for 45 would go right at 40 and never find it. Comparing each child with its parent isn't enough.
- [ ] No, because 20 has only one child :: A node may have 0, 1 or 2 children.
- [ ] It depends on the order in which the keys were added :: If they were added in the usual way, 45 couldn't have ended up there in any order.
```

## Challenge: is it a search tree

Write `is_search_tree(node)` that returns `True` if the rule holds everywhere: all keys on the left strictly smaller, all on the right strictly larger. The empty tree is fine.

```challenge
class Node:
    def __init__(self, key, left=None, right=None):
        self.key = key
        self.left = left
        self.right = right

def is_search_tree(node):
    pass
```

```hint
Going down, each step narrows what is allowed. To the left of 40: only less than 40. Then to the right of 20: only between 20 and 40.
---
Give the function two more parameters, `low=None` and `high=None`. `None` means "no limit". Don't write `if low:`, because a limit can be 0.
---
Going left, the node's key becomes the new `high`. Going right, it becomes the new `low`. The other limit is passed on as it is.
```

```test
assert is_search_tree(None) == True and is_search_tree(Node(0)) == True
assert is_search_tree(Node(40, Node(20, Node(10), Node(30)), Node(60))) == True
assert is_search_tree(Node(40, Node(20, None, Node(45)), Node(60))) == False
assert is_search_tree(Node(0, Node(-5, None, Node(3)))) == False and is_search_tree(Node(0, None, Node(5, Node(-3)))) == False
assert is_search_tree(Node(5, Node(5))) == False and is_search_tree(Node(5, None, Node(5))) == False
assert is_search_tree(Node(10, None, Node(20, Node(15, Node(9))))) == False
```

```solution
class Node:
    def __init__(self, key, left=None, right=None):
        self.key = key
        self.left = left
        self.right = right

def is_search_tree(node, low=None, high=None):
    if node is None:
        return True
    if low is not None and node.key <= low:
        return False
    if high is not None and node.key >= high:
        return False
    return is_search_tree(node.left, low, node.key) and is_search_tree(node.right, node.key, high)
```

## Taking a key out

Removing has three cases:

1. **No children**: take the node away.
2. **One child**: the child moves up into its place.
3. **Two children**: whose key can go in this place, so that the rule still holds? The *next larger* key does: the smallest one in the right subtree. Copy it here, and then remove it down there. It has no left child (otherwise there'd be a smaller one), so that is case 1 or 2.

## Challenge: remove a key

Write `remove(node, key)` that removes a key from the tree under `node` and returns the root of the changed tree, which may be a different node, or `None`. If the key isn't there, nothing changes. For two children, use the next larger key as described.

```challenge
class Node:
    def __init__(self, key, left=None, right=None):
        self.key = key
        self.left = left
        self.right = right

def remove(node, key):
    return node
```

```hint
Returning the new subtree makes this elegant: `node.left = remove(node.left, key)`. The parent simply ties on whatever comes back.
---
If the key is smaller: remove it on the left. If it's larger: on the right. If it's this one and a child is missing, return the *other* child. That covers cases 1 and 2.
---
Case 3: walk from `node.right` to the left as far as possible, copy that key into `node.key`, then `node.right = remove(node.right, node.key)`.
```

```test
def make():
    return Node(40, Node(20, Node(10), Node(30, Node(25))), Node(60, Node(50, None, Node(55)), Node(70)))
def shape(n):
    return None if n is None else n.key if not (n.left or n.right) else [shape(n.left), n.key, shape(n.right)]
assert shape(remove(make(), 10)) == [[None, 20, [25, 30, None]], 40, [[None, 50, 55], 60, 70]]
assert shape(remove(make(), 30)) == [[10, 20, 25], 40, [[None, 50, 55], 60, 70]]
assert shape(remove(make(), 40)) == [[10, 20, [25, 30, None]], 50, [55, 60, 70]]
assert shape(remove(make(), 60)) == [[10, 20, [25, 30, None]], 40, [[None, 50, 55], 70, None]]
assert shape(remove(make(), 99)) == shape(make()) and remove(None, 1) == None
assert remove(Node(1), 1) == None and shape(remove(Node(1, None, Node(2)), 1)) == 2
```

```solution
class Node:
    def __init__(self, key, left=None, right=None):
        self.key = key
        self.left = left
        self.right = right

def remove(node, key):
    if node is None:
        return None
    if key < node.key:
        node.left = remove(node.left, key)
    elif key > node.key:
        node.right = remove(node.right, key)
    elif node.left is None:
        return node.right
    elif node.right is None:
        return node.left
    else:
        next_larger = node.right
        while next_larger.left is not None:
            next_larger = next_larger.left
        node.key = next_larger.key
        node.right = remove(node.right, node.key)
    return node
```

## The weak spot

All of this costs O(height). What is the height? It depends on the order in which the keys arrive.

```python
import random

def height_after(keys):
    children = {}
    depth = {}
    root, highest = None, 0
    for key in keys:
        if root is None:
            root, depth[key] = key, 0
            continue
        node = root
        while True:
            side = (node, key < node)
            if side not in children:
                children[side] = key
                depth[key] = depth[node] + 1
                highest = max(highest, depth[key])
                break
            node = children[side]
    return highest

random.seed(1)
mixed = random.sample(range(1000), 1000)
print("mixed order: height", height_after(mixed))
print("sorted order: height", height_after(range(1000)))
print("the best possible: height 9")
```

```output
mixed order: height 19
sorted order: height 999
the best possible: height 9
```

In mixed order, the tree is low enough. In sorted order, each key goes to the right of the one before, and the tree is a linked list with extra steps. And data that arrives sorted is **common**: dates, order numbers, names from a file.

The cure is to put the tree in order after each change. The tool is a *rotation*. It lifts a child up and lets its parent sink, without breaking the rule:

```text
        50                 30
       /  \               /  \
     30    C     -->     A    50
    /  \                     /  \
   A    B                   B    C
```

Read both from left to right: A, 30, B, 50, C. The order is the same, and only the height has changed. *AVL trees* and *red-black trees* note a little information in each node, notice when a side gets too high, and rotate. They guarantee O(log n), whatever order the keys arrive in.

```check
In the rotation above, why does the subtree B end up under 50?
- [ ] Because it's the smallest :: A is the smallest. B is in the middle.
- [x] Because its keys lie between 30 and 50, and 30 has no room on its right side any more :: Right. 50 is now the right child of 30. To the left of 50 there's an empty place, and that is where keys between 30 and 50 belong.
- [ ] It could stay under 30 :: Then 30 would have three children.
- [ ] It doesn't matter where it goes :: It does: at any other place, a search for a key in B would go astray.
```

## Challenge: balance a tree

The simplest way to repair a tree that has become lopsided: write the keys out in order, and build a new tree from the middle outwards.

Write `balanced(keys)` for a sorted list of different keys. It returns the root of a search tree that is as low as possible: for `n` keys, the height is the smallest that is possible. An empty list gives `None`.

```challenge
class Node:
    def __init__(self, key, left=None, right=None):
        self.key = key
        self.left = left
        self.right = right

def balanced(keys):
    pass
```

```hint
Which key must be at the root, if both sides are to be equally large?
---
The middle one. What's left of it makes the left subtree, and what's right of it makes the right subtree. How do you build those? With the same function.
---
Slicing copies, which makes it O(n log n). With an inner function `build(low, high)` that only passes positions on, it's O(n). Either one passes the test.
```

```test
def height(n):
    return -1 if n is None else 1 + max(height(n.left), height(n.right))
def in_order(n):
    return [] if n is None else in_order(n.left) + [n.key] + in_order(n.right)
assert balanced([]) == None and in_order(balanced([7])) == [7]
assert in_order(balanced(list(range(50)))) == list(range(50))
assert [height(balanced(list(range(n)))) for n in (1, 2, 3, 4, 7, 8, 15, 16)] == [0, 1, 1, 2, 2, 3, 3, 4]
assert height(balanced(list(range(1000)))) == 9
assert in_order(balanced(["ant", "bee", "cat"])) == ["ant", "bee", "cat"]
```

```solution
class Node:
    def __init__(self, key, left=None, right=None):
        self.key = key
        self.left = left
        self.right = right

def balanced(keys):
    def build(low, high):
        if low >= high:
            return None
        middle = (low + high) // 2
        return Node(keys[middle], build(low, middle), build(middle + 1, high))
    return build(0, len(keys))
```

## In Python

Python has no search tree in its standard library. For moderate sizes, `bisect.insort` on a list is a good stand-in: finding the place is O(log n), and the shifting is O(n) but very quick. For larger amounts of data there's the package `sortedcontainers`, or a database.

| You need | Take |
|---|---|
| only "is it there?" or a value for a key | dict, set |
| only the smallest, again and again | heap |
| ranges and neighbours, data rarely changes | sorted list and `bisect` |
| ranges and neighbours, data keeps changing | balanced search tree |

**Common mistakes**

- Checking the rule only between parent and child.
- Forgetting to tie the result back on: `remove(node.left, key)` without `node.left = …`.
- Adding sorted data to a tree that doesn't balance itself.

**Debug tip:** after each change, print the keys in order. If they aren't sorted, the rule is broken. If they are, but it's slow, print the height.
