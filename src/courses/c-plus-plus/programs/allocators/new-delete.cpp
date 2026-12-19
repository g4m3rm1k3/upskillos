#include <iostream>
#include <cstdlib>
#include <new>
using namespace std;

int alloc_count = 0;

void* operator new(size_t n) {
    alloc_count++;
    cout << "operator new: " << n << " bytes (#" << alloc_count << ")\n";
    void* p = malloc(n);
    if (!p) throw bad_alloc{};
    return p;
}

void operator delete(void* p) noexcept { free(p); }
void operator delete(void* p, size_t) noexcept { free(p); }   // used when the size is known

struct Point { double x, y; };

int* p;      // global, so the compiler has to assume someone may look at them
double* d;

int main() {
    // Each new calls our operator new first, then puts the value there.
    // With local pointers the compiler may skip both allocations: it is allowed to.
    p = new int(42);
    d = new double(3.14);
    cout << "*p = " << *p << ", *d = " << *d << "\n";

    // Placement new: construct at a pre-allocated address
    alignas(Point) char buf[sizeof(Point)];
    Point* pt = new(buf) Point{1.0, 2.0};  // no allocation — uses buf
    cout << "placement new: (" << pt->x << ", " << pt->y << ") inside buf, no allocation\n";
    pt->~Point();   // must explicitly destroy placement-new objects

    cout << "allocs: " << alloc_count << "\n";

    delete p; delete d;
    return 0;
}
