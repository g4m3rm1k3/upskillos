const lesson = {
  id: "cpp-1-009",
  slug: "lambdas-algorithms",
  chapter: "cpp-1",
  order: 9,
  title: "Lambdas and STL Algorithms",
  subtitle: "Inline functions, capture modes, and expressive algorithm composition",
  tags: ["c++", "cpp", "lambda", "algorithm", "std::function", "capture", "transform", "accumulate"],
  aliases: [
    "c++ lambda",
    "c++ lambdas",
    "c++ algorithm",
    "c++ std::function",
    "c++ capture modes",
    "c++ functional programming",
  ],

  hook: `Lambdas let you write a function exactly where you need it — no name, no declaration, just logic. Combined with STL algorithms, they turn verbose loops into one-liner expressions that say what they mean: 'filter these', 'transform those', 'accumulate this'. This is expressive, efficient code.`,

  mentalModel: [
    "**Lambda syntax: `[capture](params) { body }`.** The capture list specifies which outer variables the lambda can use: `[]` captures nothing, `[x]` copies `x`, `[&x]` references `x`, `[=]` copies all, `[&]` references all. Captured variables are baked into the lambda at its creation point.",
    "**Capture by value copies at lambda creation; capture by reference reads current value.** `int x = 5; auto f = [x]{ return x; }; x = 10; f()` returns `5` (captured old value). `auto g = [&x]{ return x; }; x = 10; g()` returns `10` (references current x).",
    "**`std::function<R(Args)>` stores any callable.** Unlike a concrete lambda type (which is unique and anonymous), `std::function` can hold a lambda, function pointer, or functor. Use it when you need to store or pass callables of a specific signature. It has overhead vs raw lambdas — only use it when you need the flexibility.",
  ],

  intuition: {
    prose: [
      "**Lambdas are anonymous functions.** `auto square = [](int x){ return x*x; }` creates a closure and stores it in `square`. You call it like a function: `square(5)`. Lambdas passed to `sort`, `find_if`, `copy_if` replace the verbose functor pattern from pre-C++11.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Lambda basics — run it then explore:**\n\n- Change `offset = 10` to `offset = 100` after the lambda is created. What does `addOffset(7)` return? (Still 17 — captured by value)\n- Change `[offset]` to `[&offset]` — now what happens?\n- Add a lambda that takes two ints and returns the larger one.\n- Try `auto fn = [](auto x){ return x*x; }` — generic lambda (C++14). Call with int and double.",
        props: {
          program: "lambdas-algorithms/lambda-basic",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**Capture modes — run it then explore:**\n\n- Change `[&]` to `[=]` in the for_each. It no longer compiles: a captured copy cannot be changed. Write `[=](int x) mutable` and it does, but the outer `total` stays 0.\n- Demonstrate dangling reference: create a lambda capturing `[&x]` where `x` is a local, then call the lambda after `x`'s scope ends.\n- `[c=0]` is an init-capture — initializes a new variable in the lambda. Try `[sum=0, &nums]() mutable { for (int x:nums) sum+=x; return sum; }`.",
        props: {
          program: "lambdas-algorithms/capture",
        },
      },
    ],
  },

  rigor: {
    prose: [
      "**Algorithm + lambda = expressive pipeline.** `copy_if(begin, end, out, pred)` copies elements satisfying pred. `transform(begin, end, out, func)` applies func to each element. `accumulate(begin, end, init, func)` folds left. Combined: `accumulate(evens.begin(), evens.end(), 0, [](int a, int x){ return a + x*x; })` — sum of squares of even numbers in one expression.",
      "**`std::function` has overhead.** It uses type erasure — virtual dispatch under the hood. A concrete lambda is inlined by the compiler (zero overhead). `std::function` prevents inlining and adds a heap allocation for large closures. Only use `std::function` when you need to store callables of different types with the same signature (callbacks, plugin systems).",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Algorithms with lambdas — run it then explore:**\n\n- Chain: filter evens, then transform squares, then accumulate sum — what's the sum of squares of evens from 1-10?\n- Use `count_if(nums.begin(), nums.end(), [](int x){ return x>5; })` — how many are > 5?\n- `any_of(nums.begin(), nums.end(), [](int x){ return x>9; })` — is any element > 9?\n- `remove_if` + `erase` to remove all odd numbers in-place.",
        props: {
          program: "lambdas-algorithms/algo",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**std::function and sort comparator — run it then explore:**\n\n- Sort alphabetically: `[](const auto& a, const auto& b){ return a.first < b.first; }`.\n- Store a function in a `map<string, function<int(int)>>`: `ops[\"double\"] = [](int x){ return x*2; };`\n- Use `std::function` as a callback: `void doWork(function<void(int)> callback)` — call it with a lambda.\n- What happens if you assign `nullptr` to a `std::function` and call it? (throws bad_function_call)",
        props: {
          program: "lambdas-algorithms/stdfunc",
        },
      },
      { id: 'CppPractice', props: { practice: 'lambdas-algorithms' } },
    ],
    callouts: [
      {
        type: "warning",
        title: "Capturing local variables by reference in long-lived lambdas",
        body: "If a lambda captures a local by reference `[&x]` and outlives the scope where `x` was defined, the reference dangles. Symptom: accessing a freed stack address — undefined behavior. If the lambda might outlive the scope, capture by value `[x]` instead.",
      },
      {
        type: "tip",
        title: "Use [&] carefully — prefer explicit captures",
        body: "`[&]` captures everything by reference — convenient but makes it easy to accidentally create dangling references or unexpected side effects. In long-lived lambdas or callbacks, list captures explicitly: `[&total, &count]` makes the dependencies visible.",
      },
    ],
  },

  examples: [
    {
      title: "Pipeline: filter → transform → accumulate",
      language: 'cpp',
      code: `vector<int> nums = {1,2,3,4,5,6,7,8,9,10};

// Filter: keep only evens
vector<int> evens;
copy_if(nums.begin(), nums.end(), back_inserter(evens),
        [](int x){ return x%2==0; });

// Transform: square each even
transform(evens.begin(), evens.end(), evens.begin(),
          [](int x){ return x*x; });

// Accumulate: sum of squares of evens
int result = accumulate(evens.begin(), evens.end(), 0);
// evens: {4,16,36,64,100} → sum = 220`,
    },
    {
      title: "Generic higher-order functions",
      language: 'cpp',
      code: `template<typename T, typename Pred>
vector<T> filter(const vector<T>& v, Pred pred) {
    vector<T> result;
    copy_if(v.begin(), v.end(), back_inserter(result), pred);
    return result;
}

template<typename T, typename F>
auto map_each(const vector<T>& v, F f) {
    vector<decltype(f(v[0]))> result;
    transform(v.begin(), v.end(), back_inserter(result), f);
    return result;
}

auto odds   = filter(nums, [](int x){ return x%2!=0; });
auto cubed  = map_each(odds, [](int x){ return x*x*x; });`,
    },
  ],

  challenges: [
    {
      difficulty: "easy",
      problem:
        "Given a vector of strings, use STL algorithms with lambdas to: (1) filter strings longer than 4 chars into a new vector, (2) transform all filtered strings to uppercase (loop `toupper` per char), (3) sort alphabetically, (4) print the result. Use `copy_if`, `transform`, `sort`.",
      hint: "`copy_if` with `s.length() > 4`. For uppercase: `transform(s.begin(), s.end(), s.begin(), ::toupper)` on each string.",
      walkthrough: [
        "copy_if with length > 4 predicate",
        "for each string in result: transform chars to uppercase",
        "sort(result.begin(), result.end())",
        "Print with for loop",
      ],
    },
    {
      difficulty: "medium",
      problem:
        "Write a `compose` function that takes two `function<int(int)>` callables and returns a new function that applies the second then the first: `compose(f, g)(x) == f(g(x))`. Test with `double_it` and `square`. Then compose three functions.",
      hint: "`function<int(int)> compose(function<int(int)> f, function<int(int)> g) { return [f,g](int x){ return f(g(x)); }; }`",
      walkthrough: [
        "function<int(int)> compose(function<int(int)> f, function<int(int)> g)",
        "Return [f,g](int x){ return f(g(x)); };",
        "auto double_it = [](int x){ return x*2; }",
        "auto square = [](int x){ return x*x; }",
        "compose(double_it, square)(5) == double_it(square(5)) == 50",
        "Three-way: compose(double_it, compose(square, double_it))(3) == ?",
      ],
    },
  ],

  quiz: [
    {
      id: 'cpp-1-009-quiz-1',
      type: 'choice',
      text: 'What does `[x]` in a lambda capture mean?',
      options: [
        'x is captured by reference — changes to x inside the lambda affect x outside',
        'x is captured by value — the lambda gets a copy of x\'s value at capture time',
        'x is passed as a parameter when the lambda is called',
        'x is a return value of the lambda',
      ],
      answer: 'x is captured by value — the lambda gets a copy of x\'s value at capture time',
      hints: ['There is no & in front of the x.'],
      explanation: 'Capture by value `[x]` copies x\'s value at the time the lambda is created. Later changes to the outer x don\'t affect the lambda\'s copy. Capture by reference `[&x]` accesses the current value of x.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-1-009-quiz-2',
      type: 'choice',
      text: 'What happens to `total` after `for_each(nums.begin(), nums.end(), [total](int x) mutable { total += x; })`?',
      options: [
        'total is updated to the sum of all elements',
        'total is unchanged: the lambda adds to its own copy',
        'Compile error: a captured variable can never be changed',
        'total is set to the last element',
      ],
      answer: 'total is unchanged: the lambda adds to its own copy',
      hints: ['Which total does the lambda add to?'],
      explanation: '`[total]` gives the lambda a copy, and `mutable` allows it to change that copy. The outer `total` never hears about it. Without `mutable` the line would not compile at all. To add to the outer total, capture it by reference: `[&total]`.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-1-009-quiz-3',
      type: 'choice',
      text: 'What does `copy_if(begin, end, back_inserter(result), pred)` do?',
      options: [
        'Copies elements that do NOT satisfy pred into result',
        'Copies elements that satisfy pred into result',
        'Returns a new container with elements satisfying pred',
        'Modifies elements in [begin, end) that satisfy pred',
      ],
      answer: 'Copies elements that satisfy pred into result',
      hints: ['The _if picks elements. Which ones?'],
      explanation: '`copy_if` copies elements from [begin, end) for which pred returns true, appending to the output iterator. `back_inserter(result)` is an iterator that calls `result.push_back()` for each copied element.',
      reviewSection: 'rigor',
    },
    {
      id: 'cpp-1-009-quiz-4',
      type: 'choice',
      text: 'When should you prefer `std::function<T>` over a raw lambda?',
      options: [
        'Always — std::function is faster',
        'When you need to store callables of the same signature in a variable, container, or function parameter',
        'When the lambda captures variables by reference',
        'std::function is never needed — lambdas cover all cases',
      ],
      answer: 'When you need to store callables of the same signature in a variable, container, or function parameter',
      hints: ['Every lambda has a type of its own. What could you use as the type of a vector of them?'],
      explanation: '`std::function` provides type erasure — it can hold any callable with a matching signature. Use it for callbacks, event handlers, or containers of callables. Avoid for hot paths because of virtual dispatch overhead. Raw lambdas passed directly to algorithms are inlined.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
