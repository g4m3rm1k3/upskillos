---
series: java-architecture
level: 3
title: Dependency Injection and Interfaces
lang: java
---

# Dependency Injection and Interfaces

Levels 1 and 2 quietly did something worth naming properly: `OrderService`'s constructor *received* an `OrderRepository` rather than creating one itself. This lesson separates two ideas that are easy to blur together — **Dependency Inversion** (a design principle: depend on abstractions, not concretions) and **Dependency Injection** (a technique: hand a class its dependencies from outside, instead of letting it construct them itself) — and shows why real frameworks like Spring exist mostly to automate the second one.

## The version that creates its own dependency

```java
public class Main {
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
    }

    static class InMemoryOrderRepository implements OrderRepository {
        @Override
        public void save(Order order) {
            System.out.println("Saved order for " + order.customerEmail);
        }
    }

    // OrderService BUILDS its own dependency. This is the version to avoid.
    static class OrderService {
        private final OrderRepository repository = new InMemoryOrderRepository();

        void placeOrder(String customerEmail, double total) {
            repository.save(new Order(customerEmail, total));
        }
    }

    public static void main(String[] args) {
        OrderService service = new OrderService();
        service.placeOrder("alice@example.com", 79.99);
    }
}
```

```text
Saved order for alice@example.com
```

**The problem, stated concretely:** `OrderService` depends on the *interface* `OrderRepository` (good — that part is programming to an interface, from Level 2). But the field initializer `= new InMemoryOrderRepository()` hardcodes exactly *which* implementation it gets, at the exact place `OrderService` is defined. There is now no way to test `OrderService` with a fake repository, and no way to run it against a real database in production without editing `OrderService`'s own source code — the interface bought nothing, because the concrete choice is still baked in.

```check
`OrderService() { this.repository = new InMemoryOrderRepository(); }`. What can a test no longer do?
- [ ] Create an `OrderService` :: It can, but only one wired to the real in-memory store.
- [x] Give the service a different repository, such as one that fails on purpose, to see how the service copes :: The service chose its own dependency, so nobody else can choose it.
- [ ] Call `placeOrder` :: The method still works; what's lost is control over what it talks to.
```

## Constructor injection: the standard fix

```java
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
    }

    static class InMemoryOrderRepository implements OrderRepository {
        @Override
        public void save(Order order) {
            System.out.println("Saved order for " + order.customerEmail);
        }
    }


    // OrderService now RECEIVES its dependency. It never writes "new InMemoryOrderRepository()".
    static class OrderService {
        private final OrderRepository repository;

        OrderService(OrderRepository repository) {
            this.repository = repository;
        }

        void placeOrder(String customerEmail, double total) {
            repository.save(new Order(customerEmail, total));
        }
    }

    // A second implementation, invented purely to prove OrderService doesn't care which it gets.
    static class LoggingOrderRepository implements OrderRepository {
        @Override
        public void save(Order order) {
            System.out.println("[AUDIT LOG] order saved: " + order.customerEmail + ", $" + order.total);
        }
    }

    public static void main(String[] args) {
        // The CALLER decides which implementation to use — not OrderService.
        OrderService serviceA = new OrderService(new InMemoryOrderRepository());
        serviceA.placeOrder("alice@example.com", 79.99);

        OrderService serviceB = new OrderService(new LoggingOrderRepository());
        serviceB.placeOrder("bob@example.com", 24.50);
    }
}
```

```text
Saved order for alice@example.com
[AUDIT LOG] order saved: bob@example.com, $24.5
```

**Walkthrough:** `OrderService`'s constructor takes an `OrderRepository` parameter and assigns it straight to the `final` field. `OrderService`'s own source code never mentions `InMemoryOrderRepository` or `LoggingOrderRepository` by name — those names only appear in `main`, at the moment an `OrderService` is actually constructed. This is **constructor injection**: the dependency is *injected* (handed in) through the constructor, rather than the class reaching out and constructing it.

**CS lens:** This is the mechanical difference between **Dependency Inversion** and **Dependency Injection**, which are two different things with confusingly similar names. Dependency Inversion (the "D" in SOLID) is the *principle*: high-level modules (`OrderService`) should not depend on low-level modules (`InMemoryOrderRepository`) — both should depend on an abstraction (`OrderRepository`). Dependency Injection is the *technique* that makes that principle achievable in practice: something outside the class supplies the concrete implementation, so the class's own source never has to name it. Level 2 gave you the abstraction; this lesson gives you the mechanism that actually delivers a concrete instance into it.

## The composition root

