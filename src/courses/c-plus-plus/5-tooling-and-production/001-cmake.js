const lesson = {
  id: "cpp-4-001",
  slug: "cmake",
  chapter: "cpp-4",
  order: 1,
  title: "CMake Build System",
  subtitle: "CMakeLists.txt, targets, find_package, FetchContent, modern CMake",
  tags: ["c++", "cpp", "cmake", "build system", "targets", "find_package", "FetchContent"],
  aliases: [
    "c++ cmake",
    "cmake tutorial",
    "cmake targets",
    "cmake find_package",
    "cmake FetchContent",
  ],

  hook: `Every real C++ project needs a build system. CMake is the industry standard — it generates Makefiles, Ninja files, Visual Studio projects, and Xcode projects from a single description. Modern CMake (3.x) is target-based: you describe what you're building and its requirements, and CMake figures out the flags. Understanding CMake is not optional for professional C++ development.`,

  mentalModel: [
    "**Everything in modern CMake is a target.** Executables (`add_executable`), libraries (`add_library`), and even interface-only pseudo-targets. Targets have properties: include directories, compile options, link libraries. Properties propagate transitively based on `PUBLIC`, `PRIVATE`, or `INTERFACE` visibility.",
    "**`PUBLIC` / `PRIVATE` / `INTERFACE` control transitive propagation.** `PRIVATE`: this target only. `PUBLIC`: this target AND anything that links to it. `INTERFACE`: only things that link to it (not this target itself). Get this right and consumers get correct include paths and link flags automatically.",
    "**Separate configure from build.** `cmake ..` configures (reads CMakeLists.txt, generates build files). `cmake --build .` builds. Always build out-of-source (`mkdir build && cd build && cmake ..`) — keep build artifacts out of your source tree. Use `-DCMAKE_BUILD_TYPE=Release` or `-DCMAKE_BUILD_TYPE=Debug`.",
  ],

  intuition: {
    prose: [
      "**The shift to target-based CMake matters.** Old CMake set global variables like `include_directories()` and `link_libraries()`. Modern CMake uses `target_include_directories(mylib PUBLIC ...)` — the include path is attached to the target, not the global state. When you link against `mylib`, you automatically get its public include paths. No manual management of transitive dependencies.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Minimal CMakeLists.txt — read it then explore:**\n\n- What does `cmake_minimum_required` protect against? (new CMake syntax in old CMake)\n- `CMAKE_CXX_EXTENSIONS OFF`: difference between `-std=c++20` and `-std=gnu++20`?\n- Try `add_executable(myapp main.cpp helper.cpp)` — multiple sources.\n- `cmake --build . -- -j4`: what does `-j4` do? (parallel jobs to make/ninja)",
        props: {
          program: "cmake/cmake-basic",
          language: "cmake",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**Targets and visibility — read it then explore:**\n\n- Change `PRIVATE mylib` to `PUBLIC mylib` in target_link_libraries — when does this matter?\n- `add_library(mylib SHARED ...)` instead of STATIC — what changes in the output? (.so vs .a)\n- `add_library(mylib INTERFACE)` — no source files, just include paths — for header-only libs.\n- `target_compile_definitions(mylib PUBLIC DEBUG_MODE)` — adds `-DDEBUG_MODE` to consumers.",
        props: {
          program: "cmake/targets",
          language: "cmake",
        },
      },
    ],
  },

  rigor: {
    prose: [
      "**`find_package` uses CMake's Find modules or package config files.** For common packages (OpenSSL, Boost, ZLIB), CMake ships `FindXxx.cmake` modules. For modern packages that install their own cmake files (e.g., `fmtConfig.cmake`), CMake uses the config file. Both provide imported targets (e.g., `OpenSSL::SSL`) — these carry all required include paths and link options.",
      "**`FetchContent` downloads dependencies at configure time.** Declare the source (git repo, URL, etc.) and call `FetchContent_MakeAvailable`. The dependency is built as part of your project — no separate install step. This is the modern alternative to git submodules for small/medium dependencies. For large projects, `vcpkg` or `Conan` are better package managers.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**find_package and FetchContent — read it then explore:**\n\n- `find_package(OpenSSL QUIET)` — doesn't error if not found, check `OpenSSL_FOUND`.\n- Imported targets (OpenSSL::SSL) vs old-style variables (OPENSSL_LIBRARIES) — prefer imported targets.\n- FetchContent: `GIT_TAG main` — live tip vs pinned version. Why pin? (reproducible builds)\n- `FetchContent_Populate` vs `FetchContent_MakeAvailable`: the latter also calls add_subdirectory.",
        props: {
          program: "cmake/find-package",
          language: "cmake",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**Modern CMake patterns — read it then explore:**\n\n- Generator expressions `$<BUILD_INTERFACE:...>` vs `$<INSTALL_INTERFACE:...>` — different include paths at build vs install time.\n- `option(BUILD_TESTS ON)`: override with `cmake -DBUILD_TESTS=OFF ..`\n- `add_subdirectory(tests)` — each subdirectory has its own CMakeLists.txt.\n- `enable_testing()` + `add_test(NAME mytest COMMAND mytest_exe)` — run with `ctest`.",
        props: {
          program: "cmake/modern-cmake",
          language: "cmake",
        },
      },
    ],
    callouts: [
      {
        type: "warning",
        title: "Never use file(GLOB ...) to collect source files",
        body: "`file(GLOB SOURCES src/*.cpp)` looks convenient but breaks incremental builds: if you add a new .cpp file, CMake doesn't re-run automatically (the glob result is cached). Always list source files explicitly in `add_executable` or `add_library`. If the list is long, use a separate variable.",
      },
      {
        type: "tip",
        title: "Use cmake --preset for standard configurations",
        body: "CMake 3.19+ supports `CMakePresets.json` — define named presets for common configurations (debug, release, asan, etc.). Team members run `cmake --preset=debug` instead of remembering long `-D` flags. Check `CMakePresets.json` into version control.",
      },
    ],
  },

  examples: [
    {
      title: "Multi-target project layout",
      language: 'text',
      code: `# Root CMakeLists.txt
cmake_minimum_required(VERSION 3.20)
project(MyProject LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 20)

add_subdirectory(lib)     # defines mylib target
add_subdirectory(app)     # defines myapp, links mylib
add_subdirectory(tests)   # defines tests, links mylib

# lib/CMakeLists.txt
add_library(mylib STATIC math.cpp utils.cpp)
target_include_directories(mylib PUBLIC \${CMAKE_CURRENT_SOURCE_DIR}/include)

# app/CMakeLists.txt
add_executable(myapp main.cpp)
target_link_libraries(myapp PRIVATE mylib)

# tests/CMakeLists.txt
add_executable(test_math test_math.cpp)
target_link_libraries(test_math PRIVATE mylib)
add_test(NAME math_tests COMMAND test_math)`,
    },
  ],

  challenges: [
    {
      difficulty: "easy",
      problem:
        "Write a CMakeLists.txt for a project with: one static library `mathlib` (sources: `add.cpp`, `mul.cpp`, include dir `include/`), and one executable `calculator` that links to it. Set C++20, require the standard, and add `-Wall -Wextra` as private compile options on the library.",
      hint: "`add_library(mathlib STATIC add.cpp mul.cpp)` then `target_include_directories(mathlib PUBLIC include/)` then `target_link_libraries(calculator PRIVATE mathlib)`",
      walkthrough: [
        "cmake_minimum_required(VERSION 3.20)",
        "project(Calculator LANGUAGES CXX)",
        "set(CMAKE_CXX_STANDARD 20)",
        "set(CMAKE_CXX_STANDARD_REQUIRED ON)",
        "add_library(mathlib STATIC add.cpp mul.cpp)",
        "target_include_directories(mathlib PUBLIC include/)",
        "target_compile_options(mathlib PRIVATE -Wall -Wextra)",
        "add_executable(calculator main.cpp)",
        "target_link_libraries(calculator PRIVATE mathlib)",
      ],
    },
    {
      difficulty: "medium",
      problem:
        "Add Google Test to your project using `FetchContent`. Create a test executable `mathlib_test` that links to both `mathlib` and `GTest::gtest_main`. Add a test via `add_test`. Then add a CMake option `BUILD_TESTS` (default ON) that conditionally includes the test subdirectory.",
      hint: "`FetchContent_Declare(googletest GIT_REPOSITORY ... GIT_TAG ...)` then `FetchContent_MakeAvailable(googletest)` then `target_link_libraries(mathlib_test PRIVATE mathlib GTest::gtest_main)`",
      walkthrough: [
        "include(FetchContent)",
        "FetchContent_Declare(googletest GIT_REPOSITORY https://github.com/google/googletest.git GIT_TAG v1.14.0)",
        "FetchContent_MakeAvailable(googletest)",
        "add_executable(mathlib_test test_math.cpp)",
        "target_link_libraries(mathlib_test PRIVATE mathlib GTest::gtest_main)",
        "enable_testing()",
        "add_test(NAME MathTests COMMAND mathlib_test)",
      ],
    },
  ],

  quiz: [
    {
      id: 'cpp-4-001-quiz-1',
      type: 'choice',
      text: 'What does `target_link_libraries(myapp PUBLIC mylib)` mean vs `PRIVATE mylib`?',
      options: [
        'PUBLIC is for shared libraries, PRIVATE for static',
        'PUBLIC: myapp and anything that links to myapp gets mylib. PRIVATE: only myapp does',
        'PUBLIC links at compile time, PRIVATE at link time',
        'There is no difference',
      ],
      answer: 'PUBLIC: myapp and anything that links to myapp gets mylib. PRIVATE: only myapp does',
      hints: ['The question is who else gets mylib: only myapp, or also those who use myapp.'],
      explanation: 'Visibility controls transitive propagation. `PRIVATE mylib`: myapp uses mylib internally — consumers of myapp don\'t automatically get mylib. `PUBLIC mylib`: myapp uses mylib AND any target that links to myapp also gets mylib automatically. Use `PRIVATE` unless consumers of your target need the dependency themselves.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-4-001-quiz-2',
      type: 'choice',
      text: 'Why should you always build out-of-source?',
      options: [
        'CMake requires it',
        'Build artifacts (object files, Makefiles, binaries) go in a separate directory',
        'Out-of-source builds are faster',
        'In-source builds don\'t support shared libraries',
      ],
      answer: 'Build artifacts (object files, Makefiles, binaries) go in a separate directory',
      hints: ['Where do all the generated files end up?'],
      explanation: 'In-source builds scatter Makefiles, object files, and CMake cache files throughout your source tree. They\'re hard to clean (what\'s source vs generated?), can\'t easily have parallel Debug/Release builds, and pollute git status. Out-of-source: `mkdir build && cmake -S . -B build` keeps everything separate.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-4-001-quiz-3',
      type: 'choice',
      text: 'What is wrong with `file(GLOB SOURCES src/*.cpp)` in CMakeLists.txt?',
      options: [
        'GLOB doesn\'t work recursively',
        'CMake evaluates the glob at configure time and caches it',
        'GLOB only works on Unix',
        'GLOB can\'t handle spaces in filenames',
      ],
      answer: 'CMake evaluates the glob at configure time and caches it',
      hints: ['When is the list of files made?'],
      explanation: 'When you add a new source file and run `cmake --build .`, CMake uses cached build rules and doesn\'t re-run the glob. The new file is silently ignored until you delete the build directory or re-run `cmake`. Always list sources explicitly — if the list is long, put it in a variable.',
      reviewSection: 'rigor',
    },
    {
      id: 'cpp-4-001-quiz-4',
      type: 'choice',
      text: 'What is the difference between `FetchContent` and `find_package`?',
      options: [
        'FetchContent is for header-only libraries; find_package is for compiled libraries',
        'find_package looks for already-installed packages on the system; FetchContent downloads and builds the dependency as part of your configure step',
        'FetchContent only works with git; find_package works with any package manager',
        'They are interchangeable',
      ],
      answer: 'find_package looks for already-installed packages on the system; FetchContent downloads and builds the dependency as part of your configure step',
      hints: ['Is the library already on the machine?'],
      explanation: '`find_package` searches for a package already installed on the system (via CMake Find modules or package config files). `FetchContent` downloads the source at configure time and builds it as part of your project. FetchContent is good for ensuring reproducible builds with pinned versions; find_package is good for system packages managed by the OS or a package manager.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
