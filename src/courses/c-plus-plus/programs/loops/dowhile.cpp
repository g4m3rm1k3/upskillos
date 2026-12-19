#include <iostream>
using namespace std;

int main() {
    // break exits the loop; continue skips to next iteration
    cout << "Skipping evens, stopping at 7: ";
    for (int k = 1; k <= 10; k++) {
        if (k == 7)      break;     // exit entirely
        if (k % 2 == 0)  continue;  // skip even numbers
        cout << k << " ";
    }
    cout << endl;

    // do-while: body always runs at least once
    int attempt = 0;
    do {
        attempt++;
        cout << "Attempt " << attempt << endl;
    } while (attempt < 3);

    return 0;
}
