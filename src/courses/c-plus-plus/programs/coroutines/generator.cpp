#include <iostream>
#include <coroutine>
#include <optional>
using namespace std;

template<typename T>
struct Gen {
    struct promise_type {
        optional<T> val;
        Gen get_return_object() { return {coroutine_handle<promise_type>::from_promise(*this)}; }
        suspend_always initial_suspend() { return {}; }
        suspend_always final_suspend() noexcept { return {}; }
        suspend_always yield_value(T v) { val = v; return {}; }
        void return_void() { val.reset(); }
        void unhandled_exception() { terminate(); }
    };
    coroutine_handle<promise_type> h;
    ~Gen() { if (h) h.destroy(); }

    struct Iter {
        coroutine_handle<promise_type> h;
        bool operator!=(nullptr_t) { return !h.done() && h.promise().val.has_value(); }
        Iter& operator++() { h.resume(); return *this; }
        T operator*() { return *h.promise().val; }
    };
    Iter begin() { h.resume(); return {h}; }
    nullptr_t end() { return nullptr; }
};

Gen<int> fibonacci(int limit) {
    int a = 0, b = 1;
    while (a <= limit) {
        co_yield a;
        auto next = a + b; a = b; b = next;
    }
}

int main() {
    cout << "fibonacci:";
    for (int x : fibonacci(40)) cout << " " << x;
    cout << "\n";

    cout << "filtered evens:";
    for (int x : fibonacci(40))
        if (x % 2 == 0) cout << " " << x;
    cout << "\n";

    return 0;
}
