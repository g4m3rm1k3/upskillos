const lesson = {
  id: "cpp-3-004",
  slug: "concepts",
  chapter: "cpp-3",
  order: 4,
  title: "Concepts (C++20)",
  subtitle: "Named constraints on template types — cleaner than SFINAE, better error messages",
  tags: ["c++", "cpp", "concepts", "requires", "C++20", "integral", "floating_point", "constraints"],
  aliases: [
    "c++ concepts",
    "c++ requires clause",
    "c++ template constraints",
    "c++ C++20 concepts",
    "c++ concept definition",
  ],

  hook: `SFINAE with \`enable_if\` works but produces cryptic error messages and unreadable code. C++20 Concepts let you express the same constraints clearly: \`template<integral T>\` instead of \`template<typename T, enable_if_t<is_integral_v<T>, int> = 0>\`. When a constraint fails, the error message tells you exactly which concept wasn't satisfied.`,

  mentalModel: [
    "**A concept is a named boolean predicate on types.** `concept Numeric = is_arithmetic_v<T>` defines a reusable constraint. Use it to constrain template parameters: `template<Numeric T>`. The compiler checks the constraint before instantiating the template.",
    "**`requires` expressions check type capabilities.** `requires(T a) { a.size(); }` checks that `a.size()` is valid — not just that it compiles, but that it's a well-formed expression. Combine checks with `&&` and `||`. Check return types with `{ expr } -> concept`.",
    "**Concept subsumption: the more constrained overload wins.** If `RandomAccessSortable` refines `Sortable` (adds constraints), the `RandomAccessSortable` overload is preferred when both match. The compiler selects the most specific applicable overload — no ambiguity.",
  ],

  intuition: {
    prose: [
      "**Abbreviated function templates with `auto` concepts.** `void f(integral auto x)` is shorthand for `template<integral T> void f(T x)`. The concept constrains the `auto` parameter inline. This is the cleanest syntax for simple constraints.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Basic concepts — run it then explore:**\n\n- Try `add(string(\"a\"), string(\"b\"))` — what error? (not Numeric — clear message vs SFINAE gibberish)\n- Define `concept Printable = requires(T v) { cout << v; }` — test with int, string, Widget.\n- `bigger(3, 5)` vs `bigger(string(\"a\"), string(\"b\"))` — both work since both are Ordered.\n- `concept EvenInt = integral<T> && requires(T v) { v % 2; }` — compose concepts.",
        props: {
          program: "concepts/concept-basic",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**requires expressions — run it then explore:**\n\n- Add a return type constraint: `{ c.size() } -> same_as<size_t>` — stricter check.\n- `concept Hashable = requires(T v) { hash<T>{}(v); }` — detect if type can be used in unordered_map.\n- Nested requires: `requires(T a, T b) { { a + b } -> same_as<T>; }` — addition must return same type.\n- What happens when `printSize(42)` is called? (concept not satisfied, compile error with description)",
        props: {
          program: "concepts/requires",
        },
      },
    ],
  },

  rigor: {
    prose: [
      "**Concept overloading with subsumption.** When two overloads both match but one's concept implies the other's, the more constrained one is selected. `RandomAccessSortable` (requires `Sortable` + random access) is preferred over `Sortable` alone. This replaces the SFINAE `enable_if` priority ordering pattern.",
      "**Standard library concepts.** C++20 provides concepts in `<concepts>`: `integral`, `floating_point`, `same_as`, `derived_from`, `convertible_to`, `invocable`, `regular`, `copyable`. In `<iterator>`: `input_iterator`, `random_access_iterator`. In `<ranges>`: `range`, `view`, `sized_range`. Use these building blocks rather than defining your own when possible.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Concept overloading — run it then explore:**\n\n- Change `sort_range` to use a `list<int>` — which overload? (Sortable, not RandomAccess)\n- Subsumption: add `template<typename T> void process(T v)` as a fallback — does `process(Widget{})` work now? (yes)\n- A concept that requires another concept: `concept IntContainer = Container<T> && requires(T c) { { c[0] } -> integral; }`\n- What if two overloads have unrelated constraints and both match? (ambiguity error)",
        props: {
          program: "concepts/concept-overload",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**Standard concepts and auto — run it then explore:**\n\n- `auto square = [](floating_point auto x) { return x*x; }` — only floats.\n- `auto add = [](auto a, auto b) requires same_as<decltype(a), decltype(b)>` — same type required.\n- `ranges::range<int>` — false, int is not a range.\n- `copyable<unique_ptr<int>>` — false (not copyable). `movable<unique_ptr<int>>` — true.",
        props: {
          program: "concepts/std-concepts",
        },
      },
      { id: 'CppPractice', props: { practice: 'concepts' } },
    ],
    callouts: [
      {
        type: "tip",
        title: "Prefer concepts over enable_if for new code",
        body: "Concepts produce readable error messages, cleaner syntax, and proper overload resolution with subsumption. `template<integral T>` is strictly better than `template<typename T, enable_if_t<is_integral_v<T>, int> = 0>`. Use SFINAE only when targeting pre-C++20 compilers.",
      },
      {
        type: "info",
        title: "Four ways to constrain a template",
        body: "1. `template<Concept T>` — concept as template parameter. 2. `template<typename T> requires Concept<T>` — requires clause. 3. `void f(Concept auto x)` — abbreviated template. 4. `template<typename T> void f(T x) requires Concept<T>` — trailing requires. All are equivalent; choose the clearest for context.",
      },
    ],
  },

  examples: [
    {
      title: "Concept-constrained generic container",
      language: 'cpp',
      code: `template<typename T>
concept Printable = requires(T v) {
    { std::cout << v } -> std::same_as<std::ostream&>;
};

template<Printable T>
void printAll(const std::vector<T>& v) {
    for (const auto& elem : v) std::cout << elem << " ";
    std::cout << "\\n";
}
// printAll(vector<int>{1,2,3})    — works
// printAll(vector<Widget>{...})   — compile error if Widget isn't Printable`,
    },
    {
      title: "Concept for graph traversal",
      language: 'cpp',
      code: `template<typename G>
concept Graph = requires(G g) {
    typename G::node_type;
    { g.neighbors(std::declval<typename G::node_type>()) }
        -> std::ranges::range;
    { g.nodes() } -> std::ranges::range;
};

template<Graph G>
void bfs(const G& graph, typename G::node_type start) {
    // Works for any type satisfying the Graph concept
    // — adjacency list, adjacency matrix, implicit graph, etc.
}`,
    },
  ],

  challenges: [
    {
      difficulty: "easy",
      problem:
        "Define a `Serializable` concept: a type T is Serializable if it has a `toString() const` method returning `string`. Write a `template<Serializable T> void log(const T& v)` that calls `v.toString()`. Test with a struct that satisfies it and verify the error for a struct that doesn't.",
      hint: "`concept Serializable = requires(const T& v) { { v.toString() } -> same_as<string>; };`",
      walkthrough: [
        "concept Serializable = requires(const T& v) { { v.toString() } -> same_as<string>; };",
        "template<Serializable T> void log(const T& v) { cout << v.toString(); }",
        "struct Good { string toString() const { return \"good\"; } };",
        "struct Bad { void toString() {} };  // returns void, not string",
      ],
    },
    {
      difficulty: "medium",
      problem:
        "Write a concept `Summable<T>` that is satisfied when T supports `+` and has a zero value constructible as `T{}`. Then write `template<Summable T> T sum(vector<T> v)`. Test with `int`, `double`, and a custom `Vec2{float x,y}` with `operator+` defined.",
      hint: "`concept Summable = requires(T a, T b) { { a + b } -> same_as<T>; } && default_initializable<T>;`",
      walkthrough: [
        "concept Summable = requires(T a, T b) { { a+b } -> same_as<T>; } && default_initializable<T>;",
        "template<Summable T> T sum(vector<T> v) { T result{}; for (auto& x : v) result = result + x; return result; }",
        "Test int, double, Vec2{} — all work if + is defined and T{} = zero",
      ],
    },
  ],

  quiz: [
    {
      id: 'cpp-3-004-quiz-1',
      type: 'choice',
      text: 'What is the key advantage of Concepts over SFINAE with enable_if?',
      options: [
        'Concepts are faster to compile',
        'Concepts produce readable error messages, support subsumption-based overloading, and have cleaner syntax',
        'Concepts allow more complex constraints',
        'SFINAE is deprecated in C++20',
      ],
      answer: 'Concepts produce readable error messages, support subsumption-based overloading, and have cleaner syntax',
      hints: ['Think of the error messages, and of choosing between two versions that both fit.'],
      explanation: 'Concepts provide three improvements: (1) Clear error messages stating which concept wasn\'t satisfied, (2) Subsumption — more constrained overloads are preferred automatically, (3) Clean syntax: `template<integral T>` vs `enable_if_t<is_integral_v<T>>`. SFINAE still works in C++20 but concepts are preferred for new code.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-3-004-quiz-2',
      type: 'choice',
      text: 'What does `requires(T v) { v.size(); }` check?',
      options: [
        'That T::size() returns size_t',
        'That the expression v.size() is well-formed (compiles) for type T',
        'That size() is a public member function',
        'That v.size() returns a non-negative integer',
      ],
      answer: 'That the expression v.size() is well-formed (compiles) for type T',
      hints: ['Nothing inside requires is run.'],
      explanation: 'A simple `requires` expression checks that expressions are well-formed — that they compile without error. It doesn\'t check return types or values. To check the return type: `{ v.size() } -> same_as<size_t>` or `-> convertible_to<size_t>`.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-3-004-quiz-3',
      type: 'choice',
      text: 'What is concept subsumption?',
      options: [
        'A concept that includes all types',
        'When concept A implies concept B (A is more constrained), the A overload is preferred over B when both match',
        'The process of substituting types into a concept',
        'A concept that inherits from another concept',
      ],
      answer: 'When concept A implies concept B (A is more constrained), the A overload is preferred over B when both match',
      hints: ['When two versions fit, which one should win?'],
      explanation: 'If concept `RandomAccess` implies `Sortable` (requires everything Sortable requires plus more), then `RandomAccess` subsumes `Sortable`. When both overloads match, the `RandomAccess` overload is preferred — the compiler picks the most specific match. This replaces SFINAE priority ordering.',
      reviewSection: 'rigor',
    },
    {
      id: 'cpp-3-004-quiz-4',
      type: 'choice',
      text: 'What does `void f(integral auto x)` mean?',
      options: [
        'f takes any type and casts it to int',
        'Abbreviated function template: shorthand for `template<integral T> void f(T x)`',
        'f is called only with literal integer arguments',
        'auto is constrained to the integral concept at runtime',
      ],
      answer: 'Abbreviated function template: shorthand for `template<integral T> void f(T x)`',
      hints: ['Read it as "any type, as long as it is integral".'],
      explanation: '`integral auto` is abbreviated template syntax — the `auto` is constrained by the `integral` concept. It\'s syntactic sugar for `template<integral T> void f(T x)`. The compiler deduces T from the argument and checks that T satisfies `integral`. If not, compilation fails with a clear concept error.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
