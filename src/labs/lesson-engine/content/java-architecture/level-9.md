---
series: java-architecture
level: 9
title: Testing the Architecture
lang: java
---

# Testing the Architecture

Every lesson so far mentioned, in passing, that the pattern being taught made testing easier. This lesson collects on that promise directly: it uses the ports from Level 8 to write real, fast, no-database tests for `OrderService`, and names the vocabulary — **test double**, **fake**, **stub**, **spy** — that describes exactly what each substitute object is doing.

## The seam: where a test can substitute reality

```java
public class Main {
    interface OrderRepository {
        void save(String customerEmail, double total);
    }

    static class OrderService {
        private final OrderRepository repository;
        OrderService(OrderRepository repository) { this.repository = repository; }

        String placeOrder(String customerEmail, double total) {
            if (total <= 0) throw new IllegalArgumentException("Order total must be positive");
            repository.save(customerEmail, total);
            return "CONFIRMED";
        }
    }

    public static void main(String[] args) {
        System.out.println("The constructor parameter 'OrderRepository repository' IS the seam:");
        System.out.println("production code passes a real adapter; a test passes a fake one.");
    }
}
```

```text
The constructor parameter 'OrderRepository repository' IS the seam:
production code passes a real adapter; a test passes a fake one.
```

**CS lens:** A **seam** (a term from Michael Feathers' *Working Effectively with Legacy Code*) is any point in a program where you can substitute one behavior for another without editing the code at that point. `OrderService`'s constructor parameter is exactly that: because Level 3 made the repository an injected dependency rather than something `OrderService` builds itself, a test can hand it any `OrderRepository` implementation at all — including one that exists purely for the test.

## A fake: a real, working, simplified implementation

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    interface OrderRepository {
        void save(String customerEmail, double total);
    }

    static class OrderService {
        private final OrderRepository repository;
        OrderService(OrderRepository repository) { this.repository = repository; }
        String placeOrder(String customerEmail, double total) {
            if (total <= 0) throw new IllegalArgumentException("Order total must be positive");
            repository.save(customerEmail, total);
            return "CONFIRMED";
        }
    }

    // A FAKE: a real, working implementation — just not the production one.
    // An in-memory list genuinely stores things; it's just not a real database.
    static class FakeOrderRepository implements OrderRepository {
        List<String> saved = new ArrayList<>();
        @Override
        public void save(String customerEmail, double total) {
            saved.add(customerEmail + ":" + total);
        }
    }

    public static void main(String[] args) {
        FakeOrderRepository fake = new FakeOrderRepository();
        OrderService service = new OrderService(fake);

        String result = service.placeOrder("alice@example.com", 79.99);

        System.out.println("Result: " + result);
        System.out.println("Fake recorded: " + fake.saved);
        System.out.println("No real database was touched.");
    }
}
```

```text
Result: CONFIRMED
Fake recorded: [alice@example.com:79.99]
No real database was touched.
```

**Walkthrough:** `FakeOrderRepository` genuinely implements `save` — it really stores the data, in a real `List` — it just stores it in memory instead of a database. Because `OrderService` only knows about the `OrderRepository` interface, it runs its actual, real logic (the `total <= 0` check, calling `save`) against the fake exactly as it would against a real database adapter — nothing about `OrderService`'s own code path changes.

**SE lens:** This is a **fake**: a lightweight but genuinely working implementation, used because the real one (a database) is slow, requires setup, or has side effects a test shouldn't trigger. A fake is different from a **stub** (an object that returns pre-programmed answers to calls but doesn't really implement any logic) and a **spy** (an object that also records how it was called, so the test can make assertions about the calls themselves) — the next examples show both.

```check
What makes a **fake** different from a stub?
- [x] A fake really works, in a simpler way (an in-memory repository that saves and finds), while a stub just returns canned answers :: Use a fake when the test needs believable behaviour across several calls, and a stub when it needs one fixed answer.
- [ ] A fake is slower :: A fake is usually much faster than the real thing; that's half its point.
- [ ] There is no difference :: The two words describe different amounts of real behaviour.
```

## A stub: canned answers, nothing more

```java
public class Main {
    interface PaymentGateway {
        boolean charge(double amount);
    }

