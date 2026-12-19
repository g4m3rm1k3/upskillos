#include <iostream>
#include <vector>
#include <cmath>
using namespace std;

[[nodiscard]] int compute(int x) {
    return x * x + 2 * x + 1;   // (x+1)^2 — compiler may simplify
}

void vectorizable(vector<float>& a, const vector<float>& b) {
    // Auto-vectorization at -O2 with -march=native
    for (int i = 0; i < (int)a.size(); i++)
        a[i] = sqrt(b[i]);   // SIMD sqrt on 4/8 floats simultaneously
}

int main() {
    cout << "-O0: no optimization\n";
    cout << "-O2: inline + vectorize\n";
    cout << "-O3: aggressive\n";

    // Branch prediction hint
    int x = 5;
    if (__builtin_expect(x > 0, 1)) {   // hint: usually true
        cout << "__builtin_expect: branch prediction\n";
    }

    // [[likely]] / [[unlikely]] (C++20)
    if (x > 0) [[likely]] {
        cout << "likely branch\n";
    }

    // restrict: tell compiler pointers don't alias (C-style)
    // void add(float* __restrict__ a, const float* __restrict__ b, int n)

    return 0;
}
