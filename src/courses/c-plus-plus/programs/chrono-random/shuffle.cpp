#include <iostream>
#include <vector>
#include <algorithm>
#include <random>
using namespace std;

int main() {
    vector<int> v = {1,2,3,4,5,6,7,8,9,10};
    cout << "original: ";
    for (int x : v) cout << x << " ";
    cout << "\n";

    // shuffle: Fisher-Yates via RNG — uniform random permutation
    mt19937 rng(42);
    shuffle(v.begin(), v.end(), rng);
    cout << "shuffled: ";
    for (int x : v) cout << x << " ";
    cout << "\n";

    // Different seed → different shuffle
    shuffle(v.begin(), v.end(), mt19937(99));
    cout << "reshuffle: different\n";

    // sample: pick k distinct elements from range (C++17)
    vector<int> src = {1,2,3,4,5,6,7,8,9,10};
    vector<int> chosen;
    sample(src.begin(), src.end(), back_inserter(chosen), 3, mt19937(42));
    cout << "sample 3: ";
    for (int x : chosen) cout << x << " ";
    cout << "\n";

    return 0;
}
