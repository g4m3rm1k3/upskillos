#include <iostream>
#include <string>
using namespace std;

int main() {
    // lvalue: has a name, persists
    int x = 42;
    int& lref = x;        // lvalue reference — binds to named variable
    cout << "lvalue: x=" << lref << "\n";

    // rvalue: temporary, no name, about to die
    // int& bad = 5;      // error: can't bind lvalue ref to rvalue
    const int& cr = 5;   // const lvalue ref CAN bind to rvalue (extends lifetime)
    cout << "rvalue: temp is gone\n";

    // rvalue reference &&: binds to temporaries only
    int&& r = 99;         // extends the 99 temporary's lifetime
    cout << "rvalue ref: r=" << r << "\n";

    // std::move: CAST to rvalue ref — doesn't move anything itself
    string s = "hello";
    string s2 = std::move(s);   // move constructor called — s is now empty
    cout << "after move: s='" << s << "'\n";

    return 0;
}
