#include <iostream>
#include <vector>
using namespace std;

// These bugs are SILENT without ASan — wrong output or crash later
void demo_bugs() {
    // Bug 1: heap buffer overflow
    // vector<int> v(5);
    // v[10] = 1;  // ASan: heap-buffer-overflow at line X

    // Bug 2: use after free
    // int* p = new int(42);
    // delete p;
    // cout << *p;  // ASan: heap-use-after-free

    // Bug 3: stack buffer overflow
    // int arr[5];
    // arr[6] = 1;  // ASan: stack-buffer-overflow

    // Bug 4: memory leak
    // int* leak = new int[100];  // ASan: detected at exit

    cout << "AddressSanitizer catches: heap buffer overflow\n";
    cout << "use-after-free\n";
    cout << "stack overflow\n";
    cout << "memory leak\n";
}

int main() {
    demo_bugs();
    return 0;
}
// Compile: g++ -fsanitize=address -fno-omit-frame-pointer -g -O1 main.cpp
