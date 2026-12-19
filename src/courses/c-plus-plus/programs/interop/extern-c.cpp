#include <iostream>
#include <cmath>
using namespace std;

// C++ name mangling: add(int,int) → _Z3addii
// extern "C" disables name mangling — makes the function callable from C
// and any language with C FFI (Python ctypes, Rust FFI, etc.)

extern "C" {
    int add_c(int a, int b) { return a + b; }
    void greet_c(const char* name) {
        cout << "Hello from C++, " << name << "\n";
    }

    // Opaque handle pattern: hide C++ class behind C pointer
    struct Vec3 { float x, y, z; };
    Vec3* vec3_create(float x, float y, float z) {
        return new Vec3{x, y, z};
    }
    void vec3_destroy(Vec3* v) { delete v; }
    float vec3_length(const Vec3* v) {
        return sqrt(v->x*v->x + v->y*v->y + v->z*v->z);
    }
}

int main() {
    cout << "C API called from C++\n";
    cout << "result: " << add_c(3, 4) << "\n";
    greet_c("World");

    auto* v = vec3_create(1, 2, 3);
    cout << "length: " << vec3_length(v) << "\n";
    vec3_destroy(v);

    cout << "extern C: no name mangling\n";
    cout << "ABI compatible\n";
    return 0;
}
