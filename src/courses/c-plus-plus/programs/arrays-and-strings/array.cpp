#include <iostream>
using namespace std;

int main() {
    int scores[5] = {85, 92, 78, 95, 88};

    for (int i = 0; i < 5; i++) cout << scores[i] << " ";
    cout << endl;

    int highest = scores[0];
    double total = 0;
    for (int i = 0; i < 5; i++) {
        if (scores[i] > highest) highest = scores[i];
        total += scores[i];
    }
    cout << "Highest: " << highest << endl;
    cout << "Average: " << total / 5 << endl;

    return 0;
}
