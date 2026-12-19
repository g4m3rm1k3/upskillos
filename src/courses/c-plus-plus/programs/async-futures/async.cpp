#include <iostream>
#include <future>
#include <chrono>
using namespace std;

int heavy_compute(int x) {
    this_thread::sleep_for(chrono::milliseconds(10));
    return x * x;
}

int main() {
    cout << "launched async task\n";

    // launch::async — runs in a new thread immediately
    future<int> f = async(launch::async, heavy_compute, 6);

    // Do other work while it runs...
    this_thread::sleep_for(chrono::milliseconds(5));

    int result = f.get();  // blocks until ready
    cout << "result: " << result << "\n";
    cout << "elapsed: fast (ran concurrently)\n";

    return 0;
}
