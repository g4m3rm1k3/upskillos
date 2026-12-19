#include <iostream>
#include <optional>
#include <vector>
using namespace std;

optional<int> findEven(const vector<int>& v) {
    for (int x : v)
        if (x % 2 == 0) return x;
    return nullopt;   // no value
}

optional<double> safeDivide(double a, double b) {
    if (b == 0) return nullopt;
    return a / b;
}

int main() {
    auto r1 = findEven({1,3,5,42,7});
    if (r1) cout << "found: " << *r1 << "\n";   // dereference like pointer

    auto r2 = findEven({1,3,5});
    if (!r2) cout << "not found\n";

    // value_or: return default if empty
    cout << "value_or: " << r2.value_or(0) << "\n";

    auto d1 = safeDivide(10, 2);
    if (d1) cout << "safe_div: " << *d1 << "\n";

    auto d2 = safeDivide(10, 0);
    cout << "safe_div by zero: " << (d2 ? to_string(*d2) : "no result") << "\n";

    return 0;
}
