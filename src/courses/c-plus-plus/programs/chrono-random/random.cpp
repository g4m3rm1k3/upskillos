#include <iostream>
#include <random>
using namespace std;

int main() {
    // mt19937: Mersenne Twister — high quality, fast PRNG
    mt19937 rng(42);   // seed=42: reproducible sequence

    // uniform_int_distribution: [min, max] inclusive
    uniform_int_distribution<int> dice(1, 6);
    cout << "dice [1,6]: ";
    for (int i=0; i<5; i++) cout << dice(rng) << " ";
    cout << "\n";

    // uniform_real_distribution: [min, max)
    mt19937 rng2(42);
    uniform_real_distribution<double> unit(0.0, 1.0);
    cout << "unit [0,1): ";
    for (int i=0; i<5; i++) cout << unit(rng2) << " ";
    cout << "\n";

    // normal_distribution: Gaussian, mean=0, stddev=1
    mt19937 rng3(99);
    normal_distribution<double> norm(0.0, 1.0);
    cout << "normal(0,1): ";
    for (int i=0; i<5; i++) cout << norm(rng3) << " ";
    cout << "\n";

    // bernoulli_distribution: true with probability p
    mt19937 rng4(7);
    bernoulli_distribution coin(0.3);
    cout << "bool (p=0.3): ";
    for (int i=0; i<5; i++) cout << coin(rng4) << " ";
    cout << "\n";

    return 0;
}
