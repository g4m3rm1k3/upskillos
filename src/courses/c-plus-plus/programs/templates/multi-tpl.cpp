#include <iostream>
#include <string>
using namespace std;

template<typename K, typename V>
struct Pair {
    K key; V value;
    void print() const { cout << key << " => " << value << endl; }
};

// Template function with multiple types
template<typename A, typename B>
auto add(A a, B b) { return a + b; }   // return type deduced

int main() {
    Pair<string,string>{"name","Alice"}.print();
    Pair<string,int>   {"age", 30}    .print();
    Pair<string,double>{"temperature",98.6}.print();

    cout << add(3, 4.5)   << endl;   // 7.5 (int + double = double)
    cout << add(string("Hi"), string(" there")) << endl;

    return 0;
}
