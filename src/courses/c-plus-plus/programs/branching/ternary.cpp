#include <iostream>
using namespace std;

int main() {
    int x = -7;
    int abs_x = (x >= 0) ? x : -x;
    cout << "abs(" << x << ") = " << abs_x << endl;

    int n = 42;
    string sign = (n > 0) ? "positive" : (n < 0) ? "negative" : "zero";
    cout << "sign of " << n << " = " << sign << endl;

    int a = 3, b = 9;
    int bigger = (a > b) ? a : b;
    cout << "max(" << a << ", " << b << ") = " << bigger << endl;

    return 0;
}
