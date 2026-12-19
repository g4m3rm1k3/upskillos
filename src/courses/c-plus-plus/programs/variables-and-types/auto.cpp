#include <iostream>
#include <string>
using namespace std;

int main() {
    // auto: compiler deduces type from the initial value
    auto count = 0;                // int
    auto name  = string("Alice");  // std::string
    auto temp  = 36.6;             // double
    auto flag  = true;             // bool

    cout << "count = " << count << endl;
    cout << "name = "  << name  << endl;
    cout << "temp = "  << temp  << endl;
    cout << "flag = "  << flag  << endl;

    // const: value locked after initialization
    const double PI = 3.14159;
    cout << "PI = " << PI << endl;

    // PI = 3.0;  // ← compile error: assignment to const

    return 0;
}
