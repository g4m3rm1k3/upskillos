#include <iostream>
#include <variant>
#include <string>
using namespace std;

// Simple Expected<T, E> — C++23 has std::expected
template<typename T, typename E>
struct Expected {
    variant<T, E> data;
    bool ok() const { return holds_alternative<T>(data); }
    T& value() { return get<T>(data); }
    E& error() { return get<E>(data); }
    static Expected success(T v) { return {v}; }
    static Expected fail(E e) { return {e}; }
};

Expected<int, string> parse_int(const string& s) {
    try {
        size_t pos;
        int v = stoi(s, &pos);
        if (pos != s.size()) return Expected<int,string>::fail("extra chars");
        return Expected<int,string>::success(v);
    } catch (...) {
        return Expected<int,string>::fail("not a number");
    }
}

int main() {
    auto r1 = parse_int("42");
    if (r1.ok()) cout << "parse ok: " << r1.value() << "\n";

    auto r2 = parse_int("hello");
    if (!r2.ok()) cout << "parse error: " << r2.error() << "\n";

    // Chain: double the parsed value
    auto r3 = parse_int("42");
    int doubled = r3.ok() ? r3.value() * 2 : 0;
    cout << "chained: " << doubled << "\n";
    cout << "no exception overhead\n";

    return 0;
}
