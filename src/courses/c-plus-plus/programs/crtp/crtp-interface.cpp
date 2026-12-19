#include <iostream>
#include <string>
using namespace std;

// CRTP mixin: add interface without virtual
template<typename Derived>
class Iterable {
public:
    void forEach(auto fn) {
        auto& d = static_cast<Derived&>(*this);
        for (int i = 0; i < d.size(); i++)
            fn(d.at(i));
    }
};

struct IntArray : Iterable<IntArray> {
    int data[3] = {10, 20, 30};
    int at(int i) const { return data[i]; }
    int size() const { return 3; }
};

// Each class that inherits gets its own counter, because CallCounter<A> and
// CallCounter<B> are two different classes
template<typename Derived>
struct CallCounter {
    static int calls;
    void onCall() { ++calls; }
};
template<typename D> int CallCounter<D>::calls = 0;

struct MyClass : CallCounter<MyClass> {
    void foo() { onCall(); cout << "foo\n"; }
    void bar() { onCall(); cout << "bar\n"; }
};

int main() {
    // forEach without virtual dispatch
    IntArray arr;
    arr.forEach([](int x){ cout << "element: " << x << "\n"; });

    MyClass obj;
    obj.foo(); obj.bar();
    cout << "MyClass calls: " << MyClass::calls << "\n";

    return 0;
}
