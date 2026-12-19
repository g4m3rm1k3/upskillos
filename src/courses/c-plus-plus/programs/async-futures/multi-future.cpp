#include <iostream>
#include <future>
#include <vector>
using namespace std;

int compute(int x) { return x * x; }

int main() {
    // Launch multiple async tasks
    vector<future<int>> futures;
    for (int i = 0; i < 4; i++)
        futures.push_back(async(launch::async, compute, i));

    cout << "launched 4 tasks\n";
    cout << "results:";
    for (auto& f : futures)
        cout << " " << f.get();
    cout << "\n";

    // shared_future: multiple consumers can wait on same result
    promise<int> p;
    shared_future<int> sf = p.get_future().share();
    p.set_value(42);

    cout << "shared_future:";
    for (int i = 0; i < 3; i++)
        cout << " " << sf.get();    // can call get() multiple times
    cout << "\n";

    return 0;
}
