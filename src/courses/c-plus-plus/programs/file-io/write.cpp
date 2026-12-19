#include <iostream>
#include <fstream>
using namespace std;

int main() {
    // ofstream: write text file — RAII closes it when scope ends
    {
        ofstream out("students.txt");
        if (!out) { cerr << "Cannot create file\n"; return 1; }
        out << "Alice,92,3.8\n";
        out << "Bob,87,3.5\n";
        out << "Charlie,95,3.9\n";
        cout << "wrote 3 lines\n";
    }   // file closed automatically

    // ifstream: read line by line
    cout << "--- reading back ---\n";
    ifstream in("students.txt");
    string line;
    while (getline(in, line)) cout << line << "\n";

    return 0;
}
