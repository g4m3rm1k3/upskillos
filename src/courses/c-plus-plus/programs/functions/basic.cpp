#include <iostream>
using namespace std;

double circleArea(double r) {
    const double PI = 3.14159265358979;
    return PI * r * r;
}

int factorial(int n) {
    if (n <= 1) return 1;
    return n * factorial(n - 1);
}

int main() {
    cout << "Area of circle r=5: " << circleArea(5) << endl;
    cout << "10! = " << factorial(10) << endl;
    return 0;
}
