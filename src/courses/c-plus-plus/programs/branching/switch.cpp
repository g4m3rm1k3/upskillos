#include <iostream>
#include <string>
using namespace std;

int main() {
    int day = 3;
    string name;

    switch (day) {
        case 1:  name = "Monday";    break;
        case 2:  name = "Tuesday";   break;
        case 3:  name = "Wednesday"; break;
        case 4:  name = "Thursday";  break;
        case 5:  name = "Friday";    break;
        default: name = "Weekend";   break;
    }

    cout << "Day " << day << " = " << name << endl;
    return 0;
}
