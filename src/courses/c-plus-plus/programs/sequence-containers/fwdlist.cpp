#include <iostream>
#include <forward_list>
using namespace std;

int main() {
    // forward_list: singly linked — smallest per-node overhead
    forward_list<int> fl = {1,2,3,4,5};
    cout << "fl: ";
    for (int x : fl) cout << x << " ";
    cout << "\n";

    // insert_after: need iterator to the element BEFORE insertion point
    auto it = fl.begin();   // points to 1
    fl.insert_after(it, 99);
    cout << "after insert_after(1): ";
    for (int x : fl) cout << x << " ";
    cout << "\n";

    // erase_after: removes element AFTER the iterator
    auto it2 = next(fl.begin());   // points to 99
    fl.erase_after(it2);           // erases 2
    cout << "after erase_after(99): ";
    for (int x : fl) cout << x << " ";
    cout << "\n";

    // push_front: O(1) — only front operations, no push_back
    fl.push_front(0);
    cout << "after push_front: ";
    for (int x : fl) cout << x << " ";
    cout << "\n";

    return 0;
}
