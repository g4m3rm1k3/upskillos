const cpp = String.raw

export const STANDARD_LIBRARY = {
  iterators: {
    title: 'A search for any container',
    task: 'Write what `std::find` does. Walk from `first` to `last` and return the iterator at the first element equal to `value`. If there is none, return `last`, which is one past the end. You only use `!=`, `++` and `*`, so it works for a vector and for a list alike.',
    start: cpp`#include <iostream>
#include <list>
#include <vector>
using namespace std;

template <typename Iterator, typename T>
Iterator findValue(Iterator first, Iterator last, const T& value) {
    return last;
}

int main() {
    vector<int> v = {4, 8, 15};
    auto it = findValue(v.begin(), v.end(), 8);
    if (it != v.end()) cout << "found at index " << it - v.begin() << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <list>
#include <vector>
using namespace std;

template <typename Iterator, typename T>
Iterator findValue(Iterator first, Iterator last, const T& value) {
    for (; first != last; ++first) {
        if (*first == value) return first;
    }
    return last;
}

int main() {
    vector<int> v = {4, 8, 15};
    auto it = findValue(v.begin(), v.end(), 8);
    if (it != v.end()) cout << "found at index " << it - v.begin() << endl;
    return 0;
}
`,
    checks: [
      { text: 'It finds 8 at index 1 of {4, 8, 15}', hint: '`for (; first != last; ++first)`, and compare `*first` with value.', setup: 'std::vector<int> v{4, 8, 15};', got: 'int(findValue(v.begin(), v.end(), 8) - v.begin())', want: '1' },
      { text: 'It returns the end when the value is not there', hint: 'After the loop: `return last;`', setup: 'std::vector<int> v{4, 8, 15};', got: 'findValue(v.begin(), v.end(), 99) == v.end()', want: 'true' },
      { text: 'It works on a list', hint: 'A list iterator has no `<` and no `+ 1`. Stay with `!=` and `++`.', setup: 'std::list<int> l{4, 8, 15}; auto it = findValue(l.begin(), l.end(), 15);', got: 'it == l.end() ? -1 : *it', want: '15' },
      { text: 'Of two equal values it finds the first', hint: 'Return as soon as you have a match.', setup: 'std::vector<int> v{1, 7, 7};', got: 'int(findValue(v.begin(), v.end(), 7) - v.begin())', want: '1' },
    ],
  },

  'sequence-containers': {
    title: 'The last three',
    task: 'Keep only the most recent measurements. `add` puts a value at the back, and when there are more than three it drops the oldest from the front. A `deque` is made for this: it can grow and shrink at both ends without moving the other elements.',
    start: cpp`#include <deque>
#include <iostream>
using namespace std;

class Recent {
public:
    void add(int value) {
        values.push_back(value);
    }
    const deque<int>& all() const { return values; }

private:
    deque<int> values;
};

int main() {
    Recent recent;
    for (int v : {10, 20, 30, 40}) recent.add(v);
    for (int v : recent.all()) cout << v << " ";   // 20 30 40
    cout << endl;
    return 0;
}
`,
    solution: cpp`#include <deque>
#include <iostream>
using namespace std;

class Recent {
public:
    void add(int value) {
        values.push_back(value);
        if (values.size() > 3) values.pop_front();
    }
    const deque<int>& all() const { return values; }

private:
    deque<int> values;
};

int main() {
    Recent recent;
    for (int v : {10, 20, 30, 40}) recent.add(v);
    for (int v : recent.all()) cout << v << " ";   // 20 30 40
    cout << endl;
    return 0;
}
`,
    checks: [
      { text: 'After 10, 20, 30, 40 it holds 20, 30, 40', hint: 'After adding, look at `values.size()`.', setup: 'Recent r; for (int v : {10, 20, 30, 40}) r.add(v);', got: 'r.all()', want: 'std::deque<int>{20, 30, 40}' },
      { text: 'Two values are both kept', hint: 'Only drop one when there are more than three.', setup: 'Recent r; r.add(1); r.add(2);', got: 'r.all()', want: 'std::deque<int>{1, 2}' },
      { text: 'After a thousand it still holds three', hint: 'Check every time a value is added.', setup: 'Recent r; for (int i = 0; i < 1000; i++) r.add(i);', got: 'r.all().size()', want: 'std::size_t(3)' },
    ],
  },

  'string-manipulation': {
    title: 'Split a line',
    task: 'Cut `text` into parts at each `separator`: "a,b,c" gives {"a", "b", "c"}. `find(separator, start)` gives the next place it occurs from `start` on, or `string::npos` when there is none left. Two separators next to each other have an empty part between them, and that counts.',
    start: cpp`#include <iostream>
#include <string>
#include <vector>
using namespace std;

vector<string> split(const string& text, char separator) {
    vector<string> parts;
    size_t start = 0;
    // Find the next separator from start on, keep what is before it, and move start past it
    return parts;
}

int main() {
    for (const string& part : split("red,green,blue", ',')) cout << part << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <string>
#include <vector>
using namespace std;

vector<string> split(const string& text, char separator) {
    vector<string> parts;
    size_t start = 0;
    while (true) {
        size_t end = text.find(separator, start);
        if (end == string::npos) {
            parts.push_back(text.substr(start));   // what is left
            return parts;
        }
        parts.push_back(text.substr(start, end - start));
        start = end + 1;
    }
}

int main() {
    for (const string& part : split("red,green,blue", ',')) cout << part << endl;
    return 0;
}
`,
    checks: [
      { text: '`a,b,c` gives three parts', hint: 'The part is `text.substr(start, end - start)`. The second number is a length, not a position.', got: `split("a,b,c", ',')`, want: 'std::vector<std::string>{"a", "b", "c"}' },
      { text: 'Without a separator there is one part', hint: 'When `find` returns npos, keep the rest of the text.', got: `split("alone", ',')`, want: 'std::vector<std::string>{"alone"}' },
      { text: '`a,,b` has an empty part in the middle', hint: 'Do not skip a part because its length is 0.', got: `split("a,,b", ',')`, want: 'std::vector<std::string>{"a", "", "b"}' },
    ],
  },

  'numeric-algorithms': {
    title: 'Sums in one step',
    task: 'The sum of elements `from` up to, but not including, `to` is the running total before `to`, minus the running total before `from`. `totals` should hold those running totals, starting with 0: {3, 1, 4} gives {0, 3, 4, 8}. Then every `rangeSum` is a single subtraction, however long the range is.',
    start: cpp`#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

vector<int> runningTotals(const vector<int>& numbers) {
    vector<int> totals(numbers.size() + 1, 0);
    return totals;
}

int rangeSum(const vector<int>& totals, int from, int to) {
    return 0;
}

int main() {
    vector<int> totals = runningTotals({3, 1, 4, 1, 5});
    cout << rangeSum(totals, 1, 4) << endl;   // 1 + 4 + 1 = 6
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

vector<int> runningTotals(const vector<int>& numbers) {
    vector<int> totals(numbers.size() + 1, 0);
    partial_sum(numbers.begin(), numbers.end(), totals.begin() + 1);
    return totals;
}

int rangeSum(const vector<int>& totals, int from, int to) {
    return totals[to] - totals[from];
}

int main() {
    vector<int> totals = runningTotals({3, 1, 4, 1, 5});
    cout << rangeSum(totals, 1, 4) << endl;   // 1 + 4 + 1 = 6
    return 0;
}
`,
    checks: [
      { text: 'The totals of {3, 1, 4} are {0, 3, 4, 8}', hint: '`partial_sum` writes the running totals. Let it write from `totals.begin() + 1`, so the 0 stays in front.', got: 'runningTotals({3, 1, 4})', want: 'std::vector<int>{0, 3, 4, 8}' },
      { text: 'The sum from 1 up to 4 of {3, 1, 4, 1, 5} is 6', hint: '`totals[to] - totals[from]`', got: 'rangeSum(runningTotals({3, 1, 4, 1, 5}), 1, 4)', want: '6' },
      { text: 'The whole range gives the whole sum', hint: 'The leading 0 is what makes `from = 0` work without a special case.', got: 'rangeSum(runningTotals({3, 1, 4, 1, 5}), 0, 5)', want: '14' },
      { text: 'An empty range gives 0', hint: 'The same total minus itself.', got: 'rangeSum(runningTotals({3, 1, 4}), 2, 2)', want: '0' },
    ],
  },

  filesystem: {
    title: 'Another extension',
    task: "Return the path with `_small` added to the file's name, and the extension `.webp`: `photos/cat.png` becomes `photos/cat_small.webp`. A path knows its own parts: `parent_path()` is the folder, `stem()` the name without its extension. `/` joins a folder and a name. Cutting the text at the last dot yourself goes wrong as soon as a folder has a dot in it.",
    start: cpp`#include <filesystem>
#include <iostream>
using namespace std;
namespace fs = std::filesystem;

fs::path smallVersion(const fs::path& picture) {
    return picture;
}

int main() {
    cout << smallVersion("photos/cat.png").generic_string() << endl;
    return 0;
}
`,
    solution: cpp`#include <filesystem>
#include <iostream>
using namespace std;
namespace fs = std::filesystem;

fs::path smallVersion(const fs::path& picture) {
    return picture.parent_path() / (picture.stem().string() + "_small.webp");
}

int main() {
    cout << smallVersion("photos/cat.png").generic_string() << endl;
    return 0;
}
`,
    checks: [
      { text: '`photos/cat.png` becomes `photos/cat_small.webp`', hint: 'Build the new name from `picture.stem().string()` and join it to `picture.parent_path()`.', got: 'smallVersion("photos/cat.png").generic_string()', want: '"photos/cat_small.webp"' },
      { text: 'A folder with a dot in it is left alone', hint: 'Use `stem()` and `parent_path()`, not `find` on the text.', got: 'smallVersion("trip.2024/sea").generic_string()', want: '"trip.2024/sea_small.webp"' },
      { text: 'A file without a folder works', hint: 'An empty `parent_path()` joined to a name gives just the name.', got: 'smallVersion("cat.png").generic_string()', want: '"cat_small.webp"' },
    ],
  },

  'chrono-random': {
    title: 'A fair die, twice the same',
    task: 'Return `count` throws of a die. Take them from an engine started with `seed`, and let a `uniform_int_distribution` turn its numbers into 1 to 6. The same seed has to give the same throws, which is how you can test a game of chance. `engine() % 6` would favour some numbers a little; the distribution does not.',
    start: cpp`#include <iostream>
#include <random>
#include <vector>
using namespace std;

vector<int> rollDice(int count, unsigned seed) {
    vector<int> throws;
    return throws;
}

int main() {
    for (int n : rollDice(5, 42)) cout << n << " ";
    cout << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <random>
#include <vector>
using namespace std;

vector<int> rollDice(int count, unsigned seed) {
    mt19937 engine(seed);
    uniform_int_distribution<int> die(1, 6);   // both ends included
    vector<int> throws;
    for (int i = 0; i < count; i++) throws.push_back(die(engine));
    return throws;
}

int main() {
    for (int n : rollDice(5, 42)) cout << n << " ";
    cout << endl;
    return 0;
}
`,
    checks: [
      { text: 'Five throws are five numbers', hint: 'A loop that calls `die(engine)` and stores the result.', got: 'int(rollDice(5, 42).size())', want: '5' },
      { text: 'In 6000 throws, 1 to 6 all occur about equally often, and nothing else does', hint: '`uniform_int_distribution<int> die(1, 6);` includes both ends.', setup: 'std::vector<int> times(8, 0); for (int n : rollDice(6000, 1)) times[n >= 1 && n <= 6 ? n : 7]++; bool isFair = times[7] == 0; for (int i = 1; i <= 6; i++) isFair = isFair && times[i] > 800 && times[i] < 1200;', got: 'isFair', want: 'true' },
      { text: 'The same seed gives the same throws', hint: 'Create the engine from `seed` inside the function. `random_device` or the time would differ each run.', setup: 'auto first = rollDice(20, 7), second = rollDice(20, 7);', got: 'first.size() == 20 && first == second', want: 'true' },
      { text: 'Another seed gives other throws', hint: 'Pass `seed` to the engine: `mt19937 engine(seed);`', got: 'rollDice(20, 7) != rollDice(20, 8)', want: 'true' },
    ],
  },

  'optional-variant-any': {
    title: 'Maybe there is an answer',
    task: 'Return the position of the first negative number, or `nullopt` if there is none. Returning -1 for "not found" works only until somebody forgets to check it. An `optional` makes the missing answer part of the type, so the caller has to deal with it.',
    start: cpp`#include <iostream>
#include <optional>
#include <vector>
using namespace std;

optional<int> firstNegative(const vector<int>& numbers) {
    return 0;
}

int main() {
    if (auto at = firstNegative({4, 2, -7})) cout << "at index " << *at << endl;
    else cout << "none" << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <optional>
#include <vector>
using namespace std;

optional<int> firstNegative(const vector<int>& numbers) {
    for (int i = 0; i < (int)numbers.size(); i++) {
        if (numbers[i] < 0) return i;
    }
    return nullopt;
}

int main() {
    if (auto at = firstNegative({4, 2, -7})) cout << "at index " << *at << endl;
    else cout << "none" << endl;
    return 0;
}
`,
    checks: [
      { text: 'In {4, 2, -7} it is at index 2', hint: 'Loop with an index and return it. The `int` is wrapped in the optional for you.', got: 'firstNegative({4, 2, -7}).value_or(-1)', want: '2' },
      { text: 'In {1, 2} there is none', hint: 'After the loop, `return nullopt;`.', got: 'firstNegative({1, 2}).has_value()', want: 'false' },
      { text: 'Index 0 is an answer, and different from no answer', hint: 'An optional that holds 0 is not empty.', setup: 'auto at = firstNegative({-1}); auto none = firstNegative(std::vector<int>{});', got: 'at.has_value() && *at == 0 && !none.has_value()', want: 'true' },
    ],
  },

  'span-string-view': {
    title: 'A function for every kind of array',
    task: '`scale` multiplies every number by a factor, in place. It takes a `vector<int>&`, so it cannot be used on a plain array, or on part of a vector. Let it take a `span<int>` instead: a pointer and a length, which any row of ints in memory turns into. The elements are not copied, so writing to them changes the original.',
    start: cpp`#include <iostream>
#include <span>
#include <vector>
using namespace std;

void scale(vector<int>& numbers, int factor) {
    for (int& n : numbers) n *= factor;
}

int main() {
    vector<int> v = {1, 2, 3};
    scale(v, 10);
    for (int n : v) cout << n << " ";
    cout << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <span>
#include <vector>
using namespace std;

void scale(span<int> numbers, int factor) {
    for (int& n : numbers) n *= factor;
}

int main() {
    vector<int> v = {1, 2, 3};
    scale(v, 10);
    for (int n : v) cout << n << " ";
    cout << endl;

    int plain[] = {4, 5};
    scale(plain, 2);
    cout << plain[0] << " " << plain[1] << endl;
    return 0;
}
`,
    checks: [
      { text: 'It scales a vector', hint: 'Only the type of the first parameter changes.', setup: 'std::vector<int> v{1, 2, 3}; scale(v, 10);', got: 'v', want: 'std::vector<int>{10, 20, 30}' },
      { text: 'It scales a plain array', hint: 'A span is passed by value, without `&`: `span<int> numbers`.', setup: 'int a[] = {4, 5}; scale(a, 2);', got: 'a[0] + a[1]', want: '18' },
      { text: 'It scales only the middle of a vector', hint: '`span(v).subspan(1, 2)` is a view of two elements. Your function needs nothing extra for it.', setup: 'std::vector<int> v{1, 1, 1, 1}; scale(std::span<int>(v).subspan(1, 2), 5);', got: 'v', want: 'std::vector<int>{1, 5, 5, 1}' },
    ],
  },

  ranges: {
    title: 'Filter, then change',
    task: 'Return the squares of the even numbers, in order: {1, 2, 3, 4} gives {4, 16}. Join two views with `|`: `views::filter` lets elements through, and `views::transform` changes them. Nothing is computed until the `for` loop asks for the next value, so no vector is made in between.',
    start: cpp`#include <iostream>
#include <ranges>
#include <vector>
using namespace std;

vector<int> evenSquares(const vector<int>& numbers) {
    vector<int> result;
    for (int n : numbers) {
        result.push_back(n);
    }
    return result;
}

int main() {
    for (int n : evenSquares({1, 2, 3, 4})) cout << n << " ";   // 4 16
    cout << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <ranges>
#include <vector>
using namespace std;

vector<int> evenSquares(const vector<int>& numbers) {
    auto isEven = [](int n) { return n % 2 == 0; };
    auto square = [](int n) { return n * n; };
    vector<int> result;
    for (int n : numbers | views::filter(isEven) | views::transform(square)) {
        result.push_back(n);
    }
    return result;
}

int main() {
    for (int n : evenSquares({1, 2, 3, 4})) cout << n << " ";   // 4 16
    cout << endl;
    return 0;
}
`,
    checks: [
      { text: '{1, 2, 3, 4} gives {4, 16}', hint: '`numbers | views::filter(...) | views::transform(...)`, each with a lambda.', got: 'evenSquares({1, 2, 3, 4})', want: 'std::vector<int>{4, 16}' },
      { text: 'Odd numbers alone give nothing', hint: 'The filter keeps an element when its lambda returns true.', got: 'evenSquares({1, 3})', want: 'std::vector<int>{}' },
      { text: 'A negative even number is squared too', hint: '`n % 2 == 0` is true for -2.', got: 'evenSquares({-2, 0})', want: 'std::vector<int>{4, 0}' },
    ],
  },

  regex: {
    title: 'Is this a time?',
    task: 'Return true for a time written as hours, a colon and minutes, from `00:00` to `23:59`, with two digits each. `regex_match` wants the whole text to fit the pattern, where `regex_search` is content with a part of it. The hours need two alternatives: a 0 or 1 followed by any digit, or a 2 followed by 0 to 3.',
    start: cpp`#include <iostream>
#include <regex>
#include <string>
using namespace std;

bool isTime(const string& text) {
    static const regex pattern(R"(\d\d:\d\d)");
    return regex_search(text, pattern);
}

int main() {
    for (const string text : {"09:30", "23:59", "24:00", "at 10:15"}) {
        cout << text << ": " << boolalpha << isTime(text) << endl;
    }
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <regex>
#include <string>
using namespace std;

bool isTime(const string& text) {
    static const regex pattern(R"(([01]\d|2[0-3]):[0-5]\d)");
    return regex_match(text, pattern);
}

int main() {
    for (const string text : {"09:30", "23:59", "24:00", "at 10:15"}) {
        cout << text << ": " << boolalpha << isTime(text) << endl;
    }
    return 0;
}
`,
    checks: [
      { text: '`09:30`, `19:05` and `23:59` are times', hint: 'The hours are `([01]\\d|2[0-3])`.', got: 'isTime("09:30") && isTime("19:05") && isTime("23:59")', want: 'true' },
      { text: '`24:00` is not', hint: 'After a 2, only 0 to 3 may follow.', got: 'isTime("24:00")', want: 'false' },
      { text: '`12:60` is not', hint: 'The first digit of the minutes is 0 to 5.', got: 'isTime("12:60")', want: 'false' },
      { text: '`at 10:15` is not', hint: 'Use `regex_match`, so nothing may stand around it.', got: 'isTime("at 10:15")', want: 'false' },
    ],
  },
}
