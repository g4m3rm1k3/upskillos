#include <iostream>
#include <vector>
#include <numeric>
#include <functional>
using namespace std;

int main() {
    vector<int> v = {1,2,3,4,5,6,7,8,9,10};

    // accumulate: fold left with initial value
    int sum = accumulate(v.begin(), v.end(), 0);
    cout << "sum=" << sum << "\n";

    // custom binary op: fold with multiplication
    long long prod = accumulate(v.begin(), v.end(), 1LL, multiplies<long long>{});
    cout << "product=" << prod << "\n";

    // accumulate works on any type — find longest string
    vector<string> words = {"hi","charlie","bob"};
    string longest = accumulate(words.begin(), words.end(), string{},
        [](const string& acc, const string& s){
            return s.length() > acc.length() ? s : acc;
        });
    cout << "max_str: " << longest << "\n";

    // accumulate strings: concat
    vector<string> digits = {"1","2","3","4","5"};
    string joined = accumulate(digits.begin(), digits.end(), string{});
    cout << "concat: " << joined << "\n";

    return 0;
}
