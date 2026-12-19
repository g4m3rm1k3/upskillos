#include <iostream>
using namespace std;

int main() {
    // Nested loops: multiplication table
    for (int r = 1; r <= 3; r++) {
        for (int c = 1; c <= 3; c++) {
            cout << r * c << " ";
        }
        cout << endl;
    }

    // Inner break only exits the inner loop
    cout << "Primes: ";
    for (int n = 2; n <= 20; n++) {
        bool prime = true;
        for (int d = 2; d * d <= n; d++) {
            if (n % d == 0) { prime = false; break; }
        }
        if (prime) cout << n << " ";
    }
    cout << endl;

    return 0;
}
