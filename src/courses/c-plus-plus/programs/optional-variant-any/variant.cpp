#include <iostream>
#include <variant>
#include <string>
#include <vector>
using namespace std;

int main() {
    // variant: type-safe discriminated union
    using Token = variant<int, string, double>;
    vector<Token> tokens = {42, string("hello"), 3.14};

    // holds_alternative + get: check type then extract
    for (const auto& t : tokens) {
        if (holds_alternative<int>(t))
            cout << "int: " << get<int>(t) << "\n";
        else if (holds_alternative<string>(t))
            cout << "string: " << get<string>(t) << "\n";
        else if (holds_alternative<double>(t))
            cout << "double: " << get<double>(t) << "\n";
    }

    // get with wrong type throws std::bad_variant_access
    Token v = string("world");
    try {
        get<int>(v);
    } catch (const bad_variant_access&) {
        cout << "bad access caught\n";
    }

    // index(): which alternative is active (0=int, 1=string, 2=double)
    cout << "index: " << v.index() << "\n";

    return 0;
}
