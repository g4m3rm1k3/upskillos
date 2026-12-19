const cpp = String.raw

export const INTERMEDIATE = {
  'structs-and-classes': {
    title: 'A counter that cannot be cheated',
    task: 'Finish the class `Turnstile`. `coin()` unlocks it. `push()` lets one person through if it is unlocked, and locks it again; when it is locked, nothing happens. `passed()` says how many got through. The two members are private, so the only way to change them is through your functions, and the count is always right.',
    start: cpp`#include <iostream>
using namespace std;

class Turnstile {
public:
    void coin() {
    }
    void push() {
    }
    int passed() const { return count; }

private:
    bool isUnlocked = false;
    int count = 0;
};

int main() {
    Turnstile gate;
    gate.push();
    gate.coin();
    gate.push();
    cout << gate.passed() << endl;   // 1
    return 0;
}
`,
    solution: cpp`#include <iostream>
using namespace std;

class Turnstile {
public:
    void coin() {
        isUnlocked = true;
    }
    void push() {
        if (!isUnlocked) return;
        isUnlocked = false;
        count++;
    }
    int passed() const { return count; }

private:
    bool isUnlocked = false;
    int count = 0;
};

int main() {
    Turnstile gate;
    gate.push();
    gate.coin();
    gate.push();
    cout << gate.passed() << endl;   // 1
    return 0;
}
`,
    checks: [
      { text: 'A coin and a push let one person through', hint: '`coin()` sets `isUnlocked`. `push()` looks at it.', setup: 'Turnstile t; t.coin(); t.push();', got: 't.passed()', want: '1' },
      { text: 'A push without a coin does nothing', hint: 'Return early when it is locked.', setup: 'Turnstile t; t.push(); t.push(); t.coin(); t.push();', got: 't.passed()', want: '1' },
      { text: 'One coin is good for one person', hint: 'Lock it again in `push()`.', setup: 'Turnstile t; t.coin(); t.push(); t.push();', got: 't.passed()', want: '1' },
      { text: 'Two gates count separately', hint: 'The members belong to the object. Do not make them global or static.', setup: 'Turnstile a, b; a.coin(); a.push();', got: 'b.passed() + a.passed() * 10', want: '10' },
    ],
  },

  'constructors-destructors-raii': {
    title: 'Open and close, without fail',
    task: 'Write a class `Door` that keeps the global `openDoors` right. Its constructor adds one and its destructor takes one off. Nobody has to remember to close a door: the destructor runs at the closing brace, also when the function returns early or throws.',
    start: cpp`#include <iostream>
using namespace std;

int openDoors = 0;

class Door {
public:
    Door() {
    }
};

int main() {
    {
        Door front;
        cout << "inside: " << openDoors << endl;    // 1
    }
    cout << "after: " << openDoors << endl;         // 0
    return 0;
}
`,
    solution: cpp`#include <iostream>
using namespace std;

int openDoors = 0;

class Door {
public:
    Door() {
        openDoors++;
    }
    ~Door() {
        openDoors--;
    }
    Door(const Door&) = delete;              // a copy would close the same door twice
    Door& operator=(const Door&) = delete;
};

int main() {
    {
        Door front;
        cout << "inside: " << openDoors << endl;    // 1
    }
    cout << "after: " << openDoors << endl;         // 0
    return 0;
}
`,
    checks: [
      { text: 'A door is open while the object exists', hint: 'Add one in the constructor.', setup: 'openDoors = 0; Door d;', got: 'openDoors', want: '1' },
      { text: 'It is closed again at the end of the block', hint: 'The destructor is called `~Door()`.', setup: 'openDoors = 0; int during = 0; { Door a; Door b; during = openDoors; }', got: 'during * 10 + openDoors', want: '20' },
      { text: 'It is closed when an exception leaves the block', hint: 'Nothing to add: destructors run while the exception is on its way. That is why this beats calling `close()` yourself.', setup: 'openDoors = 5; int during = 0; try { Door a; during = openDoors; throw 1; } catch (int) {}', got: 'during * 10 + openDoors', want: '65' },
      { text: 'A door cannot be copied', hint: '`Door(const Door&) = delete;` Otherwise two objects would each close the same door.', got: 'std::is_copy_constructible_v<Door>', want: 'false' },
    ],
  },

  'inheritance-polymorphism': {
    title: 'Shapes that know their own area',
    task: '`totalArea` gets pointers to `Shape` and should add up the areas, whatever shapes they are. It prints 0, because `Shape::area` is an ordinary function and the compiler chooses it by the type of the pointer. Make the choice depend on the object instead, and give `Circle` its area (use 3.0 for pi, to keep the numbers round).',
    start: cpp`#include <iostream>
#include <memory>
#include <vector>
using namespace std;

struct Shape {
    double area() const { return 0; }
};

struct Square : Shape {
    double side;
    Square(double s) : side(s) {}
    double area() const { return side * side; }
};

struct Circle : Shape {
    double radius;
    Circle(double r) : radius(r) {}
};

double totalArea(const vector<unique_ptr<Shape>>& shapes) {
    double total = 0;
    for (const auto& shape : shapes) total += shape->area();
    return total;
}

int main() {
    vector<unique_ptr<Shape>> shapes;
    shapes.push_back(make_unique<Square>(2));
    shapes.push_back(make_unique<Circle>(1));
    cout << totalArea(shapes) << endl;   // 7
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <memory>
#include <vector>
using namespace std;

struct Shape {
    virtual ~Shape() = default;
    virtual double area() const = 0;
};

struct Square : Shape {
    double side;
    Square(double s) : side(s) {}
    double area() const override { return side * side; }
};

struct Circle : Shape {
    double radius;
    Circle(double r) : radius(r) {}
    double area() const override { return 3.0 * radius * radius; }
};

double totalArea(const vector<unique_ptr<Shape>>& shapes) {
    double total = 0;
    for (const auto& shape : shapes) total += shape->area();
    return total;
}

int main() {
    vector<unique_ptr<Shape>> shapes;
    shapes.push_back(make_unique<Square>(2));
    shapes.push_back(make_unique<Circle>(1));
    cout << totalArea(shapes) << endl;   // 7
    return 0;
}
`,
    checks: [
      { text: 'A square of side 3 counts as 9', hint: 'Put `virtual` in front of `area` in Shape, and `override` after it in Square.', setup: 'std::vector<std::unique_ptr<Shape>> v; v.push_back(std::make_unique<Square>(3));', got: 'totalArea(v)', want: '9.0' },
      { text: 'A circle of radius 2 counts as 12', hint: 'Circle needs its own `area() const override`.', setup: 'std::vector<std::unique_ptr<Shape>> v; v.push_back(std::make_unique<Circle>(2));', got: 'totalArea(v)', want: '12.0' },
      { text: 'Shape has a virtual destructor', hint: 'The `unique_ptr<Shape>` deletes through a Shape pointer. `virtual ~Shape() = default;` makes sure the whole object is destroyed.', got: 'std::has_virtual_destructor_v<Shape>', want: 'true' },
    ],
  },

  templates: {
    title: 'One function for every type',
    task: '`largest` finds the largest element of a vector of `int`. Turn it into a template, so the same code also works for `double` and `string`. The compiler writes a version for each type you use it with, and works out `T` from the argument. Nothing in the body has to know the type, except the variable that holds the best so far.',
    start: cpp`#include <iostream>
#include <string>
#include <vector>
using namespace std;

int largest(const vector<int>& items) {
    int best = items[0];
    for (const int& item : items) {
        if (best < item) best = item;
    }
    return best;
}

int main() {
    vector<int> numbers = {3, 8, 5};
    cout << largest(numbers) << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <string>
#include <vector>
using namespace std;

template <typename T>
T largest(const vector<T>& items) {
    T best = items[0];
    for (const T& item : items) {
        if (best < item) best = item;
    }
    return best;
}

int main() {
    vector<int> numbers = {3, 8, 5};
    cout << largest(numbers) << endl;
    vector<string> fruit = {"pear", "apple", "plum"};
    cout << largest(fruit) << endl;
    return 0;
}
`,
    checks: [
      { text: 'It works for a vector of int', hint: 'Put `template <typename T>` above it and write T where it says int.', got: 'largest(std::vector<int>{3, 8, 5})', want: '8' },
      { text: 'It works for a vector of double', hint: 'The return type and `best` must be T too, or 2.5 becomes 2.', got: 'largest(std::vector<double>{1.5, 2.5, 0.5})', want: '2.5' },
      { text: 'It works for a vector of string', hint: 'Strings can be compared with `<`: the later word in the dictionary is the larger.', got: 'largest(std::vector<std::string>{"pear", "apple", "plum"})', want: 'std::string("plum")' },
    ],
  },

  'smart-pointers': {
    title: 'Hand over the ownership',
    task: 'A `unique_ptr` is the only owner of its object, so it cannot be copied, only moved. `takeFirst` should take the first toy out of the box and give it to the caller: afterwards the caller owns it, and the box holds one toy fewer. An empty box gives back an empty pointer.',
    start: cpp`#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

struct Toy { string name; };

unique_ptr<Toy> takeFirst(vector<unique_ptr<Toy>>& box) {
    return nullptr;
}

int main() {
    vector<unique_ptr<Toy>> box;
    box.push_back(make_unique<Toy>("robot"));
    box.push_back(make_unique<Toy>("ball"));
    unique_ptr<Toy> mine = takeFirst(box);
    if (mine) cout << "I have the " << mine->name << ", " << box.size() << " left" << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

struct Toy { string name; };

unique_ptr<Toy> takeFirst(vector<unique_ptr<Toy>>& box) {
    if (box.empty()) return nullptr;
    unique_ptr<Toy> first = move(box[0]);   // box[0] is now empty
    box.erase(box.begin());                 // and this removes the empty place
    return first;
}

int main() {
    vector<unique_ptr<Toy>> box;
    box.push_back(make_unique<Toy>("robot"));
    box.push_back(make_unique<Toy>("ball"));
    unique_ptr<Toy> mine = takeFirst(box);
    if (mine) cout << "I have the " << mine->name << ", " << box.size() << " left" << endl;
    return 0;
}
`,
    checks: [
      { text: 'The caller gets the first toy', hint: '`unique_ptr<Toy> first = move(box[0]);` moves the ownership out of the vector.', setup: 'std::vector<std::unique_ptr<Toy>> b; b.push_back(std::make_unique<Toy>("robot")); b.push_back(std::make_unique<Toy>("ball")); auto t = takeFirst(b);', got: 't ? t->name : "nothing"', want: 'std::string("robot")' },
      { text: 'The box has one toy fewer, and the next one is first', hint: 'After the move an empty pointer is left in the vector. Erase it.', setup: 'std::vector<std::unique_ptr<Toy>> b; b.push_back(std::make_unique<Toy>("robot")); b.push_back(std::make_unique<Toy>("ball")); takeFirst(b);', got: 'b.size() == 1 && b[0] ? b[0]->name : "something else"', want: 'std::string("ball")' },
      { text: 'An empty box gives an empty pointer', hint: 'Check `box.empty()` before you touch `box[0]`.', setup: 'std::vector<std::unique_ptr<Toy>> b;', got: 'takeFirst(b) == nullptr', want: 'true' },
    ],
  },

  'file-io': {
    title: 'Add up a column',
    task: 'Each line of the input is a name, a comma and a whole number: `Alice,92`. Return the sum of the numbers. The function takes an `istream&`, so it works on a file, on the keyboard and on a `stringstream`. Read line by line, and split each line at the comma.',
    start: cpp`#include <iostream>
#include <sstream>
#include <string>
using namespace std;

int sumScores(istream& in) {
    int sum = 0;
    string line;
    while (getline(in, line)) {
        // line is "Alice,92": get the part after the comma
    }
    return sum;
}

int main() {
    stringstream file("Alice,92\nBob,87\n");
    cout << sumScores(file) << endl;   // 179
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <sstream>
#include <string>
using namespace std;

int sumScores(istream& in) {
    int sum = 0;
    string line;
    while (getline(in, line)) {
        stringstream parts(line);
        string name, score;
        getline(parts, name, ',');    // up to the comma
        getline(parts, score);        // the rest of the line
        sum += stoi(score);
    }
    return sum;
}

int main() {
    stringstream file("Alice,92\nBob,87\n");
    cout << sumScores(file) << endl;   // 179
    return 0;
}
`,
    checks: [
      { text: '`Alice,92` and `Bob,87` add up to 179', hint: "Put the line in a `stringstream` and read it with `getline(parts, name, ',')`. `stoi` makes a number of the rest.", setup: cpp`std::stringstream s("Alice,92\nBob,87\n");`, got: 'sumScores(s)', want: '179' },
      { text: 'A name with a space works', hint: 'Split at the comma. `>>` would stop at the space.', setup: cpp`std::stringstream s("Ada Lovelace,100\n");`, got: 'sumScores(s)', want: '100' },
      { text: 'An empty file gives 0', hint: 'The loop does not run at all, so the sum stays 0.', setup: 'std::stringstream s("");', got: 'sumScores(s)', want: '0' },
    ],
  },

  exceptions: {
    title: 'Refuse a bad value',
    task: '`setSpeed` should refuse a speed below 0 or above 200 by throwing an `out_of_range`, and leave the old speed as it was. `trySetSpeed` calls it and returns `false` if it threw. The one that finds the problem throws; the one that knows what to do about it catches.',
    start: cpp`#include <iostream>
#include <stdexcept>
using namespace std;

int speed = 0;

void setSpeed(int wanted) {
    speed = wanted;
}

bool trySetSpeed(int wanted) {
    setSpeed(wanted);
    return true;
}

int main() {
    cout << boolalpha << trySetSpeed(90) << " " << speed << endl;
    cout << trySetSpeed(900) << " " << speed << endl;   // false 90
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <stdexcept>
using namespace std;

int speed = 0;

void setSpeed(int wanted) {
    if (wanted < 0 || wanted > 200) throw out_of_range("speed must be from 0 to 200");
    speed = wanted;   // only reached when the value is good
}

bool trySetSpeed(int wanted) {
    try {
        setSpeed(wanted);
        return true;
    } catch (const out_of_range& problem) {
        return false;
    }
}

int main() {
    cout << boolalpha << trySetSpeed(90) << " " << speed << endl;
    cout << trySetSpeed(900) << " " << speed << endl;   // false 90
    return 0;
}
`,
    checks: [
      { text: 'A good speed is set', hint: 'Only throw outside 0 to 200. Both limits are allowed.', setup: 'speed = 0; bool ok = trySetSpeed(200);', got: 'ok ? speed : -1', want: '200' },
      { text: '`setSpeed(201)` throws an out_of_range', hint: '`throw out_of_range("a message");`', setup: 'bool threw = false; try { setSpeed(201); } catch (const std::out_of_range&) { threw = true; }', got: 'threw', want: 'true' },
      { text: '`trySetSpeed(-1)` returns false', hint: 'Put the call in `try { }` and return false from the `catch`.', got: 'trySetSpeed(-1)', want: 'false' },
      { text: 'A refused speed leaves the old one in place', hint: 'Check first, and set only after that.', setup: 'speed = 50; trySetSpeed(999);', got: 'speed', want: '50' },
    ],
  },

  'stl-containers': {
    title: 'The first one seen twice',
    task: 'Return the first number that has already appeared: 3 for {5, 3, 8, 3, 5}. Return -1 if no number appears twice. Walk through the vector and remember what you have seen in an `unordered_set`, which tells you in one step whether a value is in it. Comparing every pair would take n² steps.',
    start: cpp`#include <iostream>
#include <unordered_set>
#include <vector>
using namespace std;

int firstRepeat(const vector<int>& numbers) {
    unordered_set<int> seen;
    return -1;
}

int main() {
    cout << firstRepeat({5, 3, 8, 3, 5}) << endl;   // 3
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <unordered_set>
#include <vector>
using namespace std;

int firstRepeat(const vector<int>& numbers) {
    unordered_set<int> seen;
    for (int n : numbers) {
        if (seen.count(n)) return n;
        seen.insert(n);
    }
    return -1;
}

int main() {
    cout << firstRepeat({5, 3, 8, 3, 5}) << endl;   // 3
    return 0;
}
`,
    checks: [
      { text: 'In {5, 3, 8, 3, 5} it is 3', hint: 'For each number: is it in `seen`? Then return it. If not, insert it.', got: 'firstRepeat({5, 3, 8, 3, 5})', want: '3' },
      { text: 'In {1, 2, 3} there is none, so -1', hint: 'The `return -1` belongs after the loop, not inside it.', got: 'firstRepeat({1, 2, 3})', want: '-1' },
      { text: 'In {7, 7} it is 7', hint: 'Look before you insert, or the first 7 finds itself.', got: 'firstRepeat({7, 7})', want: '7' },
      { text: 'It is quick for 200,000 different numbers', hint: 'Comparing every pair would take 20 billion steps. The set needs one for each number.', setup: 'std::vector<int> v(200000); for (int i = 0; i < 200000; i++) v[i] = i; v.push_back(199999);', got: 'firstRepeat(v)', want: '199999' },
    ],
  },

  'lambdas-algorithms': {
    title: 'Count what is above a limit',
    task: 'Return how many of the temperatures are above `limit`. `count_if` walks through the vector and asks your lambda about each element. The lambda needs `limit`, which is a variable outside it, so it has to capture it in the square brackets.',
    start: cpp`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int countAbove(const vector<double>& temperatures, double limit) {
    return count_if(temperatures.begin(), temperatures.end(),
                    [](double t) { return false; });
}

int main() {
    cout << countAbove({18.5, 22.0, 25.5, 30.1}, 22.0) << endl;   // 2
    return 0;
}
`,
    solution: cpp`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int countAbove(const vector<double>& temperatures, double limit) {
    return count_if(temperatures.begin(), temperatures.end(),
                    [limit](double t) { return t > limit; });
}

int main() {
    cout << countAbove({18.5, 22.0, 25.5, 30.1}, 22.0) << endl;   // 2
    return 0;
}
`,
    checks: [
      { text: 'Two of {18.5, 22, 25.5, 30.1} are above 22', hint: 'The lambda is `[limit](double t) { return t > limit; }`.', got: 'countAbove({18.5, 22.0, 25.5, 30.1}, 22.0)', want: '2' },
      { text: 'The limit itself is not above the limit', hint: 'Use `>`, not `>=`.', got: 'countAbove({5.0, 5.0}, 5.0)', want: '0' },
      { text: 'Another limit gives another count', hint: 'Capture `limit`. Writing 22 in the lambda only works for 22.', got: 'countAbove({1.0, 2.0, 3.0}, 0.5)', want: '3' },
    ],
  },

  'move-semantics': {
    title: 'Steal, and leave it empty',
    task: 'The class `Buffer` owns memory through a raw pointer. Write its move constructor. It takes over the pointer and the size from `other`, so nothing is copied, and then sets `other.data` to `nullptr` and `other.size` to 0. If you leave `other` as it was, both destructors free the same memory.',
    start: cpp`#include <iostream>
#include <utility>
using namespace std;

struct Buffer {
    int size;
    int* data;

    explicit Buffer(int n) : size(n), data(new int[n]{}) {}
    Buffer(const Buffer&) = delete;
    ~Buffer() { delete[] data; }

    // This one makes a new block of memory, and takes nothing over
    Buffer(Buffer&& other) noexcept : size(other.size), data(new int[other.size]{}) {
    }
};

int main() {
    Buffer a(3);
    a.data[0] = 42;
    Buffer b = move(a);
    cout << b.data[0] << " " << a.size << endl;   // 42 0
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <utility>
using namespace std;

struct Buffer {
    int size;
    int* data;

    explicit Buffer(int n) : size(n), data(new int[n]{}) {}
    Buffer(const Buffer&) = delete;
    ~Buffer() { delete[] data; }

    Buffer(Buffer&& other) noexcept : size(other.size), data(other.data) {
        other.size = 0;
        other.data = nullptr;   // delete[] nullptr does nothing, so this is safe to destroy
    }
};

int main() {
    Buffer a(3);
    a.data[0] = 42;
    Buffer b = move(a);
    cout << b.data[0] << " " << a.size << endl;   // 42 0
    return 0;
}
`,
    checks: [
      { text: 'The new buffer has the very same memory', hint: 'Initialise with `data(other.data)`: copy the address, not the elements.', setup: 'Buffer a(4); int* before = a.data; Buffer b = std::move(a); if (a.data == b.data) a.data = nullptr;', got: 'b.data == before', want: 'true' },
      { text: 'The old one no longer points at it', hint: '`other.data = nullptr;` in the body.', setup: 'Buffer a(4); Buffer b = std::move(a); bool isEmpty = a.data == nullptr; if (a.data == b.data) a.data = nullptr;', got: 'isEmpty', want: 'true' },
      { text: 'The old one has size 0, the new one size 4', hint: 'Set `other.size = 0;` after you have taken it over.', setup: 'Buffer a(4); Buffer b = std::move(a); if (a.data == b.data) a.data = nullptr;', got: 'b.size * 10 + a.size', want: '40' },
    ],
  },
}
