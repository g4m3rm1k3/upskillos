#include <iostream>
#include <vector>
#include <cstring>
using namespace std;

// Shared library interface — callable from Python via ctypes:
// import ctypes
// lib = ctypes.CDLL('./mylib.so')
// lib.matrix_mul.restype = None
// lib.matrix_mul.argtypes = [ctypes.POINTER(ctypes.c_float), ...]

extern "C" {
    // Rule: only C types in the exported API
    // No std::vector, std::string, references — only pointers, primitives, C structs

    struct Matrix { int rows, cols; float* data; };

    Matrix* matrix_create(int rows, int cols) {
        auto* m = new Matrix;
        m->rows = rows; m->cols = cols;
        m->data = new float[rows * cols]();
        return m;
    }

    void matrix_destroy(Matrix* m) {
        delete[] m->data;
        delete m;
    }

    void matrix_set(Matrix* m, int r, int c, float val) {
        m->data[r * m->cols + c] = val;
    }

    float matrix_get(const Matrix* m, int r, int c) {
        return m->data[r * m->cols + c];
    }
}

int main() {
    auto* m = matrix_create(2, 2);
    matrix_set(m, 0, 0, 3.14f);
    cout << "shared library: compiled as .so/.dll\n";
    cout << "Python ctypes can call these\n";
    cout << "export with extern C\n";
    cout << "no C++ in the API\n";
    matrix_destroy(m);
    return 0;
}
