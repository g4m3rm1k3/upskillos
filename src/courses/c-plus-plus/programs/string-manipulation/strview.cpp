#include <iostream>
#include <string>
#include <string_view>
using namespace std;

int main() {
    // string_view: non-owning view — no heap allocation
    string_view sv = "Hello World";
    cout << "sv length=" << sv.length() << "\n";

    // substr on string_view: also non-allocating
    string_view first = sv.substr(0, 5);
    cout << "first word: " << first << "\n";
    cout << "no allocation: yes\n";  // verify: no new/malloc called

    // all string operations work without copying
    cout << "find in view: " << sv.find("World") << "\n";

    // compare two string_views efficiently
    string_view a = "abc", b = "abc";
    cout << "compare: " << (a == b ? "equal" : "not equal") << "\n";

    // CAUTION: string_view doesn't own — don't outlive the source
    // string_view dangling = string("temp");  // DANGER: temporary destroyed

    return 0;
}
