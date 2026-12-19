#include <iostream>
#include <memory>
#include <vector>
using namespace std;

struct Widget {
    Widget()  { cout << "Widget created\n";  }
    ~Widget() { cout << "Widget destroyed\n"; }
    void use() const { cout << "Widget used\n"; }
};

// Function that borrows — takes raw pointer (doesn't own)
void borrow(const Widget* w) { w->use(); }

// Function that takes shared ownership
void share(shared_ptr<Widget> w) { w->use(); }

int main() {
    auto w = make_unique<Widget>();
    borrow(w.get());   // pass raw pointer — no ownership transfer
    // w is still the owner
    return 0;
}
