#include <iostream>
#include <string>
#include <algorithm>
#include <cctype>
using namespace std;

int main() {
    string s = "Hello, World!";
    cout << "length=" << s.length() << "\n";

    // find: returns position or string::npos if not found
    size_t pos = s.find(',');
    cout << "find comma=" << pos << "\n";

    // substr(start, length) — omit length for rest of string
    cout << "substr: " << s.substr(pos + 2) << "\n";

    // replace(pos, count, new_str)
    string r = s;
    r.replace(r.find("World"), 5, "C++");
    cout << "replace: " << r << "\n";

    // transform to uppercase
    string up = s;
    transform(up.begin(), up.end(), up.begin(), ::toupper);
    cout << "upper: " << up << "\n";

    // C++20: starts_with / ends_with
    cout << "starts_with: " << (s.starts_with("Hello") ? "yes" : "no") << "\n";

    return 0;
}
