#include <iostream>
#include <list>
using namespace std;

int main() {
    list<int> a = {1,2,3};
    list<int> b = {10,20,30};
    cout << "a: "; for (int x:a) cout<<x<<" "; cout<<"\n";
    cout << "b: "; for (int x:b) cout<<x<<" "; cout<<"\n";

    // splice: move all of b into a before position 2 — O(1), no copies
    auto pos = next(a.begin());   // points to 2
    a.splice(pos, b);
    cout << "after splice b into a at pos 2: ";
    for (int x:a) cout<<x<<" "; cout<<"\n";
    cout << "b is now: " << (b.empty() ? "empty" : "not empty") << "\n";

    // splice a single element: move just the first element of a into another list
    list<int> moved;
    moved.splice(moved.begin(), a, a.begin());   // O(1)
    cout << "after splice_one: ";
    for (int x:a) cout<<x<<" "; cout<<" moved: ";
    for (int x:moved) cout<<x<<" "; cout<<"\n";

    return 0;
}
