const cpp = String.raw

// There is none for cmake: it builds projects of many files, which the online compiler does not take.
export const TOOLING = {
  'unit-testing': {
    title: 'Write the test that finds the bug',
    task: 'This time you write the tests. `isLeapYear` is handed to your function `testLeapYear`, which should return true only if it is right. We run it against one good version and three with a bug in them. A leap year divides by 4, except that a year that divides by 100 is not one, except that a year that divides by 400 is one after all. Test one year for each part of that sentence.',
    start: cpp`#include <functional>
#include <iostream>
using namespace std;

using LeapYear = function<bool(int)>;

bool testLeapYear(const LeapYear& isLeapYear) {
    if (isLeapYear(2024) != true) return false;
    return true;
}

int main() {
    LeapYear good = [](int y) { return (y % 4 == 0 && y % 100 != 0) || y % 400 == 0; };
    cout << boolalpha << "the good one passes: " << testLeapYear(good) << endl;
    return 0;
}
`,
    solution: cpp`#include <functional>
#include <iostream>
using namespace std;

using LeapYear = function<bool(int)>;

bool testLeapYear(const LeapYear& isLeapYear) {
    if (isLeapYear(2024) != true) return false;    // divides by 4
    if (isLeapYear(2023) != false) return false;   // does not
    if (isLeapYear(1900) != false) return false;   // divides by 100
    if (isLeapYear(2000) != true) return false;    // divides by 400
    return true;
}

int main() {
    LeapYear good = [](int y) { return (y % 4 == 0 && y % 100 != 0) || y % 400 == 0; };
    cout << boolalpha << "the good one passes: " << testLeapYear(good) << endl;
    return 0;
}
`,
    checks: [
      { text: 'The right version passes your tests', hint: 'If this fails, one of your expected answers is wrong.', got: 'testLeapYear([](int y) { return (y % 4 == 0 && y % 100 != 0) || y % 400 == 0; })', want: 'true' },
      { text: 'A version that says yes to every year is caught', hint: 'Test a year that is not a leap year, such as 2023.', got: 'testLeapYear([](int) { return true; })', want: 'false' },
      { text: 'A version that forgets the 100 is caught', hint: 'What should 1900 give?', got: 'testLeapYear([](int y) { return y % 4 == 0; })', want: 'false' },
      { text: 'A version that forgets the 400 is caught', hint: 'What should 2000 give?', got: 'testLeapYear([](int y) { return y % 4 == 0 && y % 100 != 0; })', want: 'false' },
    ],
  },

  sanitizers: {
    title: 'Read the report, fix the line',
    task: 'AddressSanitizer stopped this program with:\n`heap-buffer-overflow: READ of size 4 ... 0 bytes after 12-byte region`\nAn `int` is 4 bytes, so the region of 12 bytes holds three of them, and the program read a fourth, right behind it. Without the sanitizer it may print a wrong number, or seem to work. Find the line and fix it, and make the function safe for an empty vector too, where the answer is 0.',
    start: cpp`#include <iostream>
#include <vector>
using namespace std;

// The largest difference between two neighbours
int largestStep(const vector<int>& v) {
    int largest = 0;
    for (size_t i = 0; i <= v.size() - 1; i++) {
        int step = v.at(i + 1) - v.at(i);   // at() checks the index, as the sanitizer does
        if (step < 0) step = -step;
        if (step > largest) largest = step;
    }
    return largest;
}

int main() {
    cout << largestStep({3, 10, 8}) << endl;   // 7
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <vector>
using namespace std;

// The largest difference between two neighbours
int largestStep(const vector<int>& v) {
    int largest = 0;
    for (size_t i = 0; i + 1 < v.size(); i++) {   // the last one has no right-hand neighbour
        int step = v.at(i + 1) - v.at(i);
        if (step < 0) step = -step;
        if (step > largest) largest = step;
    }
    return largest;
}

int main() {
    cout << largestStep({3, 10, 8}) << endl;   // 7
    return 0;
}
`,
    checks: [
      { text: '{3, 10, 8} gives 7', hint: 'Three numbers have two steps between them. When i is the last index, `i + 1` is past the end.', got: 'largestStep({3, 10, 8})', want: '7' },
      { text: 'One number gives 0', hint: 'There is no neighbour, so the loop should not run.', got: 'largestStep({5})', want: '0' },
      { text: 'An empty vector gives 0', hint: '`v.size() - 1` is not -1 but a huge number, because a size has no minus sign. Write `i + 1 < v.size()` instead.', got: 'largestStep({})', want: '0' },
    ],
  },

  'error-handling': {
    title: 'A result or a reason',
    task: 'Turn text into an age. Return the number, or the reason why not: `"not a number"` when there is anything but digits in it, or nothing at all, and `"too old"` above 150. `expected<int, string>` holds one or the other, and the caller can see from the type that it may fail. You give a reason with `return unexpected("...")`.',
    start: cpp`#include <cctype>
#include <expected>
#include <iostream>
#include <string>
using namespace std;

expected<int, string> parseAge(const string& text) {
    return 0;
}

int main() {
    for (const string text : {"42", "old", "900"}) {
        auto age = parseAge(text);
        if (age) cout << *age << endl;
        else cout << text << ": " << age.error() << endl;
    }
    return 0;
}
`,
    solution: cpp`#include <cctype>
#include <expected>
#include <iostream>
#include <string>
using namespace std;

expected<int, string> parseAge(const string& text) {
    if (text.empty()) return unexpected("not a number");
    int age = 0;
    for (char c : text) {
        if (!isdigit(static_cast<unsigned char>(c))) return unexpected("not a number");
        age = age * 10 + (c - '0');
        if (age > 150) return unexpected("too old");   // stop before it grows too big for an int
    }
    return age;
}

int main() {
    for (const string text : {"42", "old", "900"}) {
        auto age = parseAge(text);
        if (age) cout << *age << endl;
        else cout << text << ": " << age.error() << endl;
    }
    return 0;
}
`,
    checks: [
      { text: '`42` gives 42, and `150` gives 150', hint: 'Return the number itself. `stoi` can make it, once you know there are only digits.', got: 'parseAge("42").value_or(-1) + parseAge("150").value_or(-1)', want: '192' },
      { text: '`old`, `4x` and empty text are not numbers', hint: 'Look at every character with `isdigit`. `stoi("4x")` would happily give 4.', setup: 'std::string all; for (const char* text : {"old", "4x", ""}) { auto r = parseAge(text); all += r ? "accepted;" : r.error() + ";"; }', got: 'all', want: '"not a number;not a number;not a number;"' },
      { text: '`151` is too old', hint: '`return unexpected("too old");`', setup: 'auto r = parseAge("151");', got: 'r ? "accepted" : r.error()', want: 'std::string("too old")' },
      { text: 'A number too long for an int is too old as well', hint: '`stoi` throws `out_of_range` for it. Check the length first, or stop as soon as the number passes 150.', setup: 'auto r = parseAge("99999999999999");', got: 'r ? "accepted" : r.error()', want: 'std::string("too old")' },
    ],
  },

  'design-patterns': {
    title: 'Tell everyone who asked',
    task: 'Write the two functions of an observer. `subscribe` remembers a function to call, and `notify` calls every one of them with the new temperature, in the order they came. The sensor knows nothing about displays or alarms: it only keeps a list of functions. That is why you can add a new listener without touching it.',
    start: cpp`#include <functional>
#include <iostream>
#include <vector>
using namespace std;

class Sensor {
public:
    void subscribe(function<void(double)> listener) {
    }
    void notify(double temperature) {
    }

private:
    vector<function<void(double)>> listeners;
};

int main() {
    Sensor sensor;
    sensor.subscribe([](double t) { cout << "display: " << t << endl; });
    sensor.subscribe([](double t) { if (t > 30) cout << "alarm!" << endl; });
    sensor.notify(31.5);
    return 0;
}
`,
    solution: cpp`#include <functional>
#include <iostream>
#include <vector>
using namespace std;

class Sensor {
public:
    void subscribe(function<void(double)> listener) {
        listeners.push_back(move(listener));
    }
    void notify(double temperature) {
        for (const auto& listener : listeners) listener(temperature);
    }

private:
    vector<function<void(double)>> listeners;
};

int main() {
    Sensor sensor;
    sensor.subscribe([](double t) { cout << "display: " << t << endl; });
    sensor.subscribe([](double t) { if (t > 30) cout << "alarm!" << endl; });
    sensor.notify(31.5);
    return 0;
}
`,
    checks: [
      { text: 'A listener gets the temperature', hint: '`listeners.push_back(listener);` and, in notify, call each one.', setup: 'Sensor s; double got = 0; s.subscribe([&](double t) { got = t; }); s.notify(21.5);', got: 'got', want: '21.5' },
      { text: 'All listeners are called, in order', hint: 'Walk through the whole vector, from the front.', setup: 'Sensor s; std::string order; s.subscribe([&](double) { order += "a"; }); s.subscribe([&](double) { order += "b"; }); s.notify(1); s.notify(2);', got: 'order', want: '"abab"' },
      { text: 'Without listeners, notify does nothing', hint: 'The loop has nothing to walk through.', setup: 'Sensor s; s.notify(5); int calls = 0; s.subscribe([&](double) { calls++; });', got: 'calls', want: '0' },
    ],
  },

  allocators: {
    title: 'Memory by moving a pointer',
    task: 'An arena hands out pieces of one block by moving a position forward, so nothing is cheaper. Write `allocate(bytes)`: return the address of the piece and move `used` past it, or return `nullptr` when it does not fit. `alignUp` rounds `used` up to a multiple of 8 first, because a processor wants an 8-byte number to start at such an address.',
    start: cpp`#include <cstddef>
#include <iostream>
using namespace std;

class Arena {
public:
    void* allocate(size_t bytes) {
        return nullptr;
    }
    void reset() { used = 0; }   // gives everything back at once
    size_t bytesUsed() const { return used; }

private:
    static size_t alignUp(size_t n) { return (n + 7) / 8 * 8; }

    static constexpr size_t SIZE = 64;
    alignas(8) byte memory[SIZE];
    size_t used = 0;
};

int main() {
    Arena arena;
    arena.allocate(3);
    arena.allocate(8);
    cout << arena.bytesUsed() << endl;   // 16: 3, then 5 skipped, then 8
    return 0;
}
`,
    solution: cpp`#include <cstddef>
#include <iostream>
using namespace std;

class Arena {
public:
    void* allocate(size_t bytes) {
        size_t start = alignUp(used);
        if (start + bytes > SIZE) return nullptr;
        used = start + bytes;
        return memory + start;
    }
    void reset() { used = 0; }   // gives everything back at once
    size_t bytesUsed() const { return used; }

private:
    static size_t alignUp(size_t n) { return (n + 7) / 8 * 8; }

    static constexpr size_t SIZE = 64;
    alignas(8) byte memory[SIZE];
    size_t used = 0;
};

int main() {
    Arena arena;
    arena.allocate(3);
    arena.allocate(8);
    cout << arena.bytesUsed() << endl;   // 16: 3, then 5 skipped, then 8
    return 0;
}
`,
    checks: [
      { text: 'Two pieces of 8 bytes lie side by side', hint: 'Return `memory + start`, and set `used` to `start + bytes`.', setup: 'Arena a; char* p = (char*)a.allocate(8); char* q = (char*)a.allocate(8);', got: 'p && q ? int(q - p) : -1', want: '8' },
      { text: 'After a piece of 3 bytes, the next starts at 8', hint: 'Begin with `size_t start = alignUp(used);`.', setup: 'Arena a; char* p = (char*)a.allocate(3); char* q = (char*)a.allocate(8);', got: 'p && q ? int(q - p) : -1', want: '8' },
      { text: 'What does not fit gives nullptr, and takes nothing', hint: 'Compare `start + bytes` with SIZE before you change `used`.', setup: 'Arena a; void* first = a.allocate(60); void* second = a.allocate(8);', got: 'first && !second ? int(a.bytesUsed()) : -1', want: '60' },
      { text: 'The arena can be filled to the last byte', hint: 'Use `>`, not `>=`: 64 bytes do fit in 64.', setup: 'Arena a;', got: 'a.allocate(64) != nullptr', want: 'true' },
    ],
  },

  profiling: {
    title: 'From a hundred million steps to a hundred thousand',
    task: 'A profile shows that nearly all the time goes to `countPairs`: how many pairs of numbers add up to `target`. It compares every pair, so twice as many numbers take four times as long. Walk through them once instead. For each number `n`, the partner is `target - n`: count how often you have already seen it, then remember `n`. An `unordered_map` does both in one step.',
    start: cpp`#include <iostream>
#include <unordered_map>
#include <vector>
using namespace std;

long long steps = 0;   // how often the inner work is done: our measuring tool

long long countPairs(const vector<int>& numbers, int target) {
    long long pairs = 0;
    for (size_t i = 0; i < numbers.size(); i++) {
        for (size_t j = i + 1; j < numbers.size(); j++) {
            steps++;
            if (numbers[i] + numbers[j] == target) pairs++;
        }
    }
    return pairs;
}

int main() {
    cout << countPairs({1, 5, 3, 3, 1}, 6) << " pairs in " << steps << " steps" << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <unordered_map>
#include <vector>
using namespace std;

long long steps = 0;   // how often the inner work is done: our measuring tool

long long countPairs(const vector<int>& numbers, int target) {
    long long pairs = 0;
    unordered_map<int, int> seen;   // number -> how often we met it
    for (int n : numbers) {
        steps++;
        auto partner = seen.find(target - n);
        if (partner != seen.end()) pairs += partner->second;
        seen[n]++;
    }
    return pairs;
}

int main() {
    cout << countPairs({1, 5, 3, 3, 1}, 6) << " pairs in " << steps << " steps" << endl;
    return 0;
}
`,
    checks: [
      { text: '{1, 5, 3, 3, 1} has 3 pairs that make 6', hint: 'The 5 pairs with both ones, and the two threes with each other. Add the number of times you have seen the partner.', got: 'countPairs({1, 5, 3, 3, 1}, 6)', want: '3LL' },
      { text: 'A number is not its own partner', hint: 'Look for the partner first, and remember `n` after that.', got: 'countPairs({3}, 6)', want: '0LL' },
      { text: '100,000 numbers take 100,000 steps', hint: 'One loop. Keep `steps++` in it, once for each number.', setup: 'std::vector<int> v(2000); for (int i = 0; i < 2000; i++) v[i] = i; steps = 0; countPairs(v, 10); bool isOneLoop = steps <= 2000; if (isOneLoop) { v.assign(100000, 1); steps = 0; countPairs(v, 5); }', got: 'isOneLoop ? steps : -1', want: '100000LL' },
    ],
  },

  interop: {
    title: 'A door for other languages',
    task: 'Python, Rust and C can call a C++ function if it has a plain name and takes plain values. C++ adds the parameter types to the name of a function, so `average` becomes something like `_Z7averagePKdi`; `extern "C"` switches that off. Write `average`: the mean of `n` doubles at `values`. An exception must not leave it, and an empty list gives 0.',
    start: cpp`#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

double average(const double* values, int n) {
    return 0;
}

int main() {
    vector<double> v = {1, 2, 6};
    cout << average(v.data(), (int)v.size()) << endl;   // 3
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

extern "C" double average(const double* values, int n) noexcept {
    if (values == nullptr || n <= 0) return 0;
    return accumulate(values, values + n, 0.0) / n;
}

int main() {
    vector<double> v = {1, 2, 6};
    cout << average(v.data(), (int)v.size()) << endl;   // 3
    return 0;
}
`,
    checks: [
      { text: 'The mean of 1, 2 and 6 is 3', hint: 'A pointer and a length are a range too: `accumulate(values, values + n, 0.0)`.', setup: 'double v[] = {1, 2, 6};', got: 'average(v, 3)', want: '3.0' },
      { text: 'No values, or a null pointer, gives 0', hint: 'Python may well pass nothing. Check both before you divide.', setup: 'double v[] = {1};', got: 'average(v, 0) + average(nullptr, 3)', want: '0.0' },
      { text: 'It promises not to throw', hint: 'Write `noexcept` after the parameter list. Other languages cannot catch a C++ exception.', got: 'noexcept(average(nullptr, 0))', want: 'true' },
      { text: 'Its name is plain, so C can find it', hint: '`extern "C"` in front of the function.', setup: 'extern double plainAverage(const double*, int) __asm__("average"); double v[] = {4, 6};', got: 'plainAverage(v, 2)', want: '5.0' },
    ],
  },

  'concurrency-patterns': {
    title: 'Closing time',
    task: 'Consumers take work out of this queue and sleep when there is none. When the producer is done it calls `close()`, and every consumer should then finish what is left and get `nullopt`. As it stands they sleep for ever. `close` has to set the flag and wake everybody, and `pop` has to stop waiting when the queue is closed.',
    start: cpp`#include <condition_variable>
#include <iostream>
#include <mutex>
#include <optional>
#include <queue>
#include <thread>
using namespace std;

class WorkQueue {
public:
    void push(int work) {
        { lock_guard lock(guard); items.push(work); }
        changed.notify_one();
    }
    void close() {
    }
    optional<int> pop() {
        unique_lock lock(guard);
        // Waits for work, but gives up after a while so that this program can end
        changed.wait_for(lock, 300ms, [&] { return !items.empty(); });
        if (items.empty()) return -1;
        int work = items.front();
        items.pop();
        return work;
    }

private:
    mutex guard;
    condition_variable changed;
    queue<int> items;
    bool isClosed = false;
};

int main() {
    WorkQueue work;
    thread consumer([&] {
        while (auto item = work.pop()) {
            cout << "got " << *item << endl;
            if (*item == -1) break;
        }
        cout << "consumer is done" << endl;
    });
    work.push(1);
    work.push(2);
    work.close();
    consumer.join();
    return 0;
}
`,
    solution: cpp`#include <condition_variable>
#include <iostream>
#include <mutex>
#include <optional>
#include <queue>
#include <thread>
using namespace std;

class WorkQueue {
public:
    void push(int work) {
        { lock_guard lock(guard); items.push(work); }
        changed.notify_one();
    }
    void close() {
        { lock_guard lock(guard); isClosed = true; }
        changed.notify_all();   // all of them: each has to see that it is over
    }
    optional<int> pop() {
        unique_lock lock(guard);
        changed.wait(lock, [&] { return !items.empty() || isClosed; });
        if (items.empty()) return nullopt;   // closed, and nothing left
        int work = items.front();
        items.pop();
        return work;
    }

private:
    mutex guard;
    condition_variable changed;
    queue<int> items;
    bool isClosed = false;
};

int main() {
    WorkQueue work;
    thread consumer([&] {
        while (auto item = work.pop()) {
            cout << "got " << *item << endl;
            if (*item == -1) break;
        }
        cout << "consumer is done" << endl;
    });
    work.push(1);
    work.push(2);
    work.close();
    consumer.join();
    return 0;
}
`,
    checks: [
      { text: 'Work comes out in the order it went in', hint: 'Take from the front of the queue, as it already does.', setup: 'WorkQueue q; q.push(7); q.push(8); int first = q.pop().value_or(0), second = q.pop().value_or(0);', got: 'first * 10 + second', want: '78' },
      { text: 'A closed, empty queue gives nullopt', hint: '`return nullopt;` when the queue is empty after the wait.', setup: 'WorkQueue q; q.close();', got: 'q.pop().has_value()', want: 'false' },
      { text: 'What was left when it closed is still handed out', hint: 'Look at `items.empty()`, not at `isClosed`, to decide whether there is work.', setup: 'WorkQueue q; q.push(5); q.close(); int left = q.pop().value_or(0); bool more = q.pop().has_value();', got: 'more ? -1 : left', want: '5' },
      { text: 'Three sleeping consumers all wake up', hint: '`changed.notify_all();` in close, and `|| isClosed` in the condition.', setup: 'WorkQueue q; std::atomic<int> finished{0}; std::vector<std::thread> t; for (int i = 0; i < 3; i++) t.emplace_back([&] { if (!q.pop()) finished++; }); std::this_thread::sleep_for(std::chrono::milliseconds(30)); q.close(); for (auto& one : t) one.join();', got: 'finished.load()', want: '3' },
    ],
  },

  capstone: {
    title: 'A cache that forgets the oldest',
    task: 'Finish the LRU cache. The list holds the entries with the most recently used in front, and the map says where in the list each key is. `get` moves the entry to the front with `splice`, which only relinks it, so its iterator stays good. `put` on a full cache first throws out the entry at the back, from the list and from the map.',
    start: cpp`#include <iostream>
#include <list>
#include <optional>
#include <string>
#include <unordered_map>
#include <utility>
using namespace std;

class LruCache {
public:
    explicit LruCache(size_t size) : capacity(size) {}

    optional<int> get(const string& key) {
        auto found = places.find(key);
        if (found == places.end()) return nullopt;
        // This entry was just used: move it to the front
        return found->second->second;
    }

    void put(const string& key, int value) {
        if (auto found = places.find(key); found != places.end()) {
            found->second->second = value;
            entries.splice(entries.begin(), entries, found->second);
            return;
        }
        // Full? Then make room first
        entries.emplace_front(key, value);
        places[key] = entries.begin();
    }

    size_t size() const { return entries.size(); }

private:
    size_t capacity;
    list<pair<string, int>> entries;
    unordered_map<string, list<pair<string, int>>::iterator> places;
};

int main() {
    LruCache cache(2);
    cache.put("a", 1);
    cache.put("b", 2);
    cache.get("a");        // now b is the oldest
    cache.put("c", 3);     // so b goes
    cout << boolalpha << cache.get("a").has_value() << " " << cache.get("b").has_value() << endl;   // true false
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <list>
#include <optional>
#include <string>
#include <unordered_map>
#include <utility>
using namespace std;

class LruCache {
public:
    explicit LruCache(size_t size) : capacity(size) {}

    optional<int> get(const string& key) {
        auto found = places.find(key);
        if (found == places.end()) return nullopt;
        entries.splice(entries.begin(), entries, found->second);
        return found->second->second;
    }

    void put(const string& key, int value) {
        if (auto found = places.find(key); found != places.end()) {
            found->second->second = value;
            entries.splice(entries.begin(), entries, found->second);
            return;
        }
        if (entries.size() == capacity) {
            places.erase(entries.back().first);   // the map first: it needs the key
            entries.pop_back();
        }
        entries.emplace_front(key, value);
        places[key] = entries.begin();
    }

    size_t size() const { return entries.size(); }

private:
    size_t capacity;
    list<pair<string, int>> entries;
    unordered_map<string, list<pair<string, int>>::iterator> places;
};

int main() {
    LruCache cache(2);
    cache.put("a", 1);
    cache.put("b", 2);
    cache.get("a");        // now b is the oldest
    cache.put("c", 3);     // so b goes
    cout << boolalpha << cache.get("a").has_value() << " " << cache.get("b").has_value() << endl;   // true false
    return 0;
}
`,
    checks: [
      { text: 'It never holds more than its capacity', hint: 'In `put`, when `entries.size() == capacity`, call `entries.pop_back()`.', setup: 'LruCache c(2); c.put("a", 1); c.put("b", 2); c.put("c", 3);', got: 'int(c.size())', want: '2' },
      { text: 'The oldest is gone, and the newer ones are there', hint: 'Erase its key from `places` too, or `get` follows an iterator to nothing.', setup: 'LruCache c(2); c.put("a", 1); c.put("b", 2); c.put("c", 3); int size = int(c.size());', got: 'size == 2 && !c.get("a") && c.get("b") == 2 && c.get("c") == 3', want: 'true' },
      { text: 'Reading an entry makes it recent', hint: '`entries.splice(entries.begin(), entries, found->second);` in `get`.', setup: 'LruCache c(2); c.put("a", 1); c.put("b", 2); c.get("a"); c.put("c", 3);', got: 'int(c.size()) * 100 + c.get("a").value_or(0) * 10 + (c.get("b") ? 1 : 0)', want: '210' },
      { text: 'Writing an existing key only changes its value', hint: 'This part is already done: it must come before the check for room.', setup: 'LruCache c(2); c.put("a", 1); c.put("b", 2); c.put("a", 9);', got: 'int(c.size()) * 100 + c.get("a").value_or(0) * 10 + c.get("b").value_or(0)', want: '292' },
    ],
  },
}