    static class OrderService {
        private final PaymentGateway gateway;
        OrderService(PaymentGateway gateway) { this.gateway = gateway; }

        String placeOrder(double total) {
            boolean charged = gateway.charge(total);
            return charged ? "CONFIRMED" : "PAYMENT_DECLINED";
        }
    }

    // A STUB: no real logic, just a pre-programmed answer.
    static class DecliningPaymentGateway implements PaymentGateway {
        @Override
        public boolean charge(double amount) { return false; }  // always declines
    }

    public static void main(String[] args) {
        OrderService service = new OrderService(new DecliningPaymentGateway());
        String result = service.placeOrder(50.0);
        System.out.println("Result when payment is declined: " + result);
    }
}
```

```text
Result when payment is declined: PAYMENT_DECLINED
```

**CS lens:** `DecliningPaymentGateway` is a **stub**: it does not really process anything — it always returns `false`, regardless of input. This is precisely the point: to test "what does `OrderService` do when payment is declined?" you need a gateway that reliably declines, and a stub is the simplest possible way to force that specific scenario on demand, without needing a real payment processor willing to fail a transaction for you.

## A spy: records how it was called

```java
public class Main {
    interface NotificationSender {
        void send(String email, String message);
    }

    static class OrderService {
        private final NotificationSender sender;
        OrderService(NotificationSender sender) { this.sender = sender; }

        void confirmOrder(String email) {
            sender.send(email, "Your order is confirmed!");
        }
    }

    // A SPY: records every call, so the test can verify the interaction itself.
    static class SpyNotificationSender implements NotificationSender {
        int callCount = 0;
        String lastEmail;
        String lastMessage;

        @Override
        public void send(String email, String message) {
            callCount++;
            lastEmail = email;
            lastMessage = message;
        }
    }

    public static void main(String[] args) {
        SpyNotificationSender spy = new SpyNotificationSender();
        OrderService service = new OrderService(spy);

        service.confirmOrder("bob@example.com");

        System.out.println("Sender was called " + spy.callCount + " time(s)");
        System.out.println("Last email: " + spy.lastEmail);
        System.out.println("Last message: " + spy.lastMessage);
    }
}
```

```text
Sender was called 1 time(s)
Last email: bob@example.com
Last message: Your order is confirmed!
```

**SE lens:** A fake asks "does the system behave correctly?" A stub forces a specific scenario to happen. A spy asks a third, different question: "was this dependency actually called, and with what?" — a question a fake alone cannot answer, because a fake only tells you the *end result* was recorded, not whether the *call itself* happened the way you expected. Real test frameworks (Mockito, in real Java projects) generate all three kinds of double automatically from an interface; here, you just built each one by hand, which is what those frameworks are actually doing underneath their `@Mock` annotations.

```check
A test asserts that the confirmation email was sent exactly once. Which double does it need?
- [ ] A stub :: A stub answers questions; it doesn't remember being asked.
- [x] A spy, which records each call so the test can check how many there were and with what :: Use spies for side effects such as sending, charging or logging, where the result isn't something a method returns.
- [ ] No double: let the real email go out :: Then the test depends on a mail server and spams someone at every run.
```

## A contract test: the same test, run against every real adapter

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    interface OrderRepository {
        void save(String customerEmail, double total);
        int count();
    }

    static class InMemoryOrderRepository implements OrderRepository {
        private final List<String> saved = new ArrayList<>();
        @Override public void save(String customerEmail, double total) { saved.add(customerEmail); }
        @Override public int count() { return saved.size(); }
    }

    static class IndexedOrderRepository implements OrderRepository {
        private int total = 0;
        @Override public void save(String customerEmail, double total) { this.total++; }
        @Override public int count() { return total; }
    }

    // A CONTRACT TEST: one test, run against every implementation of the interface.
    // If a future adapter fails this, it has broken the interface's actual contract.
    static void verifyRepositoryContract(OrderRepository repository, String implementationName) {
        if (repository.count() != 0) throw new AssertionError(implementationName + ": should start empty");
        repository.save("alice@example.com", 10.0);
        if (repository.count() != 1) throw new AssertionError(implementationName + ": count should be 1 after one save");
        repository.save("bob@example.com", 20.0);
        if (repository.count() != 2) throw new AssertionError(implementationName + ": count should be 2 after two saves");
        System.out.println(implementationName + ": contract satisfied.");
    }

    public static void main(String[] args) {
        verifyRepositoryContract(new InMemoryOrderRepository(), "InMemoryOrderRepository");
        verifyRepositoryContract(new IndexedOrderRepository(), "IndexedOrderRepository");
    }
}
```

