#include <gtest/gtest.h>
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

class VectorTest : public testing::Test {
protected:
    vector<int> v;

    void SetUp() override {
        v = {1, 2, 3, 4, 5};   // fresh copy for every test
    }

    void TearDown() override {
        // cleanup if needed (often not — RAII handles it)
    }
};

TEST_F(VectorTest, Size) {
    EXPECT_EQ(v.size(), 5u);
}

TEST_F(VectorTest, PushBack) {
    v.push_back(6);
    EXPECT_EQ(v.size(), 6u);
    EXPECT_EQ(v.back(), 6);
}

TEST_F(VectorTest, Sort) {
    sort(v.begin(), v.end(), greater<int>{});
    EXPECT_EQ(v[0], 5);
    EXPECT_EQ(v[4], 1);
}

TEST_F(VectorTest, Clear) {
    v.clear();
    EXPECT_TRUE(v.empty());
    EXPECT_EQ(v.size(), 0u);
}

int main(int argc, char** argv) {
    testing::InitGoogleTest(&argc, argv);
    return RUN_ALL_TESTS();
}
