#include <iostream>
#include <stdexcept>
#include <string>
using namespace std;

struct AppError : public runtime_error {
    int code;
    AppError(const string& msg, int code)
        : runtime_error(msg), code(code) {}
};

struct DatabaseError : AppError {
    DatabaseError(const string& msg, int code)
        : AppError("DatabaseError: " + msg, code) {}
};

struct NetworkError : AppError {
    NetworkError(const string& msg)
        : AppError("NetworkError: " + msg, 2000) {}
};

void connect_db() {
    throw DatabaseError("connection refused", 1001);
}

void fetch_data() {
    throw NetworkError("timeout");
}

int main() {
    auto run = [](auto fn) {
        try { fn(); }
        catch (const DatabaseError& e) { cout << e.what() << " (code " << e.code << ")\n"; }
        catch (const NetworkError& e)  { cout << e.what() << "\n"; }
        catch (const AppError& e)      { cout << "caught as AppError\n"; }
    };

    run(connect_db);
    run(fetch_data);
    run([]{ throw AppError("unknown", 9999); });

    return 0;
}
