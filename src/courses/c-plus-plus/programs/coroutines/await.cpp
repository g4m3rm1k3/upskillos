#include <iostream>
#include <coroutine>
using namespace std;

struct Task {
    struct promise_type {
        int result;
        Task get_return_object() { return Task{handle_type::from_promise(*this)}; }
        suspend_never initial_suspend() { return {}; }   // runs immediately
        suspend_always final_suspend() noexcept { return {}; }
        void return_value(int v) { result = v; }
        void unhandled_exception() { terminate(); }
    };
    using handle_type = coroutine_handle<promise_type>;
    handle_type h;
    ~Task() { if (h) h.destroy(); }

    // Custom awaitable: suspends the coroutine
    struct Suspend {
        bool await_ready() { return false; }          // always suspend
        void await_suspend(coroutine_handle<>) {}     // do nothing (manual resume)
        void await_resume() {}
    };

    int get() { return h.promise().result; }
    void resume() { h.resume(); }
};

Task my_task() {
    cout << "task started\n";
    co_await Task::Suspend{};      // suspend here
    cout << "resumed\n";
    co_return 42;
}

int main() {
    auto t = my_task();
    cout << "suspended — doing other work\n";
    t.resume();
    cout << "task done: " << t.get() << "\n";
    return 0;
}
