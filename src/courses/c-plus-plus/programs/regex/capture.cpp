#include <iostream>
#include <regex>
#include <string>
using namespace std;

int main() {
    // Capture groups: (pattern) → m[1], m[2], ...
    string date = "Date: 2024-03-15";
    regex dateRx(R"(Date: (\d{4})-(\d{2})-(\d{2}))");
    smatch m;
    if (regex_search(date, m, dateRx)) {
        cout << "full: " << m[0] << "\n";
        cout << "year=" << m[1] << " month=" << m[2] << " day=" << m[3] << "\n";
    }

    // Multiple captures: IP address
    string ip = "Server: 192.168.1.1";
    regex ipRx(R"((\d+)\.(\d+)\.(\d+)\.(\d+))");
    smatch im;
    if (regex_search(ip, im, ipRx)) {
        cout << "ip: " << im[0] << "  octets: "
             << im[1] << " " << im[2] << " " << im[3] << " " << im[4] << "\n";
    }

    // Named groups (not in C++ standard — workaround with index)
    regex prefixRx(R"((\w+)_suffix)");
    smatch pm;
    string word = "hello_suffix";   // smatch points into the string, so it must outlive the match
    if (regex_search(word, pm, prefixRx))
        cout << "named: prefix=" << pm[1] << "\n";

    return 0;
}
