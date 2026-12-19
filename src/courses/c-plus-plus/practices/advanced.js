const cpp = String.raw

export const ADVANCED = {
  'perfect-forwarding': {
    title: 'Pass it on as it came',
    task: '`build<T>(arg)` should make a `T` from its argument. When the caller gives a temporary, the `T` should be made by moving; when the caller gives a named variable, by copying. Inside the function `arg` has a name, so it counts as a variable either way and is always copied. `forward<Arg>(arg)` gives it back the kind it had.',
    start: cpp`#include <iostream>
#include <string>
#include <utility>
using namespace std;

struct Note {
    string madeBy;
    Note() : madeBy("plain") {}
    Note(const Note&) : madeBy("copy") {}
    Note(Note&&) noexcept : madeBy("move") {}
};

template <typename T, typename Arg>
T build(Arg&& arg) {
    return T(arg);
}

int main() {
    Note mine;
    cout << build<Note>(mine).madeBy << endl;     // copy
    cout << build<Note>(Note()).madeBy << endl;   // move
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <string>
#include <utility>
using namespace std;

struct Note {
    string madeBy;
    Note() : madeBy("plain") {}
    Note(const Note&) : madeBy("copy") {}
    Note(Note&&) noexcept : madeBy("move") {}
};

template <typename T, typename Arg>
T build(Arg&& arg) {
    return T(forward<Arg>(arg));
}

int main() {
    Note mine;
    cout << build<Note>(mine).madeBy << endl;     // copy
    cout << build<Note>(Note()).madeBy << endl;   // move
    return 0;
}
`,
    checks: [
      { text: 'A temporary is moved', hint: '`T(forward<Arg>(arg))`', got: 'build<Note>(Note()).madeBy', want: '"move"' },
      { text: 'A named variable is copied, not moved', hint: '`move(arg)` would also move things the caller still needs. `forward` does not.', setup: 'Note n;', got: 'build<Note>(n).madeBy', want: '"copy"' },
      { text: 'A variable passed with std::move is moved', hint: 'The caller said it may be taken. forward keeps that.', setup: 'Note n;', got: 'build<Note>(std::move(n)).madeBy', want: '"move"' },
    ],
  },

  constexpr: {
    title: 'Let the compiler do the sum',
    task: 'Make `power(base, exponent)` work at compile time, by putting `constexpr` in front of it and writing the loop. Then it can be used where the language demands a constant, such as the size of an array, and the finished program contains only the answer. The exponent is never negative.',
    start: cpp`#include <iostream>
using namespace std;

long long power(long long base, int exponent) {
    return base;
}

int main() {
    cout << power(2, 10) << endl;   // 1024
    return 0;
}
`,
    solution: cpp`#include <iostream>
using namespace std;

constexpr long long power(long long base, int exponent) {
    long long result = 1;
    for (int i = 0; i < exponent; i++) result *= base;
    return result;
}

static_assert(power(2, 10) == 1024);   // checked while compiling

int main() {
    cout << power(2, 10) << endl;   // 1024
    return 0;
}
`,
    checks: [
      { text: '`power(2, 10)` is 1024, as a compile-time constant', hint: 'Without `constexpr` in front of the function, the compiler says it is not a constant.', setup: 'constexpr long long value = power(2, 10);', got: 'value', want: '1024LL' },
      { text: '`power(5, 0)` is 1', hint: 'Start the result at 1, and multiply `exponent` times.', got: 'power(5, 0)', want: '1LL' },
      { text: 'It also runs with a number known only later', hint: '`constexpr` allows both. `consteval` would not.', setup: 'volatile int later = 3;', got: 'power(10, later)', want: '1000LL' },
    ],
  },

  'type-traits-sfinae': {
    title: 'Choose by type',
    task: '`describe` should return "whole number" for `int`, `long` and the like, "decimal number" for `double` and `float`, and "something else" for the rest. `is_integral_v<T>` and `is_floating_point_v<T>` answer that at compile time, and `if constexpr` keeps only the branch that applies.',
    start: cpp`#include <iostream>
#include <string>
#include <type_traits>
using namespace std;

template <typename T>
string describe(const T&) {
    return "something else";
}

int main() {
    cout << describe(5) << ", " << describe(2.5) << ", " << describe(string("hi")) << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <string>
#include <type_traits>
using namespace std;

template <typename T>
string describe(const T&) {
    if constexpr (is_integral_v<T>) {
        return "whole number";
    } else if constexpr (is_floating_point_v<T>) {
        return "decimal number";
    } else {
        return "something else";
    }
}

int main() {
    cout << describe(5) << ", " << describe(2.5) << ", " << describe(string("hi")) << endl;
    return 0;
}
`,
    checks: [
      { text: 'int and long are whole numbers', hint: '`if constexpr (is_integral_v<T>)`', got: 'describe(5) + "/" + describe(5L)', want: '"whole number/whole number"' },
      { text: 'double and float are decimal numbers', hint: '`else if constexpr (is_floating_point_v<T>)`. Testing for `double` alone would miss float.', got: 'describe(2.5) + "/" + describe(2.5f)', want: '"decimal number/decimal number"' },
      { text: 'A string is something else', hint: 'The last `else` catches every other type.', got: 'describe(std::string("hi"))', want: '"something else"' },
    ],
  },

  concepts: {
    title: 'Say what you need',
    task: 'Write the concept `HasSize`: a type has it when `thing.size()` compiles for a `const T& thing` and gives something that converts to `size_t`. A concept turns a page of errors from inside a template into one line that says which demand was not met. `isEmpty` already uses it.',
    start: cpp`#include <concepts>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

template <typename T>
concept HasSize = true;   // accepts everything: say what T needs

template <HasSize T>
bool isEmpty(const T& thing) {
    return thing.size() == 0;
}

int main() {
    cout << boolalpha << isEmpty(string("")) << " " << isEmpty(vector<int>{1}) << endl;
    cout << HasSize<int> << endl;   // false
    return 0;
}
`,
    solution: cpp`#include <concepts>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

template <typename T>
concept HasSize = requires(const T& thing) {
    { thing.size() } -> convertible_to<size_t>;
};

template <HasSize T>
bool isEmpty(const T& thing) {
    return thing.size() == 0;
}

int main() {
    cout << boolalpha << isEmpty(string("")) << " " << isEmpty(vector<int>{1}) << endl;
    cout << HasSize<int> << endl;   // false
    return 0;
}
`,
    checks: [
      { text: 'string and vector have a size', hint: '`requires(const T& thing) { { thing.size() } -> convertible_to<size_t>; }`', got: 'HasSize<std::string> && HasSize<std::vector<int>>', want: 'true' },
      { text: 'int and double do not', hint: '`thing.size()` does not compile for them, so the requires expression is false.', got: 'HasSize<int> || HasSize<double>', want: 'false' },
      { text: 'A `size()` that returns text does not count', hint: 'The arrow part checks what the call gives back.', setup: 'struct Odd { std::string size() const { return "large"; } };', got: 'HasSize<Odd>', want: 'false' },
    ],
  },

  crtp: {
    title: 'Greater than, for free',
    task: 'A class that inherits from `Comparable<itself>` writes only `operator<` and gets `>` as well. `Comparable` knows the name of the class that inherits from it, so it can turn itself into that type: `static_cast<const T&>(*this)`. And `a > b` means the same as `b < a`. Write `operator>`.',
    start: cpp`#include <iostream>
using namespace std;

template <typename T>
struct Comparable {
    bool operator>(const T& other) const {
        return false;
    }
};

struct Money : Comparable<Money> {
    int cents;
    explicit Money(int c) : cents(c) {}
    bool operator<(const Money& other) const { return cents < other.cents; }
};

int main() {
    cout << boolalpha << (Money(500) > Money(20)) << endl;   // true
    return 0;
}
`,
    solution: cpp`#include <iostream>
using namespace std;

template <typename T>
struct Comparable {
    bool operator>(const T& other) const {
        return other < static_cast<const T&>(*this);
    }
};

struct Money : Comparable<Money> {
    int cents;
    explicit Money(int c) : cents(c) {}
    bool operator<(const Money& other) const { return cents < other.cents; }
};

int main() {
    cout << boolalpha << (Money(500) > Money(20)) << endl;   // true
    return 0;
}
`,
    checks: [
      { text: '500 cents is more than 20', hint: '`other < static_cast<const T&>(*this)`', got: 'Money(500) > Money(20)', want: 'true' },
      { text: '20 is not more than 500, and 20 is not more than 20', hint: 'Swap the two sides of `<`. `!(a < b)` would call equal amounts greater.', got: '(Money(20) > Money(500)) || (Money(20) > Money(20))', want: 'false' },
      { text: 'Money is no bigger than its one int', hint: 'There is no virtual function here, so no hidden pointer. Keep it that way.', got: 'sizeof(Money) == sizeof(int)', want: 'true' },
    ],
  },

  'threads-mutex': {
    title: 'A counter for many threads',
    task: 'Four threads each add one to the same counter 10,000 times, and some of the additions get lost. `count++` reads, adds and writes, and two threads can read the same old number. Put a `lock_guard` in `add` and in `total`, so that only one thread at a time gets in. The guard unlocks by itself when the function ends.',
    start: cpp`#include <iostream>
#include <mutex>
#include <thread>
#include <vector>
using namespace std;

class Counter {
public:
    void add() {
        int old = count;
        this_thread::yield();   // lets another thread in here, so the mistake shows
        count = old + 1;
    }
    int total() const { return count; }

private:
    mutable mutex guard;   // mutable: total() is const, and has to lock it too
    int count = 0;
};

int main() {
    Counter counter;
    vector<thread> threads;
    for (int i = 0; i < 4; i++) {
        threads.emplace_back([&] { for (int n = 0; n < 10000; n++) counter.add(); });
    }
    for (thread& t : threads) t.join();
    cout << counter.total() << endl;   // should be 40000
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <mutex>
#include <thread>
#include <vector>
using namespace std;

class Counter {
public:
    void add() {
        lock_guard<mutex> lock(guard);
        int old = count;
        this_thread::yield();   // the others wait at the lock now
        count = old + 1;
    }
    int total() const {
        lock_guard<mutex> lock(guard);
        return count;
    }

private:
    mutable mutex guard;   // mutable: total() is const, and has to lock it too
    int count = 0;
};

int main() {
    Counter counter;
    vector<thread> threads;
    for (int i = 0; i < 4; i++) {
        threads.emplace_back([&] { for (int n = 0; n < 10000; n++) counter.add(); });
    }
    for (thread& t : threads) t.join();
    cout << counter.total() << endl;   // should be 40000
    return 0;
}
`,
    checks: [
      { text: 'One thread counts right', hint: 'Keep the reading, adding and writing. Only a lock in front of it is new.', setup: 'Counter c; for (int i = 0; i < 5; i++) c.add();', got: 'c.total()', want: '5' },
      { text: 'Four threads lose nothing', hint: '`lock_guard<mutex> lock(guard);` as the first line of `add`. Give it a name, or it unlocks on the same line.', setup: 'Counter c; std::vector<std::thread> t; for (int i = 0; i < 4; i++) t.emplace_back([&] { for (int n = 0; n < 5000; n++) c.add(); }); for (auto& one : t) one.join();', got: 'c.total()', want: '20000' },
    ],
  },

  atomics: {
    title: 'The highest score so far',
    task: 'Many threads call `record(score)`, and `best` should end up holding the highest. Checking and then storing is two steps: another thread can store a higher score in between, and you would overwrite it. `compare_exchange_weak(seen, score)` stores only if `best` still holds `seen`. If it does not, it puts the new value into `seen`, so you can look again.',
    start: cpp`#include <atomic>
#include <iostream>
using namespace std;

atomic<int> best{0};

// Returns true if this score became the best one
bool record(int score) {
    int seen = best.load();
    best.store(score);
    return true;
}

int main() {
    record(50);
    record(80);
    record(60);
    cout << best << endl;   // 80
    return 0;
}
`,
    solution: cpp`#include <atomic>
#include <iostream>
using namespace std;

atomic<int> best{0};

// Returns true if this score became the best one
bool record(int score) {
    int seen = best.load();
    while (score > seen) {
        if (best.compare_exchange_weak(seen, score)) return true;
        // it failed, and seen now holds what another thread stored: try again
    }
    return false;
}

int main() {
    record(50);
    record(80);
    record(60);
    cout << best << endl;   // 80
    return 0;
}
`,
    checks: [
      { text: 'A lower score does not replace a higher one', hint: 'Only try while `score > seen`.', setup: 'best = 0; record(50); record(80); record(60);', got: 'best.load()', want: '80' },
      { text: 'It says whether the score became the best', hint: 'Return true after a successful exchange, and false after the loop.', setup: 'best = 10; bool up = record(20), down = record(15);', got: 'up && !down', want: 'true' },
      { text: 'An equal score is not a new best', hint: 'Use `>`, not `>=`.', setup: 'best = 30;', got: 'record(30)', want: 'false' },
      { text: 'Eight threads agree on the highest', hint: 'Loop until the exchange works or the score is no longer higher.', setup: 'best = 0; std::vector<std::thread> t; for (int i = 0; i < 8; i++) t.emplace_back([i] { for (int n = 0; n < 5000; n++) record((n * 37 + i * 101) % 9973); }); for (auto& one : t) one.join(); int highest = 0; for (int i = 0; i < 8; i++) for (int n = 0; n < 5000; n++) highest = std::max(highest, (n * 37 + i * 101) % 9973);', got: 'best.load() == highest', want: 'true' },
    ],
  },

  'async-futures': {
    title: 'Two halves at once',
    task: 'Add up a vector with two threads. `async(launch::async, ...)` starts a function in the background and gives you a `future`: a promise of a result. Start it on the first half, add up the second half yourself, and then call `get()`, which waits for the answer if it is not there yet.',
    start: cpp`#include <future>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

long long sumPart(const vector<int>& v, size_t from, size_t to) {
    return accumulate(v.begin() + from, v.begin() + to, 0LL);
}

long long parallelSum(const vector<int>& v) {
    size_t half = v.size() / 2;
    // Start sumPart(v, 0, half) in the background, and do the other half here
    return 0;
}

int main() {
    vector<int> v(1000, 2);
    cout << parallelSum(v) << endl;   // 2000
    return 0;
}
`,
    solution: cpp`#include <future>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

long long sumPart(const vector<int>& v, size_t from, size_t to) {
    return accumulate(v.begin() + from, v.begin() + to, 0LL);
}

long long parallelSum(const vector<int>& v) {
    size_t half = v.size() / 2;
    future<long long> first = async(launch::async, [&] { return sumPart(v, 0, half); });
    long long second = sumPart(v, half, v.size());
    return first.get() + second;
}

int main() {
    vector<int> v(1000, 2);
    cout << parallelSum(v) << endl;   // 2000
    return 0;
}
`,
    checks: [
      { text: 'A thousand twos make 2000', hint: '`future<long long> first = async(launch::async, [&] { return sumPart(v, 0, half); });`', got: 'parallelSum(std::vector<int>(1000, 2))', want: '2000LL' },
      { text: 'An odd number of elements is right too', hint: 'The second part runs from `half` to `v.size()`, so nothing is left out.', got: 'parallelSum({1, 2, 3, 4, 5})', want: '15LL' },
      { text: 'A sum too big for an int is right', hint: 'Keep everything in `long long`.', got: 'parallelSum(std::vector<int>(4, 2000000000))', want: '8000000000LL' },
      { text: 'An empty vector gives 0', hint: 'Both halves are empty, and that needs no special case.', got: 'parallelSum({})', want: '0LL' },
    ],
  },

  coroutines: {
    title: 'A generator of Fibonacci numbers',
    task: '`Gen` is the generator from the lesson, ready to use. Write the coroutine: hand out 0, 1, 1, 2, 3, 5 and so on with `co_yield`, for ever. Each `co_yield` gives one number to the caller and pauses the function there, with its variables intact, until the next one is asked for. So an endless loop is fine.',
    start: cpp`#include <coroutine>
#include <exception>
#include <iostream>
#include <utility>
using namespace std;

struct Gen {
    struct promise_type {
        int value = 0;
        Gen get_return_object() { return Gen{coroutine_handle<promise_type>::from_promise(*this)}; }
        suspend_always initial_suspend() { return {}; }
        suspend_always final_suspend() noexcept { return {}; }
        suspend_always yield_value(int v) { value = v; return {}; }
        void return_void() {}
        void unhandled_exception() { terminate(); }
    };
    coroutine_handle<promise_type> h;
    explicit Gen(coroutine_handle<promise_type> handle) : h(handle) {}
    Gen(Gen&& other) noexcept : h(exchange(other.h, nullptr)) {}
    ~Gen() { if (h) h.destroy(); }
    bool next() { h.resume(); return !h.done(); }
    int value() const { return h.promise().value; }
};

Gen fibonacci() {
    co_yield 0;
}

int main() {
    Gen numbers = fibonacci();
    for (int i = 0; i < 8 && numbers.next(); i++) cout << numbers.value() << " ";
    cout << endl;   // 0 1 1 2 3 5 8 13
    return 0;
}
`,
    solution: cpp`#include <coroutine>
#include <exception>
#include <iostream>
#include <utility>
using namespace std;

struct Gen {
    struct promise_type {
        int value = 0;
        Gen get_return_object() { return Gen{coroutine_handle<promise_type>::from_promise(*this)}; }
        suspend_always initial_suspend() { return {}; }
        suspend_always final_suspend() noexcept { return {}; }
        suspend_always yield_value(int v) { value = v; return {}; }
        void return_void() {}
        void unhandled_exception() { terminate(); }
    };
    coroutine_handle<promise_type> h;
    explicit Gen(coroutine_handle<promise_type> handle) : h(handle) {}
    Gen(Gen&& other) noexcept : h(exchange(other.h, nullptr)) {}
    ~Gen() { if (h) h.destroy(); }
    bool next() { h.resume(); return !h.done(); }
    int value() const { return h.promise().value; }
};

Gen fibonacci() {
    int a = 0, b = 1;
    while (true) {
        co_yield a;
        int sum = a + b;
        a = b;
        b = sum;
    }
}

int main() {
    Gen numbers = fibonacci();
    for (int i = 0; i < 8 && numbers.next(); i++) cout << numbers.value() << " ";
    cout << endl;   // 0 1 1 2 3 5 8 13
    return 0;
}
`,
    checks: [
      { text: 'The first eight are 0 1 1 2 3 5 8 13', hint: 'Keep the next two numbers in `a` and `b`. Yield `a`, then step: the new pair is `b` and `a + b`.', setup: 'std::vector<int> got; Gen g = fibonacci(); for (int i = 0; i < 8 && g.next(); i++) got.push_back(g.value());', got: 'got', want: 'std::vector<int>{0, 1, 1, 2, 3, 5, 8, 13}' },
      { text: 'It goes on for as long as you ask', hint: '`while (true)` around the `co_yield`. The caller decides when to stop.', setup: 'Gen g = fibonacci(); int last = -1, asked = 0; while (asked < 31 && g.next()) { last = g.value(); asked++; }', got: 'last', want: '832040' },
      { text: 'Two generators do not disturb each other', hint: 'Keep `a` and `b` as local variables: each coroutine has its own.', setup: 'Gen x = fibonacci(), y = fibonacci(); for (int i = 0; i < 5 && x.next(); i++) {} y.next(); y.next(); y.next(); y.next();', got: 'x.value() * 10 + y.value()', want: '32' },
    ],
  },

  'memory-model': {
    title: 'First the data, then the flag',
    task: 'One thread writes `message` and then raises the flag `ready`. Another waits for the flag and reads the message. With `memory_order_relaxed` the flag promises nothing about the message: the reader may see the flag first. A `release` store and an `acquire` load make a pair, and everything written before the store can be seen after the load. Write both functions.',
    start: cpp`#include <atomic>
#include <iostream>
#include <string>
#include <thread>
using namespace std;

string message;
atomic<bool> ready{false};

void publish(const string& text) {
    ready.store(true, memory_order_relaxed);
    message = text;
}

string receive() {
    return message;
}

int main() {
    thread writer(publish, "hello");
    cout << receive() << endl;
    writer.join();
    return 0;
}
`,
    solution: cpp`#include <atomic>
#include <iostream>
#include <string>
#include <thread>
using namespace std;

string message;
atomic<bool> ready{false};

void publish(const string& text) {
    message = text;                              // first the data
    ready.store(true, memory_order_release);     // then the flag
}

string receive() {
    while (!ready.load(memory_order_acquire)) {
        this_thread::yield();                    // let the writer get on
    }
    return message;
}

int main() {
    thread writer(publish, "hello");
    cout << receive() << endl;
    writer.join();
    return 0;
}
`,
    checks: [
      { text: 'After `publish`, the message is there and the flag is up', hint: 'Both lines are needed: `message = text;` and then the store.', setup: 'message = ""; ready = false; publish("a");', got: 'ready ? message : "no flag"', want: 'std::string("a")' },
      { text: '`receive` waits for the flag', hint: '`while (!ready.load(memory_order_acquire))` in front of the return.', setup: 'message = "old"; ready = false; std::thread writer([] { std::this_thread::sleep_for(std::chrono::milliseconds(20)); publish("new"); }); std::string got = receive(); writer.join();', got: 'got', want: '"new"' },
      { text: 'A thousand rounds never show an old message', hint: 'Write the message first and raise the flag last. The other way round, the reader can come in between.', setup: 'int wrong = 0; for (int i = 0; i < 1000; i++) { message = "old"; ready = false; std::string text = "message number " + std::to_string(i); std::thread writer([&] { publish(text); }); if (receive() != text) wrong++; writer.join(); }', got: 'wrong', want: '0' },
    ],
  },
}
