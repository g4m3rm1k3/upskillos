#include <iostream>
#include <vector>
#include <stdexcept>
using namespace std;

template<typename T>
class Stack {
    vector<T> data;
public:
    void push(const T& val) { data.push_back(val); }

    T pop() {
        if (data.empty()) throw runtime_error("empty");
        T top = data.back(); data.pop_back(); return top;
    }

    const T& peek() const {
        if (data.empty()) throw runtime_error("empty");
        return data.back();
    }

    bool   empty() const { return data.empty(); }
    size_t size()  const { return data.size(); }
};

int main() {
    Stack<int> s;
    for (int x : {1, 2, 3}) { s.push(x); cout << "push " << x << "\n"; }
    cout << "pop: " << s.pop() << "\n";
    cout << "peek: " << s.peek() << "  size: " << s.size() << "\n";
    return 0;
}
