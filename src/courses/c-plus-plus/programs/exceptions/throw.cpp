#include <iostream>
#include <stdexcept>
using namespace std;

double safeDivide(double a, double b) {
    if (b == 0) throw invalid_argument("division by zero");
    return a / b;
}

int main() {
    try {
        cout << "10/2=" << safeDivide(10, 2) << "\n";
        cout << safeDivide(5, 0) << "\n";   // throws
        cout << "never reached\n";
    } catch (const invalid_argument& e) {
        cout << "Caught: " << e.what() << "\n";
    }
    return 0;
}
