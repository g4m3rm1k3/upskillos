#include <iostream>
#include <future>
#include <vector>
#include <string>
#include <sstream>
#include <thread>
using namespace std;

// Simulated async request handler — applies: thread pool, futures, move semantics

struct Request { int id; string body; };
struct Response { int status; string body; };

Response handle_request(const Request& req) {
    // Simulate processing
    this_thread::sleep_for(chrono::milliseconds(1));
    return {200, "OK: processed request " + to_string(req.id)};
}

class AsyncServer {
    vector<thread> workers;
    // In a real server: use a thread pool + event loop

public:
    AsyncServer(int n) {
        cout << "server: " << n << " worker threads\n";
    }

    vector<future<Response>> process(vector<Request> requests) {
        vector<future<Response>> results;
        for (auto& req : requests)
            results.push_back(async(launch::async, handle_request, req));
        return results;
    }
};

int main() {
    AsyncServer server(4);

    vector<Request> reqs;
    for (int i = 0; i < 5; i++) reqs.push_back({i, "body " + to_string(i)});

    auto start = chrono::steady_clock::now();
    auto futures = server.process(reqs);

    for (auto& f : futures) {
        auto resp = f.get();
        if (resp.status == 200)
            cout << "request " << &f - futures.data() << ": processed\n";
    }

    auto ms = chrono::duration_cast<chrono::milliseconds>(
        chrono::steady_clock::now() - start).count();
    cout << "all done: " << ms << "ms\n";

    return 0;
}
