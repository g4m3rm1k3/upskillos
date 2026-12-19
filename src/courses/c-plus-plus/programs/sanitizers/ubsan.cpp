#include <iostream>
#include <climits>
using namespace std;

void demo_ub() {
    // Bug 1: signed integer overflow (UB in C++)
    // int x = INT_MAX;
    // x++;  // UBSan: signed integer overflow: INT_MAX + 1

    // Bug 2: null pointer dereference
    // int* p = nullptr;
    // *p = 1;  // UBSan: null-pointer-dereference

    // Bug 3: shift by too much
    // int x = 1;
    // x << 64;  // UBSan: shift exponent 64 is too large for 32-bit type int

    // Bug 4: integer divide by zero
    // int a = 1, b = 0;
    // int c = a / b;  // UBSan: division by zero

    cout << "UBSan catches: signed overflow\n";
    cout << "null deref\n";
    cout << "shift overflow\n";
    cout << "divide by zero\n";
}

int main() {
    demo_ub();
    return 0;
}
// Compile: g++ -fsanitize=undefined -g main.cpp
