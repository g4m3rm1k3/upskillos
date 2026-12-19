# CMakeLists.txt — libraries and targets
cmake_minimum_required(VERSION 3.20)
project(MyProject LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 20)

# Static library target
add_library(mylib STATIC
    src/math.cpp
    src/utils.cpp
)

# Interface: how to use the library
target_include_directories(mylib
    PUBLIC  include/        # consumers see this include dir too
    PRIVATE src/internal/   # only mylib itself uses this
)

target_compile_options(mylib
    PRIVATE -Wall -Wextra -Werror
)

# Executable depends on library
add_executable(myapp main.cpp)
target_link_libraries(myapp PRIVATE mylib)
# PRIVATE: myapp uses mylib but its dependents don't
# PUBLIC:  myapp uses mylib AND propagates to dependents
# INTERFACE: myapp doesn't use it directly but propagates
