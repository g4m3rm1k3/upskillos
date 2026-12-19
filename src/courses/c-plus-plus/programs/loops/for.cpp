#include <iostream>
#include <vector>
using namespace std;

int main() {
    // for: init ; condition ; update — all in one line
    for (int i = 0; i < 5; i++) {
        cout << i << " ";
    }
    cout << endl;

    // Range-based for: iterate over every element
    vector<int> nums = {3, 1, 4, 1, 5, 9};
    for (int n : nums) {
        cout << n << " ";
    }
    cout << endl;

    return 0;
}
