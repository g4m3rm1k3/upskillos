---
series: java-architecture
level: 2
title: The Repository Pattern
lang: java
---

# The Repository Pattern

Level 1 built `OrderRepository` as a concrete class wrapping a `List<Order>`. That was accidentally already most of the way to the real **Repository pattern** — documented in Martin Fowler's *Patterns of Enterprise Application Architecture* as: "mediates between the domain and data mapping layers, acting like an in-memory collection of domain objects." This lesson makes the pattern explicit by naming its actual shape: an **interface** the rest of the system depends on, with the storage mechanism swappable behind it.

## The problem an in-memory list can't hide forever

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    static class Order {
        String customerEmail;
        double total;
        Order(String customerEmail, double total) {
            this.customerEmail = customerEmail;
            this.total = total;
        }
    }

    static class OrderRepository {
        private final List<Order> savedOrders = new ArrayList<>();
        void save(Order order) { savedOrders.add(order); }
        int count() { return savedOrders.size(); }
    }

    static class OrderService {
        private final OrderRepository repository;  // concrete class, not an interface
        OrderService(OrderRepository repository) { this.repository = repository; }
        void placeOrder(String customerEmail, double total) {
            repository.save(new Order(customerEmail, total));
        }
    }

    public static void main(String[] args) {
        OrderService service = new OrderService(new OrderRepository());
        service.placeOrder("alice@example.com", 79.99);
        System.out.println("Order placed using an in-memory list.");
    }
}
```

```text
Order placed using an in-memory list.
```

**The problem, stated concretely:** `OrderService`'s field is typed `OrderRepository` — a specific, concrete class whose entire implementation is "hold a `List`." The day this system needs a real database, or the day a test needs a fake repository with no real storage at all, every place that mentions the type `OrderRepository` has to change, because the type itself carries the assumption "storage is a `List`."

```check
`OrderService` keeps orders in its own `ArrayList<Order>`. What has to change to store them in a database?
- [x] `OrderService` itself, the class holding the business rules :: Changing storage shouldn't mean editing, and re-testing, the rules. That is the coupling the Repository removes.
- [ ] Only a configuration file :: Nothing is configurable yet; the list is written into the service.
- [ ] Nothing: `ArrayList` can be saved to a database :: An in-memory list disappears when the program stops, and every call site would change.
```

## Extracting the interface

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    static class Order {
        String customerEmail;
        double total;
        Order(String customerEmail, double total) {
            this.customerEmail = customerEmail;
            this.total = total;
        }
    }

    // INTERFACE: the contract every storage mechanism must satisfy.
    // Notice it says nothing about HOW orders are stored.
    interface OrderRepository {
        void save(Order order);
        int count();
    }

    // ONE implementation: in-memory, for tests and this lesson.
    static class InMemoryOrderRepository implements OrderRepository {
        private final List<Order> savedOrders = new ArrayList<>();

        @Override
        public void save(Order order) {
            savedOrders.add(order);
            System.out.println("InMemoryOrderRepository: saved order for " + order.customerEmail);
        }

        @Override
        public int count() {
            return savedOrders.size();
        }
    }

    static class OrderService {
        private final OrderRepository repository;  // now an INTERFACE type
        OrderService(OrderRepository repository) { this.repository = repository; }
        void placeOrder(String customerEmail, double total) {
            repository.save(new Order(customerEmail, total));
        }
    }

    public static void main(String[] args) {
        OrderRepository repository = new InMemoryOrderRepository();
        OrderService service = new OrderService(repository);
        service.placeOrder("alice@example.com", 79.99);
        System.out.println("Orders stored: " + repository.count());
    }
}
```

```text
InMemoryOrderRepository: saved order for alice@example.com
Orders stored: 1
```

**Walkthrough:** `interface OrderRepository` declares two method signatures — `save` and `count` — with no bodies at all; it is a pure contract. `class InMemoryOrderRepository implements OrderRepository` promises the compiler it provides real bodies for both, and `@Override` tells the compiler "this method is intentionally fulfilling an interface method" — if you misspell `save` as `saev`, `@Override` turns that typo into a compile error instead of a silent new method that never gets called. `OrderService`'s field is now declared as the *interface* type `OrderRepository`, and its constructor accepts anything that implements it — `new OrderService(new InMemoryOrderRepository())` still works, but so would `new OrderService(new PostgresOrderRepository())` if that class existed, with zero changes to `OrderService` itself.

**CS lens:** This is **programming to an interface, not an implementation** — a principle far older than any specific language, dating to the Gang of Four's *Design Patterns* (1994). `OrderService` only knows about the *shape* of a repository (it can `save` and it can `count`), never the *mechanism*. This is what makes the type genuinely swappable: any class satisfying that shape can stand in, and `OrderService`'s source code never has to know or care which one it got.

