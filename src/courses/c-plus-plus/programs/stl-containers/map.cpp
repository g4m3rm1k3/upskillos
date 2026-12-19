#include <iostream>
#include <map>
#include <string>
using namespace std;

int main() {
    map<string, int> inv;
    inv["banana"] = 5;
    inv["apple"]  = 3;
    inv["cherry"] = 2;

    // map iterates in sorted key order
    for (const auto& [k, v] : inv) cout << k << ": " << v << "\n";

    // find: safe lookup — no insertion side effect
    auto it = inv.find("apple");
    if (it != inv.end()) cout << "found apple: " << it->second << "\n";

    // operator[] creates the key if missing — use find to check
    cout << "apple missing? " << (inv.count("xyz") ? "yes" : "no") << "\n";

    return 0;
}
