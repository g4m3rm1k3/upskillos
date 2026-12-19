#include <iostream>
#include <span>
#include <string_view>
#include <vector>
#include <string>
using namespace std;

int main() {
    vector<int> v = {1,2,3,4,5};

    // span stores pointer+size — points into v's storage
    span<int> sp = v;
    cout << "span size=" << sp.size()
         << " data same: " << (sp.data() == v.data() ? "yes" : "no") << "\n";

    string s = "hello world";

    // string_view stores pointer+size — points into s's storage
    string_view sv = s;
    cout << "strview same data: " << (sv.data() == s.data() ? "yes" : "no") << "\n";

    // Neither has a null terminator guarantee (unlike C strings)
    cout << "span: no null term\n";
    cout << "strview: no null term\n";

    // Lifetime rules: views must not outlive their source
    // span<int> danger; { vector<int> temp; danger = temp; } // DANGLING
    // string_view dv = string("temp");  // DANGLING — temporary destroyed
    cout << "dangling risk: avoid storing views of temporaries\n";

    return 0;
}
