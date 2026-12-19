#include <iostream>
#include <chrono>
using namespace std;

// Virtual dispatch: runtime overhead
struct VBase {
    virtual int compute(int x) = 0;
    virtual ~VBase() = default;
};
struct VImpl : VBase {
    int compute(int x) override { return x * x; }
};

// CRTP: compile-time dispatch, zero overhead
template<typename D>
struct CBase {
    int compute(int x) { return static_cast<D*>(this)->doCompute(x); }
};
struct CImpl : CBase<CImpl> {
    int doCompute(int x) { return x * x; }
};

int main() {
    VImpl vi; cout << "virtual call: " << vi.compute(10) << "\n";
    CImpl ci; cout << "CRTP call: " << ci.compute(10) << "\n";

    // Timing comparison (conceptual)
    cout << "virtual ~1ns overhead per call\n";
    cout << "CRTP: zero overhead (inlined)\n";

    // LIMITATION: CRTP can't be used polymorphically with a common base pointer
    // VBase* ptr = &vi;  ptr->compute(10);  // virtual allows this
    // CBase<?>* ptr = &ci;  // impossible — no common non-template base

    return 0;
}
