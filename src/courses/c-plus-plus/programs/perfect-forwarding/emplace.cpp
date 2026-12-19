#include <iostream>
#include <vector>
#include <map>
using namespace std;

struct Widget {
    string name;
    Widget(string n) : name(move(n)) { cout << "Widget created\n"; }
    Widget(const Widget&) { cout << "Widget copied\n"; }
    Widget(Widget&&) noexcept { cout << "Widget moved\n"; }
};

int main() {
    vector<Widget> v;
    v.reserve(4);

    // push_back with temporary: one move
    cout << "push_back moved: ";
    v.push_back(Widget("a"));

    cout << "vector size: " << v.size() << "\n";

    // emplace_back: construct in-place — zero moves
    cout << "emplace_back: ";
    v.emplace_back("b");   // forwards "b" directly to Widget(string)

    // map::emplace: construct key+value in-place
    map<int, Widget> m;
    cout << "map emplace: ";
    m.emplace(piecewise_construct,
              forward_as_tuple(1),
              forward_as_tuple("entry"));
    cout << "entry added\n";

    return 0;
}
