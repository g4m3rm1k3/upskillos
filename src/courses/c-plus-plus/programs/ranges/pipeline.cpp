#include <iostream>
#include <vector>
#include <ranges>
using namespace std;

int main() {
    vector<int> v = {1,2,3,4,5,6,7,8,9,10};

    // filter: lazy — only evaluates when iterated
    auto evens = v | views::filter([](int x){ return x%2==0; });
    cout << "evens: ";
    for (int x : evens) cout << x << " ";
    cout << "\n";

    // pipe multiple adapters: filter then transform
    auto squaresOfEvens = v
        | views::filter([](int x){ return x%2==0; })
        | views::transform([](int x){ return x*x; });
    cout << "squares of evens: ";
    for (int x : squaresOfEvens) cout << x << " ";
    cout << "\n";

    // take: limit to first n results
    auto first3Evens = v
        | views::filter([](int x){ return x%2==0; })
        | views::take(3);
    cout << "first 3 evens: ";
    for (int x : first3Evens) cout << x << " ";
    cout << "\n";

    return 0;
}
