#include <iostream>
#include <thread>
#include <atomic>
using namespace std;

atomic<int> safe_counter{0};
int unsafe_counter = 0;   // data race if accessed from multiple threads

void bump_safe() {
    for (int i = 0; i < 1000; i++)
        safe_counter.fetch_add(1, memory_order_relaxed);
}

void bump_unsafe() {
    for (int i = 0; i < 1000; i++)
        unsafe_counter++;   // TSan: data race on unsafe_counter
}

int main() {
    cout << "TSan catches data races\n";

    thread t1(bump_safe), t2(bump_safe);
    t1.join(); t2.join();
    cout << "safe atomic: " << safe_counter << "\n";

    // Don't run the unsafe version under TSan:
    // thread t3(bump_unsafe), t4(bump_unsafe);
    // t3.join(); t4.join();
    cout << "unsafe int (TSan would flag this): avoid\n";

    return 0;
}
// Compile: g++ -fsanitize=thread -g main.cpp
