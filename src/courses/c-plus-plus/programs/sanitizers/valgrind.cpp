#include <iostream>
#include <cstring>
using namespace std;

void demo_valgrind() {
    // Bug 1: reading uninitialized memory
    // int x;
    // if (x > 0) cout << "positive\n";  // Valgrind: Conditional jump on uninit value

    // Bug 2: memory leak
    // char* buf = new char[100];
    // strcpy(buf, "hello");
    // // no delete — Valgrind: 100 bytes definitely lost

    // Bug 3: invalid read (freed memory)
    // int* p = new int(5);
    // delete p;
    // cout << *p;  // Valgrind: Invalid read of size 4

    cout << "Valgrind: memcheck finds uninit reads\n";
    cout << "heap leaks\n";
    cout << "valgrind --leak-check=full\n";
    cout << "no false negatives on real programs\n";
}

// vs ASan: Valgrind is slower (10-30x) but needs no recompile
// ASan is faster (2x) but requires recompile with -fsanitize=address

int main() {
    demo_valgrind();
    return 0;
}
