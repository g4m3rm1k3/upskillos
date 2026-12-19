#include <iostream>
using namespace std;

int main() {
    // Comparison operators return 1 (true) or 0 (false)
    cout << "5 == 5: "  << (5 == 5)  << endl;
    cout << "5 != 3: "  << (5 != 3)  << endl;
    cout << "5 > 3: "   << (5 > 3)   << endl;

    // Logical operators — && short-circuits if left is false
    cout << "true && false: " << (true && false) << endl;
    cout << "true || false: " << (true || false) << endl;
    cout << "!true: "         << (!true)         << endl;

    return 0;
}
