#include <iostream>
#include <vector>
#include <numeric>
#include <algorithm>
#include <cmath>
using namespace std;

int main() {
    vector<int> v = {1,2,3,4,5,6,7,8,9,10};

    // transform_reduce: map each element then fold (C++17)
    int sumSq = transform_reduce(v.begin(), v.end(), 0,
                                 plus<int>{},
                                 [](int x){ return x*x; });
    cout << "sum of squares: " << sumSq << "\n";

    // transform + accumulate: max absolute value
    vector<int> mixed = {-3,7,-1,9,-8,5};
    int maxAbs = *max_element(mixed.begin(), mixed.end(),
                              [](int a, int b){ return abs(a) < abs(b); });
    cout << "max abs: " << abs(maxAbs) << "\n";

    // normalize a vector: divide by L2 norm
    vector<double> u = {2.0,4.0,6.0,0.5,1.0};
    double norm = sqrt(inner_product(u.begin(), u.end(), u.begin(), 0.0));
    vector<double> normalized(u.size());
    transform(u.begin(), u.end(), normalized.begin(),
              [norm](double x){ return x/norm; });
    cout << "normalized: ";
    for (double x : normalized) cout << round(x*100)/100 << " ";
    cout << "\n";

    // count_if: count elements satisfying predicate
    int cnt = count_if(v.begin(), v.end(), [](int x){ return x>5; });
    cout << "count > 5: " << cnt << "\n";

    return 0;
}
