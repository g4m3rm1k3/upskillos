#include <iostream>
using namespace std;

int main() {
    // Bitwise: work on individual bits
    // 0b1010 = 10,  0b1100 = 12
    cout << "AND: "  << (0b1010 & 0b1100) << endl;   // 1000 = 8
    cout << "OR: "   << (0b1010 | 0b1100) << endl;   // 1110 = 14
    cout << "XOR: "  << (0b1010 ^ 0b1100) << endl;   // 0110 = 6

    // Left shift = multiply by 2^n,  right shift = divide by 2^n
    cout << "shift left 5<<2: "  << (5 << 2) << endl;  // 5 * 4 = 20
    cout << "shift right 20>>2: " << (20 >> 2) << endl; // 20 / 4 = 5

    return 0;
}
