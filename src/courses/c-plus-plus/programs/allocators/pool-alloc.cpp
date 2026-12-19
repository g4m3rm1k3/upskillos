#include <iostream>
#include <cstddef>
#include <cassert>
#include <new>
using namespace std;

// Fixed-size block pool allocator
template<size_t BlockSize, size_t MaxBlocks>
class PoolAllocator {
    alignas(max_align_t) char memory[BlockSize * MaxBlocks];
    void* free_list[MaxBlocks];
    size_t free_count;

public:
    PoolAllocator() : free_count(MaxBlocks) {
        for (size_t i = 0; i < MaxBlocks; i++)
            free_list[i] = memory + i * BlockSize;
    }

    void* allocate() {
        assert(free_count > 0);
        return free_list[--free_count];
    }

    void deallocate(void* p) {
        free_list[free_count++] = p;
    }

    size_t available() const { return free_count; }
};

struct Particle { float x, y, z, vx, vy, vz; };

int main() {
    PoolAllocator<sizeof(Particle), 1000> pool;

    cout << "free at the start: " << pool.available() << "\n";

    // allocate() only takes the next address off a list, so it costs the same every time
    Particle* particles[1000];
    for (int i = 0; i < 1000; i++)
        particles[i] = new(pool.allocate()) Particle{};

    cout << "free after 1000: " << pool.available() << "\n";

    // The blocks sit side by side in the pool's own memory
    auto gap = reinterpret_cast<char*>(particles[0]) - reinterpret_cast<char*>(particles[1]);
    cout << "bytes between two blocks: " << gap << " (a Particle is " << sizeof(Particle) << ")\n";

    for (int i = 0; i < 1000; i++) {
        particles[i]->~Particle();
        pool.deallocate(particles[i]);
    }

    cout << "free at the end: " << pool.available() << "\n";

    return 0;
}
