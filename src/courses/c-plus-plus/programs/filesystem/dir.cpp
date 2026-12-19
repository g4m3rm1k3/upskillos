#include <iostream>
#include <filesystem>
#include <fstream>
using namespace std;
namespace fs = filesystem;

int main() {
    fs::path dir = "work/2024/logs";

    // create_directories: makes all intermediate dirs
    fs::create_directories(dir);
    cout << "created: " << dir << "\n";

    // Write a file using the path
    fs::path logfile = dir / "app.log";
    { ofstream out(logfile); out << "Hello, world!"; }
    cout << "wrote: " << logfile << "\n";

    // Query filesystem state
    cout << "exists: "  << (fs::exists(dir) ? "yes" : "no")
         << "  is_dir: " << (fs::is_directory(dir) ? "yes" : "no") << "\n";
    cout << "file size: " << fs::file_size(logfile) << "\n";

    // Cleanup
    fs::remove(logfile);
    cout << "removed file: " << (!fs::exists(logfile) ? "yes" : "no") << "\n";
    fs::remove_all("work");
    cout << "removed dirs: " << (!fs::exists("work") ? "yes" : "no") << "\n";

    return 0;
}