```java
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
    }

    static class InMemoryOrderRepository implements OrderRepository {
        @Override
        public void save(Order order) {
            System.out.println("Saved order for " + order.customerEmail);
        }
    }

    static class OrderService {
        private final OrderRepository repository;
    
        OrderService(OrderRepository repository) {
            this.repository = repository;
        }
    
        void placeOrder(String customerEmail, double total) {
            repository.save(new Order(customerEmail, total));
        }
    }


    static class OrderController {
        private final OrderService service;
        OrderController(OrderService service) { this.service = service; }
        String handlePlaceOrder(String customerEmail, double total) {
            service.placeOrder(customerEmail, total);
            return "Order confirmed for " + customerEmail;
        }
    }

    // main() is the COMPOSITION ROOT: the one place, exactly once,
    // where concrete classes are actually named and wired together.
    public static void main(String[] args) {
        OrderRepository repository = new InMemoryOrderRepository();  // concrete, named ONCE
        OrderService service = new OrderService(repository);
        OrderController controller = new OrderController(service);

        System.out.println(controller.handlePlaceOrder("alice@example.com", 79.99));
    }
}
```

```text
Saved order for alice@example.com
Order confirmed for alice@example.com
```

**SE lens:** Notice where every `new SomeConcreteClass()` call ended up: only in `main`. `OrderController`, `OrderService`, and the `OrderRepository` interface itself never construct a concrete class — they only ever receive one through a constructor. `main` is the **composition root** — the single, designated place where the object graph is actually assembled. Frameworks like Spring exist to automate exactly this one job: instead of you hand-writing `new OrderRepository()` and `new OrderService(repository)` in a `main` method, you annotate classes (`@Repository`, `@Service`, `@Autowired`) and a **DI container** builds the composition root for you at startup, scanning for which concrete class satisfies which interface. Everything you just wrote by hand is what `@Autowired` does automatically — you now know what it's actually doing underneath, because you just did its job yourself.

```check
In a dependency-injected program, where should `new InMemoryOrderRepository()` be written?
- [x] Once, in the composition root (`main` or a configuration class) that assembles the application :: Everywhere else receives its dependencies, so one edit there swaps the storage for the whole program.
- [ ] Inside every class that needs a repository :: That's the hidden-dependency version this lesson replaces.
- [ ] Nowhere: injection makes objects appear by themselves :: Something still has to call `new`; injection just moves it to one place.
```

## What breaks without it

```java
public class Main {
    interface OrderRepository { void save(String customerEmail); }

    static class InMemoryOrderRepository implements OrderRepository {
        @Override public void save(String customerEmail) {
            System.out.println("Saved " + customerEmail);
        }
    }

    // A test double — used ONLY to prove a point about testability.
    static class FailingOrderRepository implements OrderRepository {
        @Override public void save(String customerEmail) {
            throw new RuntimeException("Database is down");
        }
    }

    static class OrderService {
        private final OrderRepository repository = new InMemoryOrderRepository();  // hardcoded again
        void placeOrder(String customerEmail) { repository.save(customerEmail); }
    }

    public static void main(String[] args) {
        // Without injection, there is NO WAY to test how OrderService
        // behaves when saving fails — it always uses InMemoryOrderRepository.
        OrderService service = new OrderService();
        try {
            service.placeOrder("alice@example.com");
            System.out.println("Cannot test the failure path: the repository is hardcoded.");
        } catch (RuntimeException e) {
            System.out.println("Would have caught: " + e.getMessage());
        }
    }
}
```

```text
Saved alice@example.com
Cannot test the failure path: the repository is hardcoded.
```

**What breaks:** With the dependency hardcoded, there is no way to substitute `FailingOrderRepository` to test how `OrderService` behaves when persistence fails — a genuinely important behavior to verify (does it retry? log? notify someone?) that is now permanently untestable without editing `OrderService`'s source. Level 9 (Testing the Architecture) depends directly on injection working correctly: every fake and stub used there is only substitutable because dependencies are injected, not self-constructed.

## Recognition

```text
Today: Constructor injection — a class receives its dependencies instead of building them

Also recognized in: Spring's @Autowired constructor injection, Android's Hilt/Dagger,
ASP.NET Core's built-in DI container, Angular's @Injectable services, and even
plain function parameters in any language — a function that takes a "database"
parameter instead of calling a global connect() inside itself is doing the exact
same thing, just without a word for it.
```

## Challenge: injected_order_service

Rebuild `OrderService` so it never constructs its own repository.

