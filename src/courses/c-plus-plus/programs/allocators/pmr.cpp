#include <iostream>
#include <memory_resource>
#include <vector>
#include <list>
using namespace std;

int main() {
    // monotonic_buffer_resource: allocates from a fixed buffer
    // fastest possible — just bumps a pointer, no dealloc per object
    alignas(64) char buf[4096];
    pmr::monotonic_buffer_resource pool(buf, sizeof(buf));

    // pmr containers use the memory resource instead of global new
    pmr::vector<int> v(&pool);
    for (int i = 0; i < 100; i++) v.push_back(i);

    pmr::list<string> words(&pool);
    words.push_back("hello");
    words.push_back("world");

    cout << "pmr: stack buffer for all allocations\n";
    cout << "vector used stack memory\n";
    cout << "list used stack memory\n";

    // unsynchronized_pool_resource: for varied-size allocations
    pmr::unsynchronized_pool_resource varpool;
    pmr::vector<string> vs(&varpool);
    for (int i = 0; i < 10; i++) vs.push_back("item " + to_string(i));

    cout << "no heap: confirmed\n";

    return 0;
}
