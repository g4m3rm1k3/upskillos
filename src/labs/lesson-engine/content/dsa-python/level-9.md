---
series: dsa-python
level: 9
title: Trees
lang: python
---

# Trees

Folders inside folders. Replies under replies. A company with teams within departments. The elements of a web page. All have the same shape: one thing at the top, and below each thing, more things, each with exactly **one** parent.

That's a *tree*. If you understood recursion, you already know how to work with one, because a tree is made of smaller trees.

## The words

```text
            A            A is the root
          /   \          B and C are the children of A
         B     C         D and E are leaves: they have no children
        / \              the part with B, D and E is a subtree
       D   E             D is at depth 2: two steps from the root
```

A *binary* tree allows at most two children for each node, called `left` and `right`. The node looks like the one in a linked list, with two references instead of one:

```python
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right

root = TreeNode("A",
    TreeNode("B", TreeNode("D"), TreeNode("E")),
    TreeNode("C"))

print(root.left.right.value)
print(root.right.left)
```

```output
E
None
```

An empty tree is `None`. That sounds like a detail, but it makes the code short: a leaf isn't a special case. It's a node with two empty trees below it.

## Trust the recursion

How many leaves does a tree have? Ask three questions. What's the answer for an empty tree? For a leaf? And for any other node, if the answers for the left and right subtree are given?

```python
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right

def leaves(node):
    if node is None:
        return 0
    if node.left is None and node.right is None:
        return 1
    return leaves(node.left) + leaves(node.right)

root = TreeNode("A", TreeNode("B", TreeNode("D"), TreeNode("E")), TreeNode("C"))
print(leaves(root))
print(leaves(None))
```

```output
3
0
```

Each node is visited once: O(n) time. How much memory? The calls that are waiting are the nodes on the path from the root to the current one, so it's O(height).

## Challenge: tree sum

Write `tree_sum(node)` that returns the sum of all values in a binary tree. An empty tree has the sum 0.

```challenge
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right

def tree_sum(node):
    pass
```

```hint
Suppose you know the sum of the left subtree and the sum of the right one. What's missing?
---
Base case: `if node is None: return 0`.
---
`return node.value + tree_sum(node.left) + tree_sum(node.right)`
```

```test
assert tree_sum(None) == 0
assert tree_sum(TreeNode(5)) == 5
assert tree_sum(TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))) == 15
assert tree_sum(TreeNode(0, None, TreeNode(-3, TreeNode(10)))) == 7
```

```solution
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right

def tree_sum(node):
    if node is None:
        return 0
    return node.value + tree_sum(node.left) + tree_sum(node.right)
```

## Three orders to walk in

Going deep first, there are three moments at which you can deal with a node: **before** its children, **between** them, or **after** them.

A calculation is a tree too. `(2 + 3) * 4` has `*` at the root, and the values are the leaves:

```python
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right

def before(node):
    return [] if node is None else [node.value] + before(node.left) + before(node.right)

def between(node):
    return [] if node is None else between(node.left) + [node.value] + between(node.right)

def after(node):
    return [] if node is None else after(node.left) + after(node.right) + [node.value]

calculation = TreeNode("*", TreeNode("+", TreeNode(2), TreeNode(3)), TreeNode(4))
print("before  (pre-order)  ", before(calculation))
print("between (in-order)   ", between(calculation))
print("after   (post-order) ", after(calculation))
```

```output
before  (pre-order)   ['*', '+', 2, 3, 4]
between (in-order)    [2, '+', 3, '*', 4]
after   (post-order)  [2, 3, '+', 4, '*']
```

Read the last line again. It's the RPN from level 3!

- **Pre-order**: the parent comes first. Use it to copy a tree or print a table of contents.
- **In-order**: the natural reading order. In a binary search tree (level 14), it gives the values sorted.
- **Post-order**: the children come first. Use it when a node needs its children's results: sizes of folders, heights, calculations.

```check
You want to delete a folder with everything inside. The system only deletes empty folders. In which order do you visit the tree?
- [ ] Pre-order: the folder first, then what's in it :: The folder isn't empty yet, so the first delete fails.
- [ ] In-order :: This only makes sense with exactly two children, and it would still delete a folder before its right part is gone.
- [x] Post-order: what's inside first, then the folder :: Right. When you get to a folder, its contents have been dealt with already.
- [ ] Level by level from the top :: That starts with the outermost folder, which is the last one that can be empty.
```

## Challenge: tree height

The *height* of a tree is the number of **steps** on the longest way down from the root to a leaf. A single node has height 0. By agreement, the empty tree has height −1.

Write `tree_height(node)`.

```challenge
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right

def tree_height(node):
    pass
```

```hint
If the left subtree has height 2 and the right one has height 5, how high is the tree?
---
One step more than the higher of the two: `1 + max(left, right)`.
---
With −1 for the empty tree, a leaf gives 1 + max(−1, −1) = 0, without a special case.
```

```test
assert tree_height(None) == -1
assert tree_height(TreeNode(1)) == 0
assert tree_height(TreeNode(1, None, TreeNode(2))) == 1
assert tree_height(TreeNode(1, TreeNode(2, None, TreeNode(3, TreeNode(4))), TreeNode(5))) == 3
```

```solution
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right

def tree_height(node):
    if node is None:
        return -1
    return 1 + max(tree_height(node.left), tree_height(node.right))
```

Why does the height matter so much? A tree with height 20 has room for up to 2,097,151 nodes, and you reach any of them in 20 steps. But if every node has only one child, 2 million nodes make a chain with a height of 2 million. It's still a tree, and it's as slow as a linked list. Level 14 is about keeping trees low.

