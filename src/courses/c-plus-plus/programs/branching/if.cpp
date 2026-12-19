#include <iostream>
using namespace std;

int main() {
    int score = 85;
    cout << "Score: " << score << endl;

    string grade;
    if      (score >= 90) grade = "A";
    else if (score >= 80) grade = "B";
    else if (score >= 70) grade = "C";
    else if (score >= 60) grade = "D";
    else                  grade = "F";

    cout << "Grade: " << grade << endl;

    string result = (score >= 60) ? "yes" : "no";
    cout << "Passed: " << result << endl;

    return 0;
}
