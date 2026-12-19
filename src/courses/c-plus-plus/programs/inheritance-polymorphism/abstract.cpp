#include <iostream>
#include <cmath>
using namespace std;

class Shape {
public:
    virtual ~Shape() {}
    virtual double area() const = 0;        // pure virtual — must override
    virtual string name() const = 0;

    void describe() const {
        cout << name() << " area=" << area() << endl;
    }
};

// Shape s;  // ERROR: can't instantiate abstract class

class Circle : public Shape {
    double r;
public:
    Circle(double r) : r(r) {}
    double area() const override { return 3.14159 * r * r; }
    string name() const override { return "Circle"; }
};

class Rect : public Shape {
    double w, h;
public:
    Rect(double w, double h) : w(w), h(h) {}
    double area() const override { return w * h; }
    string name() const override { return "Rect"; }
};

int main() {
    Circle c(5);
    Rect   r(4, 6);
    c.describe();
    r.describe();
    return 0;
}
