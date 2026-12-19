#include <iostream>
#include <vector>
#include <memory>
using namespace std;

class Animal {
public:
    virtual ~Animal() {}
    virtual void speak() const { cout << "..." << endl; }
};

class Dog : public Animal {
public:
    void speak() const override { cout << "Woof!" << endl; }
};

class Cat : public Animal {
public:
    void speak() const override { cout << "Meow!" << endl; }
};

int main() {
    // Polymorphism: different objects, same call site
    vector<unique_ptr<Animal>> animals;
    animals.push_back(make_unique<Dog>());
    animals.push_back(make_unique<Cat>());

    for (const auto& a : animals) a->speak();  // virtual dispatch

    Animal* p = new Dog();
    p->speak();    // Woof! — virtual, calls Dog::speak
    delete p;

    Animal* q = new Cat();
    q->speak();    // Meow!
    delete q;

    return 0;
}
