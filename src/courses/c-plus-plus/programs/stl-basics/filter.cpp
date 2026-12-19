#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

int main() {
    vector<int> v = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10};

    // Erase-remove idiom: remove all even numbers
    v.erase(remove_if(v.begin(), v.end(),
                      [](int x){ return x % 2 == 0; }),
            v.end());
    cout << "odds: ";
    for (int x : v) cout << x << " ";
    cout << endl;

    // transform: square each element in-place
    transform(v.begin(), v.end(), v.begin(),
              [](int x){ return x * x; });
    cout << "squared: ";
    for (int x : v) cout << x << " ";
    cout << endl;

    int product = accumulate(v.begin(), v.end(), 1,
                             [](int a, int b){ return a * b; });
    cout << "product: " << product << endl;

    return 0;
}
