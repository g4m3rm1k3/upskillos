#include <iostream>
#include <vector>
#include <numeric>
using namespace std;

int main() {
    vector<int> v = {1,2,3,4,5};

    // partial_sum: running totals (prefix sums)
    vector<int> prefix(v.size());
    partial_sum(v.begin(), v.end(), prefix.begin());
    cout << "partial_sum: ";
    for (int x : prefix) cout << x << " ";
    cout << "\n";

    // adjacent_difference: differences between consecutive elements
    vector<int> diffs(v.size());
    adjacent_difference(v.begin(), v.end(), diffs.begin());
    cout << "adjacent_diff: ";
    for (size_t i=1; i<diffs.size(); i++) cout << diffs[i] << " ";
    cout << "\n";

    // inner_product: dot product of two ranges
    vector<int> w = {1,2,3,4,5};
    int dot = inner_product(v.begin(), v.end(), w.begin(), 0);
    cout << "inner_product: " << dot << "\n";

    // iota: fill with consecutive values
    vector<int> seq(10);
    iota(seq.begin(), seq.end(), 0);
    cout << "iota: ";
    for (int x : seq) cout << x << " ";
    cout << "\n";

    return 0;
}
