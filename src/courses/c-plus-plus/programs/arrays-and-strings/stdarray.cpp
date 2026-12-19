#include <iostream>
#include <array>
using namespace std;

int main() {
    // std::array knows its own size and supports range-based for
    array<int, 5> vals = {10, 20, 30, 40, 50};

    cout << "size = " << vals.size() << endl;
    for (int v : vals) cout << v << " ";
    cout << endl;

    array<int, 10> fib = {0, 1, 1, 2, 3, 5, 8, 13, 21, 34};
    cout << "fib: ";
    for (int n : fib) cout << n << " ";
    cout << endl;

    return 0;
}
