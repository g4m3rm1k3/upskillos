#include <iostream>
#include <memory>
using namespace std;

class Animal { public: virtual ~Animal() {} };
class Dog : public Animal { public: void bark() { cout << "Dog barks\n"; } };
class Cat : public Animal { public: void meow() { cout << "Cat meows\n"; } };

int main() {
    unique_ptr<Animal> a = make_unique<Dog>();

    // dynamic_cast: safe downcast — returns nullptr if wrong type
    Dog* d = dynamic_cast<Dog*>(a.get());
    if (d) d->bark();

    Cat* c = dynamic_cast<Cat*>(a.get());
    if (!c) cout << "Cat is not a Dog" << endl;

    return 0;
}
