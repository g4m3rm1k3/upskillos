#include <iostream>
#include <filesystem>
using namespace std;
namespace fs = filesystem;

int main() {
    fs::path p = "/home/user/data/report.txt";

    // Decompose a path into its parts
    // Printing a path puts quotes around it, so spaces in it are visible
    cout << "path: "      << p              << "\n";
    cout << "filename: "  << p.filename()   << "\n";
    cout << "stem: "      << p.stem()       << "\n";
    cout << "extension: " << p.extension()  << "\n";
    cout << "parent: "    << p.parent_path()<< "\n";

    // Concatenate: + appends to the string (no separator)
    fs::path backup = p;
    backup += ".bak";
    cout << "concat: " << backup << "\n";

    // Append: / adds with path separator
    fs::path versioned = p / "v2";
    cout << "append: " << versioned << "\n";

    return 0;
}
