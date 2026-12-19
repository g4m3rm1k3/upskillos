#include <iostream>
#include <string>
using namespace std;

class BankAccount {
    string owner;
    double balance;
public:
    BankAccount(string name, double initial)
        : owner(name), balance(initial > 0 ? initial : 0) {}

    bool deposit(double amount) {
        if (amount <= 0) return false;
        balance += amount; return true;
    }

    bool withdraw(double amount) {
        if (amount <= 0 || amount > balance) return false;
        balance -= amount; return true;
    }

    void print() const {
        cout << owner << ": $" << balance << endl;
    }
};

int main() {
    BankAccount acc("Alice", 100);
    acc.print();
    cout << "deposit $50: " << (acc.deposit(50) ? "ok" : "denied") << endl;
    cout << "withdraw $200: " << (acc.withdraw(200) ? "ok" : "denied") << endl;
    acc.print();
    return 0;
}
