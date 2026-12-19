#include <iostream>
#include <fstream>
#include <string>
using namespace std;

int main() {
    // Start with a file of two lines
    {
        ofstream out("students.txt");
        out << "Alice,95,3.9\nBob,82,3.2\n";
    }

    // ios::app — opens at end, doesn't truncate existing content
    {
        ofstream out("students.txt", ios::app);
        out << "Diana,88,3.6\n";
        cout << "appended Diana\n";
    }

    // Count lines to verify
    ifstream in("students.txt");
    string line;
    int count = 0;
    while (getline(in, line)) count++;
    cout << "lines: " << count << "\n";

    return 0;
}
