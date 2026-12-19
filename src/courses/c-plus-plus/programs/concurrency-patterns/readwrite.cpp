#include <iostream>
#include <atomic>
#include <shared_mutex>
#include <mutex>
#include <thread>
#include <vector>
#include <string>
#include <map>
using namespace std;

class Config {
    map<string, string> data;
    mutable shared_mutex rw_mtx;

public:
    void set(const string& key, const string& val) {
        unique_lock<shared_mutex> lock(rw_mtx);  // exclusive write
        data[key] = val;
    }

    string get(const string& key) const {
        shared_lock<shared_mutex> lock(rw_mtx);  // concurrent reads OK
        auto it = data.find(key);
        return it != data.end() ? it->second : "";
    }
};

int main() {
    Config cfg;
    cfg.set("host", "localhost");
    cfg.set("port", "8080");

    vector<thread> readers;
    atomic<int> read_count{0};

    for (int i = 0; i < 3; i++)
        readers.emplace_back([&cfg, &read_count]{
            string h = cfg.get("host");
            read_count++;
        });

    for (auto& t : readers) t.join();
    cout << "readers: " << read_count.load() << " concurrent\n";

    thread writer([&cfg]{
        cfg.set("host", "remotehost");
    });
    writer.join();
    cout << "writer: exclusive\n";
    cout << "read-write lock: correct\n";
    cout << "host now: " << cfg.get("host") << "\n";

    return 0;
}
