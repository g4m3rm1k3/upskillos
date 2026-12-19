#include <iostream>
#include <string>
#include <string_view>
#include <unordered_map>
#include <optional>
#include <variant>
using namespace std;

// HTTP/1.1 request parser — applies: string_view, optional, variant, error handling

struct ParseError { string message; int line; };
struct HttpRequest {
    string method, path, version;
    unordered_map<string, string> headers;
    string body;
};

using ParseResult = variant<HttpRequest, ParseError>;

ParseResult parse_http(string_view input) {
    HttpRequest req;
    size_t pos = 0;

    // Parse request line: "METHOD /path HTTP/1.1\r\n"
    auto line_end = input.find("\r\n", pos);
    if (line_end == string_view::npos)
        return ParseError{"missing request line", 1};

    string_view request_line = input.substr(pos, line_end - pos);
    auto sp1 = request_line.find(' ');
    auto sp2 = request_line.rfind(' ');
    if (sp1 == sp2) return ParseError{"malformed request line", 1};

    req.method = string(request_line.substr(0, sp1));
    req.path   = string(request_line.substr(sp1+1, sp2-sp1-1));
    req.version = string(request_line.substr(sp2+1));
    pos = line_end + 2;

    // Parse headers
    int line_num = 2;
    while (pos < input.size()) {
        auto end = input.find("\r\n", pos);
        if (end == string_view::npos) break;
        string_view line = input.substr(pos, end - pos);
        if (line.empty()) { pos = end + 2; break; }

        auto colon = line.find(": ");
        if (colon == string_view::npos)
            return ParseError{"malformed header", line_num};

        string key(line.substr(0, colon));
        string val(line.substr(colon + 2));
        for (auto& c : key) c = tolower(c);
        req.headers[key] = val;
        pos = end + 2;
        line_num++;
    }

    req.body = string(input.substr(pos));
    return req;
}

// One object that answers for each type in the variant
template<class... Ts> struct overload : Ts... { using Ts::operator()...; };

int main() {
    string_view raw =
        "GET /api/users HTTP/1.1\r\n"
        "Host: example.com\r\n"
        "Content-Type: application/json\r\n"
        "\r\n"
        "{\"name\": \"Alice\", \"age\": 30}";

    auto result = parse_http(raw);
    visit(overload{
        [](const HttpRequest& req) {
            cout << "parsed: " << req.method << " " << req.path << " " << req.version << "\n";
            cout << "host: " << req.headers.at("host") << "\n";
            cout << "content-type: " << req.headers.at("content-type") << "\n";
            cout << "body: " << req.body.size() << " bytes\n";
        },
        [](const ParseError& e) {
            cerr << "error on line " << e.line << ": " << e.message << "\n";
        }
    }, result);

    return 0;
}
