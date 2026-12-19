#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

int main() {
    vector<int> nums = {5, 2, 8, 1, 9, 3, 7};

    sort(nums.begin(), nums.end());
    cout << "sorted: ";
    for (int n : nums) cout << n << " ";
    cout << endl;

    cout << "max=" << *max_element(nums.begin(), nums.end())
         << " min=" << *min_element(nums.begin(), nums.end())
         << " sum=" << accumulate(nums.begin(), nums.end(), 0) << endl;

    auto it = find(nums.begin(), nums.end(), 5);
    if (it != nums.end())
        cout << "5 found at index " << (it - nums.begin()) << endl;

    return 0;
}
