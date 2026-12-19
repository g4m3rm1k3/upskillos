#include <iostream>
#include <vector>
#include <stdexcept>
using namespace std;

void safe_op() noexcept {
    // Promises: this function never throws
    // If it does throw: std::terminate() is called immediately
    // Used for: destructors, move constructors, swap
}

struct FastBuf {
    vector<int> data;

    FastBuf() = default;

    // noexcept move ctor: vector can use move instead of copy when reallocating
    FastBuf(FastBuf&& other) noexcept : data(move(other.data)) {}

    // noexcept swap: required for efficient standard algorithms
    void swap(FastBuf& other) noexcept {
        data.swap(other.data);
    }
};

int main() {
    vector<FastBuf> v;
    for (int i = 0; i < 5; i++) {
        FastBuf b; b.data = {i};
        v.push_back(move(b));   // move ctor called — fast because noexcept
    }
    cout << "noexcept move: vector grew efficiently\n";

    FastBuf a, b;
    a.data = {1, 2}; b.data = {3, 4};
    a.swap(b);
    cout << "noexcept swap: O(1)\n";

    // std::terminate if noexcept function throws:
    // auto bad = []() noexcept { throw runtime_error("oops"); };
    // bad();  // terminate!
    cout << "terminates on throw in noexcept\n";

    return 0;
}
