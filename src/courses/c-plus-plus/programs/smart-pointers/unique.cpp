#include <iostream>
#include <memory>
using namespace std;

struct Resource {
    string name;
    Resource(string n) : name(n) { cout << "[" << name << "] acquired\n"; }
    ~Resource()                  { cout << "[" << name << "] released\n"; }
    void use() const             { cout << "using " << name << "\n"; }
};

int main() {
    auto db = make_unique<Resource>("DB");
    db->use();

    auto file  = make_unique<Resource>("File");
    auto file2 = move(file);             // transfer — file is now nullptr
    cout << "transferred ownership\n";
    // file2 goes out of scope: releases File
    // db goes out of scope: releases DB
    return 0;
}
