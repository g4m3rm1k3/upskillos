#include <iostream>
#include <thread>
#include <queue>
#include <mutex>
#include <condition_variable>
#include <optional>
using namespace std;

template<typename T>
struct Channel {
    queue<optional<T>> q;
    mutex mtx;
    condition_variable cv;

    void send(T val) {
        { lock_guard lock(mtx); q.push(move(val)); }
        cv.notify_one();
    }

    void close() {
        { lock_guard lock(mtx); q.push(nullopt); }
        cv.notify_one();
    }

    optional<T> recv() {
        unique_lock lock(mtx);
        cv.wait(lock, [this]{ return !q.empty(); });
        auto val = move(q.front()); q.pop();
        return val;
    }
};

int main() {
    cout << "pipeline: stage1 → stage2 → stage3\n";
    Channel<int> ch1, ch2;

    thread stage1([&]{
        for (int i = 1; i <= 5; i++) ch1.send(i);
        ch1.close();
    });

    thread stage2([&]{
        while (auto v = ch1.recv()) ch2.send(*v * 2);
        ch2.close();
    });

    thread stage3([&]{
        cout << "processed:";
        while (auto v = ch2.recv()) cout << " " << *v;
        cout << "\n";
    });

    stage1.join(); stage2.join(); stage3.join();
    cout << "done\n";
    return 0;
}
