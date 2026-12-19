#include <iostream>
#include <vector>
#include <list>
using namespace std;

int main() {
    vector<int> v = {10,20,30,40,50};

    // begin/end: half-open range [begin, end)
    cout << "begin/end: ";
    for (auto it = v.begin(); it != v.end(); ++it)
        cout << *it << " ";
    cout << "\n";

    // rbegin/rend: reverse traversal
    cout << "rbegin/rend: ";
    for (auto it = v.rbegin(); it != v.rend(); ++it)
        cout << *it << " ";
    cout << "\n";

    // range-for: desugars to begin/end loop
    cout << "range-for: ";
    for (int x : v) cout << x << " ";
    cout << "\n";

    // list: same interface, different performance
    list<int> lst = {1,2,3,4,5};
    cout << "list: ";
    for (int x : lst) cout << x << " ";
    cout << "\n";

    return 0;
}