- `interface OrderRepository` with `void save(String customerEmail, double total)`.
- `class InMemoryOrderRepository implements OrderRepository`: stores each save as `customerEmail + ":" + total` and offers `List<String> getSaved()`.
- `class OrderService`: its only constructor takes an `OrderRepository`, and a `null` throws `NullPointerException` with the message `"repository"` right there in the constructor, not later at the first order. `void placeOrder(String customerEmail, double total)` rejects a total of 0 or less with `IllegalArgumentException`, saving nothing, and otherwise passes the order to the repository.

The tests inject repositories of their own, including one that always fails, and check that the failure reaches the caller.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`OrderService(OrderRepository repository) { this.repository = Objects.requireNonNull(repository, "repository"); }`
---
Without that check, a missing repository would only show up as a `NullPointerException` at the first `placeOrder`, possibly hours after the mistake.
---
Don't catch the repository's exception in the service. If saving fails, the caller must know the order wasn't placed.
```

```challenge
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
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
class FailingRepository implements OrderRepository { public void save(String email, double total) { throw new IllegalStateException("database down"); } }
class SpyRepository implements OrderRepository { final List<String> calls = new ArrayList<>(); public void save(String email, double total) { calls.add(email + "/" + total); } }
InMemoryOrderRepository memory = new InMemoryOrderRepository();
new OrderService(memory).placeOrder("alice@example.com", 79.99);
assert memory.getSaved().equals(List.of("alice@example.com:79.99"))
SpyRepository spy = new SpyRepository();
OrderService spied = new OrderService(spy);
spied.placeOrder("bob@example.com", 10);
assert spy.calls.equals(List.of("bob@example.com/10.0")) && Check.throwsA(IllegalArgumentException.class, () -> spied.placeOrder("bob@example.com", 0)) && spy.calls.size() == 1
assert Check.throwsA(IllegalStateException.class, () -> new OrderService(new FailingRepository()).placeOrder("c@x", 5)) && Check.message(() -> new OrderService(new FailingRepository()).placeOrder("c@x", 5)).equals("database down")
assert Check.throwsA(NullPointerException.class, () -> new OrderService(null)) && Check.message(() -> new OrderService(null)).equals("repository")
assert Arrays.stream(OrderService.class.getDeclaredConstructors()).allMatch(c -> c.getParameterCount() == 1 && c.getParameterTypes()[0] == OrderRepository.class)
```

```solution
interface OrderRepository {
    void save(String customerEmail, double total);
}

class InMemoryOrderRepository implements OrderRepository {
    private final List<String> saved = new ArrayList<>();

    @Override
    public void save(String customerEmail, double total) {
        saved.add(customerEmail + ":" + total);
    }

    List<String> getSaved() {
        return saved;
    }
}

class OrderService {
    private final OrderRepository repository;

    OrderService(OrderRepository repository) {
        this.repository = Objects.requireNonNull(repository, "repository");
    }

    void placeOrder(String customerEmail, double total) {
        if (total <= 0) throw new IllegalArgumentException("total must be positive");
        repository.save(customerEmail, total);
    }
}
```

## Challenge: injected_clock

Time is a dependency too. A service that calls `LocalTime.now()` inside itself can't be tested at 23:00 unless you stay up. Inject it instead:

- `interface Clock { int hour(); }`, the current hour, 0–23.
- `class SystemClock implements Clock`: the real one, `java.time.LocalTime.now().getHour()`.
- `class OrderService`: its constructor takes a `Clock`. `String placeOrder(String email)` returns `"queued for morning: alice@example.com"` between 22:00 and 05:59, and `"processing: alice@example.com"` otherwise. A clock reporting an hour outside 0–23 is broken: throw `IllegalStateException`.

`Clock` has one method, so a test can pass a lambda as a clock: `new OrderService(() -> 23)`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`int h = clock.hour(); if (h < 0 || h > 23) throw new IllegalStateException("bad hour: " + h);`
---
Night is `h >= 22 || h < 6`. With `&&` the condition could never be true.
---
`SystemClock` is the only class that reads the real time, and it is so small it barely needs a test. Everything with logic in it takes a `Clock`.
```

```challenge
interface Clock {
    // TODO
}

class SystemClock implements Clock {
    // TODO
}

class OrderService {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
assert new OrderService(() -> 23).placeOrder("alice@example.com").equals("queued for morning: alice@example.com") && new OrderService(() -> 0).placeOrder("a").equals("queued for morning: a")
assert new OrderService(() -> 22).placeOrder("b").equals("queued for morning: b") && new OrderService(() -> 5).placeOrder("c").equals("queued for morning: c")
assert new OrderService(() -> 6).placeOrder("d").equals("processing: d") && new OrderService(() -> 21).placeOrder("e").equals("processing: e") && new OrderService(() -> 12).placeOrder("f").equals("processing: f")
assert Check.throwsA(IllegalStateException.class, () -> new OrderService(() -> 24).placeOrder("x")) && Check.throwsA(IllegalStateException.class, () -> new OrderService(() -> -1).placeOrder("x"))
assert new SystemClock().hour() >= 0 && new SystemClock().hour() <= 23 && Clock.class.isInterface()
```

