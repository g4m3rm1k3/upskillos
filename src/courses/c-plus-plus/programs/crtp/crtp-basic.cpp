#include <iostream>
using namespace std;

// CRTP: Base<Derived> — static polymorphism without virtual
template<typename Derived>
struct Animal {
    void speak() {
        // Cast to derived and call its method — resolved at compile time
        static_cast<Derived*>(this)->doSpeak();
    }
    string name() { return static_cast<Derived*>(this)->getName(); }
};

struct Dog : Animal<Dog> {
    void doSpeak() { cout << "woof\n"; }
    string getName() { return "Rex"; }
};

struct Cat : Animal<Cat> {
    void doSpeak() { cout << "meow\n"; }
    string getName() { return "Whiskers"; }
};

// CRTP for unique IDs: each instance gets an auto-incremented ID
template<typename T>
struct Counted {
    static int count;
    int id;
    Counted() : id(++count) {}
};
template<typename T> int Counted<T>::count = 0;

struct Entity : Counted<Entity> {};

int main() {
    Dog d; Cat c;
    cout << "Dog: speak="; d.speak();
    cout << "Cat: speak="; c.speak();
    cout << "Dog name: " << d.name() << "  id=";

    Entity e1, e2;
    cout << e1.id << "\n";
    cout << "count: " << Counted<Entity>::count << "\n";

    return 0;
}
