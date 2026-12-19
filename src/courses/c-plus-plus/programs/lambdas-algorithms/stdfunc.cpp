#include <iostream>
#include <vector>
#include <algorithm>
#include <functional>
using namespace std;

int main() {
    // Sort with custom comparator lambda
    vector<pair<string,int>> students = {{"charlie",75},{"alice",92},{"bob",88}};
    sort(students.begin(), students.end(),
         [](const auto& a, const auto& b){ return a.second > b.second; });
    for (const auto& [n,s] : students) cout << n << "(" << s << ") ";
    cout << "\n";

    // std::function: type-erased callable — store any callable
    function<int(int)> fn = [](int x){ return x * 2; };
    cout << "double: " << fn(5) << "\n";
    fn = [](int x){ return x * x; };   // reassign to different lambda
    cout << "square: " << fn(5) << "\n";

    return 0;
}
