#include <iostream>
#include <future>
#include <thread>
using namespace std;

void worker(promise<int> prom) {
    cout << "worker: computing...\n";
    this_thread::sleep_for(chrono::milliseconds(5));
    prom.set_value(99);      // fulfill the promise
    cout << "worker: done\n";
}

int main() {
    promise<int> prom;
    future<int> fut = prom.get_future();

    thread t(worker, move(prom));
    cout << "main: waiting...\n";

    int val = fut.get();     // blocks until promise fulfilled
    cout << "main: got " << val << "\n";

    t.join();
    return 0;
}
