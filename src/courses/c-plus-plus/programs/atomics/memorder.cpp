#include <iostream>
#include <atomic>
#include <thread>
using namespace std;

atomic<int> payload{0};
atomic<bool> ready{false};

void producer() {
    payload.store(42, memory_order_relaxed);
    ready.store(true, memory_order_release);  // release: the payload is written before
}

void consumer() {
    while (!ready.load(memory_order_acquire));  // acquire: so the payload is there
    cout << "data: " << payload.load(memory_order_relaxed) << "\n";
}

int main() {
    cout << "seq_cst: safe\n";
    cout << "acquire-release: safe for single producer\n";
    cout << "relaxed: ordering not guaranteed\n";

    thread prod(producer), cons(consumer);
    prod.join(); cons.join();

    return 0;
}