```check
`OrderService`'s field is declared as `OrderRepository`, an interface. What may be passed to its constructor?
- [ ] Only `InMemoryOrderRepository`, the class written first :: The declared type is the interface, so the service accepts any implementation.
- [x] Any object whose class implements `OrderRepository`, including one written years later :: That's how the next section swaps storage without touching the service.
- [ ] Nothing: you can't create an interface :: You can't create an interface itself, but you can pass any object that implements it.
```

## Swapping the mechanism, with zero changes to OrderService

```java
import java.util.ArrayList;
import java.util.List;
import java.util.HashMap;
import java.util.Map;

public class Main {
    // Repeated from above, so this example runs on its own:
    static class Order {
        String customerEmail;
        double total;
        Order(String customerEmail, double total) {
            this.customerEmail = customerEmail;
            this.total = total;
        }
    }

    interface OrderRepository {
        void save(Order order);
        int count();
    }


    // A SECOND implementation — indexed by email instead of a flat list.
    // OrderService will never notice the difference.
    static class IndexedOrderRepository implements OrderRepository {
        private final Map<String, Integer> orderCountsByEmail = new HashMap<>();
        private int total = 0;

        @Override
        public void save(Order order) {
            orderCountsByEmail.merge(order.customerEmail, 1, Integer::sum);
            total++;
            System.out.println("IndexedOrderRepository: saved order for " + order.customerEmail
                + " (this customer now has " + orderCountsByEmail.get(order.customerEmail) + " order(s))");
        }

        @Override
        public int count() {
            return total;
        }
    }

    static class OrderService {
        private final OrderRepository repository;
        OrderService(OrderRepository repository) { this.repository = repository; }
        void placeOrder(String customerEmail, double total) {
            repository.save(new Order(customerEmail, total));
        }
    }

    public static void main(String[] args) {
        // Only this one line changes to switch storage mechanisms entirely:
        OrderRepository repository = new IndexedOrderRepository();
        OrderService service = new OrderService(repository);

        service.placeOrder("alice@example.com", 79.99);
        service.placeOrder("alice@example.com", 24.50);
        System.out.println("Total orders: " + repository.count());
    }
}
```

```text
IndexedOrderRepository: saved order for alice@example.com (this customer now has 1 order(s))
IndexedOrderRepository: saved order for alice@example.com (this customer now has 2 order(s))
Total orders: 2
```

**SE lens:** Every line of `OrderService` is byte-for-byte identical between the two examples above — only the object constructed for `repository` changed. This is the **open/closed principle** you first felt in Level 0 with payment methods, reappearing here in a different shape: `OrderService` is *closed* to modification (its source never changes) while the storage mechanism is *open* to extension (new implementations can be added freely). The Repository pattern is the specific, named application of that principle to persistence.

## Recognition

```text
Today: Repository — an interface standing between business logic and storage

Also recognized in: Spring Data's JpaRepository (every Spring Boot app), Android's
Room database DAOs, Entity Framework's DbSet<T> in .NET, Django's Model.objects
manager, and the "port" half of the hexagonal architecture this series reaches
in Level 8 — all of them are the same idea: hide storage behind an interface so
business logic never has to know or care what's on the other side of it.
```

## Challenge: swappable_order_repository

Put storage behind an interface. `Order` (with `customerEmail` and `total`) is given.

- `interface OrderRepository` with `void save(Order order)`, `int count()` and `List<Order> findByCustomer(String email)`.
- `class InMemoryOrderRepository implements OrderRepository`, backed by an `ArrayList<Order>`. `findByCustomer` returns an empty list, never `null`, for an unknown customer.
- `class OrderService`: its only constructor takes an `OrderRepository`, the interface type. `void placeOrder(String email, double total)` builds an `Order` and saves it. `int ordersFor(String email)` counts a customer's orders.

The tests also give your service a repository **they** wrote. It works only if the service depends on nothing but the interface.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Interface methods have no body: `interface OrderRepository { void save(Order order); int count(); List<Order> findByCustomer(String email); }`.
---
The implementing class marks each method `public` (interface methods are public) and usually `@Override`.
---
`OrderService` stores `private final OrderRepository repository;`. Declaring the field as `InMemoryOrderRepository` would make the tests' own repository impossible to pass in.
```

```challenge
class Order {
    final String customerEmail;
    final double total;

    Order(String customerEmail, double total) {
        this.customerEmail = customerEmail;
        this.total = total;
    }
}

interface OrderRepository {
    // TODO
}

class InMemoryOrderRepository implements OrderRepository {
    // TODO
}

