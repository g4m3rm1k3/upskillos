#include <iostream>
using namespace std;

void doubleByVal(int x) { x *= 2; }    // copy — caller unchanged
void doubleByRef(int& x) { x *= 2; }  // reference — caller modified

int main() {
    int a = 7;
    doubleByVal(a);
    cout << "after val: a=" << a << " (unchanged)" << endl;

    int b = 7;
    doubleByRef(b);
    cout << "after ref: b=" << b << " (modified)" << endl;

    return 0;
}
