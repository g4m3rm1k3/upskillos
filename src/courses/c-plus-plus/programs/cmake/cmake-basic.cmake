# CMakeLists.txt — minimal project
cmake_minimum_required(VERSION 3.20)
project(MyApp VERSION 1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)   # use -std=c++20, not -std=gnu++20

# Create an executable target
add_executable(myapp main.cpp)

# Equivalent shell commands:
# mkdir build && cd build
# cmake ..          ← configure (generates Makefiles or Ninja files)
# cmake --build .   ← build (calls make or ninja)
# ./myapp
