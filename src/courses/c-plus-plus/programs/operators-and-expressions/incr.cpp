#include <iostream>
using namespace std;

int main() {
    int x = 10;
    cout << "x = " << x << endl;

    // Post-increment: returns old value, then increments
    cout << "post x++: " << x++ << "  x is now: " << x << endl;

    // Pre-increment: increments first, then returns new value
    cout << "pre ++x: "  << ++x << "  x is now: " << x << endl;

    return 0;
}
