#include <iostream>
#include <memory>
#include <string>
using namespace std;

// PIMPL (Pointer to IMPLementation)
// Header only declares the class — implementation details are hidden
// Benefits: ABI stability, faster compilation, better encapsulation

// --- myclass.h ---
class MyClass {
    struct Impl;              // forward declaration — no details in header
    unique_ptr<Impl> impl_;   // pointer to hidden implementation
public:
    MyClass(string name, int value);
    ~MyClass();
    MyClass(MyClass&&) noexcept;
    MyClass& operator=(MyClass&&) noexcept;
    void process();
    int result() const;
};

// --- myclass.cpp ---
struct MyClass::Impl {
    string name;
    int value;
    int cached_result = 0;
    // Adding new fields here doesn't change MyClass's memory layout
    // Clients don't need to recompile!
};

MyClass::MyClass(string name, int value)
    : impl_(make_unique<Impl>(Impl{move(name), value})) {}
MyClass::~MyClass() = default;
MyClass::MyClass(MyClass&&) noexcept = default;
MyClass& MyClass::operator=(MyClass&&) noexcept = default;

void MyClass::process() { impl_->cached_result = impl_->value * 2; }
int MyClass::result() const { return impl_->cached_result; }

int main() {
    MyClass obj("test", 21);
    obj.process();
    cout << "pimpl: implementation hidden\n";
    cout << "result: " << obj.result() << "\n";
    cout << "abi stable: adding fields doesn't break clients\n";
    cout << "compile time: only header changes matter\n";
    return 0;
}
