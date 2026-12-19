#include <iostream>
#include <climits>
using namespace std;

int main() {
    cout << "sizeof(int) = "    << sizeof(int)    << endl;
    cout << "sizeof(double) = " << sizeof(double) << endl;
    cout << "sizeof(char) = "   << sizeof(char)   << endl;

    cout << "INT_MAX = " << INT_MAX << endl;

    // Signed overflow: silently wraps around
    int overflow = INT_MAX + 1;
    cout << "Overflow wraps: " << overflow << endl;

    // char is just a small integer — 'A' is ASCII 65
    char letter = 'A';
    cout << "'A' as int = " << (int)letter << endl;

    return 0;
}
