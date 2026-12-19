# CMakeLists.txt — external dependencies
cmake_minimum_required(VERSION 3.20)
project(MyApp LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 20)

# Find system-installed package
find_package(OpenSSL REQUIRED)
find_package(Threads REQUIRED)

add_executable(myapp main.cpp)

# Link with found packages (using imported targets)
target_link_libraries(myapp PRIVATE
    OpenSSL::SSL
    OpenSSL::Crypto
    Threads::Threads
)

# FetchContent: download dependency at configure time (CMake 3.14+)
include(FetchContent)
FetchContent_Declare(
    fmt
    GIT_REPOSITORY https://github.com/fmtlib/fmt.git
    GIT_TAG        10.2.1
)
FetchContent_MakeAvailable(fmt)
target_link_libraries(myapp PRIVATE fmt::fmt)