```solution
interface Clock {
    int hour();
}

class SystemClock implements Clock {
    @Override
    public int hour() {
        return java.time.LocalTime.now().getHour();
    }
}

class OrderService {
    private final Clock clock;

    OrderService(Clock clock) {
        this.clock = clock;
    }

    String placeOrder(String email) {
        int h = clock.hour();
        if (h < 0 || h > 23) throw new IllegalStateException("bad hour: " + h);
        if (h >= 22 || h < 6) return "queued for morning: " + email;
        return "processing: " + email;
    }
}
```

## Challenge: composition_root

Wire the application in one place. Write:

- `interface OrderRepository` with `void save(String email)` and `int count()`, and `class InMemoryOrderRepository` implementing it.
- `class LoggingOrderRepository implements OrderRepository`, a wrapper: its constructor takes another `OrderRepository` and a `List<String> log`. `save` passes the call on, then adds `"saved " + email` to the log. `count` passes the call on.
- `class OrderService(OrderRepository)` with `void placeOrder(String email)` and `int orderCount()`.
- `class AppConfig`, the composition root: a public `final List<String> log`, and `OrderService orderService(boolean logging)`, which builds a new in-memory repository, wraps it in the logging one if `logging` is true, and returns a service using it.

`OrderService` doesn't know logging exists. Switching it on is a one-word change in the composition root.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`OrderService orderService(boolean logging) { OrderRepository repo = new InMemoryOrderRepository(); if (logging) repo = new LoggingOrderRepository(repo, log); return new OrderService(repo); }`
---
The logging repository holds `private final OrderRepository inner;` and passes every call to it, a decorator. It never stores orders itself.
---
`count()` in the logging version is just `return inner.count();`.
```

```challenge
interface OrderRepository {
    // TODO
}

class InMemoryOrderRepository implements OrderRepository {
    // TODO
}

class LoggingOrderRepository implements OrderRepository {
    // TODO
}

class OrderService {
    // TODO
}

class AppConfig {
    // TODO
}
```

```test
AppConfig config = new AppConfig();
OrderService logged = config.orderService(true);
logged.placeOrder("alice@example.com"); logged.placeOrder("bob@example.com");
assert config.log.equals(List.of("saved alice@example.com", "saved bob@example.com")) && logged.orderCount() == 2
OrderService quiet = config.orderService(false);
quiet.placeOrder("carol@example.com");
assert quiet.orderCount() == 1 && config.log.size() == 2 && logged.orderCount() == 2
class Probe implements OrderRepository { int saves; public void save(String e) { saves++; } public int count() { return 42; } }
Probe probe = new Probe(); List<String> l = new ArrayList<>(); OrderRepository wrapped = new LoggingOrderRepository(probe, l); wrapped.save("x");
assert probe.saves == 1 && wrapped.count() == 42 && l.equals(List.of("saved x"))
assert Arrays.stream(OrderService.class.getDeclaredFields()).allMatch(f -> f.getType() == OrderRepository.class)
```

```solution
interface OrderRepository {
    void save(String email);
    int count();
}

class InMemoryOrderRepository implements OrderRepository {
    private final List<String> emails = new ArrayList<>();

    @Override
    public void save(String email) {
        emails.add(email);
    }

    @Override
    public int count() {
        return emails.size();
    }
}

class LoggingOrderRepository implements OrderRepository {
    private final OrderRepository inner;
    private final List<String> log;

    LoggingOrderRepository(OrderRepository inner, List<String> log) {
        this.inner = inner;
        this.log = log;
    }

    @Override
    public void save(String email) {
        inner.save(email);
        log.add("saved " + email);
    }

    @Override
    public int count() {
        return inner.count();
    }
}

class OrderService {
    private final OrderRepository repository;

    OrderService(OrderRepository repository) {
        this.repository = repository;
    }

    void placeOrder(String email) {
        repository.save(email);
    }

    int orderCount() {
        return repository.count();
    }
}

class AppConfig {
    final List<String> log = new ArrayList<>();

    OrderService orderService(boolean logging) {
        OrderRepository repo = new InMemoryOrderRepository();
        if (logging) repo = new LoggingOrderRepository(repo, log);
        return new OrderService(repo);
    }
}
```
