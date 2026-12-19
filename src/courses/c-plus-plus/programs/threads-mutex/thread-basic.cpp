#include <iostream>
#include <thread>
#include <chrono>
using namespace std;

void worker(string name) {
    cout << "thread " << name << ": hello\n";
    this_thread::sleep_for(chrono::milliseconds(1));
}

int main() {
    cout << "main: start\n";

    // Create threads — start immediately
    thread tA(worker, "A");
    thread tB(worker, "B");

    // join: wait for the thread to finish
    tA.join();
    tB.join();

    cout << "main: both done\n";

    // Thread IDs and hardware concurrency
    cout << "hardware threads: " << thread::hardware_concurrency() << "\n";

    return 0;
}
