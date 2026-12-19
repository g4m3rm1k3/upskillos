#include <iostream>
#include <concepts>
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

// Concept-based overloading: cleaner than SFINAE
template<integral T>          void process(T v) { cout << "process int: " << v << "\n"; }
template<floating_point T>    void process(T v) { cout << "process float: " << v << "\n"; }
template<typename T>          void process(T v) { cout << "process other: " << v << "\n"; }

// Subsumption: more constrained concept wins
template<typename T>
concept Sortable = requires(T v) { v.begin(); v.end(); };

template<typename T>
concept RandomAccessSortable = Sortable<T>
    && requires(T v) { v.begin()[0]; };  // random access

template<Sortable T>
void sort_range(T& v) { cout << "sort_range called\n"; }

template<RandomAccessSortable T>
void sort_range(T& v) {
    sort(v.begin(), v.end());
    cout << "sort_range (fast path) called\n";
}

int main() {
    process(42);
    process(3.14);
    process(string("hello"));

    vector<int> v = {3,1,2};
    sort_range(v);   // RandomAccessSortable wins (more constrained)

    return 0;
}
