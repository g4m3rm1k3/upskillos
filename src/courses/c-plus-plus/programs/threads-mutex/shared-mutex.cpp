#include <iostream>
#include <thread>
#include <mutex>
#include <shared_mutex>
#include <vector>
using namespace std;

shared_mutex rw_mtx;
int shared_data = 0;

void reader(int id) {
    shared_lock<shared_mutex> lock(rw_mtx);  // multiple readers allowed
    int val = shared_data;
    cout << "reader " << id << " saw: " << val << "\n";
}

void writer(int val) {
    unique_lock<shared_mutex> lock(rw_mtx);  // exclusive write
    shared_data = val;
    cout << "writer set: " << val << "\n";
}

int main() {
    cout << "readers can read concurrently\n";
    cout << "writer has exclusive access\n";

    writer(42);
    vector<thread> readers;
    for (int i=0; i<3; i++) readers.emplace_back(reader, i);
    for (auto& t : readers) t.join();

    cout << "value: " << shared_data << "\n";

    return 0;
}
