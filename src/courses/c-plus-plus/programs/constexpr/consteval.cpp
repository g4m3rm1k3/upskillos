#include <iostream>
using namespace std;

constexpr double PI = 3.14159265358979;

// consteval: MUST be called at compile time
consteval int square(int n) { return n * n; }

// constexpr: can run at compile OR runtime
constexpr int pow2(int n) {
    int result = 1;
    for (int i=0; i<n; i++) result *= 2;
    return result;
}

template<typename T>
void typeDispatch(T val) {
    // if constexpr: branch eliminated at compile time
    if constexpr (is_integral_v<T>)
        cout << "int branch\n";
    else
        cout << "other branch\n";
}

int main() {
    cout << "compile-time pi: " << PI << "\n";

    int n = 3;
    cout << "runtime pow: " << pow2(n) << "\n";  // runtime

    // square(10) is ALWAYS compile-time
    cout << "consteval only: " << square(10) << "\n";

    // if constexpr: dead branch not compiled
    cout << "if constexpr: ";
    typeDispatch(42);     // int
    // typeDispatch(3.14); // "other branch"

    return 0;
}
