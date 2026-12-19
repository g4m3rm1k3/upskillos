#include <iostream>
using namespace std;

// Fibonacci: each number is sum of two before it
int fib(int n) {
    if (n <= 1) return n;       // base cases: fib(0)=0, fib(1)=1
    return fib(n-1) + fib(n-2); // recursive case
}

// Euclid's GCD: gcd(a,b) = gcd(b, a%b), stops at gcd(a,0)=a
int gcd(int a, int b) {
    if (b == 0) return a;
    return gcd(b, a % b);
}

int main() {
    cout << "fib(8) = "      << fib(8)     << endl;
    cout << "gcd(48, 18) = " << gcd(48,18) << endl;
    return 0;
}
