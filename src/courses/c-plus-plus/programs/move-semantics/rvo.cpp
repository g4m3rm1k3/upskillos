#include <iostream>
#include <string>
#include <utility>
using namespace std;

struct Heavy {
    string name;
    int* data;

    explicit Heavy(string n) : name(std::move(n)), data(new int[1000]{}) {
        cout << name << ": built\n";
    }
    Heavy(Heavy&& o) noexcept : name(o.name + " (moved)"), data(o.data) {
        o.data = nullptr;
        cout << name << ": built by a move\n";
    }
    Heavy(const Heavy&) = delete;
    ~Heavy() {
        cout << name << (data ? ": destroyed, memory freed\n" : ": destroyed, nothing to free\n");
        delete[] data;   // deleting nullptr does nothing
    }
};

Heavy makeRVO() {
    Heavy h("first");      // built directly in the caller's variable
    return h;              // no move, no copy
}

Heavy makeMoved() {
    Heavy h("second");
    return std::move(h);   // WRONG: forces a move that plain "return h;" avoids
}

int main() {
    Heavy a = makeRVO();     // one object from start to end
    cout << "---\n";
    Heavy b = makeMoved();   // two objects, and a move between them
    cout << "---\n";
    return 0;
}