```text
InMemoryOrderRepository: contract satisfied.
IndexedOrderRepository: contract satisfied.
```

**SE lens:** This is the payoff of Level 2's programming-to-an-interface, restated one more time at the level of testing itself: because both repositories promise to satisfy the same `OrderRepository` shape, one shared test verifies that promise for either of them. Any *new* adapter — a real database adapter, say — can be checked against the exact same `verifyRepositoryContract` function before it's ever wired into production, which is exactly how you'd catch an adapter that technically compiles but silently violates what callers actually rely on (for instance, an adapter whose `count()` double-counts).

## Recognition

```text
Today: Test doubles — fake, stub, and spy — substituted through the seam DI created

Also recognized in: Mockito's Mock/Spy/Stub in real Java test suites, Jest's
jest.fn() in JavaScript, Python's unittest.mock, and any HTTP API's "sandbox"
or "test mode" credentials — which are really just a stubbed payment gateway
provided by the vendor, for exactly this reason.
```

## Challenge: order_service_test_doubles

`PaymentGateway` and `OrderService` are given in the starter: `placeOrder(total)` returns `"CONFIRMED"` when `gateway.charge(total)` is true and `"PAYMENT_DECLINED"` otherwise. Write the test doubles:

- `class AcceptingPaymentGateway implements PaymentGateway`: a stub that always returns `true`.
- `class DecliningPaymentGateway implements PaymentGateway`: a stub that always returns `false`.
- `class SpyPaymentGateway implements PaymentGateway`: wraps another gateway passed to its constructor and passes every call on to it. It also records the calls: `int callCount()` and `double lastAmount()` (0 before any call), and `List<Double> amounts()` with every amount in order.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A stub is two lines: `class AcceptingPaymentGateway implements PaymentGateway { public boolean charge(double amount) { return true; } }`.
---
The spy records, then returns whatever the wrapped gateway answered: `amounts.add(amount); return inner.charge(amount);`.
---
`callCount()` is `amounts.size()`, and `lastAmount()` is the last element, or 0 when the list is empty. One list holds all three answers.
```

```challenge
interface PaymentGateway {
    boolean charge(double amount);
}

class OrderService {
    private final PaymentGateway gateway;
    OrderService(PaymentGateway gateway) { this.gateway = gateway; }
    String placeOrder(double total) {
        return gateway.charge(total) ? "CONFIRMED" : "PAYMENT_DECLINED";
    }
}

class AcceptingPaymentGateway implements PaymentGateway {
    // TODO
}

class DecliningPaymentGateway implements PaymentGateway {
    // TODO
}

class SpyPaymentGateway implements PaymentGateway {
    // TODO
}
```

```test
assert new OrderService(new AcceptingPaymentGateway()).placeOrder(10).equals("CONFIRMED") && new OrderService(new DecliningPaymentGateway()).placeOrder(10).equals("PAYMENT_DECLINED")
SpyPaymentGateway spy = new SpyPaymentGateway(new DecliningPaymentGateway());
assert spy.callCount() == 0 && spy.lastAmount() == 0 && new OrderService(spy).placeOrder(42.5).equals("PAYMENT_DECLINED")
new OrderService(spy).placeOrder(7);
assert spy.callCount() == 2 && spy.lastAmount() == 7 && spy.amounts().equals(List.of(42.5, 7.0))
SpyPaymentGateway yes = new SpyPaymentGateway(new AcceptingPaymentGateway());
assert new OrderService(yes).placeOrder(1).equals("CONFIRMED") && yes.callCount() == 1
SpyPaymentGateway picky = new SpyPaymentGateway(amount -> amount < 100);
assert new OrderService(picky).placeOrder(99).equals("CONFIRMED") && new OrderService(picky).placeOrder(100).equals("PAYMENT_DECLINED") && picky.amounts().equals(List.of(99.0, 100.0))
```

```solution
interface PaymentGateway {
    boolean charge(double amount);
}

