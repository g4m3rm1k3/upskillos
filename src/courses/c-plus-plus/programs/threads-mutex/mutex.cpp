#include <iostream>
#include <thread>
#include <mutex>
#include <vector>
using namespace std;

mutex mtx;
int counter = 0;

void increment(int n) {
    for (int i=0; i<n; i++) {
        lock_guard<mutex> lock(mtx);  // RAII: locks on construction, unlocks on destruction
        counter++;
    }
}

int main() {
    counter = 0;
    vector<thread> threads;
    for (int i=0; i<10; i++)
        threads.emplace_back(increment, 100);
    for (auto& t : threads) t.join();

    cout << "final counter: " << counter << "\n";

    // Without mutex: data race — counter++ is NOT atomic
    // Read value → add 1 → write back: another thread can read between steps
    cout << "without mutex: wrong (data race)\n";
    cout << "with mutex: correct\n";

    return 0;
}
