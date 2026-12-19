#include <iostream>
using namespace std;

int main() {
    int y = 42;
    int& ref = y;   // ref is an alias for y — same memory location

    cout << "y = " << y << endl;
    cout << "ref = " << ref << " (same object)" << endl;

    ref = 200;      // modifies y directly
    cout << "after ref = 200: y = " << y << endl;

    // Confirm they're the same address
    cout << "addr equal: " << (&ref == &y) << endl;

    return 0;
}
