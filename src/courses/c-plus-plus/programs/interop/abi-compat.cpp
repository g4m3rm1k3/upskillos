#include <iostream>
#include <cstring>
#include <string>
#include <type_traits>
using namespace std;

// ABI (Application Binary Interface) stability rules

// SAFE changes (don't break binary compatibility):
// - Add non-virtual methods
// - Add static members
// - Add new non-virtual non-inline functions

// BREAKING changes:
// - Add/remove/reorder data members (changes sizeof, offsets)
// - Add virtual functions (changes vtable layout)
// - Change function signatures
// - Change base classes

struct V1 { int x; };          // sizeof = 4
// struct V2 { int x; int y; }; // sizeof = 8 — BREAKS ABI

static_assert(sizeof(V1) == 4);

// Stable: use size/version prefix for extensible structs
struct Request {
    unsigned int size = sizeof(Request);   // version guard
    int method;
    char url[256];
    // New fields added at end — old code reads size, only accesses what it knows
};

int main() {
    cout << "ABI: application binary interface\n";
    cout << "breaking: add virtual, change layout\n";
    cout << "safe: add non-virtual methods\n";
    cout << "stable API: PIMPL or C interface\n";

    Request req;
    req.method = 1;
    strncpy(req.url, "/api/users", sizeof(req.url));
    cout << "request size: " << sizeof(req) << "\n";

    return 0;
}
