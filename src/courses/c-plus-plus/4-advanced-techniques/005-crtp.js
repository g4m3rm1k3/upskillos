const lesson = {
  id: "cpp-3-005",
  slug: "crtp",
  chapter: "cpp-3",
  order: 5,
  title: "CRTP — Curiously Recurring Template Pattern",
  subtitle: "Static polymorphism, mixins, and zero-cost interface injection via templates",
  tags: ["c++", "cpp", "CRTP", "static-polymorphism", "mixin", "template-pattern", "zero-overhead"],
  aliases: [
    "c++ CRTP",
    "c++ curiously recurring template",
    "c++ static polymorphism",
    "c++ mixin",
    "c++ template pattern",
  ],

  hook: `Virtual functions add runtime overhead: a vtable lookup on every call, preventing inlining. CRTP achieves the same polymorphic dispatch at compile time — zero overhead, fully inlinable. It's used in the STL (\`enable_shared_from_this\`), Boost, and high-performance libraries wherever virtual dispatch cost matters.`,

  mentalModel: [
    "**CRTP: `class Derived : public Base<Derived>`.** The base class is parameterized by the derived class. `static_cast<Derived*>(this)` inside Base gives access to Derived's methods — resolved at compile time, no vtable.",
    "**CRTP for mixins: inject reusable behavior.** Define operators or algorithms once in a base template, and all derived classes get them. `class Comparable<T>`: define `==` and `<` in T, get `!=`, `>`, `<=`, `>=` for free. `class Iterable<T>`: define `at()` and `size()` in T, get `forEach` for free.",
    "**CRTP limitation: no runtime polymorphism.** You can't have a `Base<?>*` pointer to any CRTP-derived type. Each `Base<Derived>` is a different class — no common base. For runtime polymorphism across CRTP types, you still need virtual functions.",
  ],

  intuition: {
    prose: [
      "**The cast is safe because Derived extends Base<Derived>.** Inside `Base<Derived>`, `this` is `Base<Derived>*`. `static_cast<Derived*>(this)` is valid because Derived IS-A `Base<Derived>` — the layout guarantee of single inheritance ensures the cast is correct.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**CRTP basics — run it then explore:**\n\n- Add a `speak()` call in a regular (non-template) function — you can't use a common `Animal*` pointer. This is the CRTP limitation.\n- Add `Counted<Dog>` to Dog — does it conflict with `Counted<Entity>`? (no — each template instantiation is independent)\n- Add a `toString()` method in Animal<Derived> that calls `static_cast<Derived*>(this)->getName()` — reuse without virtual.\n- What happens if Dog doesn't define `doSpeak()`? (a compile error, but only once something calls `speak()` on a Dog).",
        props: {
          program: "crtp/crtp-basic",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**CRTP mixin — run it then explore:**\n\n- Add `any_of(pred)` and `count_if(pred)` to `Iterable` using `forEach` — all derived classes get them free.\n- `CallCounter<MyClass>::calls` — access the static counter from outside.\n- Each CRTP instantiation has its own static: `CallCounter<A>::calls` is separate from `CallCounter<B>::calls`.\n- Add a `printAll()` to `Iterable` that prints all elements — test with IntArray.",
        props: {
          program: "crtp/crtp-interface",
        },
      },
    ],
  },

  rigor: {
    prose: [
      "**`Comparable` mixin reduces boilerplate.** Defining 6 comparison operators for every class is tedious and error-prone. With CRTP, define `operator==` and `operator<` in the derived class, and `Comparable<T>` provides the other 4. This is the pattern that became `std::rel_ops` and eventually C++20 spaceship operator `<=>` (three-way comparison).",
      "**CRTP vs virtual: when to choose each.** CRTP: performance-critical, fixed set of types known at compile time, no runtime polymorphism needed. Virtual: runtime selection of implementation, plugin systems, type erasure, unknown derived types. Many high-performance libraries use CRTP internally but expose a virtual interface to users.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Comparable mixin — run it then explore:**\n\n- Add a third `Point c{2,1}` and verify `a < c && c < b` (lexicographic order).\n- Derive a `Rectangle` from `Comparable<Rectangle>` with area-based ordering.\n- C++20 spaceship: add `auto operator<=>(const Point&) const = default;` — replaces all comparisons automatically.\n- What if you forget to define `operator<` in the derived class? (infinite recursion via the CRTP base)",
        props: {
          program: "crtp/crtp-compare",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**CRTP vs virtual — run it then explore:**\n\n- Create a `VBase*` pointer array and call `compute` — polymorphism works.\n- Try `CBase<?>*` — impossible: CBase<VImpl> and CBase<CImpl> are unrelated types.\n- Benchmark 1 million calls: CRTP should be faster (inlined vs vtable)\n- Add a second virtual method to VBase — each virtual add adds to the vtable and dispatch cost.",
        props: {
          program: "crtp/crtp-virtual",
        },
      },
      { id: 'CppPractice', props: { practice: 'crtp' } },
    ],
    callouts: [
      {
        type: "warning",
        title: "CRTP doesn't enforce the interface at compile time",
        body: "If `Derived` doesn't implement `doSpeak()`, the code compiles but fails at runtime (or link time). Virtual functions catch missing overrides at compile time with `= 0` pure virtual. With CRTP, add a `static_assert` in the Base constructor: `static_assert(requires(Derived d){ d.doSpeak(); })` to get compile-time enforcement.",
      },
      {
        type: "tip",
        title: "C++20 spaceship operator reduces Comparable boilerplate",
        body: "`auto operator<=>(const T&) const = default;` generates all 6 comparison operators automatically from member-wise comparison. For custom ordering, return `strong_ordering`, `weak_ordering`, or `partial_ordering`. The `Comparable` CRTP mixin is largely superseded by the spaceship operator in C++20.",
      },
    ],
  },

  examples: [
    {
      title: "enable_shared_from_this (stdlib CRTP)",
      language: 'cpp',
      code: `#include <memory>

// std::enable_shared_from_this is a CRTP base in the standard library
class Widget : public std::enable_shared_from_this<Widget> {
public:
    std::shared_ptr<Widget> getShared() {
        return shared_from_this();  // safe: returns a shared_ptr to *this
    }
    // Without CRTP: shared_ptr<Widget>(this) would create a second ref count!
};

auto w = std::make_shared<Widget>();
auto w2 = w->getShared();  // w and w2 share the same ref count`,
    },
    {
      title: "CRTP clone pattern for virtual constructors",
      language: 'cpp',
      code: `template<typename Derived>
struct Cloneable {
    std::unique_ptr<Derived> clone() const {
        return std::make_unique<Derived>(static_cast<const Derived&>(*this));
    }
};

struct Dog : Cloneable<Dog> {
    std::string name;
    Dog(std::string n) : name(std::move(n)) {}
    // Copy constructor used by clone()
};

auto d1 = std::make_unique<Dog>("Rex");
auto d2 = d1->clone();  // polymorphic copy — no virtual needed`,
    },
  ],

  challenges: [
    {
      difficulty: "easy",
      problem:
        "Implement a `Printable<Derived>` CRTP mixin. It provides a `print()` method that calls `static_cast<Derived*>(this)->toString()`. Then create `struct Color : Printable<Color>` with `toString()` returning `\"Color(r,g,b)\"`. Call `color.print()`.",
      hint: "`template<typename D> struct Printable { void print() { cout << static_cast<D*>(this)->toString(); } };`",
      walkthrough: [
        "template<typename D> struct Printable { void print() { cout << static_cast<D*>(this)->toString() << '\\n'; } };",
        "struct Color : Printable<Color> { int r,g,b; string toString() const { return 'Color('+to_string(r)+...+')'; } };",
        "Color c{255,0,128}; c.print();",
      ],
    },
    {
      difficulty: "medium",
      problem:
        "Implement a `Singleton<T>` CRTP base that ensures only one instance of T exists. `Singleton<T>::instance()` returns a reference to the single instance. Make the constructor of T protected. Test with `struct Logger : Singleton<Logger>` and verify multiple calls to `instance()` return the same object.",
      hint: "`static T& instance() { static T inst; return inst; }`. Protected constructor in `Singleton<T>`. Deleted copy/move.",
      walkthrough: [
        "template<typename T> class Singleton { protected: Singleton() = default; public:",
        "  static T& instance() { static T inst; return inst; return inst; }",
        "  Singleton(const Singleton&) = delete; Singleton& operator=(const Singleton&) = delete;",
        "};",
        "struct Logger : Singleton<Logger> { void log(string s) { cout << s; } };",
        "Logger::instance().log(\"hello\");",
      ],
    },
  ],

  quiz: [
    {
      id: 'cpp-3-005-quiz-1',
      type: 'choice',
      text: 'In `template<typename D> class Base`, what does `static_cast<D*>(this)` inside Base do?',
      options: [
        'Creates a new Derived object',
        'Casts the Base pointer to a Derived pointer',
        'Calls a virtual function',
        'Copies the object as type Derived',
      ],
      answer: 'Casts the Base pointer to a Derived pointer',
      hints: ['Base knows the name of the class that inherits from it: D.'],
      explanation: 'Since `Derived : public Base<Derived>`, every `Base<Derived>` object is a sub-object of a `Derived` object. The `static_cast` is valid — it reinterprets the Base pointer as a Derived pointer, giving access to Derived\'s methods. This cast is resolved at compile time with zero overhead.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-3-005-quiz-2',
      type: 'choice',
      text: 'What is the main limitation of CRTP compared to virtual functions?',
      options: [
        'CRTP is slower than virtual functions',
        'CRTP can\'t be used for runtime polymorphism',
        'CRTP doesn\'t support inheritance',
        'CRTP requires more memory per object',
      ],
      answer: 'CRTP can\'t be used for runtime polymorphism',
      hints: ['Is there one base type that Dog and Cat share?'],
      explanation: '`Base<Dog>` and `Base<Cat>` are different classes with no common base. You can\'t have a `Base<?>*` that points to either. Virtual functions allow `Animal* ptr` to point to any derived class. CRTP is strictly compile-time — the set of types must be known when writing the code.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-3-005-quiz-3',
      type: 'choice',
      text: 'Why does `class Comparable<T>` need `static_cast<const T&>(*this)` in `operator>`?',
      options: [
        'To avoid infinite recursion when calling operator<',
        'To access T\'s operator< rather than Base\'s',
        'To make a copy of the object',
        'To ensure const-correctness',
      ],
      answer: 'To access T\'s operator< rather than Base\'s',
      hints: ['Inside Comparable<T>, what type does *this have?'],
      explanation: '`*this` inside `Comparable<T>` has type `Comparable<T>`. Calling `(*this) < o` would call Comparable\'s own (possibly non-existent) `operator<`. `static_cast<const T&>(*this) < o` calls T\'s `operator<` which is defined in the derived class — the correct behavior.',
      reviewSection: 'rigor',
    },
    {
      id: 'cpp-3-005-quiz-4',
      type: 'choice',
      text: 'What does `Counted<Dog>::count` track, and how is it separate from `Counted<Entity>::count`?',
      options: [
        'They are the same counter — all CRTP instantiations share one counter',
        'Each template instantiation has its own static member — Counted<Dog> and Counted<Entity> are different classes with separate static fields',
        'count tracks the size of each class in bytes',
        'They would conflict at link time',
      ],
      answer: 'Each template instantiation has its own static member — Counted<Dog> and Counted<Entity> are different classes with separate static fields',
      hints: ['Is Counted<Dog> the same class as Counted<Entity>?'],
      explanation: 'Each unique template instantiation is a distinct class. `Counted<Dog>` and `Counted<Entity>` are separate classes with their own `count` static member. This is intentional — it gives each CRTP-derived type its own independent counter/state. Template instantiation multiplies the class.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
