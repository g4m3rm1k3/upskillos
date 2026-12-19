#include <iostream>
#include <concepts>
#include <ranges>
#include <vector>
using namespace std;

struct Base {};
struct Child : Base {};

int main() {
    // Standard library concepts (C++20 <concepts>)
    cout << "same_as: " << (same_as<int, int> ? "yes":"no") << "\n";
    cout << "derived: " << (derived_from<Child, Base> ? "yes":"no") << "\n";
    cout << "convertible: " << (convertible_to<int, double> ? "yes":"no") << "\n";

    // Range concepts (C++20 <ranges>)
    cout << "range: " << (ranges::range<vector<int>> ? "yes":"no") << "\n";
    cout << "output range: " << (ranges::output_range<vector<int>, int> ? "yes":"no") << "\n";

    // Use concept in auto parameter (abbreviated function template, C++20)
    auto square = [](integral auto x) { return x * x; };
    cout << "square(5)=" << square(5) << "\n";
    // square(3.14);  // compile error: 3.14 is not integral

    auto add = [](auto a, auto b) requires requires { a + b; } {
        return a + b;
    };
    cout << "add: " << add(1, 2) << "\n";

    return 0;
}
