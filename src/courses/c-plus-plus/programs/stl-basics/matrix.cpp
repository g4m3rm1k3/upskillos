#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    // 2D vector: vector of vectors
    vector<vector<int>> grid = {{1,2,3},{4,5,6},{7,8,9}};
    for (auto& row : grid) {
        for (int v : row) cout << v << " ";
        cout << endl;
    }

    // string works with all <algorithm> functions
    string s = "Hello";
    sort(s.begin(), s.end());
    s.erase(unique(s.begin(), s.end()), s.end());
    cout << "sorted chars: " << s << endl;

    return 0;
}
