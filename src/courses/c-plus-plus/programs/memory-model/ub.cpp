#include <iostream>
#include <atomic>
#include <thread>
using namespace std;

int main() {
    cout << "signed overflow: UB (use unsigned or check)\n";
    // int x = INT_MAX; x++;  // UB — don't do this

    cout << "null deref: UB\n";
    // int* p = nullptr; *p = 1;  // UB

    cout << "out-of-bounds: UB\n";
    // int arr[3]; arr[5] = 1;  // UB

    cout << "atomic ops: well-defined\n";
    atomic<int> a{0};
    thread t1([&]{ a.fetch_add(1, memory_order_relaxed); });
    thread t2([&]{ a.fetch_add(1, memory_order_relaxed); });
    t1.join(); t2.join();
    cout << "result: " << a.load() << "\n";  // always 2 — defined

    // Data race on plain int: UB — compiler may optimize away the write
    // int counter = 0;
    // thread bad([&]{ counter++; });  // UB with concurrent reads

    return 0;
}
