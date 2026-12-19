#include <iostream>
#include <string>
using namespace std;

class Widget {
    string name;
    int value;
public:
    Widget(string n)          : name(n), value(0)  { cout << "[" << name << "] constructed\n"; }
    Widget(string n, int v)   : name(n), value(v)  { cout << "[" << name << "] constructed with " << v << "\n"; }
    ~Widget()                                       { cout << "[" << name << "] destructed\n"; }

    int get() const { return value; }
};

int main() {
    Widget a("A");
    {
        Widget b("B", 42);
    }   // b destroyed here (scope end)
    // a destroyed at main's end
    return 0;
}
