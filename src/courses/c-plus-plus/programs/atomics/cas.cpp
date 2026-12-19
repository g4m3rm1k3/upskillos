#include <iostream>
#include <atomic>
#include <thread>
using namespace std;

atomic<int> val{0};

void cas_loop(int target) {
    int expected = val.load();
    while (!val.compare_exchange_weak(expected, target)) {
        // expected updated to current val on failure — retry
    }
}

int main() {
    int exp = 0;
    bool ok = val.compare_exchange_strong(exp, 1);
    cout << "CAS succeeded: old=" << exp << " new=" << val.load() << "\n";

    exp = 1;
    ok = val.compare_exchange_strong(exp, 99);
    cout << "CAS failed: expected=" << 1 << " actual=" << exp << "\n";

    // CAS loop: multiple threads racing to set val
    val = 0;
    thread t1(cas_loop, 5), t2(cas_loop, 5);
    t1.join(); t2.join();
    cout << "final: " << val.load() << "\n";

    return 0;
}
