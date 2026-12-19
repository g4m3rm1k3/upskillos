#include <iostream>
#include <coroutine>
#include <utility>
using namespace std;

template<typename T>
struct Gen {
    struct promise_type {
        T val{};
        Gen get_return_object() { return Gen{coroutine_handle<promise_type>::from_promise(*this)}; }
        suspend_always initial_suspend() { return {}; }
        suspend_always final_suspend() noexcept { return {}; }
        suspend_always yield_value(T v) { val = v; return {}; }
        void return_void() {}
        void unhandled_exception() { terminate(); }
    };
    coroutine_handle<promise_type> h;

    // One Gen owns one coroutine. Copying the handle would destroy the coroutine twice,
    // so a Gen can only be moved, and the one moved from is left empty.
    explicit Gen(coroutine_handle<promise_type> handle) : h(handle) {}
    Gen(Gen&& other) noexcept : h(exchange(other.h, nullptr)) {}
    Gen(const Gen&) = delete;
    ~Gen() { if (h) h.destroy(); }
    bool next() { h.resume(); return !h.done(); }
    T value() { return h.promise().val; }
};

Gen<int> range(int n) {
    for (int i = 1; i <= n; i++) co_yield i;
}

Gen<int> map_sq(Gen<int> src) {
    while (src.next()) co_yield src.value() * src.value();
}

Gen<int> filter_even(Gen<int> src) {
    while (src.next()) if (src.value() % 2 == 0) co_yield src.value();
}

int main() {
    cout << "pipeline: map then filter\n";
    cout << "result:";
    auto pipeline = filter_even(map_sq(range(6)));
    while (pipeline.next()) cout << " " << pipeline.value();
    cout << "\n";
    cout << "steps executed lazily\n";
    return 0;
}
