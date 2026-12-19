#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> v = {10, 20, 30, 40, 50};

    cout << "size=" << v.size()
         << " front=" << v.front()
         << " back=" << v.back() << endl;

    for (int x : v) cout << x << " ";
    cout << endl;

    v.push_back(60);
    cout << "after push: ";
    for (int x : v) cout << x << " ";
    cout << endl;

    v.pop_back();
    cout << "after pop: size=" << v.size() << endl;

    return 0;
}
