#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
    // priority_queue: max-heap by default
    priority_queue<int> maxHeap;
    maxHeap.push(5); maxHeap.push(42); maxHeap.push(17);
    cout << "max-heap: ";
    while (!maxHeap.empty()) { cout << maxHeap.top() << " "; maxHeap.pop(); }
    cout << "\n";

    // min-heap: use greater<int> comparator
    priority_queue<int, vector<int>, greater<int>> minHeap;
    minHeap.push(5); minHeap.push(42); minHeap.push(17);
    cout << "min-heap: ";
    while (!minHeap.empty()) { cout << minHeap.top() << " "; minHeap.pop(); }
    cout << "\n";

    return 0;
}