## Level by level

Sometimes you want all nodes at depth 0, then depth 1, then depth 2. Recursion goes deep first, so it's the wrong tool. A **queue** (level 4) is right: take a node from the front, and put its children at the back.

```python
from collections import deque

class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right

root = TreeNode("A", TreeNode("B", TreeNode("D"), TreeNode("E")), TreeNode("C", None, TreeNode("F")))

queue = deque([root])
while queue:
    print("waiting:", [node.value for node in queue])
    node = queue.popleft()
    for child in (node.left, node.right):
        if child is not None:
            queue.append(child)
```

```output
waiting: ['A']
waiting: ['B', 'C']
waiting: ['C', 'D', 'E']
waiting: ['D', 'E', 'F']
waiting: ['E', 'F']
waiting: ['F']
```

Look at the second line: B and C, exactly level 1. Then look at the fourth: D, E and F, exactly level 2. At the moment a level is finished, the queue holds exactly the next one.

## Challenge: levels of a tree

Write `by_level(root)` that returns a list with one list per level, from top to bottom, each from left to right. For the tree above: `[["A"], ["B", "C"], ["D", "E", "F"]]`. The empty tree gives `[]`.

```challenge
from collections import deque

class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right

def by_level(root):
    pass
```

```hint
At the start of a round, the queue holds one whole level. How many nodes do you have to take out before the next level begins?
---
`for _ in range(len(queue)):`. Python works out `len(queue)` once, before the loop starts, so the children that you add meanwhile don't count.
---
Outer loop: `while queue:` with a new empty `level` list. Inner loop: take a node, add its value to `level`, put its children in the queue. Then append `level` to the result.
```

```test
tree = TreeNode("A", TreeNode("B", TreeNode("D"), TreeNode("E")), TreeNode("C", None, TreeNode("F")))
assert by_level(tree) == [["A"], ["B", "C"], ["D", "E", "F"]]
assert by_level(None) == []
assert by_level(TreeNode(0)) == [[0]]
assert by_level(TreeNode(1, None, TreeNode(2, TreeNode(3)))) == [[1], [2], [3]]
assert by_level(TreeNode(1, TreeNode(2, TreeNode(4)), TreeNode(3, TreeNode(5)))) == [[1], [2, 3], [4, 5]]
```

```solution
from collections import deque

class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right

def by_level(root):
    if root is None:
        return []
    levels = []
    queue = deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.value)
            if node.left is not None:
                queue.append(node.left)
            if node.right is not None:
                queue.append(node.right)
        levels.append(level)
    return levels
```

## Return one thing, note another

Some questions need more than the children's answers. Take the **longest path between any two nodes**, up and down again. It may not even go through the root.

At its highest node, such a path goes down as deep as possible on the left, and as deep as possible on the right. So for every node, two numbers matter:

- what the parent needs: my **height**
- what could be the final answer: the longest path that **turns around here**

A function can return the first and write down the second. If you called `tree_height` separately at every node instead, you'd walk the same subtrees again and again: O(n²) in a chain.

```check
A node's left subtree has height 3 and its right subtree has height 1. How many steps long is the longest path that turns around at this node?
- [ ] 4 :: That's the two heights added. But each subtree's height starts at its own root, and you also need a step from this node to each of the two.
- [x] 6 :: Right. (3 + 1) steps down on the left and (1 + 1) on the right.
- [ ] 5 :: Only one of the two extra steps was counted.
- [ ] 3 :: That's only the way down one side, starting below this node.
```

## Challenge: longest path

Write `longest_path(root)` that returns the number of **steps** on the longest path between any two nodes. An empty tree or a single node gives 0. Visit each node only once.

```challenge
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right

def longest_path(root):
    return 0
```

```hint
Write a function `height(node)` inside `longest_path`, the same as in the last challenge. While it's at a node, it knows both heights. What can it note?
---
The path that turns around here has `(left + 1) + (right + 1)` steps. With −1 for an empty subtree, a missing side adds 0.
---
Keep `best = 0` in `longest_path`, and write `nonlocal best` in the inner function so that it may change it. Then `best = max(best, left + right + 2)`.
```

```test
def chain(n):
    node = None
    for i in range(n):
        node = TreeNode(i, node)
    return node
assert longest_path(None) == 0 and longest_path(TreeNode(1)) == 0
assert longest_path(TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))) == 3
assert longest_path(TreeNode(0, TreeNode(1, chain(4), chain(3)))) == 7
assert longest_path(chain(6)) == 5
class Watched(TreeNode):
    visits = 0
    def __getattribute__(self, name):
        if name == "left":
            Watched.visits += 1
        return super().__getattribute__(name)
node = None
for i in range(200):
    node = Watched(i, node)
assert longest_path(node) == 199 and Watched.visits <= 1000
```

```solution
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right

def longest_path(root):
    best = 0

    def height(node):
        nonlocal best
        if node is None:
            return -1
        left = height(node.left)
        right = height(node.right)
        best = max(best, left + right + 2)
        return 1 + max(left, right)

    height(root)
    return best
```

**Common mistakes**

- Checking `if node.left is None` everywhere instead of letting the function deal with `None` itself. One base case replaces four special cases.
- Mixing up steps and nodes. A path of 4 nodes has 3 steps. Read which one the question asks for.
- Writing `[value] + walk(left) + walk(right)` for big trees. It's easy to read, but it copies the lists at every level. Pass one list along and append to it.

**Debug tip:** write a small `show(node, depth=0)` that prints the right subtree, then `"    " * depth + str(node.value)`, then the left subtree. You see the tree lying on its side, and wrong links are easy to spot.
