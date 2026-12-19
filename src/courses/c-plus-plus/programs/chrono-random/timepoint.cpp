#include <iostream>
#include <chrono>
#include <ctime>
using namespace std;
using namespace chrono;

int main() {
    // time_point: a point in time on a specific clock
    auto now = system_clock::now();
    auto epochMs = duration_cast<milliseconds>(now.time_since_epoch()).count();
    cout << "now (epoch ms): " << epochMs << "\n";

    // Arithmetic: time_point + duration = time_point
    auto future = now + seconds(10);
    auto diff = duration_cast<seconds>(future - now).count();
    cout << "diff in seconds: " << diff << "\n";

    // system_clock: maps to wall-clock time — can be adjusted
    cout << "system_clock: wall-clock time\n";

    // steady_clock: monotonic — never goes backward
    // Use for benchmarking (not affected by NTP or DST)
    cout << "steady_clock: monotonic — no calendar\n";

    return 0;
}
