#include <iostream>
#include <array>
#include <list>
using namespace std;

int main() {
    // std::array: fixed size, stack-allocated, zero overhead
    array<int, 5> a = {1,2,3,4,5};
    cout << "array: ";
    for (int x : a) cout << x << " ";
    cout << "size=" << a.size() << "\n";

    // list: doubly linked — O(1) insert/erase anywhere, no shifting
    list<int> lst = {0,1,2,3,4};
    cout << "list front=" << lst.front() << " back=" << lst.back() << "\n";

    // insert_after the front — O(1), no elements shift
    auto it = lst.begin();
    lst.insert(next(it), 99);
    cout << "list after insert: ";
    for (int x : lst) cout << x << " ";
    cout << "\n";

    // erase by iterator — O(1), only invalidates that iterator
    it = next(lst.begin());   // points to 99
    lst.erase(it);
    cout << "list after erase: ";
    for (int x : lst) cout << x << " ";
    cout << "\n";

    return 0;
}
