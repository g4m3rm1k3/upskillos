#include <iostream>
#include <span>
#include <vector>
#include <array>
using namespace std;

// span: non-owning view over contiguous data
void print(span<const int> s) {
    for (int x : s) cout << x << " ";
    cout << "\n";
}

int main() {
    // span accepts vector, array, C array — same function
    vector<int> v = {1,2,3,4,5};
    array<int,3> a = {10,20,30};
    int carr[] = {5,6,7,8};

    cout << "vector: "; print(v);
    cout << "array: ";  print(a);
    cout << "C array: "; print(carr);

    // subspan: view into a portion — no copy
    span<int> sp(v);
    cout << "subspan: "; print(sp.subspan(1, 3));   // start=1, count=3

    // span properties
    cout << "size=" << sp.size()
         << " empty=" << (sp.empty() ? "yes" : "no") << "\n";

    return 0;
}
