#include <iostream>
#include <string>
using namespace std;

int main() {
    string s = "Hello, World!";
    cout << s << endl;
    cout << "length: " << s.length() << endl;
    cout << "char at 7: " << s[7] << endl;

    // substr(start, length)
    cout << "substr: " << s.substr(7, 5) << endl;

    // find returns index, or string::npos if not found
    size_t pos = s.find("World");
    cout << "found at: " << pos << endl;

    return 0;
}
