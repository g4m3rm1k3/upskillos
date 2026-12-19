#include <iostream>
#include <type_traits>
#include <string>
using namespace std;

int main() {
    // Type queries — all resolved at compile time
    cout << "int: "
         << "integral=" << (is_integral_v<int> ? "yes":"no") << "  "
         << "arith=" << (is_arithmetic_v<int> ? "yes":"no") << "  "
         << "trivial=" << (is_trivial_v<int> ? "yes":"no") << "\n";

    cout << "double: "
         << "float=" << (is_floating_point_v<double> ? "yes":"no") << "  "
         << "arith=" << (is_arithmetic_v<double> ? "yes":"no") << "\n";

    cout << "string: "
         << "trivial=" << (is_trivial_v<string> ? "yes":"no") << "  "
         << "copyable=" << (is_copy_constructible_v<string> ? "yes":"no") << "\n";

    cout << "pointer: "
         << "ptr=" << (is_pointer_v<int*> ? "yes":"no") << "  "
         << "base_int=" << (is_same_v<remove_pointer_t<int*>, int> ? "yes":"no") << "\n";

    return 0;
}
