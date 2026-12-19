#include <iostream>
using namespace std;

class Counter {
    int value;
public:
    Counter() : value(0) {}   // initializer list

    void increment() { value++; }         // non-const: modifies state
    int  get() const { return value; }    // const: safe on const objects
    void reset()     { value = 0; }
};

void printCounter(const Counter& c) {
    // c.increment();  // ERROR: can't call non-const on const ref
    cout << "value (const ref): " << c.get() << endl;
}

int main() {
    Counter c;
    cout << "Counter: " << c.get() << endl;
    c.increment();
    cout << "after increment: " << c.get() << endl;
    printCounter(c);
    return 0;
}
