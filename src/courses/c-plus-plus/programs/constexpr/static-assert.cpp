#include <iostream>
#include <type_traits>
using namespace std;

template<typename T>
void requireNumeric() {
    static_assert(is_arithmetic_v<T>,
                  "T must be a numeric type");
}

template<typename T, size_t N>
constexpr T arraySum(const T (&arr)[N]) {
    T total{};
    for (size_t i=0; i<N; i++) total += arr[i];
    return total;
}

int main() {
    // static_assert: compile-time error if condition is false
    static_assert(sizeof(int) >= 4, "int must be at least 4 bytes");
    cout << "int size: " << sizeof(int) << "\n";

    // Type traits: compile-time type queries
    cout << "float is floating: "
         << (is_floating_point_v<float> ? "yes" : "no") << "\n";
    cout << "string is trivial: "
         << (is_trivial_v<string> ? "yes" : "no") << "\n";

    requireNumeric<double>();   // ok
    // requireNumeric<string>(); // compile error: "T must be a numeric type"

    constexpr int arr[] = {1,2,3,4,5};
    static_assert(arraySum(arr) == 15, "Sum must be 15");
    cout << "custom check: ok\n";

    return 0;
}
