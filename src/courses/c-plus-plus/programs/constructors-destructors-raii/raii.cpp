#include <iostream>
using namespace std;

class Lock {
    string resource;
public:
    Lock(string r) : resource(r) {
        cout << "acquired " << resource << endl;
    }
    ~Lock() {
        cout << "released " << resource << endl;
    }
};

void doWork() {
    Lock lk("lock");          // acquire
    cout << "doing work..." << endl;
    // even if an exception is thrown here, ~Lock() runs
}                             // lk destroyed: release guaranteed

int main() {
    doWork();
    return 0;
}
