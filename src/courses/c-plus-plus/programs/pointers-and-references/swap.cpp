#include <iostream>
using namespace std;

void swapPtr(int* a, int* b) {
    int tmp = *a;  *a = *b;  *b = tmp;
}

void swapRef(int& a, int& b) {
    int tmp = a;  a = b;  b = tmp;
}

int main() {
    int a = 5, b = 10;
    swapPtr(&a, &b);   // pass addresses explicitly
    cout << "pointer swap: a=" << a << " b=" << b << endl;

    a = 5; b = 10;
    swapRef(a, b);     // reference: no & at call site
    cout << "reference swap: a=" << a << " b=" << b << endl;

    return 0;
}
