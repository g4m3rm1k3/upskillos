#include <iostream>
#include <thread>
using namespace std;

int shared = 0;     // plain int — data race if accessed from multiple threads

void writer() { shared = 42; }
void reader() { int x = shared; (void)x; }

int main() {
    cout << "without sync: data race (UB)\n";

    // This IS a data race — undefined behavior
    // thread t1(writer), t2(reader);
    // t1.join(); t2.join();
    // Don't run — behavior is undefined

    cout << "with volatile: still a race (volatile != atomic)\n";
    cout << "use atomic or mutex\n";

    // volatile only prevents compiler from caching the variable
    // Does NOT prevent CPU reordering or guarantee visibility
    // volatile int v = 0;  // WRONG for inter-thread communication

    return 0;
}
