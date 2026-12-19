const lesson = {
  id: "cpp-0-007",
  slug: "functions",
  chapter: "cpp-0",
  order: 7,
  title: "Functions",
  subtitle: "Define reusable logic, pass data in and out, and understand pass-by-reference",
  tags: ["c++", "cpp", "functions", "parameters", "return", "recursion", "pass-by-reference", "overloading"],
  aliases: [
    "c++ functions",
    "pass by value vs reference c++",
    "c++ recursion",
    "function overloading c++",
    "default parameters c++",
  ],

  hook: `Functions are the fundamental unit of code organization. Name a piece of logic, test it independently, reuse it anywhere. Every serious program is decomposed into functions. Learning to design them well — clear names, single responsibilities, clean interfaces — is what separates code you can maintain from code you have to rewrite.`,

  mentalModel: [
    "**A function takes parameters and returns a value.** The return type comes first, then the name, then the parameter list. `double circleArea(double r)` is a contract: give it a `double` radius, get back a `double` area. Inside, `r` is a local variable — changes don't affect the caller.",
    "**Pass by value copies the argument. Pass by reference gives the function access to the caller's variable.** `void f(int x)` — `x` is a copy, caller unchanged. `void f(int& x)` — `x` IS the caller's variable, changes propagate back. Use `const int& x` for large objects you want to read without copying.",
    "**Recursion: a function that calls itself.** Every recursive function needs a base case (stops recursion) and a recursive case (calls itself with a simpler input). Each call gets its own local variables on the call stack. Missing base case = infinite recursion = stack overflow.",
  ],

  intuition: {
    prose: [
      "**Functions avoid repetition and make code testable.** If you write `PI * r * r` in three places and later want to change the formula, you change one function instead of hunting down three spots. A function also gives the logic a name — `circleArea(5)` is clearer than `3.14159 * 5 * 5`.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Run it — then explore:**\n\n- Add a `double sphereVolume(double r)` function using the formula `(4.0/3.0) * PI * r * r * r`.\n- Call `factorial(0)` and `factorial(1)` — does the base case handle them?\n- Trace the recursion: `factorial(4)` calls `factorial(3)` calls... draw the call stack on paper.\n- Try `factorial(20)` — does it overflow `int`? Change to `long long` if so.",
        props: {
          program: "functions/basic",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**Pass by value vs reference — run it then explore:**\n\n- Add `void triple(int& x) { x *= 3; }` and test it.\n- Add `void swap(int& a, int& b) { int tmp = a; a = b; b = tmp; }` — does it work?\n- Try passing `7` directly to `doubleByRef`: `doubleByRef(7)` — does it compile? (Hint: can't take a reference to a literal)\n- Change `doubleByRef(int& x)` to `doubleByRef(const int& x)` and try `x *= 2` — compile error?",
        props: {
          program: "functions/params",
        },
      },
    ],
  },

  rigor: {
    prose: [
      "**Overloading: same name, different parameter types.** `square(3)` calls `int square(int)`. `square(2.5)` calls `double square(double)`. The compiler resolves which version at compile time based on argument types — zero runtime overhead. Don't overload for different behaviors — only for the same operation on different types.",
      "**Recursion depth and the call stack.** Every function call creates a stack frame. Deep recursion (or infinite recursion) exhausts the stack — typically 1-8 MB, enough for ~100,000 frames. `fib(50)` is catastrophically slow — it recomputes the same values billions of times. Iterative or memoized solutions are practical. Recognize when recursion is elegant (GCD, tree traversal) vs when it's a trap (naive Fibonacci).",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Overloading and default params — run it then explore:**\n\n- Add `string square(string s) { return s + s; }` — `square(\"hi\")` should return `\"hihi\"`.\n- Try calling `greet()` with and without an argument — confirm both work.\n- Add `void log(string msg, bool newline = true)` — `log(\"hi\")` adds a newline, `log(\"hi\", false)` doesn't.\n- Try `square(3.0f)` — does it call the `double` version or cause ambiguity?",
        props: {
          program: "functions/overload",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**Recursion — run it then explore:**\n\n- Run `fib(10)`, `fib(15)`, `fib(20)` — notice it gets slow. Count the calls by adding a static counter.\n- Trace `gcd(48, 18)` by hand: gcd(48,18)→gcd(18,12)→gcd(12,6)→gcd(6,0)=6.\n- Add `bool isPrime(int n)` using recursion: test divisors from 2 up.\n- Try `fib(0)`, `fib(1)` — base cases return the right values?",
        props: {
          program: "functions/recurse",
        },
      },
      { id: 'CppPractice', props: { practice: 'functions' } },
    ],
    callouts: [
      {
        type: "warning",
        title: "Never return a reference to a local variable",
        body: "`int& bad() { int x = 5; return x; }` — `x` is destroyed when `bad()` returns. The reference is dangling (points to freed memory). Always return by value for local data.",
      },
      {
        type: "tip",
        title: "Use const& for large read-only parameters",
        body: "`void print(const string& s)` avoids copying the string (the `&`) while preventing modification (the `const`). For small types like `int`, `double`, `char` — pass by value. For strings, vectors, or large structs — pass by `const&`.",
      },
    ],
  },

  examples: [
    {
      title: "Pass by const reference for large objects",
      language: 'cpp',
      code: `#include <vector>

// Avoids copying — reads without modifying
double average(const vector<int>& data) {
    if (data.empty()) return 0.0;
    int sum = 0;
    for (int x : data) sum += x;
    return (double)sum / data.size();
}

// Passes by reference to modify — output parameter
void normalize(vector<double>& v, double scale) {
    for (double& x : v) x /= scale;
}`,
    },
    {
      title: "Overloaded min for different types",
      language: 'cpp',
      code: `int    minOf(int a, int b)       { return (a < b) ? a : b; }
double minOf(double a, double b)  { return (a < b) ? a : b; }
string minOf(string a, string b)  { return (a < b) ? a : b; }

cout << minOf(3, 7)        << endl;  // 3
cout << minOf(2.5, 1.8)    << endl;  // 1.8
cout << minOf("cat","ant") << endl;  // ant (lexicographic)`,
    },
  ],

  challenges: [
    {
      difficulty: "easy",
      problem:
        "Write `bool isPrime(int n)` — returns true if n is prime. Test divisors from 2 up to sqrt(n): if any divides evenly, it's not prime. Use it to print all primes from 2 to 50.",
      hint: "Loop `d = 2` while `d * d <= n`. If `n % d == 0`, return false. Return true at the end.",
      walkthrough: [
        "if n < 2 return false",
        "for d = 2; d*d <= n; d++: if n%d==0 return false",
        "return true",
        "In main: for i = 2..50: if isPrime(i) cout << i",
      ],
    },
    {
      difficulty: "medium",
      problem:
        "Write `int reverseDigits(int n)` and `bool isPalindrome(int n)` — a number is a palindrome if it equals its digit-reversal (121, 1331). Handle negatives by returning false. Then use recursion to write `int sumDigits(int n)` — sum all digits of n.",
      hint: "reverseDigits: `while n > 0: rev = rev*10 + n%10; n /= 10`. sumDigits: base case `n == 0`, recursive case `n%10 + sumDigits(n/10)`.",
      walkthrough: [
        "reverseDigits: rev=0; while n>0: rev = rev*10 + n%10; n /= 10; return rev",
        "isPalindrome: if n < 0 return false; return n == reverseDigits(n)",
        "sumDigits: if n == 0 return 0; return n%10 + sumDigits(n/10)",
      ],
    },
  ],

  quiz: [
    {
      id: 'cpp-0-007-quiz-1',
      type: 'choice',
      text: 'What is the difference between `void f(int x)` and `void f(int& x)`?',
      options: [
        'No difference — both modify the caller\'s variable',
        'f(int x) copies the value; f(int& x) accesses the caller\'s actual variable',
        'f(int& x) is read-only; f(int x) allows modification',
        'f(int x) is faster because it avoids copying',
      ],
      answer: 'f(int x) copies the value; f(int& x) accesses the caller\'s actual variable',
      hints: ['One of the two gets its own copy.'],
      explanation: '`void f(int x)` receives a copy. Changes inside `f` don\'t affect the caller. `void f(int& x)` receives a reference to the caller\'s variable — changes propagate back.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-0-007-quiz-2',
      type: 'choice',
      text: 'What causes a stack overflow in recursion?',
      options: [
        'The return value is too large',
        'A function returns without a value',
        'Missing base case causes infinite recursion that fills the call stack',
        'A compile error from calling a function before declaring it',
      ],
      answer: 'Missing base case causes infinite recursion that fills the call stack',
      hints: ['What has to be there for the calls to ever stop?'],
      explanation: 'Each call pushes a stack frame. Without a base case, recursion never terminates — the stack fills up and the OS kills the program with a stack overflow / segfault.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-0-007-quiz-3',
      type: 'choice',
      text: 'What is the idiomatic way to pass a large `std::vector` to a function that only reads it?',
      options: [
        '`void f(vector<int> v)` — by value',
        '`void f(vector<int>& v)` — by reference',
        '`void f(const vector<int>& v)` — by const reference',
        '`void f(vector<int>* v)` — by pointer',
      ],
      answer: '`void f(const vector<int>& v)` — by const reference',
      hints: ['You want no copy, and a promise not to change it.'],
      explanation: '`const vector<int>&` avoids copying (the `&`) while the `const` signals the function won\'t modify the data. This is the standard idiom for read-only large parameters.',
      reviewSection: 'rigor',
    },
    {
      id: 'cpp-0-007-quiz-4',
      type: 'choice',
      text: 'Can two functions with the same name but only different return types coexist as overloads?',
      options: [
        'Yes, the compiler picks based on context',
        'No, overload resolution uses parameter types, not return types',
        'Only if the return types are related by inheritance',
        'Yes, but only in C++17 and later',
      ],
      answer: 'No, overload resolution uses parameter types, not return types',
      hints: ['Look at a call such as `f(5);`. What could the compiler use to choose?'],
      explanation: 'Two functions with the same name must differ in their parameters. `int f(int)` next to `double f(int)` does not compile: a call such as `f(5);` gives no clue which one is meant, so the language does not allow the pair.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
