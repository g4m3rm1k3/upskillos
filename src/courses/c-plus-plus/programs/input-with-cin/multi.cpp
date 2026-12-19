#include <iostream>
using namespace std;

int main() {
    double a, b;
    cout << "Enter two numbers: ";
    cin >> a >> b;   // chain: reads both values

    cout << "Sum = "     << a + b       << endl;
    cout << "Product = " << a * b       << endl;
    cout << "Average = " << (a + b) / 2 << endl;

    return 0;
}
