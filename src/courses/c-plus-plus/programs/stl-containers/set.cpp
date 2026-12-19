#include <iostream>
#include <set>
#include <unordered_map>
#include <string>
using namespace std;

int main() {
    // set: unique sorted values — duplicates silently dropped
    set<int> s = {2, 3, 5, 2, 3, 8, 1};
    cout << "set: ";
    for (int x : s) cout << x << " ";
    cout << "\nin set? " << (s.count(3) ? "yes" : "no") << "\n";

    // unordered_map: hash table — O(1) average lookup vs O(log n) for map
    unordered_map<string, int> scores;
    scores["alice"] = 95;
    scores["bob"]   = 87;
    cout << "unordered: ";
    for (const auto& [n, sc] : scores) cout << n << "=" << sc << " ";
    cout << "\n";

    return 0;
}