class OrderService {
    private final PaymentGateway gateway;
    OrderService(PaymentGateway gateway) { this.gateway = gateway; }
    String placeOrder(double total) {
        return gateway.charge(total) ? "CONFIRMED" : "PAYMENT_DECLINED";
    }
}

class AcceptingPaymentGateway implements PaymentGateway {
    @Override public boolean charge(double amount) { return true; }
}

class DecliningPaymentGateway implements PaymentGateway {
    @Override public boolean charge(double amount) { return false; }
}

class SpyPaymentGateway implements PaymentGateway {
    private final PaymentGateway inner;
    private final List<Double> amounts = new ArrayList<>();

    SpyPaymentGateway(PaymentGateway inner) {
        this.inner = inner;
    }

    @Override
    public boolean charge(double amount) {
        amounts.add(amount);
        return inner.charge(amount);
    }

    int callCount() { return amounts.size(); }

    double lastAmount() { return amounts.isEmpty() ? 0 : amounts.get(amounts.size() - 1); }

    List<Double> amounts() { return new ArrayList<>(amounts); }
}
```

## Challenge: contract_test

Here you write the test. The starter gives `interface OrderRepository` with three promises: `save(email, total)` stores an order; `totalsFor(email)` returns that customer's totals in the order they were saved, and an empty list (never `null`) for a customer with none; `count()` is the number of orders saved.

Write `class Contract` with `static boolean holds(Supplier<OrderRepository> fresh)`. It gets a way to create a new, empty repository whenever it needs one, and returns `true` only if every promise is kept. The tests run it against a correct repository and against five broken ones: one that loses order, one that counts customers instead of orders, one that returns `null` for an unknown email, one that mixes customers up, and one whose returned list writes through to the store.

Start every check from a new repository (`fresh.get()`), so one check's data can't hide another's bug.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Check an empty repository first: `count() == 0`, and `totalsFor("nobody")` is an empty list, not `null` (`!= null && isEmpty()`).
---
Save three orders for two customers, such as a: 5, b: 7, a: 9. Then `totalsFor("a")` must equal `List.of(5.0, 9.0)` in that order, `totalsFor("b")` must equal `List.of(7.0)`, and `count()` must be 3.
---
For the write-through bug: take `totalsFor("a")`, try to `clear()` it inside a `try` (an unmodifiable list throws, which is fine), then check `totalsFor("a")` still has two entries.
```

```challenge
interface OrderRepository {
    void save(String email, double total);
    List<Double> totalsFor(String email);
    int count();
}

class Contract {
    static boolean holds(Supplier<OrderRepository> fresh) {
        // TODO: return true only if the repository keeps every promise
        return true;
    }
}
```

```test
class Good implements OrderRepository { final Map<String, List<Double>> m = new HashMap<>(); int n; public void save(String e, double t) { m.computeIfAbsent(e, k -> new ArrayList<>()).add(t); n++; } public List<Double> totalsFor(String e) { return new ArrayList<>(m.getOrDefault(e, List.of())); } public int count() { return n; } }
class Unordered extends Good { public List<Double> totalsFor(String e) { List<Double> l = super.totalsFor(e); Collections.reverse(l); return l; } }
class CountsCustomers extends Good { public int count() { return m.size(); } }
class NullForUnknown extends Good { public List<Double> totalsFor(String e) { return m.containsKey(e) ? super.totalsFor(e) : null; } }
class MixesCustomers extends Good { public List<Double> totalsFor(String e) { List<Double> all = new ArrayList<>(); for (List<Double> l : m.values()) all.addAll(l); return m.containsKey(e) ? all : new ArrayList<>(); } }
class Leaky extends Good { public List<Double> totalsFor(String e) { return m.computeIfAbsent(e, k -> new ArrayList<>()); } }
assert Contract.holds(Good::new) && Contract.holds(() -> new Good())
assert !Contract.holds(Unordered::new) && !Contract.holds(CountsCustomers::new)
assert !Contract.holds(NullForUnknown::new) && !Contract.holds(MixesCustomers::new)
assert !Contract.holds(Leaky::new)
```

