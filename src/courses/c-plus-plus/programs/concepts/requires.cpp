#include <iostream>
#include <concepts>
#include <string>
#include <vector>
using namespace std;

// requires clause: inline constraint
template<typename T>
requires is_arithmetic_v<T> || is_same_v<T, string>
void serialize(T val) {
    if constexpr (is_same_v<T, string>)
        cout << "serialize str: " << val << "\n";
    else
        cout << "serialize int: " << val << "\n";
}

// requires expression: check type capabilities
template<typename T>
concept Container = requires(T c) {
    c.size();           // must have size()
    c.begin();          // must have begin()
    c.end();            // must have end()
    typename T::value_type;  // must have value_type
};

template<Container C>
void printSize(const C& c) { cout << "container size: " << c.size() << "\n"; }

// Concept for callable with return type
template<typename F, typename... Args>
concept Invocable = requires(F f, Args... args) {
    { f(args...) } -> convertible_to<int>;
};

template<Invocable<int> F>
void call(F f) { cout << "callable result: " << f(10) << "\n"; }

int main() {
    serialize(42);
    serialize(string("hello"));
    vector<int> v = {1,2,3,4,5};
    printSize(v);
    call([](int x){ return x * x; });
    return 0;
}
