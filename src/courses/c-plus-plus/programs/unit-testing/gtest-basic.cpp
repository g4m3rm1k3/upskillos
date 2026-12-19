#include <gtest/gtest.h>

int add(int a, int b) { return a + b; }
bool is_even(int n) { return n % 2 == 0; }

TEST(MathTest, AddPositive) {
    EXPECT_EQ(add(2, 3), 5);
    EXPECT_EQ(add(0, 0), 0);
}

TEST(MathTest, AddNegative) {
    EXPECT_EQ(add(-1, -1), -2);
    EXPECT_LT(add(-5, 3), 0);   // less than
}

TEST(MathTest, IsEven) {
    EXPECT_TRUE(is_even(4));
    EXPECT_FALSE(is_even(3));
    ASSERT_TRUE(is_even(100));  // ASSERT stops test on failure; EXPECT continues
}

int main(int argc, char** argv) {
    testing::InitGoogleTest(&argc, argv);
    return RUN_ALL_TESTS();
}
