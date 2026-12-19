#include <iostream>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

int main() {
    // stringstream as a string-to-stream parser
    string sentence = "hello world foo bar";
    stringstream parser(sentence);
    string word;
    cout << "tokens: ";
    while (parser >> word) cout << word << " ";
    cout << "\n";

    // stringstream as a string builder
    stringstream builder;
    int score = 42;
    string name = "Alice";
    builder << "score=" << score << " name=" << name;
    cout << "built: " << builder.str() << "\n";

    return 0;
}
