#include <iostream>
#include <string>
using namespace std;

int main() {
    string first = "Alice", last = "Smith";
    string full = first + " " + last;   // concatenation
    cout << full << endl;
    cout << "Hello, " << full << "!" << endl;

    // Convert to uppercase in place
    string s = "hello";
    for (char& c : s) c = toupper(c);
    cout << "upper: " << s << endl;

    // Count digits in a string
    string mixed = "a1b2c3d4e5";
    int digits = 0;
    for (char c : mixed) if (isdigit(c)) digits++;
    cout << "digits: " << digits << endl;

    return 0;
}