```solution
interface OrderRepository {
    void save(String email, double total);
    List<Double> totalsFor(String email);
    int count();
}

class Contract {
    static boolean holds(Supplier<OrderRepository> fresh) {
        OrderRepository empty = fresh.get();
        if (empty.count() != 0) return false;
        List<Double> none = empty.totalsFor("nobody");
        if (none == null || !none.isEmpty()) return false;

        OrderRepository r = fresh.get();
        r.save("a", 5);
        r.save("b", 7);
        r.save("a", 9);
        if (r.count() != 3) return false;
        if (!List.of(5.0, 9.0).equals(r.totalsFor("a"))) return false;
        if (!List.of(7.0).equals(r.totalsFor("b"))) return false;

        try {
            r.totalsFor("a").clear();
        } catch (UnsupportedOperationException e) {
            // an unmodifiable list is a fine answer
        }
        return r.totalsFor("a").size() == 2;
    }
}
```

## Challenge: fake_clock

Code that depends on time can only be tested with a clock the test controls. `interface Clock { long nowMinutes(); }` is given. Write:

- `class FakeClock implements Clock`: starts at minute 0. `void advance(long minutes)` moves it forward; a negative amount throws `IllegalArgumentException`, because time doesn't go backwards.
- `class SessionService`: its constructor takes a `Clock`. `void login(String user)` and `void touch(String user)` (any activity) record the current minute. `boolean isActive(String user)` is true when the user logged in and has been inactive for **less than** 30 minutes. `touch` on a user who isn't logged in does nothing.

With a fake clock, the test of "expires after 30 minutes" takes no time at all.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`FakeClock` is a `long now` field: `nowMinutes()` returns it, and `advance` adds to it after checking the sign.
---
`SessionService` keeps `Map<String, Long> lastSeen`. `login`: `lastSeen.put(user, clock.nowMinutes())`. `touch`: `if (lastSeen.containsKey(user)) lastSeen.put(user, clock.nowMinutes());`.
---
`isActive`: `Long seen = lastSeen.get(user); return seen != null && clock.nowMinutes() - seen < 30;`.
```

```challenge
interface Clock {
    long nowMinutes();
}

class FakeClock implements Clock {
    // TODO
}

class SessionService {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
FakeClock clock = new FakeClock();
SessionService sessions = new SessionService(clock);
sessions.login("ada");
assert clock.nowMinutes() == 0 && sessions.isActive("ada") && !sessions.isActive("bo")
clock.advance(29);
assert sessions.isActive("ada") && clock.nowMinutes() == 29
clock.advance(1);
assert !sessions.isActive("ada")
sessions.login("ada"); clock.advance(20); sessions.touch("ada"); clock.advance(20); sessions.touch("bo");
assert sessions.isActive("ada") && !sessions.isActive("bo") && clock.nowMinutes() == 70
assert Check.throwsA(IllegalArgumentException.class, () -> clock.advance(-1)) && clock.nowMinutes() == 70 && new FakeClock().nowMinutes() == 0
```

```solution
interface Clock {
    long nowMinutes();
}

class FakeClock implements Clock {
    private long now;

    @Override
    public long nowMinutes() {
        return now;
    }

    void advance(long minutes) {
        if (minutes < 0) throw new IllegalArgumentException("time doesn't go backwards");
        now += minutes;
    }
}

class SessionService {
    private final Clock clock;
    private final Map<String, Long> lastSeen = new HashMap<>();

    SessionService(Clock clock) {
        this.clock = clock;
    }

    void login(String user) {
        lastSeen.put(user, clock.nowMinutes());
    }

    void touch(String user) {
        if (lastSeen.containsKey(user)) lastSeen.put(user, clock.nowMinutes());
    }

    boolean isActive(String user) {
        Long seen = lastSeen.get(user);
        return seen != null && clock.nowMinutes() - seen < 30;
    }
}
```
