#include <iostream>
#include <cmath>
using namespace std;

class Circle {
private:
    double cx, cy, radius;   // private: only accessible inside the class

public:
    // Constructor: initializer list initializes before the body runs
    Circle(double x, double y, double r) : cx(x), cy(y), radius(r) {}

    double area() const { return 3.14159265 * radius * radius; }

    bool contains(double px, double py) const {
        double dx = px - cx, dy = py - cy;
        return sqrt(dx*dx + dy*dy) <= radius;
    }
};

int main() {
    Circle c(0, 0, 5);
    cout << "area=" << c.area() << endl;
    cout << "contains (3,4)? " << c.contains(3, 4) << endl;
    cout << "contains (6,0)? " << c.contains(6, 0) << endl;
    return 0;
}
