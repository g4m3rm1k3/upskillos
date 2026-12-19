#include <iostream>
#include <stdexcept>
using namespace std;

class Lock {
public:
    Lock()  { cout << "Lock acquired\n"; }
    ~Lock() { cout << "Lock released\n"; }  // runs even on exception
};

void doWork() {
    Lock lk;
    cout << "work in progress...\n";
    throw runtime_error("something went wrong");
    // Lock destructor still runs — stack unwinding guarantees it
}

int main() {
    try {
        doWork();
    } catch (const exception& e) {
        cout << "Caught: " << e.what() << "\n";
    }
    return 0;
}
