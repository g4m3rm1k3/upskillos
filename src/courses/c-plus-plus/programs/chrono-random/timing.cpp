#include <iostream>
#include <chrono>
using namespace std;
using namespace chrono;

int main() {
    // steady_clock: monotonic, never goes backward — use for timing
    auto start = steady_clock::now();
    volatile long long x = 0;
    for (int i=0; i<1000000; i++) x += i;
    auto end = steady_clock::now();

    // duration_cast: convert between time units
    auto ms = duration_cast<milliseconds>(end - start).count();
    cout << "loop took: ~" << ms << " ms\n";

    // Constructing durations explicitly
    auto d = milliseconds(1500);
    cout << "duration: " << d.count() << " ms\n";

    // Convert to different units
    auto secs = duration<double>(d);
    cout << "in seconds: " << secs.count() << "\n";

    auto ns = duration_cast<nanoseconds>(d);
    cout << "nanoseconds: " << ns.count() << "\n";

    return 0;
}
