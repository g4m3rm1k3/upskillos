#include <gtest/gtest.h>
#include <stdexcept>
#include <string>
using namespace std;

bool is_prime(int n) {
    if (n < 2) return false;
    for (int i = 2; i * i <= n; i++)
        if (n % i == 0) return false;
    return true;
}

// Parametric tests — same test logic, different inputs
class PrimeTest : public testing::TestWithParam<pair<int,bool>> {};

TEST_P(PrimeTest, Check) {
    auto [n, expected] = GetParam();
    EXPECT_EQ(is_prime(n), expected);
}

INSTANTIATE_TEST_SUITE_P(PrimeValues, PrimeTest, testing::Values(
    make_pair(2, true),
    make_pair(4, false),
    make_pair(17, true)
));

// EXPECT_THROW and EXPECT_NO_THROW check what a call throws
int divide(int a, int b) {
    if (b == 0) throw invalid_argument("div by zero");
    return a / b;
}

TEST(DivideTest, DivByZero) {
    EXPECT_THROW(divide(1, 0), invalid_argument);
    EXPECT_NO_THROW(divide(10, 2));
}

int main(int argc, char** argv) {
    testing::InitGoogleTest(&argc, argv);
    return RUN_ALL_TESTS();
}
