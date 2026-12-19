#include <iostream>
using namespace std;

int main() {
    // Integer division truncates — no rounding
    cout << "17 / 5 = "   << 17 / 5   << endl;   // 3, not 3.4
    cout << "17.0 / 5 = " << 17.0 / 5 << endl;   // 3.4 — one double promotes both

    // % gives remainder — sign matches the dividend
    cout << "17 % 5 = "  << 17 % 5  << endl;     // 2
    cout << "-7 % 3 = "  << -7 % 3  << endl;     // -2 (matches sign of -7)

    return 0;
}
