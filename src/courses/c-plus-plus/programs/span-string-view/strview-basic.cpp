#include <iostream>
#include <string>
#include <string_view>
using namespace std;

void analyze(string_view sv) {
    cout << "length=" << sv.length() << "\n";
    cout << "first 5: " << sv.substr(0, 5) << "\n";

    auto pos = sv.find("world");
    if (pos != string_view::npos)
        cout << "found at: " << pos << "\n";

    // substr on string_view: zero allocation
    cout << "no alloc substr: " << sv.substr(pos) << "\n";

    cout << "starts_with: " << (sv.starts_with("Hello") ? "yes" : "no") << "\n";

    int count = 0;
    for (char c : sv) if (c == 'o') count++;
    cout << "count of o: " << count << "\n";
}

int main() {
    analyze("Hello, world");  // string literal — no allocation
    return 0;
}
