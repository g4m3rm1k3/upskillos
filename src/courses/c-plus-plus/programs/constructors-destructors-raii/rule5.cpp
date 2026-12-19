#include <iostream>
using namespace std;

class UniqueArray {
    int* data;
    int  size;
public:
    UniqueArray(int sz) : data(new int[sz]), size(sz) { cout << "constructed\n"; }

    // Move constructor: steal the data, leave source in valid-but-empty state
    UniqueArray(UniqueArray&& o) noexcept : data(o.data), size(o.size) {
        o.data = nullptr; o.size = 0;
        cout << "move constructed — source emptied\n";
    }

    // Rule of Five: also need copy ctor, copy assignment, move assignment
    UniqueArray(const UniqueArray&) = delete;           // no copies allowed
    UniqueArray& operator=(const UniqueArray&) = delete;

    ~UniqueArray() {
        delete[] data;   // safe: delete nullptr is a no-op
        cout << "destructed\n";
    }
};

int main() {
    UniqueArray a(5);
    UniqueArray b = move(a);   // move: a is now empty
    return 0;
}
