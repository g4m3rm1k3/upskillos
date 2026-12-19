#include <iostream>
using namespace std;

struct Point {
    double x, y;
    constexpr Point(double x, double y) : x(x), y(y) {}
    constexpr double distSq() const { return x*x + y*y; }
};

constexpr double csqrt(double x, double g=1.0, int i=50) {
    return i==0 ? g : csqrt(x, (g+x/g)/2.0, i-1);
}

constexpr Point origin{0,0};
constexpr Point p{3,4};
constexpr double dist = csqrt(p.distSq());  // all compile-time

template<typename T>
constexpr T cmax(T a, T b) { return a > b ? a : b; }

int main() {
    cout << "point (" << p.x << "," << p.y << ")\n";
    cout << "dist=" << dist << "\n";

    // Use in static_assert: compile-time guarantee
    static_assert(p.distSq() == 25.0, "Distance squared must be 25");
    cout << "compile-time dist: " << dist << "\n";

    constexpr int m = cmax(7, 10);
    cout << "max: " << m << "\n";

    return 0;
}
