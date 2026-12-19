#include <iostream>
using namespace std;

int main() {
    int arr[] = {10, 20, 30, 40, 50};

    // arr[i] and *(arr + i) are identical
    cout << "arr[0]=" << arr[0]
         << " arr[1]=" << arr[1]
         << " arr[2]=" << arr[2] << endl;

    // Walk the array using a pointer
    int* p = arr;
    cout << "via pointer: ";
    for (int i = 0; i < 5; i++) {
        cout << *(p + i) << " ";
    }
    cout << endl;

    return 0;
}
