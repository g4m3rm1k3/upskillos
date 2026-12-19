#include <iostream>
#include <atomic>
#include <thread>
using namespace std;

atomic<int> counter{0};
atomic<bool> flag{false};

void bump(int n) {
    for (int i = 0; i < n; i++)
        counter.fetch_add(1, memory_order_relaxed);
}

int main() {
    thread t1(bump, 500), t2(bump, 500);
    t1.join(); t2.join();
    cout << "counter: " << counter.load() << "\n";

    flag.store(true);
    cout << "flag: " << flag.load() << "\n";

    atomic<int> x{42};
    cout << "loaded: " << x.load(memory_order_seq_cst) << "\n";

    return 0;
}
