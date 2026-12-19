#include <iostream>
using namespace std;

int main() {
    // Lambda: [capture](params) -> rettype { body }
    auto square = [](int x) { return x * x; };
    cout << "square(5)=" << square(5) << "\n";

    // Capture by value: copy at lambda creation time
    int offset = 10;
    auto addOffset = [offset](int x) { return x + offset; };
    cout << "addOffset(7)=" << addOffset(7) << "\n";

    // Capture by reference: reads current value of factor
    int factor = 3;
    auto multiply = [&factor](int x) { return x * factor; };
    cout << "factor=3 multiply(5)=" << multiply(5) << "\n";

    return 0;
}
