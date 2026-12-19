#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> nums = {1,2,3,4,5,6,7,8,9,10};

    // [&] captures all locals by reference
    int total = 0;
    for_each(nums.begin(), nums.end(), [&](int x){ total += x; });
    cout << "after [&] total: " << total << "\n";

    // [=] captures by value — lambda has its own copy
    int counter = 0;
    auto fn = [counter]() mutable { counter++; return counter; };
    fn(); fn(); fn(); fn(); fn();
    cout << "by value: counter=" << counter << " (copy)\n";

    // mutable: allows modifying the lambda's captured copy
    auto counter2 = [c=0]() mutable { return ++c; };
    for (int i=0; i<5; i++) counter2();
    cout << "mutable: 6th call returns " << counter2() << "\n";

    return 0;
}
