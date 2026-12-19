#include <iostream>
#include <atomic>
#include <thread>
using namespace std;

atomic<bool> flag1{false}, flag2{false};
int data1 = 0, data2 = 0;

void produce() {
    data1 = 99;                              // (1)
    flag1.store(true, memory_order_release); // (2) — (1) visible before (2)
}

void consume() {
    while (!flag1.load(memory_order_acquire)); // (3) — waits for (2)
    // (4) happens after (3) acquires — so sees data1=99
    cout << "data1: " << data1 << "\n";        // guaranteed: 99
}

int main() {
    cout << "store-load reordering: possible on non-seq_cst\n";
    cout << "acquire-release prevents it\n";
    cout << "seq_cst: total order on all operations\n";

    thread t1(produce), t2(consume);
    t1.join(); t2.join();

    return 0;
}
