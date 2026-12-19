#include <iostream>
#include <atomic>
#include <thread>
#include <vector>
using namespace std;

struct Node { int val; Node* next; };

struct LockFreeStack {
    atomic<Node*> head{nullptr};

    void push(int v) {
        Node* n = new Node{v, head.load()};
        while (!head.compare_exchange_weak(n->next, n));
    }

    int pop() {
        Node* old = head.load();
        while (old && !head.compare_exchange_weak(old, old->next));
        return old ? old->val : -1;
    }
};

int main() {
    LockFreeStack s;
    cout << "lock-free stack push/pop\n";
    s.push(1); s.push(2); s.push(3);
    cout << "popped: " << s.pop() << "\n";
    cout << "popped: " << s.pop() << "\n";
    cout << "popped: " << s.pop() << "\n";
    cout << "is_lock_free: " << s.head.is_lock_free() << "\n";

    return 0;
}
