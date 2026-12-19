#include <iostream>
#include <vector>
#include <list>
#include <cstdlib>
using namespace std;

template<typename T>
struct TrackingAllocator {
    using value_type = T;
    static int alloc_count;

    TrackingAllocator() = default;
    // A list asks for nodes, not ints, so it makes an allocator for its node type from ours.
    template<typename U>
    TrackingAllocator(const TrackingAllocator<U>&) noexcept {}

    T* allocate(size_t n) {
        alloc_count++;
        cout << "  alloc: " << n << " * " << sizeof(T) << " bytes\n";
        return static_cast<T*>(malloc(n * sizeof(T)));
    }

    void deallocate(T* p, size_t) noexcept {
        free(p);
    }

    // Any of them can free what another one allocated.
    template<typename U>
    bool operator==(const TrackingAllocator<U>&) const noexcept { return true; }
};

template<typename T>
int TrackingAllocator<T>::alloc_count = 0;

int main() {
    cout << "custom allocator: vector using tracking alloc\n";
    vector<int, TrackingAllocator<int>> v;
    v.reserve(5);
    for (int i = 0; i < 5; i++) v.push_back(i);
    cout << "allocated: " << v.size() << " ints\n";

    cout << "custom list alloc\n";
    list<int, TrackingAllocator<int>> l = {1, 2, 3};
    cout << "deallocated cleanly\n";

    return 0;
}
