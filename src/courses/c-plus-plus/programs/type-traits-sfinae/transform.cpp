#include <iostream>
#include <type_traits>
using namespace std;

int main() {
    // Type transformations — manipulate types at compile time
    using T1 = remove_const_t<const int>;
    using T2 = add_pointer_t<int>;
    using T3 = remove_reference_t<int&>;
    using T4 = conditional_t<true, double, int>;
    using T5 = decay_t<int[5]>;   // array → pointer (like passing to function)

    cout << "remove_const: " << typeid(T1).name() << "\n";  // i = int
    cout << "add_pointer: " << typeid(T2).name() << "\n";   // Pi = int*
    cout << "remove_ref: " << typeid(T3).name() << "\n";    // i = int
    cout << "conditional: " << typeid(T4).name() << "\n";   // d = double
    cout << "decay: " << typeid(T5).name() << "\n";         // Pi = int*

    // Checking before operations
    static_assert(is_same_v<T1, int>);
    static_assert(is_same_v<T2, int*>);
    static_assert(is_same_v<T3, int>);
    static_assert(is_same_v<T4, double>);

    cout << "all static_asserts passed\n";

    return 0;
}
