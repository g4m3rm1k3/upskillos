#include <iostream>
#include <string>
#include <sstream>
#include <vector>
using namespace std;

vector<string> split(const string& s, char delim) {
    vector<string> result;
    istringstream ss(s);
    string token;
    while (getline(ss, token, delim))
        result.push_back(token);
    return result;
}

int main() {
    // whitespace split with >>
    istringstream iss("hello world foo bar");
    string word;
    cout << "words: ";
    while (iss >> word) cout << word << " ";
    cout << "\n";

    // delimiter split with getline
    auto csv = split("alice,bob,charlie", ',');
    cout << "csv: ";
    for (const auto& t : csv) cout << " " << t;
    cout << "\n";

    // custom delimiter
    auto parts = split("one|two|three", '|');
    cout << "custom split: ";
    for (size_t i=0; i<parts.size(); i++) {
        if (i) cout << "|";
        cout << parts[i];
    }
    cout << "\n";

    return 0;
}
