#include <iostream>
#include <vector>
#include <ranges>
#include <string>
using namespace std;

int main() {
    vector<int> v = {1,2,3,4,5};

    // reverse: iterate backwards without copying
    cout << "reverse: ";
    for (int x : v | views::reverse) cout << x << " ";
    cout << "\n";

    // drop: skip first n elements
    vector<int> w = {1,2,3,4,5,6,7,8,9,10};
    cout << "drop 7: ";
    for (int x : w | views::drop(7)) cout << x << " ";
    cout << "\n";

    // iota: infinite range starting from value
    cout << "iota 0..4: ";
    for (int x : views::iota(0) | views::take(5)) cout << x << " ";
    cout << "\n";

    // compose: first 5 even numbers (iota is infinite)
    cout << "iota even: ";
    for (int x : views::iota(0)
                | views::filter([](int x){ return x%2==0; })
                | views::take(5))
        cout << x << " ";
    cout << "\n";

    return 0;
}
