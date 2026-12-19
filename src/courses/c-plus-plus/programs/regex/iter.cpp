#include <iostream>
#include <regex>
#include <string>
#include <vector>
using namespace std;

int main() {
    // sregex_iterator: find ALL matches in a string
    string text = "alice@test.com and bob@work.org";
    regex emailRx(R"([\w.]+@[\w.]+)");
    cout << "emails: ";
    for (sregex_iterator it(text.begin(), text.end(), emailRx), end;
         it != end; ++it)
        cout << (*it)[0] << " ";
    cout << "\n";

    // Collect all matches into a vector
    string sentence = "hello world foo";
    regex wordRx(R"(\w+)");
    vector<string> words;
    for (sregex_iterator it(sentence.begin(), sentence.end(), wordRx), end;
         it != end; ++it)
        words.push_back((*it)[0]);
    cout << "words: ";
    for (const auto& w : words) cout << w << " ";
    cout << "\n";

    // sregex_token_iterator: split on delimiter
    string csv = "one,two,three";
    regex comma(R"(,)");
    cout << "tokens: ";
    for (sregex_token_iterator it(csv.begin(), csv.end(), comma, -1), end;
         it != end; ++it)
        cout << *it << " ";
    cout << "\n";

    cout << "count: " << words.size() << "\n";

    return 0;
}
