#include <iostream>
#include <vector>
#include <string>
#include <unordered_map>
using namespace std;

struct ParticleAoS {      // Array of Structs
    float x, y, z;        // position
    float vx, vy, vz;     // velocity (often unused in position-only loop)
};

struct ParticlesSoA {     // Struct of Arrays
    vector<float> x, y, z;      // all positions contiguous
    vector<float> vx, vy, vz;   // all velocities contiguous
};

int main() {
    // AoS: iterating positions loads unused velocity data
    vector<ParticleAoS> aos(10000);
    float sum_aos = 0;
    for (auto& p : aos) sum_aos += p.x + p.y + p.z;   // loads vx,vy,vz too
    cout << "AoS (Array of Structs): typical layout\n";

    // SoA: only position arrays loaded — 2x better cache use
    ParticlesSoA soa;
    soa.x.resize(10000); soa.y.resize(10000); soa.z.resize(10000);
    float sum_soa = 0;
    for (int i = 0; i < 10000; i++) sum_soa += soa.x[i] + soa.y[i] + soa.z[i];
    cout << "SoA (Struct of Arrays): cache-optimal\n";

    // String optimization
    string s = "expensive to copy";
    string moved = move(s);   // O(1): pointer swap, not O(n) copy
    cout << "string move: zero copy\n";

    // Reserve to avoid reallocations
    vector<int> v;
    v.reserve(1000);   // one allocation, no realloc during push_back
    for (int i = 0; i < 1000; i++) v.push_back(i);
    cout << "reserve: avoids realloc\n";

    return 0;
}
