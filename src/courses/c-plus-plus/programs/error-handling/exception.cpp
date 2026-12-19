#include <iostream>
#include <stdexcept>
#include <system_error>
using namespace std;

void open_file(const string& path) {
    if (path.empty())
        throw invalid_argument("path cannot be empty");
    if (path == "missing.txt")
        throw runtime_error("file not found");
}

int main() {
    // Standard exception hierarchy: exception → runtime_error, logic_error, etc.
    try {
        open_file("missing.txt");
    } catch (const runtime_error& e) {
        cout << "caught: " << e.what() << "\n";
    } catch (const exception& e) {
        cout << "base caught: " << e.what() << "\n";
    }

    // system_error: OS-level errors with error code
    try {
        throw system_error(make_error_code(errc::no_such_file_or_directory));
    } catch (const system_error& e) {
        cout << "caught system error: " << e.what() << "\n";
    }

    // RAII for cleanup — no finally needed
    cout << "finally: cleanup done\n";

    return 0;
}
