#include <iostream>
#include <filesystem>
#include <fstream>
using namespace std;
namespace fs = filesystem;

int main() {
    // Write source files
    { ofstream o("src.txt"); o << "hello"; }
    { ofstream o("other.txt"); o << "world"; }

    // copy_file
    fs::copy_file("src.txt", "dst.txt", fs::copy_options::overwrite_existing);
    cout << "copied: " << (fs::exists("dst.txt") ? "yes" : "no") << "\n";

    // rename (also works as move)
    fs::rename("dst.txt", "moved.txt");
    cout << "renamed: " << (fs::exists("moved.txt") ? "yes" : "no")
         << "  old exists: " << (fs::exists("dst.txt") ? "yes" : "no") << "\n";

    cout << "file_size: " << fs::file_size("src.txt") << "\n";

    // equivalent: same file?
    cout << "equivalent: "
         << (fs::equivalent("src.txt","other.txt") ? "yes" : "no") << "\n";

    // relative path
    fs::path base = "/home/user/a";
    fs::path target = "/home/user/b.txt";
    cout << "relative: " << fs::relative(target, base) << "\n";

    // Cleanup
    fs::remove("src.txt"); fs::remove("other.txt"); fs::remove("moved.txt");

    return 0;
}
