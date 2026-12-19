#include <iostream>
using namespace std;

class Buffer {
    int* data;
    int  size;
    string name;
public:
    Buffer(int sz, string n) : data(new int[sz]), size(sz), name(n) {
        for (int i=0; i<sz; i++) data[i] = 0;
        cout << "[" << name << "] constructed\n";
    }
    // Deep copy constructor — own copy of data
    Buffer(const Buffer& o) : data(new int[o.size]), size(o.size), name(o.name+"_copy") {
        for (int i=0; i<size; i++) data[i] = o.data[i];
        cout << "[" << name << "] deep copy\n";
    }
    ~Buffer() { delete[] data; cout << "[" << name << "] destructed\n"; }

    void set(int i, int v) { if(i<size) data[i]=v; }
    int  get(int i) const  { return data[i]; }
};

int main() {
    Buffer buf(3, "buf");
    buf.set(0, 10);
    Buffer copy = buf;        // invokes copy constructor
    cout << "buf[0]=" << buf.get(0) << " buf_copy[0]=" << copy.get(0) << "\n";
    buf.set(0, 99);           // change buf — copy should be unaffected
    cout << "after buf[0]=99: buf[0]=" << buf.get(0) << " buf_copy[0]=" << copy.get(0) << "\n";
    return 0;
}
