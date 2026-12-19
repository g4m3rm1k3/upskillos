// A small stand-in for GoogleTest: the macros the unit-testing lesson uses, with the same names
// and the same report. The real library has many more, and is not on the compiler the lab uses.
#pragma once
#include <algorithm>
#include <functional>
#include <iostream>
#include <memory>
#include <sstream>
#include <stdexcept>
#include <string>
#include <tuple>
#include <utility>
#include <vector>

namespace testing {

class Test {
public:
    virtual ~Test() = default;
    virtual void SetUp() {}
    virtual void TearDown() {}
    virtual void TestBody() = 0;
};

namespace internal {
struct Registered { std::string name; std::function<std::unique_ptr<Test>()> make; };
inline std::vector<Registered>& tests() { static std::vector<Registered> all; return all; }
inline std::vector<std::function<void()>>& suites() { static std::vector<std::function<void()>> all; return all; }
inline bool failed = false;
inline std::function<void()> verify_mocks = [] {};

inline bool add(std::string name, std::function<std::unique_ptr<Test>()> make) {
    tests().push_back({std::move(name), std::move(make)});
    return true;
}
inline void fail(const char* file, int line, const std::string& message) {
    failed = true;
    std::cout << file << ":" << line << ": Failure\n" << message << "\n";
}
template<typename T> std::string show(const T& value) {
    if constexpr (requires(std::ostream& out) { out << value; }) {
        std::ostringstream out;
        out << std::boolalpha << value;
        return out.str();
    } else return "(a value that cannot be printed)";
}
template<typename A, typename B, typename Compare>
bool compare(const A& a, const B& b, Compare holds, const char* op, const char* aText, const char* bText, const char* file, int line) {
    if (holds(a, b)) return true;
    fail(file, line, std::string("Expected: ") + aText + " " + op + " " + bText + "\n  Actual: " + show(a) + " and " + show(b));
    return false;
}
inline bool check(bool actual, bool wanted, const char* text, const char* file, int line) {
    if (actual == wanted) return true;
    fail(file, line, std::string("Value of: ") + text + "\n  Actual: " + show(actual) + "\nExpected: " + show(wanted));
    return false;
}
}  // namespace internal

// ── Tests with parameters ──
template<typename T> class TestWithParam : public Test {
public:
    using ParamType = T;
    inline static T current{};
    static const T& GetParam() { return current; }
};
template<typename... T> auto Values(T... values) { return std::make_tuple(values...); }

inline void InitGoogleTest(int*, char**) {}
inline void InitGoogleTest() {}

inline int RunAll() {
    using namespace internal;
    for (auto& suite : suites()) suite();
    suites().clear();
    const auto count = tests().size();
    std::cout << "[==========] Running " << count << " test" << (count == 1 ? "" : "s") << ".\n";
    std::vector<std::string> broken;
    for (auto& [name, make] : tests()) {
        std::cout << "[ RUN      ] " << name << "\n";
        failed = false;
        try {
            auto test = make();
            test->SetUp();
            test->TestBody();
            test->TearDown();
            test.reset();
            verify_mocks();
        } catch (const std::exception& error) {
            fail("test", 0, std::string("C++ exception thrown in the test body: ") + error.what());
        }
        std::cout << (failed ? "[  FAILED  ] " : "[       OK ] ") << name << "\n";
        if (failed) broken.push_back(name);
    }
    std::cout << "[==========] " << count << " test" << (count == 1 ? "" : "s") << " ran.\n";
    std::cout << "[  PASSED  ] " << count - broken.size() << " test" << (count - broken.size() == 1 ? "" : "s") << ".\n";
    for (auto& name : broken) std::cout << "[  FAILED  ] " << name << "\n";
    return broken.empty() ? 0 : 1;
}

}  // namespace testing

#define RUN_ALL_TESTS() ::testing::RunAll()