class OrderService {
    // TODO
}
```

```test
class TapeRepository implements OrderRepository { final List<String> tape = new ArrayList<>(); public void save(Order o) { tape.add(o.customerEmail + "=" + o.total); } public int count() { return tape.size(); } public List<Order> findByCustomer(String email) { return List.of(new Order(email, 1), new Order(email, 2)); } }
OrderRepository memory = new InMemoryOrderRepository();
OrderService service = new OrderService(memory);
service.placeOrder("alice@example.com", 79.99); service.placeOrder("bob@example.com", 10); service.placeOrder("alice@example.com", 5);
assert memory.count() == 3 && service.ordersFor("alice@example.com") == 2 && service.ordersFor("carol@example.com") == 0
assert memory.findByCustomer("alice@example.com").get(0).total == 79.99 && memory.findByCustomer("nobody") != null && memory.findByCustomer("nobody").isEmpty()
TapeRepository tape = new TapeRepository();
new OrderService(tape).placeOrder("dee@example.com", 12.5);
assert tape.tape.equals(List.of("dee@example.com=12.5")) && new OrderService(tape).ordersFor("anyone") == 2
assert Arrays.stream(OrderService.class.getDeclaredConstructors()).allMatch(c -> c.getParameterCount() == 1 && c.getParameterTypes()[0] == OrderRepository.class) && OrderRepository.class.isInterface()
assert new InMemoryOrderRepository().count() == 0
```

```solution
class Order {
    final String customerEmail;
    final double total;

    Order(String customerEmail, double total) {
        this.customerEmail = customerEmail;
        this.total = total;
    }
}

interface OrderRepository {
    void save(Order order);
    int count();
    List<Order> findByCustomer(String email);
}

class InMemoryOrderRepository implements OrderRepository {
    private final List<Order> orders = new ArrayList<>();

    @Override
    public void save(Order order) {
        orders.add(order);
    }

    @Override
    public int count() {
        return orders.size();
    }

    @Override
    public List<Order> findByCustomer(String email) {
        List<Order> found = new ArrayList<>();
        for (Order o : orders) {
            if (o.customerEmail.equals(email)) found.add(o);
        }
        return found;
    }
}

class OrderService {
    private final OrderRepository repository;

    OrderService(OrderRepository repository) {
        this.repository = repository;
    }

    void placeOrder(String email, double total) {
        repository.save(new Order(email, total));
    }

    int ordersFor(String email) {
        return repository.findByCustomer(email).size();
    }
}
```

## Challenge: two_repositories

Write two implementations of one interface that must behave identically, so a caller can't tell which one it has.

`Order` is given, and so is `interface OrderRepository` with `save`, `count` and `findByCustomer`:

- `InMemoryOrderRepository`: one `ArrayList`. `findByCustomer` scans it.
- `IndexedOrderRepository`: a `Map<String, List<Order>>` from email to that customer's orders, so `findByCustomer` is one lookup instead of a scan.

Both return a customer's orders in the order they were saved, return an empty list for an unknown customer, and hand back a **copy**: a caller that adds to the returned list must not change what's stored. The tests run the same checks against both: a contract test.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`IndexedOrderRepository.save`: `byCustomer.computeIfAbsent(order.customerEmail, k -> new ArrayList<>()).add(order); total++;`. Keep a separate count, or add up the lists' sizes.
---
`findByCustomer` in the indexed version: `return new ArrayList<>(byCustomer.getOrDefault(email, List.of()));`. Copying is what protects the stored list.
---
In the list version, build a fresh `ArrayList` of matches. It's a copy already.
```

```challenge
class Order {
    final String customerEmail;
    final double total;

    Order(String customerEmail, double total) {
        this.customerEmail = customerEmail;
        this.total = total;
    }
}

interface OrderRepository {
    void save(Order order);
    int count();
    List<Order> findByCustomer(String email);
}

class InMemoryOrderRepository implements OrderRepository {
    // TODO
}

class IndexedOrderRepository implements OrderRepository {
    // TODO
}
```

