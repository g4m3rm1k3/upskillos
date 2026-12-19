#include <iostream>
#include <stdexcept>
#include <vector>
using namespace std;

int main() {
    // out_of_range — for index/key violations
    try {
        vector<int> v = {1,2,3};
        if (10 >= v.size()) throw out_of_range("index 10 >= size 3");
    } catch (const out_of_range& e) {
        cout << "out_of_range: " << e.what() << "\n";
    }

    // runtime_error — for errors detected at runtime
    try {
        throw runtime_error("connection failed");
    } catch (const runtime_error& e) {
        cout << "runtime_error: " << e.what() << "\n";
    }

    // catch std::exception — catches all standard exceptions.
    // The text of bad_alloc is chosen by the compiler: g++ says "std::bad_alloc"
    try {
        throw bad_alloc();
    } catch (const exception& e) {
        cout << "bad_alloc or other: " << e.what() << "\n";
    }

    return 0;
}
