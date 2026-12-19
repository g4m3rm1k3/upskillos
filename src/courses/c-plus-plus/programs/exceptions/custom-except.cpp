#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>
using namespace std;

class AppError : public runtime_error {
    int code;
public:
    AppError(string msg, int c) : runtime_error(msg), code(c) {}
    int errorCode() const { return code; }
};

class ValidationError : public AppError {
public:
    ValidationError(string msg) : AppError(msg, 400) {}
};

void validate(string name, int age) {
    if (name.empty()) throw ValidationError("name empty");
    if (age < 0 || age > 150)
        throw ValidationError("age out of range: " + to_string(age));
    cout << "OK: " << name << " age " << age << "\n";
}

int main() {
    for (auto [n, a] : vector<pair<string,int>>{{"Alice",30},{"Bob",-1}}) {
        try {
            validate(n, a);
        } catch (const AppError& e) {
            cout << "ValidationError [" << e.errorCode() << "]: " << e.what() << "\n";
        }
    }
    return 0;
}
