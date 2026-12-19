#include <iostream>
#include <coroutine>
using namespace std;

struct Generator {
    struct promise_type {
        int current;
        Generator get_return_object() { return Generator{handle_type::from_promise(*this)}; }
        suspend_always initial_suspend() { return {}; }
        suspend_always final_suspend() noexcept { return {}; }
        suspend_always yield_value(int v) { current = v; return {}; }
        void return_void() {}
        void unhandled_exception() { terminate(); }
    };
    using handle_type = coroutine_handle<promise_type>;
    handle_type h;
    ~Generator() { if (h) h.destroy(); }

    int next() {
        h.resume();
        return h.promise().current;
    }
    bool done() { return h.done(); }
};

Generator count_up(int n) {
    for (int i = 1; i <= n; i++)
        co_yield i;
}

int main() {
    auto gen = count_up(3);
    cout << "generator created\n";
    cout << "first: " << gen.next() << "\n";
    cout << "second: " << gen.next() << "\n";
    cout << "third: " << gen.next() << "\n";
    cout << "done\n";
    return 0;
}
