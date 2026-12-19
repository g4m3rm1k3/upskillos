#include <gtest/gtest.h>
#include <gmock/gmock.h>
#include <stdexcept>
#include <string>
using namespace std;
using namespace testing;

// Interface to mock
struct Database {
    virtual ~Database() = default;
    virtual string query(const string& sql) = 0;
    virtual bool insert(const string& table, int id) = 0;
};

// Mock implementation — generated macros
struct MockDatabase : Database {
    MOCK_METHOD(string, query, (const string& sql), (override));
    MOCK_METHOD(bool, insert, (const string& table, int id), (override));
};

string fetch_user(Database& db, int id) {
    return db.query("SELECT name FROM users WHERE id=" + to_string(id));
}

TEST(UserTest, FetchUser) {
    MockDatabase db;
    EXPECT_CALL(db, query("SELECT name FROM users WHERE id=42"))
        .Times(1)
        .WillOnce(Return("Alice"));

    string name = fetch_user(db, 42);
    EXPECT_EQ(name, "Alice");
    // When the test ends, the mock checks that query was called once, with that text.
}

int main(int argc, char** argv) {
    testing::InitGoogleTest(&argc, argv);
    return RUN_ALL_TESTS();
}
