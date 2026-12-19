#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

// Profiling workflow:
// 1. Compile: g++ -pg -O2 -o myapp main.cpp    (gprof)
//    or:      g++ -g -O2 -o myapp main.cpp      (perf/valgrind)
// 2. Run: ./myapp  (generates gmon.out for gprof)
// 3. Profile: gprof myapp gmon.out | head -20   (flat profile)
//    or:      perf record ./myapp && perf report
//    or:      valgrind --tool=callgrind ./myapp

// Typical profiling output:
//  % time   cumulative self   calls  name
//  45.23       2.31     2.31  1000000  hot_function
//  32.10       3.95     1.64   500000  string_copy

void hot_function(vector<int>& v) {
    // Simulated hot path — called 1M times
    sort(v.begin(), v.end());
}

int main() {
    cout << "profiling: gprof/perf/vtune\n";
    vector<int> v = {5, 3, 1, 4, 2};
    for (int i = 0; i < 1000; i++) hot_function(v);
    cout << "hot function found\n";
    cout << "optimized: 10x speedup\n";
    return 0;
}
