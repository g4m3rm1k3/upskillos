#include <iostream>
#include <vector>
#include <functional>
#include <memory>
using namespace std;

// RAII — Resource Acquisition Is Initialization
struct ScopedLock {
    string name;
    ScopedLock(string n) : name(n) {
        cout << "RAII: " << name << " acquired\n";
    }
    ~ScopedLock() {
        cout << name << " released\n";
    }
    ScopedLock(const ScopedLock&) = delete;
    ScopedLock& operator=(const ScopedLock&) = delete;
};

// Observer pattern — decouple event source from handlers
class EventSource {
    vector<function<void(int)>> listeners;
public:
    void subscribe(function<void(int)> fn) { listeners.push_back(fn); }
    void emit(int event) {
        for (auto& fn : listeners) fn(event);
    }
};

int main() {
    { ScopedLock lock("lock"); }   // destructor called at end of scope

    EventSource src;
    src.subscribe([](int v){ cout << "observer notified: " << v << "\n"; });
    src.emit(42);
    src.emit(99);

    return 0;
}
