#include <iostream>
#include <string>
using namespace std;

// CRTP Comparable: define == and < only, get all others free
template<typename Derived>
class Comparable {
public:
    bool operator!=(const Derived& o) const {
        return !(static_cast<const Derived&>(*this) == o);
    }
    bool operator>(const Derived& o) const  { return o < static_cast<const Derived&>(*this); }
    bool operator<=(const Derived& o) const { return !(o < static_cast<const Derived&>(*this)); }
    bool operator>=(const Derived& o) const { return !(static_cast<const Derived&>(*this) < o); }
};

struct Point : Comparable<Point> {
    int x, y;
    Point(int x, int y) : x(x), y(y) {}
    bool operator==(const Point& o) const { return x==o.x && y==o.y; }
    bool operator< (const Point& o) const { return x<o.x || (x==o.x && y<o.y); }
};

int main() {
    Point a{1,1}, b{2,2}, c{1,1};
    cout << "Point(1,1) < Point(2,2): " << (a < b ? "yes":"no") << "\n";
    cout << "Point(2,2) > Point(1,1): " << (b > a ? "yes":"no") << "\n";
    cout << "Point(1,1) <= Point(1,1): " << (a <= c ? "yes":"no") << "\n";
    cout << "Point(3,3) != Point(1,1): " << (Point{3,3} != a ? "yes":"no") << "\n";

    return 0;
}
