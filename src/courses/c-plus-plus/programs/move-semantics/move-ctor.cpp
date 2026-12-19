#include <iostream>
using namespace std;

struct Buf {
    int* data;
    string name;
    Buf(string n) : data(new int[100]{}), name(n) { cout << "[" << n << "] born\n"; }
    ~Buf() {
        if (!data) { cout << "[" << name << "] dead (null, skip)\n"; return; }
        cout << "[" << name << "] dead\n";
        delete[] data;
    }
    // Copy: allocate + copy all 100 ints — O(n)
    Buf(const Buf& o) : data(new int[100]), name(o.name + "_copy") {
        for (int i=0; i<100; i++) data[i] = o.data[i];
        cout << "[" << o.name << "] copy -> [" << name << "] born\n";
    }
    // Move: steal pointer, null source — O(1)
    Buf(Buf&& o) noexcept : data(o.data), name(o.name + "_moved") {
        o.data = nullptr;   // prevent double-free in o's destructor
        cout << "[" << o.name << "] move -> [" << name << "] born\n";
    }
};

int main() {
    Buf a("A");
    Buf b = a;              // copy — allocates
    Buf c = std::move(a);   // move — steals, a.data=nullptr
    return 0;
}
