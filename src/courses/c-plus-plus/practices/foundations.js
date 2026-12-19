const cpp = String.raw

export const FOUNDATIONS = {
  'hello-world': {
    title: 'Print two lines',
    task: 'Make the program print exactly two lines: `Hello, C++!` and then `I compiled this.` The compiler only checks the grammar. Whether the text is the right text is up to you, so compare every comma and capital.',
    start: cpp`#include <iostream>
using namespace std;

int main() {
    cout << "Hello" << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
using namespace std;

int main() {
    cout << "Hello, C++!" << endl;
    cout << "I compiled this." << endl;
    return 0;
}
`,
    checks: [
      { text: 'The first line is `Hello, C++!`', hint: 'Change the text between the quotes. The comma, the space and the exclamation mark all count.', setup: 'std::string all = printed(learnerMain);', got: cpp`all.substr(0, all.find('\n'))`, want: '"Hello, C++!"' },
      { text: 'Two lines are printed, and nothing else', hint: 'Copy the `cout` line and change its text. Each `endl` ends one line.', got: 'printed(learnerMain)', want: cpp`"Hello, C++!\nI compiled this.\n"` },
      { text: '`main` returns 0, so the shell knows it went well', hint: '`return 0;` is the last statement in main.', setup: 'int code = -1; printed([&] { code = learnerMain(); });', got: 'code', want: '0' },
    ],
  },

  'variables-and-types': {
    title: 'An average that keeps its decimals',
    task: '`average(a, b)` should give the number halfway between two whole numbers: 2.5 for 2 and 3. Right now it gives 2, although it returns a `double`. The division happens first, between two `int`s, and only its whole-number answer is turned into a double. Fix it without changing the types of the parameters.',
    start: cpp`#include <iostream>
using namespace std;

double average(int a, int b) {
    return (a + b) / 2;
}

int main() {
    cout << average(2, 3) << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
using namespace std;

double average(int a, int b) {
    return (a + b) / 2.0;   // 2.0 is a double, so this division keeps its decimals
}

int main() {
    cout << average(2, 3) << endl;
    return 0;
}
`,
    checks: [
      { text: '`average(2, 3)` is 2.5', hint: 'If one side of the `/` is a double, the division is done with doubles.', got: 'average(2, 3)', want: '2.5' },
      { text: '`average(4, 6)` is 5', hint: 'Add first, then divide: the brackets around `a + b` matter.', got: 'average(4, 6)', want: '5.0' },
      { text: '`average(-1, 0)` is -0.5', hint: 'The same change handles this one. Check that you did not round anywhere.', got: 'average(-1, 0)', want: '-0.5' },
    ],
  },

  'input-with-cin': {
    title: 'Read an age, then a full name',
    task: 'The program asks for an age and then for a full name, and should end with a line such as `Ada Lovelace is 36`. As it stands the name comes out empty: `>>` took the number and left the Enter behind, and `getline` stops at the first Enter it sees. Throw the rest of that line away before you read the name.',
    start: cpp`#include <iostream>
#include <string>
using namespace std;

int main() {
    int age;
    cin >> age;

    string name;
    getline(cin, name);

    cout << name << " is " << age << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <string>
using namespace std;

int main() {
    int age;
    cin >> age;
    cin.ignore(1000, '\n');   // drop the Enter that >> left behind

    string name;
    getline(cin, name);

    cout << name << " is " << age << endl;
    return 0;
}
`,
    checks: [
      { text: 'Typing `36` and then `Ada Lovelace` prints `Ada Lovelace is 36`', hint: "`cin.ignore(1000, '\\n');` goes between the two reads.", got: cpp`printed(learnerMain, "36\nAda Lovelace\n")`, want: cpp`"Ada Lovelace is 36\n"` },
      { text: 'It still works with spaces after the number', hint: 'A plain `cin.ignore()` drops only one character. Give it a count and the character to stop at.', got: cpp`printed(learnerMain, "36  \nAda Lovelace\n")`, want: cpp`"Ada Lovelace is 36\n"` },
      { text: 'A name of one word works too', hint: 'getline reads the whole line, however many words are on it.', got: cpp`printed(learnerMain, "7\nBo\n")`, want: cpp`"Bo is 7\n"` },
    ],
  },

  'operators-and-expressions': {
    title: 'Hours and minutes',
    task: 'Split a number of minutes into whole hours and the minutes left over: 135 minutes is 2 hours and 15 minutes. `/` between whole numbers says how many times 60 fits, and `%` says what is left.',
    start: cpp`#include <iostream>
using namespace std;

int wholeHours(int minutes) {
    return 0;
}

int minutesLeft(int minutes) {
    return 0;
}

int main() {
    cout << wholeHours(135) << " h " << minutesLeft(135) << " min" << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
using namespace std;

int wholeHours(int minutes) {
    return minutes / 60;
}

int minutesLeft(int minutes) {
    return minutes % 60;
}

int main() {
    cout << wholeHours(135) << " h " << minutesLeft(135) << " min" << endl;
    return 0;
}
`,
    checks: [
      { text: '135 minutes is 2 whole hours', hint: 'Divide by 60. The result is cut off, not rounded, which is what you want here.', got: 'wholeHours(135)', want: '2' },
      { text: '15 minutes are left', hint: '`135 % 60` is the remainder of that same division.', got: 'minutesLeft(135)', want: '15' },
      { text: '59 minutes is 0 hours and 59 minutes', hint: '60 fits into 59 zero times, and all 59 are left.', got: 'wholeHours(59) * 100 + minutesLeft(59)', want: '59' },
      { text: '120 minutes leaves nothing over', hint: 'A remainder of 0 means it divides exactly.', got: 'minutesLeft(120)', want: '0' },
    ],
  },

  branching: {
    title: 'The price of a ticket',
    task: 'A ticket costs 12. It is free below the age of 4, costs 6 from 4 up to and including 17, and costs 8 from the age of 65. The branches are tried from the top and only the first true one runs, so when you reach the second condition you already know the first was false.',
    start: cpp`#include <iostream>
using namespace std;

int ticketPrice(int age) {
    return 12;
}

int main() {
    for (int age : {3, 4, 17, 18, 64, 65}) {
        cout << age << ": " << ticketPrice(age) << endl;
    }
    return 0;
}
`,
    solution: cpp`#include <iostream>
using namespace std;

int ticketPrice(int age) {
    if (age < 4) {
        return 0;
    } else if (age < 18) {
        return 6;
    } else if (age >= 65) {
        return 8;
    }
    return 12;
}

int main() {
    for (int age : {3, 4, 17, 18, 64, 65}) {
        cout << age << ": " << ticketPrice(age) << endl;
    }
    return 0;
}
`,
    checks: [
      { text: 'Age 3 is free', hint: 'Start with `if (age < 4)` and return 0.', got: 'ticketPrice(3)', want: '0' },
      { text: 'Ages 4 and 17 both cost 6', hint: 'The limits are where mistakes hide. 17 is still a child: `age < 18`.', got: 'ticketPrice(4) + ticketPrice(17)', want: '12' },
      { text: 'Ages 18 and 64 both cost 12', hint: 'Neither of these should match any condition.', got: 'ticketPrice(18) + ticketPrice(64)', want: '24' },
      { text: 'Age 65 costs 8', hint: '"From 65" includes 65, so use `>=`.', got: 'ticketPrice(65)', want: '8' },
    ],
  },

  loops: {
    title: 'Count the digits',
    task: 'Return how many digits a whole number has: 5 for 40123. Dividing by 10 drops the last digit, so count how often you can do that before nothing is left. You do not know the number of rounds in advance, which is what `while` is for. The number is never negative, and 0 has one digit.',
    start: cpp`#include <iostream>
using namespace std;

int countDigits(int n) {
    int digits = 0;
    // Drop the last digit until n is 0, counting as you go
    return digits;
}

int main() {
    cout << countDigits(40123) << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
using namespace std;

int countDigits(int n) {
    int digits = 0;
    do {
        n /= 10;
        digits++;
    } while (n > 0);
    return digits;
}

int main() {
    cout << countDigits(40123) << endl;
    return 0;
}
`,
    checks: [
      { text: '`countDigits(40123)` is 5', hint: 'Inside the loop: `n /= 10;` and `digits++;`.', got: 'countDigits(40123)', want: '5' },
      { text: '`countDigits(7)` is 1', hint: '7 / 10 is 0, so the loop runs once.', got: 'countDigits(7)', want: '1' },
      { text: '`countDigits(0)` is 1', hint: 'A `while (n > 0)` never starts when n is 0. `do { } while (n > 0);` always runs once.', got: 'countDigits(0)', want: '1' },
      { text: '`countDigits(1000)` is 4', hint: 'The zeros are digits too. Compare n with 0, not the digit you drop.', got: 'countDigits(1000)', want: '4' },
    ],
  },

  functions: {
    title: 'Change the caller\'s variable',
    task: '`applyDiscount(price, percent)` should lower the price it is given, so that the caller\'s own variable changes. It returns nothing. Right now it changes a copy, which disappears when the function ends. One character in the parameter list fixes that.',
    start: cpp`#include <iostream>
using namespace std;

void applyDiscount(double price, double percent) {
    price = price - price * percent / 100;
}

int main() {
    double price = 80;
    applyDiscount(price, 25);
    cout << price << endl;   // should print 60
    return 0;
}
`,
    solution: cpp`#include <iostream>
using namespace std;

void applyDiscount(double& price, double percent) {   // & : price is the caller's variable
    price = price - price * percent / 100;
}

int main() {
    double price = 80;
    applyDiscount(price, 25);
    cout << price << endl;   // should print 60
    return 0;
}
`,
    checks: [
      { text: '25 percent off 80 leaves 60 in the caller\'s variable', hint: 'Write `double& price`: another name for the variable that was passed.', setup: 'double p = 80; applyDiscount(p, 25);', got: 'p', want: '60.0' },
      { text: 'Two discounts after each other both count', hint: 'Each call changes the same variable, so the second starts from 90.', setup: 'double p = 100; applyDiscount(p, 10); applyDiscount(p, 10);', got: 'p', want: '81.0' },
      { text: 'The percentage can still be a plain number such as 50', hint: 'Only the price needs the `&`. A reference cannot be attached to the number 50.', setup: 'double p = 10; applyDiscount(p, 50);', got: 'p', want: '5.0' },
    ],
  },

  'arrays-and-strings': {
    title: 'Count a letter',
    task: 'Return how often the character `wanted` occurs in `text`. A string is a row of characters, so a range-based `for` hands you each `char` in turn. Compare it with `==`, and remember that one character goes in single quotes: `\'a\'`.',
    start: cpp`#include <iostream>
#include <string>
using namespace std;

int countLetter(const string& text, char wanted) {
    int count = 0;
    return count;
}

int main() {
    cout << countLetter("banana", 'a') << endl;
    return 0;
}
`,
    solution: cpp`#include <iostream>
#include <string>
using namespace std;

int countLetter(const string& text, char wanted) {
    int count = 0;
    for (char c : text) {
        if (c == wanted) count++;
    }
    return count;
}

int main() {
    cout << countLetter("banana", 'a') << endl;
    return 0;
}
`,
    checks: [
      { text: '`a` occurs 3 times in `banana`', hint: '`for (char c : text)` and, inside it, `if (c == wanted)`.', got: `countLetter("banana", 'a')`, want: '3' },
      { text: '`z` occurs 0 times', hint: 'The count starts at 0 and nothing raises it.', got: `countLetter("banana", 'z')`, want: '0' },
      { text: 'An empty text gives 0', hint: 'With no characters, the loop body never runs.', got: `countLetter("", 'a')`, want: '0' },
      { text: 'A letter at the very end counts', hint: 'If you used an index, it has to run up to `text.length() - 1`, so `i < text.length()`.', got: `countLetter("xo", 'o')`, want: '1' },
    ],
  },

  'pointers-and-references': {
    title: 'Point at the largest',
    task: 'Return a pointer to the largest of `n` numbers, or `nullptr` when there are none. A pointer says where something is, so the caller can read the value and also change it. `numbers + i` is the address of element i, and `*` reads what is there.',
    start: cpp`#include <iostream>
using namespace std;

int* findLargest(int* numbers, int n) {
    return nullptr;
}

int main() {
    int scores[] = {4, 9, 2};
    int* best = findLargest(scores, 3);
    if (best != nullptr) {
        cout << *best << " at index " << best - scores << endl;
    }
    return 0;
}
`,
    solution: cpp`#include <iostream>
using namespace std;

int* findLargest(int* numbers, int n) {
    if (n == 0) return nullptr;
    int* largest = numbers;             // start with the first one
    for (int i = 1; i < n; i++) {
        if (*(numbers + i) > *largest) largest = numbers + i;
    }
    return largest;
}

int main() {
    int scores[] = {4, 9, 2};
    int* best = findLargest(scores, 3);
    if (best != nullptr) {
        cout << *best << " at index " << best - scores << endl;
    }
    return 0;
}
`,
    checks: [
      { text: 'It points at the 9 in {4, 9, 2}', hint: 'Keep a pointer to the best so far, and move it when you find something larger.', setup: 'int a[] = {4, 9, 2}; int* p = findLargest(a, 3);', got: 'p ? int(p - a) : -1', want: '1' },
      { text: 'Writing through it changes the array', hint: 'Return an address inside the array, not the address of a local variable.', setup: 'int a[] = {4, 9, 2}; int* p = findLargest(a, 3); if (p) *p = 100;', got: 'a[1]', want: '100' },
      { text: 'All negative numbers work', hint: 'Start from the first element, not from 0.', setup: 'int a[] = {-5, -2, -8}; int* p = findLargest(a, 3);', got: 'p ? *p : 0', want: '-2' },
      { text: 'With no numbers it returns nullptr', hint: 'Check `n == 0` before you look at any element.', setup: 'int a[] = {1};', got: 'findLargest(a, 0) == nullptr', want: 'true' },
    ],
  },

  'stl-basics': {
    title: 'The middle value',
    task: 'Return the median: the value in the middle once the numbers are sorted. The vector always has an odd number of elements. `numbers` is a copy, so you may sort it without disturbing the caller.',
    start: cpp`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int median(vector<int> numbers) {
    return numbers[0];
}

int main() {
    cout << median({30, 10, 50, 20, 40}) << endl;
    return 0;
}
`,
    solution: cpp`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int median(vector<int> numbers) {
    sort(numbers.begin(), numbers.end());
    return numbers[numbers.size() / 2];
}

int main() {
    cout << median({30, 10, 50, 20, 40}) << endl;
    return 0;
}
`,
    checks: [
      { text: 'The median of {30, 10, 50, 20, 40} is 30', hint: '`sort(numbers.begin(), numbers.end());` first.', got: 'median({30, 10, 50, 20, 40})', want: '30' },
      { text: 'The median of {9, 1, 2} is 2', hint: 'Of 3 elements the middle one has index 1, which is 3 / 2.', got: 'median({9, 1, 2})', want: '2' },
      { text: 'One number is its own median', hint: '1 / 2 is 0, so the same expression works.', got: 'median({7})', want: '7' },
      { text: 'The caller\'s vector keeps its order', hint: 'Leave the parameter as a copy: no `&`.', setup: 'std::vector<int> v{3, 1, 2}; median(v);', got: 'v[0]', want: '3' },
    ],
  },
}