#define GTEST_CLASS_(suite, name) suite##_##name##_Test
#define GTEST_TEST_(suite, name, parent)                                                        \
    class GTEST_CLASS_(suite, name) : public parent { public: void TestBody() override; };      \
    static const bool suite##_##name##_added = ::testing::internal::add(#suite "." #name,       \
        [] { return std::unique_ptr<::testing::Test>(new GTEST_CLASS_(suite, name)); });        \
    void GTEST_CLASS_(suite, name)::TestBody()
#define TEST(suite, name) GTEST_TEST_(suite, name, ::testing::Test)
#define TEST_F(fixture, name) GTEST_TEST_(fixture, name, fixture)

#define TEST_P(suite, name)                                                                     \
    class GTEST_CLASS_(suite, name) : public suite { public: void TestBody() override; };       \
    static void suite##_each(const std::string& prefix, const suite::ParamType& value, int i) { \
        ::testing::internal::add(prefix + "/" #suite "." #name "/" + std::to_string(i), [value] { \
            suite::current = value;                                                             \
            return std::unique_ptr<::testing::Test>(new GTEST_CLASS_(suite, name)); });         \
    }                                                                                           \
    void GTEST_CLASS_(suite, name)::TestBody()
#define INSTANTIATE_TEST_SUITE_P(prefix, suite, values)                                         \
    static const bool prefix##_##suite##_added = (::testing::internal::suites().push_back([] {  \
        std::apply([](const auto&... value) { int i = 0; (suite##_each(#prefix, value, i++), ...); }, values); }), true)

#define GTEST_COMPARE_(a, b, op, otherwise)                                                     \
    if (::testing::internal::compare((a), (b), [](const auto& x, const auto& y) { return x op y; }, #op, #a, #b, "test.cpp", __LINE__)) {} else otherwise
#define GTEST_CHECK_(condition, wanted, otherwise)                                              \
    if (::testing::internal::check(static_cast<bool>(condition), wanted, #condition, "test.cpp", __LINE__)) {} else otherwise
#define GTEST_GO_ON_ (void)0

#define EXPECT_EQ(a, b) GTEST_COMPARE_(a, b, ==, GTEST_GO_ON_)
#define EXPECT_NE(a, b) GTEST_COMPARE_(a, b, !=, GTEST_GO_ON_)
#define EXPECT_LT(a, b) GTEST_COMPARE_(a, b, <, GTEST_GO_ON_)
#define EXPECT_LE(a, b) GTEST_COMPARE_(a, b, <=, GTEST_GO_ON_)
#define EXPECT_GT(a, b) GTEST_COMPARE_(a, b, >, GTEST_GO_ON_)
#define EXPECT_GE(a, b) GTEST_COMPARE_(a, b, >=, GTEST_GO_ON_)
#define EXPECT_TRUE(condition) GTEST_CHECK_(condition, true, GTEST_GO_ON_)
#define EXPECT_FALSE(condition) GTEST_CHECK_(condition, false, GTEST_GO_ON_)
#define ASSERT_EQ(a, b) GTEST_COMPARE_(a, b, ==, return)
#define ASSERT_NE(a, b) GTEST_COMPARE_(a, b, !=, return)
#define ASSERT_TRUE(condition) GTEST_CHECK_(condition, true, return)
#define ASSERT_FALSE(condition) GTEST_CHECK_(condition, false, return)

#define EXPECT_THROW(statement, type)                                                           \
    do { bool caught = false;                                                                   \
        try { (void)(statement); } catch (const type&) { caught = true; } catch (...) {}        \
        if (!caught) ::testing::internal::fail("test.cpp", __LINE__, "Expected: " #statement " throws " #type ".\n  Actual: it does not."); \
    } while (false)
#define EXPECT_NO_THROW(statement)                                                              \
    do { try { (void)(statement); } catch (...) {                                               \
        ::testing::internal::fail("test.cpp", __LINE__, "Expected: " #statement " doesn't throw.\n  Actual: it throws."); } \
    } while (false)
