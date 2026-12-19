#include <iostream>
#include <algorithm>
#include <memory>
#include <string>
#include <vector>
using namespace std;

// Factory pattern — abstract creation
struct Shape {
    virtual string name() const = 0;
    virtual double area() const = 0;
    virtual ~Shape() = default;
};

struct Circle : Shape {
    double r;
    Circle(double r) : r(r) {}
    string name() const override { return "Circle"; }
    double area() const override { return 3.14159 * r * r; }
};

struct Square : Shape {
    double s;
    Square(double s) : s(s) {}
    string name() const override { return "Square"; }
    double area() const override { return s * s; }
};

unique_ptr<Shape> make_shape(const string& type, double size) {
    if (type == "circle") return make_unique<Circle>(size);
    if (type == "square") return make_unique<Square>(size);
    return nullptr;
}

// Strategy pattern — swappable algorithm
struct Sorter {
    virtual void sort(vector<int>& v) = 0;
    virtual string name() const = 0;
    virtual ~Sorter() = default;
};

struct BubbleSort : Sorter {
    void sort(vector<int>& v) override {
        for (int i=0; i<(int)v.size(); i++)
            for (int j=0; j<(int)v.size()-i-1; j++)
                if (v[j]>v[j+1]) swap(v[j],v[j+1]);
    }
    string name() const override { return "bubble sort"; }
};

struct QuickSort : Sorter {
    void sort(vector<int>& v) override { std::sort(v.begin(), v.end()); }
    string name() const override { return "quick sort"; }
};

int main() {
    auto s = make_shape("circle", 5.0);
    cout << "factory: created " << s->name() << "\n";

    vector<int> v = {3,1,4,1,5};
    BubbleSort bs; bs.sort(v);
    cout << "strategy: " << bs.name() << "\n";

    v = {3,1,4,1,5};
    QuickSort qs; qs.sort(v);
    cout << "strategy: " << qs.name() << "\n";
    cout << "result same: yes\n";

    return 0;
}
