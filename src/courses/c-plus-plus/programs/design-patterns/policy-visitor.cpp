#include <iostream>
#include <variant>
#include <vector>
using namespace std;

// Policy-based design — compose behavior at compile time
template<typename LogPolicy, typename TimerPolicy>
struct Service : LogPolicy, TimerPolicy {
    void process(int x) {
        this->start_timer();
        this->log("processing: " + to_string(x));
        this->stop_timer();
    }
};

struct ConsoleLog {
    void log(const string& msg) { cout << "LOG: " << msg << "\n"; }
};

struct NoLog { void log(const string&) {} };

struct PrintTimer {
    void start_timer() {}
    void stop_timer() { cout << "policy: logged and timed\n"; }
};

// Visitor pattern — add operations to closed type sets
struct Circle2 { double r; };
struct Rect { double w, h; };
using Shape2 = variant<Circle2, Rect>;

struct AreaVisitor {
    double operator()(const Circle2& c) { return 3.14159 * c.r * c.r; }
    double operator()(const Rect& r)    { return r.w * r.h; }
};

int main() {
    Service<ConsoleLog, PrintTimer> svc;
    svc.process(42);

    vector<Shape2> shapes = {Circle2{5.0}, Rect{3.0, 4.0}};
    for (auto& s : shapes) {
        double a = visit(AreaVisitor{}, s);
        if (holds_alternative<Circle2>(s))
            printf("visitor: circle area=%.2f\n", a);
        else
            printf("visitor: rect area=%.2f\n", a);
    }

    return 0;
}
