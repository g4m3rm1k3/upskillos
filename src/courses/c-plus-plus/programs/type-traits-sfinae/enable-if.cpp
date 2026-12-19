#include <iostream>
#include <type_traits>
using namespace std;

// enable_if: disable a template for certain types
// enable_if_t<condition, ReturnType> — SFINAE: substitution failure is not an error
template<typename T>
enable_if_t<is_integral_v<T>, double> sum(T a, T b, T c) {
    cout << "sum(" << a << "," << b << "," << c << ")=";
    return static_cast<double>(a+b+c);
}

template<typename T>
enable_if_t<is_floating_point_v<T>, double> sum(T a, T b) {
    cout << "sum(" << a << "," << b << ")=";
    return a+b;
}

// Modern C++20 way: use concepts (simpler)
// Old way: enable_if + SFINAE
template<typename T, enable_if_t<is_integral_v<T>, int> = 0>
void print(T val) { cout << "print int: " << val << "\n"; }

template<typename T, enable_if_t<is_floating_point_v<T>, int> = 0>
void print(T val) { cout << "print float: " << val << "\n"; }

int main() {
    cout << sum(1, 2, 3) << "\n";
    cout << sum(1.1, 2.2) << "\n";
    print(42);
    print(3.14f);
    return 0;
}
