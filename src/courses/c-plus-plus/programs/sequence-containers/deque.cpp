#include <iostream>
#include <deque>
using namespace std;

int main() {
    // deque: O(1) push/pop at both ends, O(1) random access
    deque<int> dq;
    for (int i=5; i<10; i++) dq.push_back(i);
    for (int i=4; i>=0; i--) dq.push_front(i);

    cout << "deque: ";
    for (int x : dq) cout << x << " ";
    cout << "\n";
    cout << "front=" << dq.front() << " back=" << dq.back() << "\n";

    dq.pop_front();
    cout << "after pop_front: ";
    for (int x : dq) cout << x << " ";
    cout << "\n";

    // random access — O(1) but two pointer dereferences (slower than vector)
    cout << "deque[3]=" << dq[3] << "\n";

    dq.push_front(10);
    cout << "after push_front 10: ";
    for (int x : dq) cout << x << " ";
    cout << "\n";

    return 0;
}
