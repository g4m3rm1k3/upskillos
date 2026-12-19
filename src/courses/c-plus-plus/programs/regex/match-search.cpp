#include <iostream>
#include <regex>
#include <string>
using namespace std;

int main() {
    // regex_match: ENTIRE string must match the pattern
    regex wordDigits(R"(\w+\d+)");
    cout << "match 'hello123': "
         << (regex_match("hello123", wordDigits) ? "yes" : "no") << "\n";
    cout << "match 'hello 123': "
         << (regex_match("hello 123", wordDigits) ? "yes" : "no") << "\n";

    // regex_search: find FIRST match anywhere in the string
    string text = "Contact us at user@example.com for info";
    regex emailRx(R"([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})");
    smatch m;
    if (regex_search(text, m, emailRx))
        cout << "search found: " << m[0] << "\n";

    string plain = "no email here";   // smatch points into the string, so it must outlive the match
    if (!regex_search(plain, m, emailRx))
        cout << "search 'no email': not found\n";

    return 0;
}
