#include <iostream>
#include <string>
using namespace std;

int main() {
    int age;
    cout << "Age: ";
    cin >> age;

    cin.ignore(1000, '\n');   // discard the leftover '\n' before getline

    string name;
    cout << "Name: ";
    getline(cin, name);        // now reads the full line correctly

    cout << "Hello, " << name << ", age " << age << "!" << endl;

    return 0;
}
