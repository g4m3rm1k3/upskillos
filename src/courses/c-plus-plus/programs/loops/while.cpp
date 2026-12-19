#include <iostream>
using namespace std;

int main() {
    // while: repeat while condition is true
    int i = 1;
    while (i <= 5) {
        cout << i << " ";
        i++;      // must advance — or infinite loop
    }
    cout << endl;

    // Accumulate a sum
    int sum = 0, j = 1;
    while (j <= 10) { sum += j; j++; }
    cout << "Sum 1..10 = " << sum << endl;

    return 0;
}
