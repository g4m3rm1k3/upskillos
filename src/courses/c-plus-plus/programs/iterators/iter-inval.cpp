#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> v = {10,20,30,40,50};
    cout << "before erase: ";
    for (int x : v) cout << x << " ";
    cout << "\n";

    // erase returns iterator to next valid element
    auto it = v.begin() + 1;   // points to 20
    it = v.erase(it);          // erase 20 — it now points to 30
    cout << "after erase 20: ";
    for (int x : v) cout << x << " ";
    cout << "\n";

    // erase-remove idiom: remove_if + erase
    vector<int> nums = {1,2,3,4,5};
    auto newEnd = remove_if(nums.begin(), nums.end(),
                            [](int x){ return x%2==0; });
    nums.erase(newEnd, nums.end());
    cout << "erase-remove evens: ";
    for (int x : nums) cout << x << " ";
    cout << "\n";

    // it from erase() is valid — points to next element
    cout << "valid it after erase: " << *it << "\n";

    return 0;
}
