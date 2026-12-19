#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

int main() {
    vector<int> v = {5,3,8,1,9,2,7,4,6,10};
    sort(v.begin(), v.end());
    cout << "sorted: ";
    for (int x : v) cout << x << " ";
    cout << "\n";

    // partial_sort: only sort first k elements — O(n log k)
    vector<int> v2 = {5,3,8,1,9,2,7,4,6,10};
    partial_sort(v2.begin(), v2.begin()+3, v2.end());
    cout << "partial sort top 3: " << v2[0] << " " << v2[1] << " " << v2[2] << "\n";

    // nth_element: O(n) partition — v[n] is what it would be if sorted
    vector<int> v3 = {5,3,8,1,9,2,7,4,6,10};
    nth_element(v3.begin(), v3.begin()+4, v3.end());
    cout << "nth_element[4]: " << v3[4] << "\n";

    // binary_search: O(log n) — requires sorted range
    cout << "binary_search 7: " << (binary_search(v.begin(), v.end(), 7) ? "yes" : "no") << "\n";

    // lower_bound: first element >= value
    auto lb = lower_bound(v.begin(), v.end(), 5);
    cout << "lower_bound 5: index " << (lb - v.begin()) << "\n";

    return 0;
}
