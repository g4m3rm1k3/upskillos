#include <iostream>
using namespace std;

int main() {
    // Integer division truncates — this surprises beginners
    cout << "7 / 2 = "   << 7 / 2   << endl;   // 3, not 3.5
    cout << "7.0 / 2 = " << 7.0 / 2 << endl;   // 3.5

    double pi = 3.14159265358979;
    cout << "pi = " << pi << endl;

    // 0.1 cannot be stored exactly in binary
    double x = 0.1 + 0.2;
    cout << "precision trap: " << x << endl;

    return 0;
}
