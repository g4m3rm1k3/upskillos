#include <iostream>
#include <memory>
#include <string>
using namespace std;

// Variadic template: accept any number of args of any types
template<typename... Args>
int sum(Args... args) {
    return (args + ...);   // fold expression: sum all args
}

// Print any number of args with spaces
template<typename T, typename... Rest>
void print(T first, Rest... rest) {
    cout << first;
    if constexpr (sizeof...(rest) > 0) { cout << " "; print(rest...); }
    else cout << "\n";
}

struct Widget {
    int n; string s;
    Widget(int n, string s) : n(n), s(s) {
        cout << "Widget(" << n << ", " << s << ")\n";
    }
};

int main() {
    cout << "sum: " << sum(1, 2, 3, 4, 5) << "\n";
    cout << "print: "; print(1, "hello", 3.14);

    // Perfect forwarding into constructor
    cout << "make: ";
    auto w = make_unique<Widget>(5, "hello");

    return 0;
}
