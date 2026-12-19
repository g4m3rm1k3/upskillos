#include <iostream>
#include <any>
#include <string>
#include <vector>
using namespace std;

int main() {
    // any: stores any single value, type-erased
    any a = 42;
    cout << "holds int: " << any_cast<int>(a) << "\n";
    cout << "has value: " << (a.has_value() ? "yes" : "no") << "\n";

    // reassign to different type
    a = string("hello");
    cout << "holds string: " << any_cast<string>(a) << "\n";

    // wrong-type cast throws bad_any_cast
    try {
        any_cast<int>(a);
    } catch (const bad_any_cast&) {
        cout << "bad_any_cast caught\n";
    }

    // type(): which type is inside. name() gives the compiler's own spelling of it:
    // g++ writes string as the long name you see printed
    cout << "type: " << a.type().name() << "\n";

    // Pointer cast: returns nullptr instead of throwing
    auto* p = any_cast<string>(&a);
    cout << "any_cast pointer: " << (p ? "safe" : "null") << "\n";

    return 0;
}
