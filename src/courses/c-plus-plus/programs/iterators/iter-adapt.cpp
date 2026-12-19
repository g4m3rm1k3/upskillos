#include <iostream>
#include <vector>
#include <list>
#include <algorithm>
#include <iterator>
using namespace std;

int main() {
    vector<int> v = {1,2,3,4,5};

    // ostream_iterator: write to stream on each assign
    cout << "ostream: ";
    copy(v.begin(), v.end(), ostream_iterator<int>(cout, " "));
    cout << "\n";

    // back_inserter: calls push_back on each assign
    vector<int> dest = {1,2,3};
    vector<int> more = {10,20,30};
    copy(more.begin(), more.end(), back_inserter(dest));
    cout << "back_insert: ";
    for (int x : dest) cout << x << " ";
    cout << "\n";

    // front_inserter: calls push_front, so it needs a list or a deque
    vector<int> src = {10,20,30};
    list<int> l = {1,2,3};
    copy(src.begin(), src.end(), front_inserter(l));
    cout << "front: ";
    for (int x : l) cout << x << " ";
    cout << "\n";

    // inserter: insert at specific position
    vector<int> v3 = {1,2,3};
    copy(src.begin(), src.end(), inserter(v3, v3.begin()+1));
    cout << "insert at pos 1: ";
    for (int x : v3) cout << x << " ";
    cout << "\n";

    return 0;
}
