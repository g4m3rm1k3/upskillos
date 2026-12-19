#include <iostream>
#include <queue>
#include <deque>
using namespace std;

int main() {
    // queue: FIFO — front exits first
    queue<string> tasks;
    tasks.push("task1"); tasks.push("task2"); tasks.push("task3");
    cout << "FIFO: ";
    while (!tasks.empty()) {
        cout << tasks.front() << " ";
        tasks.pop();
    }
    cout << "\n";

    // deque: O(1) push/pop at BOTH ends
    deque<int> dq;
    dq.push_back(2);  dq.push_back(3);  dq.push_back(4);
    dq.push_front(1); dq.push_front(0); // prepend
    cout << "deque: ";
    for (int x : dq) cout << x << " ";
    cout << "\n";

    return 0;
}
