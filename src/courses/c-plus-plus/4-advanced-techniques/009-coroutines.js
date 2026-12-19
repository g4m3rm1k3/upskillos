const lesson = {
  id: "cpp-3-009",
  slug: "coroutines",
  chapter: "cpp-3",
  order: 9,
  title: "Coroutines",
  subtitle: "co_yield, co_await, co_return, generators, coroutine_handle",
  tags: ["c++", "cpp", "coroutine", "co_yield", "co_await", "co_return", "generator", "coroutine_handle"],
  aliases: [
    "c++ coroutine",
    "c++ co_yield",
    "c++ co_await",
    "c++ generator",
    "c++ coroutine_handle",
  ],

  hook: `A function runs to completion and returns once. A coroutine can pause mid-execution, yield a value, and be resumed later — keeping its local state across suspensions. This enables generators (lazy infinite sequences), async/await patterns (suspend while waiting for I/O), and pipelines (lazy evaluation). C++20 coroutines are stackless — they allocate state on the heap and resume via a handle. The machinery is verbose, but the user-facing code is clean.`,

  mentalModel: [
    "**A coroutine is a function containing `co_yield`, `co_await`, or `co_return`.** The compiler transforms it into a state machine. When it hits a suspend point, it saves all local variables to heap-allocated state and returns control to the caller. Calling `.resume()` on the handle picks up where it left off.",
    "**`co_yield value` suspends and passes a value to the caller.** Used for generators. The coroutine is resumed the next time the caller asks for a value. `co_return value` completes the coroutine. `co_await awaitable` suspends until the awaitable is ready — used for async I/O.",
    "**Every coroutine needs a `promise_type`.** The promise controls behavior at each lifecycle event: `initial_suspend` (run immediately or suspend on start?), `final_suspend` (stay alive for the handle or destroy?), `yield_value` (what happens on co_yield?), `return_value`/`return_void` (what happens on co_return?). The `get_return_object()` method creates the user-visible return type.",
  ],

  intuition: {
    prose: [
      "**Coroutines are lazy by design.** A generator coroutine only produces the next value when asked. This enables infinite sequences that never compute more than needed, and pipelines where data flows through stages only when the consumer pulls. No intermediate containers, no wasted computation.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Basic generator with co_yield — run it then explore:**\n\n- Add a `cout << 'between yields\\n'` between two `co_yield` calls — watch the interleaving with main.\n- Make `count_up` yield squares instead — `co_yield i*i`.\n- Call `gen.next()` 4 times when only 3 yields exist — what happens at `done()`?\n- `suspend_always initial_suspend()` vs `suspend_never` — does the coroutine start immediately?",
        props: {
          program: "coroutines/coro-basics",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**co_await and manual resume — run it then explore:**\n\n- Change `initial_suspend` to `suspend_always` — does the task run at all before `t.resume()`?\n- Add a second `co_await Task::Suspend{}` — how many times must you call `t.resume()`?\n- Print the coroutine address: `cout << t.h.address()` — that's the heap-allocated state.\n- `await_ready() { return true; }` — coroutine never suspends, runs to completion immediately.",
        props: {
          program: "coroutines/await",
        },
      },
    ],
  },

  rigor: {
    prose: [
      "**Range-for works with coroutine generators via begin/end iterators.** Define `begin()` to resume and return an iterator, define the iterator's `operator++` to resume again, and `operator!=` to check `h.done()`. This gives you the clean `for (int x : gen)` syntax while the generator runs lazily.",
      "**Coroutine pipelines compose naturally.** A generator that takes another generator as input reads from it and yields transformed values. The chain `filter(map(source))` only runs when the outermost consumer pulls — pure lazy evaluation without library support. This is the foundation of async execution frameworks, game loop coroutines, and cooperative multitasking.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Range-for with generator — run it then explore:**\n\n- Create `Gen<string> words()` that co_yields words one at a time — iterate with range-for.\n- `fibonacci(0)` — yields just 0? Trace through initial_suspend then first resume.\n- Add a `take(n)` adapter: wrap a Gen and stop after n values.\n- Compose: `for (int x : take(5, fibonacci(1000)))` — only 5 values computed.",
        props: {
          program: "coroutines/generator",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**Lazy pipeline — run it then explore:**\n\n- Add a `cout` inside `range` — verify it only runs when pipeline.next() is called.\n- Add a `filter_gt(Gen src, int threshold)` stage: co_yield only values > threshold.\n- Pipeline: `filter_gt(filter_even(map_sq(range(10))), 10)` — trace what executes.\n- Benchmark: pipeline vs eager vector transform — does lazy avoid the intermediate vector?",
        props: {
          program: "coroutines/pipeline",
        },
      },
      { id: 'CppPractice', props: { practice: 'coroutines' } },
    ],
    callouts: [
      {
        type: "warning",
        title: "final_suspend() should return suspend_always for handles you store",
        body: "If `final_suspend` returns `suspend_never`, the coroutine destroys itself on completion — calling `h.resume()` or `h.done()` after that is undefined behavior. Return `suspend_always` and manually call `h.destroy()` (usually in the RAII wrapper's destructor).",
      },
      {
        type: "tip",
        title: "Use C++23 std::generator for production generators",
        body: "C++23 adds `std::generator<T>` — a standardized, well-optimized generator coroutine. It handles all the promise_type boilerplate and supports range-for. For generators in real code, prefer `std::generator` over writing your own promise_type machinery.",
      },
    ],
  },

  examples: [
    {
      title: "Async task with co_await (simplified executor)",
      language: 'cpp',
      code: `// Simplified — real async coroutines integrate with an event loop
#include <coroutine>
#include <functional>
#include <iostream>

struct AsyncTask {
    struct promise_type {
        AsyncTask get_return_object() { return {coroutine_handle<promise_type>::from_promise(*this)}; }
        std::suspend_never initial_suspend() { return {}; }
        std::suspend_always final_suspend() noexcept { return {}; }
        void return_void() {}
        void unhandled_exception() { std::terminate(); }
    };
    std::coroutine_handle<promise_type> h;
    ~AsyncTask() { if (h) h.destroy(); }
};

// Awaitable that resumes on the next "tick"
struct Yield {
    std::function<void()> callback;
    bool await_ready() { return false; }
    void await_suspend(std::coroutine_handle<> h) {
        callback = [h]() mutable { h.resume(); };
    }
    void await_resume() {}
};`,
    },
  ],

  challenges: [
    {
      difficulty: "easy",
      problem:
        "Write a coroutine generator `Gen<int> range(int start, int stop, int step)` that yields integers from `start` to `stop-1` incrementing by `step`. Use it with range-for to print `0 2 4 6 8`. Then write `Gen<int> repeat(int val, int times)` that yields the same value N times.",
      hint: "Use the Gen template from the lesson. `for (int i = start; i < stop; i += step) co_yield i;`",
      walkthrough: [
        "Gen<int> range(int start, int stop, int step) { for(int i=start; i<stop; i+=step) co_yield i; }",
        "for (int x : range(0, 10, 2)) cout << x << ' ';",
        "Gen<int> repeat(int v, int n) { for(int i=0;i<n;i++) co_yield v; }",
      ],
    },
    {
      difficulty: "medium",
      problem:
        "Implement a `zip` coroutine that takes two `Gen<int>` generators and yields pairs until either is exhausted. `zip(range(1,4,1), range(10,40,10))` should yield `(1,10), (2,20), (3,30)`. Then implement `enumerate` that wraps a generator and yields `(index, value)` pairs starting from 0.",
      hint: "Use `pair<int,int>` as the yield type. Advance both generators in lockstep.",
      walkthrough: [
        "Gen<pair<int,int>> zip(Gen<int> a, Gen<int> b) { while(a.next() && b.next()) co_yield {a.value(), b.value()}; }",
        "Gen<pair<int,int>> enumerate(Gen<int> g) { int i=0; while(g.next()) co_yield {i++, g.value()}; }",
      ],
    },
  ],

  quiz: [
    {
      id: 'cpp-3-009-quiz-1',
      type: 'choice',
      text: 'What does `co_yield x` do in a coroutine?',
      options: [
        'Terminates the coroutine and returns x to the caller',
        'Suspends the coroutine, saves its state, and makes x available to the caller',
        'Allocates x on the heap for later retrieval',
        'Launches a new coroutine with value x',
      ],
      answer: 'Suspends the coroutine, saves its state, and makes x available to the caller',
      hints: ['The function pauses here, and can go on later.'],
      explanation: '`co_yield x` calls `promise.yield_value(x)`, then suspends the coroutine. The coroutine\'s entire local state (variables, instruction pointer) is preserved. When `.resume()` is called on the coroutine handle, execution continues from immediately after the `co_yield`. `co_return` terminates the coroutine.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-3-009-quiz-2',
      type: 'choice',
      text: 'What does `initial_suspend() { return suspend_always{}; }` mean?',
      options: [
        'The coroutine runs to completion immediately on construction',
        'The coroutine suspends immediately when called',
        'The coroutine is destroyed before executing',
        'The coroutine runs in a new thread',
      ],
      answer: 'The coroutine suspends immediately when called',
      hints: ['It decides what happens before the first line of the body.'],
      explanation: '`initial_suspend` controls what happens right after the coroutine frame is created. `suspend_always` means it suspends immediately — no code in the function body runs until you call `.resume()`. `suspend_never` means it runs until the first explicit suspend point. Most generators use `suspend_always` so they don\'t execute until asked.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-3-009-quiz-3',
      type: 'choice',
      text: 'Why should `final_suspend()` usually return `suspend_always`?',
      options: [
        'To avoid memory leaks',
        'So the coroutine frame stays alive after completion, letting you read the final value before destroying it with h.destroy()',
        'To make the coroutine restartable',
        'final_suspend has no effect on behavior',
      ],
      answer: 'So the coroutine frame stays alive after completion, letting you read the final value before destroying it with h.destroy()',
      hints: ['If the frame were gone, where would you read the last value?'],
      explanation: 'When a coroutine completes, `final_suspend` determines whether the frame is destroyed immediately (`suspend_never`) or kept alive (`suspend_always`). If you\'re storing the final result in `promise.result`, you need the frame alive to read it. `suspend_always` lets your RAII wrapper read the result then call `h.destroy()` in its destructor.',
      reviewSection: 'rigor',
    },
    {
      id: 'cpp-3-009-quiz-4',
      type: 'choice',
      text: 'What is the difference between `co_await` and `co_yield`?',
      options: [
        'co_await is for generators; co_yield is for async tasks',
        'co_yield suspends and produces a value for the caller; co_await suspends and waits for an external result to become available',
        'co_await cannot be used with coroutine_handle',
        'They are identical — different syntax for the same operation',
      ],
      answer: 'co_yield suspends and produces a value for the caller; co_await suspends and waits for an external result to become available',
      hints: ['One hands something out. The other waits for something.'],
      explanation: '`co_yield value` pushes a value out to the caller (generator pattern). `co_await awaitable` waits for something to become ready — if not ready, suspends and lets the awaitable arrange for resumption when it is (async I/O, timer, another coroutine completing). They serve complementary patterns: pull (co_yield) vs. push (co_await).',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
