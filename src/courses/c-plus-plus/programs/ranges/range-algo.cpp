#include <iostream>
#include <vector>
#include <ranges>
#include <algorithm>
using namespace std;

int main() {
    vector<int> v = {3,1,4,1,5,2};

    // ranges algorithms: take the container directly (no begin/end)
    ranges::sort(v);
    cout << "sorted: ";
    for (int x : v) cout << x << " ";
    cout << "\n";

    // ranges::find: returns iterator
    auto it = ranges::find(v, 3);
    cout << "found 3: " << (it != v.end() ? "yes" : "no") << "\n";

    // ranges::count_if
    vector<int> w = {1,2,3,4,5,6,7,8,9,10};
    cout << "count evens: " << ranges::count_if(w, [](int x){ return x%2==0; }) << "\n";

    // ranges::all_of
    cout << "all positive: "
         << (ranges::all_of(w, [](int x){ return x>0; }) ? "yes" : "no") << "\n";

    // ranges::partition
    vector<int> p = {1,2,3,4,5,6};
    ranges::partition(p, [](int x){ return x%2==0; });
    cout << "partitioned: ";
    for (int x : p) cout << x << " ";
    cout << "\n";

    return 0;
}
