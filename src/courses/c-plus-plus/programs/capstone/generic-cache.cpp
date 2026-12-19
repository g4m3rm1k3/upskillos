#include <iostream>
#include <unordered_map>
#include <list>
#include <optional>
#include <concepts>
#include <string>
using namespace std;

// LRU Cache — applies: templates, concepts, unordered_map, list, move semantics

template<typename T>
concept Hashable = requires(T t) { { hash<T>{}(t) } -> convertible_to<size_t>; };

template<typename K, typename V>
    requires Hashable<K>
class LRUCache {
    int capacity;
    list<pair<K, V>> items;      // front = most recent
    unordered_map<K, typename list<pair<K,V>>::iterator> index;

public:
    LRUCache(int cap) : capacity(cap) {}

    optional<V> get(const K& key) {
        auto it = index.find(key);
        if (it == index.end()) return nullopt;
        items.splice(items.begin(), items, it->second);  // move to front
        return it->second->second;
    }

    void put(const K& key, V value) {
        if (auto it = index.find(key); it != index.end()) {
            it->second->second = move(value);
            items.splice(items.begin(), items, it->second);
            return;
        }
        if ((int)items.size() >= capacity) {
            index.erase(items.back().first);
            items.pop_back();
        }
        items.emplace_front(key, move(value));
        index[key] = items.begin();
    }
    int size() const { return items.size(); }
};

int main() {
    LRUCache<string, int> cache(3);
    cout << "LRU cache: capacity 3\n";
    cache.put("a", 1); cache.put("b", 2); cache.put("c", 3);
    cout << "put a,b,c\n";

    auto v = cache.get("a");
    cout << "get a: " << *v << "\n";  // a is now MRU

    cache.put("d", 4);  // evicts b (LRU — a was accessed, c is next oldest)
    cout << "evict b (LRU)\n";
    cout << "put d\n";

    int hits = 0;
    string keys[] = {"a", "b", "c", "d", "e", "f"};
    for (auto& k : keys) if (cache.get(k)) hits++;
    cout << "hit rate: " << (hits * 100 / 6) << "%\n";

    return 0;
}
