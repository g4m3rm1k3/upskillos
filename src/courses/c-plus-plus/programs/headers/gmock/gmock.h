// A small stand-in for GoogleMock, for the mocking example of the unit-testing lesson: MOCK_METHOD,
// EXPECT_CALL with Times, WillOnce and WillRepeatedly, Return, and exact arguments or `_`.
#pragma once
#include <gtest/gtest.h>
#include <deque>
#include <optional>

namespace testing {

struct Anything { template<typename T> bool operator==(const T&) const { return true; } };
inline constexpr Anything _{};

template<typename T> struct ReturnValue { T value; };
template<typename T> ReturnValue<T> Return(T value) { return {value}; }

namespace internal {
struct Expectation {
    std::string name;
    int calls = 0;
    std::optional<int> times;
};
inline std::vector<std::shared_ptr<Expectation>>& expectations() { static std::vector<std::shared_ptr<Expectation>> all; return all; }

inline const bool verifies = (verify_mocks = [] {
    for (auto& expected : expectations()) {
        const int wanted = expected->times.value_or(1);
        if (expected->calls != wanted)
            fail("test.cpp", 0, "EXPECT_CALL(" + expected->name + ")\n  Expected: to be called " + std::to_string(wanted) + " time(s)\n  Actual: called " + std::to_string(expected->calls) + " time(s)");
    }
    expectations().clear();
}, true);

template<typename Signature> class Mocked;
template<typename R, typename... Args> class Mocked<R(Args...)> {
public:
    struct Rule : Expectation {
        std::function<bool(const std::decay_t<Args>&...)> matches;
        std::deque<std::function<R()>> once;
        std::function<R()> always;
        Rule& Times(int n) { times = n; return *this; }
        template<typename T> Rule& WillOnce(ReturnValue<T> result) { once.push_back([result] { return R(result.value); }); return *this; }
        template<typename T> Rule& WillRepeatedly(ReturnValue<T> result) { always = [result] { return R(result.value); }; return *this; }
    };
    template<typename... Wanted> Rule& expect(const std::string& name, Wanted... wanted) {
        auto rule = std::make_shared<Rule>();
        rule->name = name;
        rule->matches = [wanted...](const std::decay_t<Args>&... args) { return ((wanted == args) && ...); };
        rules.push_back(rule);
        expectations().push_back(rule);
        return *rule;
    }
    R call(const std::string& name, const std::decay_t<Args>&... args) {
        for (auto rule = rules.rbegin(); rule != rules.rend(); ++rule) {
            if (!(*rule)->matches(args...)) continue;
            (*rule)->calls++;
            if (!(*rule)->once.empty()) {
                auto result = (*rule)->once.front();
                (*rule)->once.pop_front();
                return result();
            }
            if ((*rule)->always) return (*rule)->always();
            return R();
        }
        if (!rules.empty()) fail("test.cpp", 0, "Unexpected call of " + name);
        return R();
    }
private:
    std::vector<std::shared_ptr<Rule>> rules;
};
template<size_t N, typename Signature> struct Argument;
template<size_t N, typename R, typename... Args> struct Argument<N, R(Args...)> { using type = std::tuple_element_t<N, std::tuple<Args...>>; };
}  // namespace internal

}  // namespace testing

// MOCK_METHOD(result, name, (parameters), (override)): the mocked function hands its arguments to
// mock_<name>, and EXPECT_CALL adds a rule there. The parameters are taken by position, as their
// names cannot be read from the macro; up to three of them.
#define GMOCK_PICK_(a, b, c, n, ...) n
#define GMOCK_COUNT_(...) GMOCK_PICK_(__VA_ARGS__ __VA_OPT__(,) 3, 2, 1, 0, 0)
#define GMOCK_JOIN_(a, b) a##b
#define GMOCK_JOIN2_(a, b) GMOCK_JOIN_(a, b)
#define GMOCK_UNWRAP_(...) __VA_ARGS__
#define GMOCK_ARG_(n, result, params) typename ::testing::internal::Argument<n, result params>::type a##n
#define GMOCK_FUNCTION_0(result, name, params) result name()
#define GMOCK_FUNCTION_1(result, name, params) result name(GMOCK_ARG_(0, result, params))
#define GMOCK_FUNCTION_2(result, name, params) result name(GMOCK_ARG_(0, result, params), GMOCK_ARG_(1, result, params))
#define GMOCK_FUNCTION_3(result, name, params) result name(GMOCK_ARG_(0, result, params), GMOCK_ARG_(1, result, params), GMOCK_ARG_(2, result, params))
#define GMOCK_PASS_0
#define GMOCK_PASS_1 , a0
#define GMOCK_PASS_2 , a0, a1
#define GMOCK_PASS_3 , a0, a1, a2
#define MOCK_METHOD(result, name, params, specs)                                                \
    ::testing::internal::Mocked<result params> mock_##name;                                     \
    template<typename... Wanted> auto& expect_##name(Wanted... wanted) { return mock_##name.expect(#name, wanted...); } \
    GMOCK_JOIN2_(GMOCK_FUNCTION_, GMOCK_COUNT_ params)(result, name, params) GMOCK_UNWRAP_ specs { \
        return mock_##name.call(#name GMOCK_JOIN2_(GMOCK_PASS_, GMOCK_COUNT_ params)); }
#define EXPECT_CALL(mock, call) (mock).expect_##call
