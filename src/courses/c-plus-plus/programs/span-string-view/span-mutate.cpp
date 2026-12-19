#include <iostream>
#include <span>
#include <vector>
#include <algorithm>
using namespace std;

// span<int> (non-const): allows mutation
void sortSubrange(span<int> s, size_t start, size_t len) {
    sort(s.subspan(start, len).begin(),
         s.subspan(start, len).end());
}

void doubleAll(span<int> s) {
    for (int& x : s) x *= 2;
}

int main() {
    vector<int> v = {5,1,4,2,3};
    cout << "before: ";
    for (int x : v) cout << x << " ";
    cout << "\n";

    sortSubrange(v, 1, 4);   // sort index 1..4 in-place
    cout << "after sort [1..4]: ";
    for (int x : v) cout << x << " ";
    cout << "\n";

    vector<int> w = {1,2,3,4,5};
    doubleAll(w);
    cout << "doubled: ";
    for (int x : w) cout << x << " ";
    cout << "\n";

    // first/last: take first n or last n elements
    span<int> sp(w);
    cout << "first_half: ";
    for (int x : sp.first(3)) cout << x << " ";
    cout << "\n";

    return 0;
}
