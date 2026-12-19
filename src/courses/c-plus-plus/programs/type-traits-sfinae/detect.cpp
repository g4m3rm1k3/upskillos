#include <iostream>
#include <type_traits>
using namespace std;

// Detection idiom: check if a type has a member/method
template<typename T, typename = void>
struct HasToString : false_type {};

template<typename T>
struct HasToString<T, void_t<decltype(declval<T>().toString())>>
    : true_type {};

template<typename T, typename = void>
struct HasSize : false_type {};

template<typename T>
struct HasSize<T, void_t<decltype(declval<T>().size())>>
    : true_type {};

struct Widget {
    string toString() const { return "Widget"; }
};

int main() {
    cout << "HasToString<Widget>: " << (HasToString<Widget>::value ? "yes":"no") << "\n";
    cout << "HasToString<int>: "   << (HasToString<int>::value ? "yes":"no") << "\n";
    cout << "HasSize<string>: "    << (HasSize<string>::value ? "yes":"no") << "\n";
    cout << "HasSize<int>: "       << (HasSize<int>::value ? "yes":"no") << "\n";

    return 0;
}
