#include <iostream>
#include <string>
using namespace std;

string getGrade(int score) {
    // Guard clauses: reject invalid input first, at low indent
    if (score < 0 || score > 100) {
        return "rejected: out of range";
    }
    // Main logic is flat — no nesting needed
    if (score >= 90) return "A";
    if (score >= 80) return "B";
    if (score >= 70) return "C";
    if (score >= 60) return "D";
    return "F";
}

int main() {
    cout << "Score 110 " << getGrade(110) << endl;
    cout << "Score 85 -> Grade " << getGrade(85) << endl;
    return 0;
}
