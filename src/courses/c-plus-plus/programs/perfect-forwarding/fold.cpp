#include <iostream>
#include <string>
using namespace std;

// Fold expressions (C++17): apply op to all pack elements
template<typename... T> auto sum(T... v) { return (v + ...); }       // unary right fold
template<typename... T> bool allTrue(T... v) { return (v && ...); }  // all must be true
template<typename... T> bool anyGT5(T... v) { return ((v > 5) || ...); }

// Concat strings with fold
template<typename... T>
string concat(T... s) { return (string(s) + ...); }

// Min via fold with lambda (C++17)
template<typename T, typename... Rest>
T myMin(T first, Rest... rest) {
    if constexpr (sizeof...(rest) == 0) return first;
    else return min(first, myMin(rest...));
}

int main() {
    cout << "sum: " << sum(1,2,3,4,5) << "\n";
    cout << "all true: " << (allTrue(true,true,true) ? "yes" : "no") << "\n";
    cout << "any >5: " << (anyGT5(1,2,6,3) ? "yes" : "no") << "\n";
    cout << "concat: " << concat("hello"," ","world") << "\n";
    cout << "min: " << myMin(3,1,4,1,5) << "\n";

    return 0;
}
