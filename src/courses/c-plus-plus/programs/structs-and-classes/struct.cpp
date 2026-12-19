#include <iostream>
#include <cmath>
using namespace std;

struct Point {
    double x, y;

    double distanceTo(const Point& other) const {
        double dx = x - other.x, dy = y - other.y;
        return sqrt(dx*dx + dy*dy);
    }

    void print() const { cout << "(" << x << ", " << y << ")"; }
};

int main() {
    Point A{1, 2}, B{4, 6};
    cout << "A="; A.print();
    cout << "  B="; B.print(); cout << endl;
    cout << "distance: " << A.distanceTo(B) << endl;
    return 0;
}
