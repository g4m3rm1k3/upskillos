#include <iostream>
#include <string>
#include <vector>
#include <functional>
using namespace std;

// Builder pattern — construct complex objects step by step
struct Request {
    string url, method = "GET";
    int timeout = 60;
    bool auth = false;
    string body;

    string str() const {
        return "Request{url=" + url + ", method=" + method +
               ", timeout=" + to_string(timeout) +
               ", auth=" + (auth ? "true" : "false") + "}";
    }
};

struct RequestBuilder {
    Request req;
    RequestBuilder& url(string u)     { req.url = u; return *this; }
    RequestBuilder& method(string m)  { req.method = m; return *this; }
    RequestBuilder& timeout(int t)    { req.timeout = t; return *this; }
    RequestBuilder& with_auth()       { req.auth = true; return *this; }
    RequestBuilder& body(string b)    { req.body = b; return *this; }
    Request build() { return req; }
};

// Command pattern — encapsulate operations for undo/redo
struct Command {
    function<void()> execute, undo;
};

struct CommandHistory {
    vector<Command> history;
    void run(Command cmd) { cmd.execute(); history.push_back(cmd); }
    void undo() { if (!history.empty()) { history.back().undo(); history.pop_back(); } }
};

int main() {
    auto req = RequestBuilder()
        .url("api/users")
        .method("GET")
        .timeout(30)
        .with_auth()
        .build();
    cout << "built: " << req.str() << "\n";

    int value = 0;
    CommandHistory hist;
    hist.run({[&]{ value += 10; }, [&]{ value -= 10; }});
    hist.run({[&]{ value *= 2; }, [&]{ value /= 2; }});
    cout << "command: undo stack has " << hist.history.size() << " ops\n";

    return 0;
}
