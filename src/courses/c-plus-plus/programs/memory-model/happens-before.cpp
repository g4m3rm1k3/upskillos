#include <iostream>
#include <atomic>
#include <thread>
using namespace std;

atomic<int> x{0}, y{0};
int r1 = 0, r2 = 0;

void thread1() {
    x.store(1, memory_order_seq_cst);   // A
    r1 = y.load(memory_order_seq_cst);  // B
}

void thread2() {
    y.store(1, memory_order_seq_cst);   // C
    r2 = x.load(memory_order_seq_cst);  // D
}

int main() {
    cout << "sequenced-before: within one thread\n";
    cout << "synchronizes-with: across threads via atomic\n";
    cout << "happens-before: transitive closure\n";

    thread t1(thread1), t2(thread2);
    t1.join(); t2.join();

    // seq_cst guarantees: r1==0 && r2==0 is impossible
    // Either A before C or C before A in the total order
    cout << "r1=" << r1 << " r2=" << r2 << " (not both 0)\n";

    return 0;
}
