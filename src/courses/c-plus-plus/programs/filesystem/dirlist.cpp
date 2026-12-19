#include <iostream>
#include <filesystem>
#include <fstream>
#include <vector>
using namespace std;
namespace fs = filesystem;

int main() {
    // Work in a folder of our own, so nothing else is listed or removed
    fs::create_directory("listing");
    fs::current_path("listing");
    fs::create_directory("sub");
    for (const char* f : {"a.txt","b.txt"}) { ofstream o(f); o << "x"; }
    { ofstream o("sub/c.txt"); o << "y"; }

    // directory_iterator: one level only
    cout << "files in .: ";
    for (const auto& e : fs::directory_iterator(".")) {
        if (e.is_regular_file()) cout << e.path().filename().string() << "  ";
        else if (e.is_directory()) cout << e.path().filename().string() << "/  ";
    }
    cout << "\n";

    // recursive_directory_iterator: all subdirectories
    cout << "recursive: ";
    for (const auto& e : fs::recursive_directory_iterator(".")) {
        if (e.is_regular_file())
            cout << e.path().lexically_relative(".").string() << " ";
    }
    cout << "\n";

    // Filter by extension
    cout << "filtered .txt: ";
    for (const auto& e : fs::recursive_directory_iterator(".")) {
        if (e.path().extension() == ".txt")
            cout << e.path().lexically_relative(".").string() << " ";
    }
    cout << "\n";

    // Cleanup
    fs::current_path("..");
    fs::remove_all("listing");

    return 0;
}
