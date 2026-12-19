#include <iostream>
#include <thread>
#include <queue>
#include <mutex>
#include <condition_variable>
#include <functional>
#include <future>
#include <vector>
using namespace std;

class ThreadPool {
    vector<thread> workers;
    queue<function<void()>> tasks;
    mutex mtx;
    condition_variable cv;
    bool stopping = false;

public:
    ThreadPool(int n) {
        for (int i = 0; i < n; i++)
            workers.emplace_back([this] {
                while (true) {
                    function<void()> task;
                    { unique_lock<mutex> lock(mtx);
                      cv.wait(lock, [this]{ return stopping || !tasks.empty(); });
                      if (stopping && tasks.empty()) return;
                      task = move(tasks.front()); tasks.pop();
                    }
                    task();
                }
            });
        cout << "pool: " << n << " workers ready\n";
    }

    template<typename F>
    future<invoke_result_t<F>> submit(F f) {
        auto prom = make_shared<promise<invoke_result_t<F>>>();
        auto fut = prom->get_future();
        { lock_guard<mutex> lock(mtx);
          tasks.push([prom, f = move(f)] { prom->set_value(f()); });
        }
        cv.notify_one();
        return fut;
    }

    ~ThreadPool() {
        { lock_guard<mutex> lock(mtx); stopping = true; }
        cv.notify_all();
        for (auto& w : workers) w.join();
    }
};

int main() {
    ThreadPool pool(4);
    vector<future<int>> results;
    cout << "submitted " << 8 << " tasks\n";
    for (int i = 0; i < 8; i++)
        results.push_back(pool.submit([i]{ return i*i; }));

    int count = 0;
    cout << "results:";
    for (auto& f : results) { cout << " " << f.get(); count++; }
    cout << "\n";
    cout << "completed: " << count << "\n";
    return 0;
}
