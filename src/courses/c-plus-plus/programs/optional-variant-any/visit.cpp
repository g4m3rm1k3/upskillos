#include <iostream>
#include <variant>
#include <string>
#include <vector>
using namespace std;

using Shape = variant<struct Circle, struct Rect>;
struct Circle { double r; };
struct Rect   { int w, h; };

int main() {
    // visit: apply a callable to whatever type is active
    using Token = variant<int, string, double>;
    vector<Token> tokens = {42, string("hello"), 3.14};

    for (const auto& t : tokens) {
        visit([](auto&& arg) {
            using T = decay_t<decltype(arg)>;
            if constexpr (is_same_v<T, int>)    cout << "int: " << arg << "\n";
            if constexpr (is_same_v<T, string>) cout << "string: " << arg << "\n";
            if constexpr (is_same_v<T, double>) cout << "double: " << arg << "\n";
        }, t);
    }

    // visit for polymorphism without virtual
    vector<Shape> shapes = {Circle{5.0}, Rect{2,3}};
    for (const auto& s : shapes) {
        visit([](auto&& shape) {
            using T = decay_t<decltype(shape)>;
            if constexpr (is_same_v<T, Circle>)
                cout << "area: " << 3.14159 * shape.r * shape.r << "\n";
            if constexpr (is_same_v<T, Rect>)
                cout << "area: " << shape.w * shape.h << "\n";
        }, s);
    }

    return 0;
}
