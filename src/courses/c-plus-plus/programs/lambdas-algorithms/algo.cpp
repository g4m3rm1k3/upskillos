#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

int main() {
    vector<int> nums = {1,2,3,4,5,6,7,8,9,10};

    // copy_if: filter into new vector
    vector<int> evens;
    copy_if(nums.begin(), nums.end(), back_inserter(evens),
            [](int x){ return x % 2 == 0; });
    cout << "evens: ";
    for (int e : evens) cout << e << " ";
    cout << "\n";

    // transform: map each element to its square
    vector<int> squares(5);
    transform(nums.begin(), nums.begin()+5, squares.begin(),
              [](int x){ return x * x; });
    cout << "squares: ";
    for (int s : squares) cout << s << " ";
    cout << "\n";

    int sum = accumulate(nums.begin(), nums.end(), 0);
    int mx  = *max_element(nums.begin(), nums.end());
    cout << "sum=" << sum << "  max=" << mx << "\n";

    return 0;
}