```test
class Contract { static boolean holds(OrderRepository r) { if (r.count() != 0 || !r.findByCustomer("a@x").isEmpty()) return false; r.save(new Order("a@x", 1)); r.save(new Order("b@x", 2)); r.save(new Order("a@x", 3)); List<Order> a = r.findByCustomer("a@x"); if (a.size() != 2 || a.get(0).total != 1 || a.get(1).total != 3 || r.count() != 3) return false; a.add(new Order("a@x", 99)); a.clear(); return r.findByCustomer("a@x").size() == 2 && r.findByCustomer("b@x").size() == 1 && r.findByCustomer("zed@x").isEmpty(); } }
assert Contract.holds(new InMemoryOrderRepository())
assert Contract.holds(new IndexedOrderRepository())
assert Arrays.stream(IndexedOrderRepository.class.getDeclaredFields()).anyMatch(f -> Map.class.isAssignableFrom(f.getType()))
class Many { static boolean same() { OrderRepository x = new InMemoryOrderRepository(), y = new IndexedOrderRepository(); for (int i = 0; i < 50; i++) { Order o = new Order("c" + (i % 7) + "@x", i); x.save(o); y.save(o); } for (int k = 0; k < 7; k++) { String e = "c" + k + "@x"; List<Order> p = x.findByCustomer(e), q = y.findByCustomer(e); if (p.size() != q.size()) return false; for (int i = 0; i < p.size(); i++) if (p.get(i) != q.get(i)) return false; } return x.count() == 50 && y.count() == 50; } }
assert Many.same()
```

```solution
class Order {
    final String customerEmail;
    final double total;

    Order(String customerEmail, double total) {
        this.customerEmail = customerEmail;
        this.total = total;
    }
}

interface OrderRepository {
    void save(Order order);
    int count();
    List<Order> findByCustomer(String email);
}

class InMemoryOrderRepository implements OrderRepository {
    private final List<Order> orders = new ArrayList<>();

    @Override
    public void save(Order order) {
        orders.add(order);
    }

    @Override
    public int count() {
        return orders.size();
    }

    @Override
    public List<Order> findByCustomer(String email) {
        List<Order> found = new ArrayList<>();
        for (Order o : orders) {
            if (o.customerEmail.equals(email)) found.add(o);
        }
        return found;
    }
}

class IndexedOrderRepository implements OrderRepository {
    private final Map<String, List<Order>> byCustomer = new HashMap<>();
    private int total;

    @Override
    public void save(Order order) {
        byCustomer.computeIfAbsent(order.customerEmail, k -> new ArrayList<>()).add(order);
        total++;
    }

    @Override
    public int count() {
        return total;
    }

    @Override
    public List<Order> findByCustomer(String email) {
        return new ArrayList<>(byCustomer.getOrDefault(email, List.of()));
    }
}
```

## Challenge: safe_repository

A repository owns its data. Write a `class OrderRepository` that gives out ids and never lets callers reach its internal list. `record Order(int id, String customerEmail, double total)` is given.

- `int save(String customerEmail, double total)`: stores a new `Order` with the next id (1, 2, 3, …) and returns the id.
- `Optional<Order> findById(int id)`: the order, or empty. Not `null`: an `Optional` makes the caller deal with "not found".
- `List<Order> findAll()`: every order in id order, as a list the caller **can't** change (`add` throws `UnsupportedOperationException`). It is also a snapshot: orders saved later don't appear in a list someone already holds.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep `private final List<Order> orders = new ArrayList<>();` and `private int nextId = 1;`. `save` creates `new Order(nextId++, customerEmail, total)`.
---
`findAll()` returns `List.copyOf(orders)`: a copy, so later saves don't show up in it, and it can't be changed.
---
`findById`: `orders.stream().filter(o -> o.id() == id).findFirst()` already returns an `Optional<Order>`.
```

```challenge
record Order(int id, String customerEmail, double total) {}

class OrderRepository {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
OrderRepository repo = new OrderRepository();
int a = repo.save("alice@example.com", 10); int b = repo.save("bob@example.com", 20);
assert a == 1 && b == 2 && repo.findById(2).get().customerEmail().equals("bob@example.com") && repo.findById(1).get().total() == 10
assert repo.findById(99).isEmpty() && repo.findById(0).isEmpty()
List<Order> snapshot = repo.findAll();
repo.save("carol@example.com", 30);
assert snapshot.size() == 2 && repo.findAll().size() == 3 && repo.findAll().get(2).id() == 3
assert Check.throwsA(UnsupportedOperationException.class, () -> repo.findAll().add(new Order(9, "x", 1))) && Check.throwsA(UnsupportedOperationException.class, () -> repo.findAll().clear()) && repo.findAll().size() == 3
assert new OrderRepository().save("z@z", 1) == 1 && new OrderRepository().findAll().isEmpty()
```

```solution
record Order(int id, String customerEmail, double total) {}

class OrderRepository {
    private final List<Order> orders = new ArrayList<>();
    private int nextId = 1;

    int save(String customerEmail, double total) {
        Order order = new Order(nextId++, customerEmail, total);
        orders.add(order);
        return order.id();
    }

    Optional<Order> findById(int id) {
        return orders.stream().filter(o -> o.id() == id).findFirst();
    }

    List<Order> findAll() {
        return List.copyOf(orders);
    }
}
```
