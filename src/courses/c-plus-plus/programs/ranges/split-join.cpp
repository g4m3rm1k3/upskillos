#include <iostream>
#include <vector>
#include <ranges>
#include <string>
using namespace std;

int main() {
    // split view: split on delimiter
    string s = "hello world foo";
    cout << "split: ";
    for (auto word : s | views::split(' ')) {
        for (char c : word) cout << c;
        cout << " | ";
    }
    cout << "\n";

    // join: flatten nested ranges
    vector<vector<int>> nested = {{1,2,3},{4,5,6}};
    cout << "join: ";
    for (int x : nested | views::join) cout << x << " ";
    cout << "\n";

    // transform to extract keys from pairs
    vector<pair<string,int>> scores = {{"alice",95},{"bob",87}};
    cout << "keys: ";
    for (const auto& k : scores | views::keys) cout << k << " ";
    cout << "\n";

    cout << "values: ";
    for (const auto& v2 : scores | views::values) cout << v2 << " ";
    cout << "\n";

    return 0;
}
