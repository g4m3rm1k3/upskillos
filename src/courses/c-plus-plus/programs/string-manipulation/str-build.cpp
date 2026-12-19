#include <iostream>
#include <string>
#include <sstream>
#include <vector>
using namespace std;

int main() {
    // + concatenation: creates temporaries — fine for small strings
    string a = "Hello", b = " World";
    cout << "concat: " << a + b << "\n";

    // ostringstream: efficient for building from mixed types
    ostringstream oss;
    oss << "name=" << "Alice" << " score=" << 95;
    cout << "ostringstream: " << oss.str() << "\n";

    // join with delimiter using ostringstream
    vector<string> words = {"one","two","three"};
    ostringstream joined;
    for (size_t i=0; i<words.size(); i++) {
        if (i > 0) joined << ',';
        joined << words[i];
    }
    cout << "join: " << joined.str() << "\n";

    // number ↔ string conversions. to_string always writes six decimals for a double
    cout << "to_string: " << to_string(3.14) << "\n";
    cout << "stoi: " << stoi("42") << "  stod: " << stod("3.14") << "\n";

    return 0;
}
