#include <iostream>
#include <future>
#include <thread>
#include <functional>
using namespace std;

int main() {
    // packaged_task wraps a callable — future tracks its return value
    packaged_task<int(int)> task([](int x) {
        cout << "thread: running task\n";
        return x * x;
    });

    future<int> fut = task.get_future();
    cout << "task created\n";

    thread t(move(task), 5);   // move task into thread
    t.join();

    cout << "result: " << fut.get() << "\n";

    return 0;
}
