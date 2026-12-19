#include <iostream>
#include <string>
using namespace std;

class Animal {
protected:
    string name;
public:
    Animal(string n) : name(n) {}
    void speak()  const { cout << name << " says: ..." << endl; }
    void breathe()const { cout << name << " breathes" << endl; }
};

class Dog : public Animal {
public:
    Dog(string n) : Animal(n) {}
    void speak() const { cout << name << " says: Woof!" << endl; }  // override
    void run()   const { cout << name << " runs" << endl; }         // new method
};

int main() {
    Animal a("Animal");
    Dog d("Dog");
    a.speak();
    d.speak();   // calls Dog::speak, not Animal::speak
    d.run();
    return 0;
}
