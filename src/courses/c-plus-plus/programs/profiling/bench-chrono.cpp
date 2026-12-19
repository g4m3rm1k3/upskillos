#include <iostream>
#include <chrono>
#include <vector>
#include <numeric>
using namespace std;
using namespace chrono;

template<typename F>
long long time_us(F&& f) {
    auto t0 = steady_clock::now();
    f();
    auto t1 = steady_clock::now();
    return duration_cast<microseconds>(t1 - t0).count();
}

int main() {
    vector<int> v(16'000'000);   // 64 MB: too big for the processor's cache
    iota(v.begin(), v.end(), 0);

    long long s1 = 0;
    auto t1 = time_us([&]{
        for (int x : v) s1 += x;
    });
    cout << "sum (loop): " << t1 << "us\n";

    long long s2 = 0;
    auto t2 = time_us([&]{
        s2 = accumulate(v.begin(), v.end(), 0LL);
    });
    cout << "sum (accumulate): " << t2 << "us\n";

    // Both loops below read every element once. Only the order differs.
    const size_t stride = 1024;

    // In order: neighbours arrive in the cache together
    long long s3 = 0;
    auto t3 = time_us([&]{
        for (size_t i = 0; i < v.size(); i++) s3 += v[i];
    });

    // Jumping 1024 elements at a time: nearly every read has to wait for memory
    long long s4 = 0;
    auto t4 = time_us([&]{
        for (size_t start = 0; start < stride; start++)
            for (size_t i = start; i < v.size(); i += stride) s4 += v[i];
    });

    cout << "in order: " << t3 << "us\n";
    cout << "jumping: " << t4 << "us\n";

    // Use the sums, or the compiler may remove the loops that made them
    cout << "same sum: " << (s1 == s2 && s2 == s3 && s3 == s4 ? "yes" : "no") << "\n";

    return 0;
}
