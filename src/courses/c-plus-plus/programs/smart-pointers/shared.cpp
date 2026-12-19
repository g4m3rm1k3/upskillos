#include <iostream>
#include <memory>
using namespace std;

struct Config {
    Config()  { cout << "[Config] acquired\n"; }
    ~Config() { cout << "[Config] released\n"; }
};

int main() {
    auto cfg = make_shared<Config>();
    cout << "count=" << cfg.use_count() << "\n";  // 1

    {
        auto cfg2 = cfg;      // shared ownership — ref count goes to 2
        cout << "count=" << cfg.use_count() << "\n";  // 2
    }   // cfg2 destroyed, count back to 1

    cout << "count=" << cfg.use_count() << "\n";  // 1
    // cfg destroyed — count 0 — Config released
    return 0;
}
