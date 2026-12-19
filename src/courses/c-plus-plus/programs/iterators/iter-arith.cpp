#include <iostream>
#include <vector>
#include <list>
using namespace std;

int main() {
    vector<int> v = {10,20,30,40,50};

    // random-access: direct arithmetic
    auto it = v.begin();
    cout << "v[2]=30  v.begin()+2=" << *(it + 2) << "\n";

    // std::advance: works on any forward iterator
    auto it2 = v.begin();
    advance(it2, 2);
    cout << "advance by 2: " << *it2 << "\n";

    // std::next / std::prev: non-mutating advance/retreat
    cout << "next(begin)=" << *next(v.begin())
         << "  prev(end)=" << *prev(v.end()) << "\n";

    // std::distance: O(1) for random-access, O(n) for others
    cout << "distance: " << distance(v.begin(), v.end()) << "\n";

    // list: no + operator — must use advance
    list<int> lst = {1,2,3,4,5};
    auto lit = lst.begin();
    advance(lit, 2);   // O(n) — steps one at a time
    cout << "list advance: " << *lit << "\n";

    return 0;
}
