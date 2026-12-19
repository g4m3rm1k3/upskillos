#include <iostream>
#include <regex>
#include <string>
using namespace std;

int main() {
    // regex_replace: replace first or all matches
    string phone = "Call 555-867-5309 for details";
    string redacted = regex_replace(phone,
        regex(R"(\d{3}-\d{3}-\d{4})"), "[PHONE]");
    cout << "redacted: " << redacted << "\n";

    // Replace with back-reference: keep first char, replace rest with *
    string s = "hello world";
    string censored = regex_replace(s,
        regex(R"((\w)(\w+))"), "$1***");
    cout << "censor: " << censored << "\n";

    // Replace ALL occurrences (regex_replace replaces all by default)
    string emails = "alice@test.com and bob@work.org";
    string noEmails = regex_replace(emails,
        regex(R"([\w.]+@[\w.]+)"), "[EMAIL]");
    cout << "all emails: " << noEmails << "\n";

    // Reformat a date: YYYY-MM-DD → DD/MM/YYYY
    string date = "2024-03-15";
    string reformatted = regex_replace(date,
        regex(R"((\d{4})-(\d{2})-(\d{2}))"), "$3/$2/$1");
    cout << "reformat date: " << reformatted << "\n";

    return 0;
}
