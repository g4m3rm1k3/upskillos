#include <iostream>
#include <vector>
#include <string>
using namespace std;

int main() {
    // Move a string — O(1): pointer swap, no character copy
    string src = "hello world";
    string dst = std::move(src);
    cout << "--- string move ---\n";
    cout << "after: src='" << src << "' dst='" << dst << "'\n";

    // Move a vector — O(1): steals internal array
    vector<int> v = {1,2,3,4,5};
    vector<int> v2 = std::move(v);
    cout << "--- vector move ---\n";
    cout << "after: v.size=" << v.size() << " v2.size=" << v2.size() << "\n";

    // emplace_back: constructs in-place — zero copies or moves of the element
    vector<string> words;
    words.reserve(3);
    words.push_back("foo");           // constructs, then copies/moves into vector
    words.emplace_back("bar");        // constructs directly inside vector
    words.emplace_back(3, 'x');       // calls string(3, 'x') inside vector
    cout << "--- emplace vs push ---\n";
    cout << "push_back copies/moves string arg\n";
    cout << "emplace_back constructs in-place\n";

    return 0;
}
