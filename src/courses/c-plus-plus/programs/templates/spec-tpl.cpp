#include <iostream>
#include <string>
using namespace std;

// Generic template
template<typename T>
void print(const T& val) {
    cout << "generic print: " << val << endl;
}

// Specialization for string — different behavior for strings
template<>
void print<string>(const string& val) {
    cout << "print<string>: \"" << val << "\" (length " << val.length() << ")" << endl;
}

int main() {
    print(42);
    print(3.14);
    print(string("hello"));   // uses the specialization
    return 0;
}
