const lesson = {
  id: "cpp-2-002",
  slug: "sequence-containers",
  chapter: "cpp-2",
  order: 2,
  title: "Sequence Containers",
  subtitle: "array, list, forward_list, deque — when vector isn't the right tool",
  tags: ["c++", "cpp", "STL", "list", "deque", "array", "forward_list", "sequence-containers", "splice"],
  aliases: [
    "c++ list",
    "c++ forward_list",
    "c++ array vs vector",
    "c++ deque",
    "c++ sequence containers",
    "c++ linked list",
  ],

  hook: `\`vector\` covers 80% of use cases. The other 20% — O(1) insertion in the middle, minimal memory overhead, fixed-size stack allocation, efficient front insertion — each has a dedicated container. Picking the wrong one means paying O(n) where O(1) was available, or burning cache lines on pointer chasing when contiguous memory was possible.`,

  mentalModel: [
    "**`std::array<T,N>` is a zero-overhead C array with STL interface.** Size is a compile-time constant. Elements live on the stack. All algorithms work on it. Prefer it over `T arr[N]` — it's copyable, has `.size()`, `.at()` (bounds-checked), and supports range-for.",
    "**`list` shines for stable iterators and O(1) splice.** `list::erase(it)` and `list::insert(it, val)` are O(1) and don't invalidate any other iterators. `list::splice` moves nodes between lists in O(1). Use when insertion/deletion dominates access, or when you hold iterators long-term.",
    "**`deque` is O(1) at both ends with O(1) random access.** Implemented as a sequence of fixed-size chunks. `push_front`/`push_back` add to existing chunks or allocate new ones. Random access is two pointer dereferences (slightly slower than vector). The backing container for `std::queue` and `std::stack`.",
  ],

  intuition: {
    prose: [
      "**`forward_list` is the minimal linked list.** Singly linked — each node stores one pointer instead of two. No `push_back`, no `size()`, no backward iteration. Operations are `_after` variants: `insert_after`, `erase_after`. Smallest per-node overhead when you truly need a linked list. Use when memory is tighter than `list` and you only traverse forward.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**array and list — run it then explore:**\n\n- Try `a.at(10)` — throws `out_of_range` (bounds-checked vs `a[10]` which is UB).\n- `std::array` supports `==` between two arrays of the same type/size — try it.\n- After `list::erase`, save a second iterator before erasing — is it still valid? (yes, only erased iterator is invalidated)\n- Try `sort(lst.begin(), lst.end())` — compile error (list is bidirectional, sort needs random-access). Use `lst.sort()` instead.",
        props: {
          program: "sequence-containers/array-list",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**deque — run it then explore:**\n\n- `deque` supports `[]` and `.at()` — try `dq.at(100)` (throws out_of_range).\n- Compare: `deque` uses `push_front` but `vector` doesn't have it — try `vector::push_front` (compile error).\n- Insert in the middle of a deque — does it shift? (yes, either front or back half shifts)\n- Use a deque as a queue: `push_back` to enqueue, `front()` + `pop_front()` to dequeue.",
        props: {
          program: "sequence-containers/deque",
        },
      },
    ],
  },

  rigor: {
    prose: [
      "**`forward_list` requires `_after` operations.** Because each node only knows its successor, you can only insert/erase *after* a known position. `before_begin()` returns a special iterator to the conceptual element before the first — use `insert_after(before_begin(), val)` to prepend.",
      "**The cache reality of linked lists.** Each node is a separate heap allocation, likely at a random address. Traversing a `list` with 10,000 elements follows 10,000 random pointers — 10,000 potential cache misses. Benchmarks consistently show `vector` outperforms `list` for insert-heavy workloads on modern hardware for small-to-medium sizes, because shifting adjacent cache lines is cheaper than pointer chasing. Profile before choosing `list`.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**forward_list — run it then explore:**\n\n- `forward_list` has no `.size()` — use `std::distance(fl.begin(), fl.end())` instead (O(n)).\n- `before_begin()` + `insert_after(before_begin(), 0)` — prepend an element.\n- `fl.remove(99)` — removes all elements equal to 99 in O(n).\n- Can you use `sort` with `forward_list`? (no — use `fl.sort()` member function)",
        props: {
          program: "sequence-containers/fwdlist",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**list splice — run it then explore:**\n\n- `splice` transfers nodes — no copies, no allocation, O(1). Verify: b is empty after splicing.\n- `a.splice(a.end(), b)` — appends all of b to a.\n- Splice a range: `a.splice(pos, b, b.begin(), b.end())` — move a subrange.\n- Try merging two sorted lists: `a.merge(b)` — O(n) merge, b becomes empty.",
        props: {
          program: "sequence-containers/splice",
        },
      },
      { id: 'CppPractice', props: { practice: 'sequence-containers' } },
    ],
    callouts: [
      {
        type: "info",
        title: "Container selection guide",
        body: "**vector**: default. **array**: fixed-size, stack. **deque**: O(1) front+back. **list**: O(1) insert anywhere + stable iterators. **forward_list**: minimal linked list (memory-critical). Reach for `list` only when you've profiled and confirmed cache misses aren't dominating.",
      },
      {
        type: "warning",
        title: "list::sort() — not std::sort()",
        body: "`std::sort` requires random-access iterators — it won't compile with `list`. Use the member function `lst.sort()` instead, which is a merge sort that works with bidirectional iterators. Same O(n log n) complexity, but operates on list nodes directly.",
      },
    ],
  },

  examples: [
    {
      title: "LRU cache with list + unordered_map",
      language: 'cpp',
      code: `// list holds keys in access order (most recent at front)
// unordered_map maps key → list iterator for O(1) access

class LRUCache {
    int capacity;
    list<int> order;
    unordered_map<int, list<int>::iterator> pos;
public:
    LRUCache(int cap) : capacity(cap) {}

    void access(int key) {
        if (pos.count(key)) order.erase(pos[key]);  // O(1) list erase
        order.push_front(key);
        pos[key] = order.begin();
        if ((int)order.size() > capacity) {
            pos.erase(order.back());
            order.pop_back();
        }
    }
    bool contains(int key) { return pos.count(key) > 0; }
};`,
    },
    {
      title: "deque as sliding window",
      language: 'cpp',
      code: `#include <deque>
#include <vector>

// Max in each sliding window of size k — O(n) using deque
std::vector<int> slidingMax(const std::vector<int>& v, int k) {
    std::deque<int> dq;  // stores indices, front = max of current window
    std::vector<int> result;
    for (int i = 0; i < (int)v.size(); i++) {
        // Remove elements outside window
        while (!dq.empty() && dq.front() < i - k + 1) dq.pop_front();
        // Remove smaller elements from back
        while (!dq.empty() && v[dq.back()] < v[i]) dq.pop_back();
        dq.push_back(i);
        if (i >= k - 1) result.push_back(v[dq.front()]);
    }
    return result;
}`,
    },
  ],

  challenges: [
    {
      difficulty: "easy",
      problem:
        "Implement a `deque`-based palindrome checker. Read a string into a `deque<char>`, then repeatedly compare and pop from front and back. If all pairs match, it's a palindrome. Test with 'racecar', 'hello', 'abba'.",
      hint: "While `dq.size() > 1`: compare `dq.front()` == `dq.back()`, then `pop_front()` + `pop_back()`. If sizes are odd, one middle char left (doesn't matter).",
      walkthrough: [
        "deque<char> dq(s.begin(), s.end());",
        "while (dq.size() > 1) { if (dq.front() != dq.back()) return false; dq.pop_front(); dq.pop_back(); }",
        "return true;",
        "Test: racecar→true, hello→false, abba→true",
      ],
    },
    {
      difficulty: "medium",
      problem:
        "Use `list` to implement a task scheduler. Tasks have a priority (int) and name (string). `addTask(priority, name)` inserts in sorted order (highest priority first) using `list::insert` with a linear search. `processNext()` removes and returns the first task. Why is `list` better than `vector` here for repeated insertions in the middle?",
      hint: "Find the insertion point: `auto it = tasks.begin(); while (it != tasks.end() && it->priority >= priority) ++it;`. Then `tasks.insert(it, {priority, name})`. With list, this insert is O(1); with vector it would shift elements.",
      walkthrough: [
        "list<pair<int,string>> tasks;",
        "addTask: linear search to find pos, list::insert O(1)",
        "processNext: return tasks.front().second; tasks.pop_front();",
        "vs vector: insert in middle requires shifting O(n) elements",
      ],
    },
  ],

  quiz: [
    {
      id: 'cpp-2-002-quiz-1',
      type: 'choice',
      text: 'What is the key advantage of `std::array` over a raw C array `int arr[5]`?',
      options: [
        'std::array is faster than raw arrays',
        'std::array participates in STL algorithms, is copyable, has .size() and .at() bounds checking',
        'std::array allocates on the heap for safety',
        'std::array can resize at runtime',
      ],
      answer: 'std::array participates in STL algorithms, is copyable, has .size() and .at() bounds checking',
      hints: ['Both are the same block of memory. What can only one of them do?'],
      explanation: '`std::array` is the same size and performance as a raw C array (stack-allocated, zero overhead) but provides the STL interface: `.size()`, `.at()` (bounds-checked), range-for, and compatibility with all algorithms. It\'s copyable and comparable with `==`. Raw C arrays decay to pointers, losing size information.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-2-002-quiz-2',
      type: 'choice',
      text: 'What is `list::splice` and why is it O(1)?',
      options: [
        'splice copies elements from one list to another',
        'splice transfers nodes (by relinking pointers) without copying or allocating',
        'splice is O(n) because it iterates through the moved range',
        'splice is a sorting operation',
      ],
      answer: 'splice transfers nodes (by relinking pointers) without copying or allocating',
      hints: ['The elements stay where they are in memory. What changes?'],
      explanation: '`list::splice` transfers nodes from one list to another by relinking the `next`/`prev` pointers — no elements are copied or allocated. The node memory stays the same; only the pointer connections change. This makes it O(1) for single elements and O(1) for a full-list transfer (the range version is O(n) because it needs to count elements).',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-2-002-quiz-3',
      type: 'choice',
      text: 'Why does `forward_list` use `insert_after` instead of `insert`?',
      options: [
        'insert_after is faster than insert',
        'Singly-linked nodes only know their successor',
        'forward_list can only grow at the back',
        'insert_after is the C++11 naming convention',
      ],
      answer: 'Singly-linked nodes only know their successor',
      hints: ['Each node knows where the next one is. Does it know the one before?'],
      explanation: 'A singly-linked list node only stores a pointer to the *next* node, not the previous. To insert before position `it`, you\'d need the node before `it`, but you can\'t get there without traversal. `insert_after` only needs the current node\'s pointer (to the next), which is immediately available.',
      reviewSection: 'rigor',
    },
    {
      id: 'cpp-2-002-quiz-4',
      type: 'choice',
      text: 'When should you choose `list` over `vector` for a task scheduler with frequent insertions?',
      options: [
        'Always — list insertions are O(1) which is always better than vector\'s O(n)',
        'When elements are large and expensive to copy, and insertion position is found via iterator (not index), so list\'s O(1) insert outweighs its cache miss penalty',
        'Never — vector always outperforms list due to cache',
        'When the list has more than 1000 elements',
      ],
      answer: 'When elements are large and expensive to copy, and insertion position is found via iterator (not index), so list\'s O(1) insert outweighs its cache miss penalty',
      hints: ['Think about what makes moving elements costly, and how you find the place to insert.'],
      explanation: '`list::insert` is O(1) once you have the iterator — but finding the position is O(n) either way. For small element counts, `vector` wins due to cache effects. `list` wins when elements are large (expensive to copy/move on shift), the working set fits in cache even with pointer chasing, or you need stable iterators. Profile before deciding.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
