#include <iostream>
using namespace std;

int main() {
    int x = 42;
    int* ptr = &x;   // ptr holds the address of x

    cout << "x = " << x << endl;
    cout << "addr of x: " << ptr << endl;
    cout << "*ptr = " << *ptr << endl;   // dereference: read value at address

    *ptr = 100;                          // write through pointer
    cout << "after *ptr = 100: x = " << x << endl;

    return 0;
}
