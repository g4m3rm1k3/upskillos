#include <iostream>
#include <string>
using namespace std;

template<typename T>
T maxOf(T a, T b) { return (a > b) ? a : b; }

template<typename T>
T keepBetween(T val, T lo, T hi) {
    if (val < lo) return lo;
    if (val > hi) return hi;
    return val;
}

int main() {
    cout << "max(3,7)="       << maxOf(3, 7)                         << endl;
    cout << "max(3.14,2.71)=" << maxOf(3.14, 2.71)                   << endl;
    cout << "max(hello,world)="<< maxOf(string("hello"),string("world")) << endl;
    cout << "keepBetween(15,0,10)=" << keepBetween(15, 0, 10)                    << endl;
    return 0;
}
