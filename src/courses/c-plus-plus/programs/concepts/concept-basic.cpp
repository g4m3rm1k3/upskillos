#include <iostream>
#include <concepts>
using namespace std;

// Concept: a named constraint on template types
template<typename T>
concept Numeric = is_arithmetic_v<T>;

template<typename T>
concept Ordered = requires(T a, T b) { { a < b } -> convertible_to<bool>; };

// Constrain with concept — better error messages than enable_if
template<Numeric T>
T add(T a, T b) { return a + b; }

template<Ordered T>
T bigger(T a, T b) { return a < b ? b : a; }

int main() {
    cout << "add(1,2)=" << add(1, 2) << "\n";
    cout << "add(1.5,2.5)=" << add(1.5, 2.5) << "\n";
    cout << "bigger: " << bigger(string("alice"), string("charlie")) << "\n";

    // Concept checks at call site
    cout << "integral: " << (integral<int> ? "yes":"no") << "\n";
    cout << "float: " << (integral<float> ? "yes":"no") << "\n";

    return 0;
}
