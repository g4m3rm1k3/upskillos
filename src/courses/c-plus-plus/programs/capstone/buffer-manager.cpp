#include <iostream>
#include <memory>
#include <vector>
#include <atomic>
#include <cstdint>
using namespace std;

// Buffer pool — applies: RAII, move semantics, atomics

class BufferPool {
    class Buffer {
        BufferPool& pool;
        vector<uint8_t> data;
    public:
        const int id;
        Buffer(BufferPool& pool, int id, vector<uint8_t> data) : pool(pool), data(move(data)), id(id) {}
        ~Buffer() { pool.take_back(id, move(data)); }   // RAII: going out of scope returns it
        Buffer(const Buffer&) = delete;                 // two owners would return it twice
        Buffer& operator=(const Buffer&) = delete;
    };

    vector<vector<uint8_t>> slots;
    vector<bool> in_use;
    atomic<int> available;

    void take_back(int id, vector<uint8_t> data) {
        slots[id] = move(data);   // the same memory goes back: nothing is copied or allocated
        in_use[id] = false;
        available++;
    }

public:
    BufferPool(int n, size_t buf_size) : slots(n), in_use(n, false), available(n) {
        for (auto& s : slots) s.resize(buf_size);
        cout << "buffer pool: " << n << " slots\n";
    }

    unique_ptr<Buffer> acquire(int id) {
        if (id >= (int)slots.size() || in_use[id]) return nullptr;
        in_use[id] = true;
        available--;
        return make_unique<Buffer>(*this, id, move(slots[id]));
    }

    int avail() const { return available.load(); }
};

int main() {
    BufferPool pool(4, 1024);

    auto b0 = pool.acquire(0);
    auto b1 = pool.acquire(1);
    cout << "alloc: buf[" << b0->id << "] buf[" << b1->id << "]\n";

    { auto temp = move(b0); cout << "return: buf[" << temp->id << "]\n"; }
    // b0 was moved — temp goes out of scope, returns buf[0]

    auto b0_again = pool.acquire(0);  // reuse slot 0
    cout << "reuse: buf[" << b0_again->id << "]\n";
    cout << "zero-copy pipeline\n";

    return 0;
}
