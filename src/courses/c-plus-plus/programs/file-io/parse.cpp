#include <iostream>
#include <fstream>
#include <sstream>
#include <string>
using namespace std;

int main() {
    // Write the file first, so there is something to read
    {
        ofstream out("students.txt");
        out << "Alice,95,3.9\nBob,82,3.2\nCharlie,71,2.8\n";
    }   // out is closed here, and everything is on disk

    ifstream in("students.txt");
    string line;
    while (getline(in, line)) {
        stringstream ss(line);
        string name, scoreStr, gpaStr;
        getline(ss, name,     ',');   // read up to comma
        getline(ss, scoreStr, ',');
        getline(ss, gpaStr,   ',');

        int    score = stoi(scoreStr);
        double gpa   = stod(gpaStr);
        cout << name << " score=" << score << " gpa=" << gpa << "\n";
    }
    return 0;
}
