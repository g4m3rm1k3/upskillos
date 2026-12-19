#include <iostream>
#include <string>
using namespace std;

void process(string& s)  { cout << "lvalue: string&\n"; }
void process(string&& s) { cout << "rvalue: string&&\n"; }

// T&& is a FORWARDING reference when T is deduced
template<typename T>
void wrapper(T&& arg) {
    // arg has a name → it's an lvalue inside wrapper
    // std::forward restores the original value category
    process(forward<T>(arg));
}

int main() {
    string s = "hello";
    process(s);               // lvalue — calls process(string&)
    process(string("hi"));    // rvalue — calls process(string&&)

    wrapper(s);               // T=string& → forwards as lvalue
    wrapper(string("hi"));    // T=string  → forwards as rvalue

    return 0;
}
