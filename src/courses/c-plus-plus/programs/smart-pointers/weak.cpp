#include <iostream>
#include <memory>
using namespace std;

struct Cache {
    string name;
    Cache(string n) : name(n) { cout << "[" << name << "] acquired\n"; }
    ~Cache()                  { cout << "[" << name << "] released\n"; }
};

int main() {
    weak_ptr<Cache> weak;

    {
        auto cache = make_shared<Cache>("Cache");
        weak = cache;   // observe without owning — ref count stays 1

        if (auto locked = weak.lock())    // get a temporary shared_ptr
            cout << "still alive: " << locked->name << "\n";
    }   // cache destroyed — weak doesn't prevent it

    if (weak.expired())
        cout << "expired\n";

    return 0;
}
