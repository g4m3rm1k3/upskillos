#include <iostream>
using namespace std;

constexpr int factorial(int n) {
    return n <= 1 ? 1 : n * factorial(n-1);
}

constexpr int fib(int n) {
    if (n <= 1) return n;
    return fib(n-1) + fib(n-2);
}

constexpr double sqrt_approx(double x, double guess=1.0, int iter=20) {
    return iter == 0 ? guess
        : sqrt_approx(x, (guess + x/guess)/2.0, iter-1);
}

int main() {
    // Computed at COMPILE TIME — no runtime cost
    constexpr int f = factorial(5);
    cout << "factorial(5)=" << f << "\n";

    constexpr int fib10 = fib(10);
    cout << "fib(10)=" << fib10 << "\n";

    // Use constexpr result as array size — must be compile-time constant
    int arr[factorial(5)];   // arr[120]
    cout << "array size: " << sizeof(arr)/sizeof(int) << "\n";

    constexpr double s = sqrt_approx(2.0);
    cout << "sqrt(2)=" << s << "\n";

    return 0;
}
