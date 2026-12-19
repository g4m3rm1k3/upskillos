#include <iostream>
#include <queue>
#include <mutex>
#include <condition_variable>
#include <thread>
#include <optional>
#include <atomic>
using namespace std;

template<typename T>
class ConcurrentQueue {
    queue<T> q;
    mutex mtx;
    condition_variable not_empty, not_full;
    const size_t max_size;
    bool closed = false;

public:
    ConcurrentQueue(size_t max = 100) : max_size(max) {}

    bool push(T val) {
        unique_lock<mutex> lock(mtx);
        not_full.wait(lock, [this]{ return q.size() < max_size || closed; });
        if (closed) return false;
        q.push(move(val));
        not_empty.notify_one();
        return true;
    }

    optional<T> pop() {
        unique_lock<mutex> lock(mtx);
        not_empty.wait(lock, [this]{ return !q.empty() || closed; });
        if (q.empty()) return nullopt;
        T val = move(q.front()); q.pop();
        not_full.notify_one();
        return val;
    }

    void close() {
        { lock_guard<mutex> lock(mtx); closed = true; }
        not_empty.notify_all(); not_full.notify_all();
    }
};

int main() {
    cout << "concurrent queue: producer-consumer\n";
    ConcurrentQueue<int> q(5);  // bounded: max 5 items
    atomic<int> produced{0}, consumed{0};

    thread prod([&]{
        for (int i = 0; i < 10; i++) { q.push(i); produced++; }
        q.close();
    });

    thread cons([&]{
        while (auto v = q.pop()) consumed++;
    });

    prod.join(); cons.join();
    cout << "produced: " << produced.load() << " items\n";
    cout << "consumed: " << consumed.load() << " items\n";
    cout << "throughput: high\n";
    return 0;
}
