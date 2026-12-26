---
series: java-architecture
level: 8
title: Hexagonal Architecture
lang: java
---

# Hexagonal Architecture

Every pattern so far — Repository, Strategy, State, Observer, Factory — already followed one shared discipline: the class containing the business rule (`OrderService`, `Order`) only ever depended on interfaces, never on concrete infrastructure. **Hexagonal architecture** (also called **Ports and Adapters**), coined by Alistair Cockburn in 2005, is the name for that discipline applied to the whole system at once: the business logic sits at the center, knowing nothing about databases, web frameworks, or external APIs, and everything infrastructure-related plugs in from the outside through interfaces the business logic itself defines.

## Naming what you already built

```text
                     ┌─────────────────────────────┐
   DRIVING SIDE       │                             │      DRIVEN SIDE
   (things that       │      THE DOMAIN CORE        │      (things the domain
    call in)          │                             │       core calls out to)
                      │   Order, OrderService,       │
  OrderController ───▶│   PaymentStrategy,           │───▶ OrderRepository
  (a "primary" /       │   OrderState, OrderObserver  │      (a "secondary" /
   "driving" adapter)  │                             │       "driven" port)
                      └─────────────────────────────┘
```

`OrderRepository` (Level 2), `PaymentStrategy` (Level 4), and `OrderObserver` (Level 6) are all **ports** — interfaces *defined by* the domain core, describing what it needs from the outside world, without saying how those needs get fulfilled. `InMemoryOrderRepository`, `CreditCardPayment`, and any lambda passed to `addObserver` are **adapters** — concrete implementations that plug into a port from the outside.

## The rule the whole series has already been following

```java
public class Main {
    // THE DOMAIN CORE — no import of any framework, no "new SomeDatabase()", no HTTP.
    interface OrderRepository {  // a PORT, defined BY the domain, FOR the domain's own use
        void save(Order order);
    }

    static class Order {
        String customerEmail;
        double total;
        Order(String customerEmail, double total) {
            this.customerEmail = customerEmail;
            this.total = total;
        }
    }

    static class OrderService {  // pure domain logic — the actual business rule
        private final OrderRepository repository;
        OrderService(OrderRepository repository) { this.repository = repository; }

        Order placeOrder(String customerEmail, double total) {
            if (total <= 0) throw new IllegalArgumentException("Order total must be positive");
            Order order = new Order(customerEmail, total);
            repository.save(order);
            return order;
        }
    }

    // AN ADAPTER — plugs into the OrderRepository port. Could be swapped for a real database
    // adapter with ZERO changes above this line.
    static class InMemoryOrderRepository implements OrderRepository {
        @Override
        public void save(Order order) {
            System.out.println("Adapter saved: " + order.customerEmail + ", $" + order.total);
        }
    }

    public static void main(String[] args) {
        OrderService service = new OrderService(new InMemoryOrderRepository());
        service.placeOrder("alice@example.com", 79.99);
    }
}
```

```text
Adapter saved: alice@example.com, $79.99
```

**Walkthrough:** Everything above the `InMemoryOrderRepository` class — `OrderRepository`, `Order`, `OrderService` — never imports or mentions any concrete storage mechanism. `InMemoryOrderRepository` is the only class in this file that would need to change if you swapped in a real database; every other class remains exactly as-is.

**CS lens:** This is the **Dependency Inversion Principle** you first named in Level 3, restated at the scale of an entire architecture rather than a single class: the domain core (high-level policy — "what makes a valid order?") does not depend on infrastructure (low-level detail — "how do bytes get written to disk?"). Both depend on the `OrderRepository` abstraction. Hexagonal architecture is what a whole codebase looks like when Dependency Inversion is applied consistently at every boundary, not just between one service and one repository.

```check
In hexagonal architecture, who defines the `OrderRepository` interface?
- [x] The domain core, describing what it needs, in its own terms :: The database adapter adapts itself to the core's port, never the other way round, so the core imports nothing from the outside.
- [ ] The database library :: Then the core would depend on the library, which is exactly the dependency the hexagon reverses.
- [ ] Whichever adapter is written first :: Ports belong to the core whatever order the code was written in.
```

## Driving adapters: multiple front doors, one unchanged core

```java
public class Main {
    // Repeated from above, so this example runs on its own:
    interface OrderRepository {  // a PORT, defined BY the domain, FOR the domain's own use
        void save(Order order);
    }

    static class Order {
        String customerEmail;
        double total;
        Order(String customerEmail, double total) {
            this.customerEmail = customerEmail;
            this.total = total;
        }
    }

    static class OrderService {  // pure domain logic — the actual business rule
        private final OrderRepository repository;
        OrderService(OrderRepository repository) { this.repository = repository; }
    
        Order placeOrder(String customerEmail, double total) {
            if (total <= 0) throw new IllegalArgumentException("Order total must be positive");
            Order order = new Order(customerEmail, total);
            repository.save(order);
            return order;
        }
    }

    static class InMemoryOrderRepository implements OrderRepository {
        @Override
        public void save(Order order) {
            System.out.println("Adapter saved: " + order.customerEmail + ", $" + order.total);
        }
    }


    // DRIVING ADAPTER 1: pretends to be an HTTP controller.
    static class HttpOrderController {
        private final OrderService service;
        HttpOrderController(OrderService service) { this.service = service; }
        String handlePost(String customerEmail, double total) {
            Order order = service.placeOrder(customerEmail, total);
            return "{\"status\":\"confirmed\",\"total\":" + order.total + "}";
        }
    }

    // DRIVING ADAPTER 2: pretends to be a command-line interface.
    static class CliOrderCommand {
        private final OrderService service;
        CliOrderCommand(OrderService service) { this.service = service; }
        void run(String[] args) {
            Order order = service.placeOrder(args[0], Double.parseDouble(args[1]));
            System.out.println("CLI: order placed for " + order.customerEmail);
        }
    }

    public static void main(String[] args) {
        OrderService service = new OrderService(new InMemoryOrderRepository());

        // Two completely different "front doors" drive the SAME domain core.
        HttpOrderController httpAdapter = new HttpOrderController(service);
        System.out.println(httpAdapter.handlePost("bob@example.com", 24.50));

        CliOrderCommand cliAdapter = new CliOrderCommand(service);
        cliAdapter.run(new String[] { "carol@example.com", "10.00" });
    }
}
```

```text
Adapter saved: bob@example.com, $24.5
{"status":"confirmed","total":24.5}
Adapter saved: carol@example.com, $10.0
CLI: order placed for carol@example.com
```

**SE lens:** `OrderService` has no idea whether it was called from a simulated HTTP request or a simulated command line — both `HttpOrderController` and `CliOrderCommand` are **driving adapters** (they call *into* the core), while `InMemoryOrderRepository` is a **driven adapter** (the core calls *out to* it). The core's business rule — "an order total must be positive" — is enforced exactly once, regardless of how many different front doors exist. Without this separation, that validation logic would need to be duplicated in every controller, CLI command, and message-queue handler that could place an order — and duplicated validation drifts out of sync the moment one copy gets updated and the others don't.

## What breaks without the boundary

```java
public class Main {
    // A domain class that VIOLATES the hexagon by depending on infrastructure directly.
    static class OrderService {
        // Imagine this imported a real SQL driver, or an HTTP client library, right here.
        // Testing "does this reject a negative total?" now requires that real dependency
        // to be present and configured, even though the rule being tested has nothing
        // to do with SQL or HTTP at all.
        Object placeOrder(String customerEmail, double total) {
            if (total <= 0) throw new IllegalArgumentException("Order total must be positive");
            // ... imagine direct JDBC calls here instead of a Repository port ...
            return null;
        }
    }

    public static void main(String[] args) {
        System.out.println("A core coupled directly to infrastructure can't be tested without that infrastructure.");
    }
}
```

```text
A core coupled directly to infrastructure can't be tested without that infrastructure.
```

**What breaks:** If `OrderService` imported a real database driver directly instead of depending on the `OrderRepository` port, verifying "does `placeOrder` reject a non-positive total?" would require a real, running database connection just to exercise a rule that has nothing to do with persistence. Level 9 depends on this boundary existing: every test there substitutes a trivial fake for a port, and the domain core never notices the difference between a fake and the real thing, because it only ever depended on the interface.

```check
The core's `placeOrder` returns an HTTP status code such as `201`. What's wrong with that?
- [ ] Nothing; HTTP is a standard :: It's standard for web adapters, but a CLI or a message queue has no status codes.
- [x] The core now knows about one particular front door, so every other adapter has to translate web codes back into meaning :: The core should return a domain result, and each driving adapter turns it into its own kind of response.
- [ ] It doesn't compile :: It compiles; the damage is to the boundary.
```

## Recognition

```text
Today: Hexagonal architecture (Ports and Adapters) — domain core depends on
interfaces it defines; infrastructure plugs in from outside

Also recognized in: Clean Architecture (Robert Martin's concentric-circles
version of the same idea), Onion Architecture, any well-structured Spring
Boot app where @Service classes depend on repository interfaces rather than
JDBC directly, and test suites everywhere that swap a real database for an
in-memory fake specifically because the core never hardcoded which one it needs.
```

## Challenge: hexagonal_order_core

Build a domain core with one driven port and two driving adapters, none of which leaks into the core:

- `interface OrderRepository` (driven port) with `void save(String customerEmail, double total)`, and `class RecordingOrderRepository` that stores `"email:total"` strings, exposed through `List<String> getRecords()`.
- `class OrderService` (the core): its constructor takes an `OrderRepository`. `String placeOrder(String email, double total)` throws `IllegalArgumentException` for a total of 0 or less, and otherwise saves and returns `"CONFIRMED"`.
- `class HttpAdapter(OrderService)`: `String handlePost(String email, String totalText)` returns `"201 CONFIRMED"`, `"400 total must be a number"` for text that doesn't parse, or `"422 "` plus the core's message when the core rejects the order.
- `class CliAdapter(OrderService)`: `String run(String[] args)` expects `place <email> <total>`, returns `"CONFIRMED"` or `"error: "` plus the message, and `"usage: place <email> <total>"` for any other shape of arguments.

Only the core contains the rule about totals. The adapters translate input and output.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`HttpAdapter.handlePost`: parse inside one `try` (catch `NumberFormatException` → 400), then call the core inside another (catch `IllegalArgumentException` → 422). Parsing errors and rule violations are different failures.
---
`CliAdapter.run`: `if (args.length != 3 || !args[0].equals("place")) return "usage: place <email> <total>";`, then parse and call the core the same way.
---
Neither adapter checks `total <= 0` itself. If both did, the rule would live in three places.
```

```challenge
interface OrderRepository {
    // TODO
}

class RecordingOrderRepository implements OrderRepository {
    // TODO
}

class OrderService {
    // TODO
}

class HttpAdapter {
    // TODO
}

class CliAdapter {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
RecordingOrderRepository repo = new RecordingOrderRepository();
OrderService core = new OrderService(repo);
HttpAdapter http = new HttpAdapter(core); CliAdapter cli = new CliAdapter(core);
assert http.handlePost("ada@example.com", "12.5").equals("201 CONFIRMED") && cli.run(new String[]{"place", "bo@example.com", "3"}).equals("CONFIRMED") && repo.getRecords().equals(List.of("ada@example.com:12.5", "bo@example.com:3.0"))
assert http.handlePost("x@y", "lots").equals("400 total must be a number") && http.handlePost("x@y", "0").startsWith("422 ") && repo.getRecords().size() == 2
assert cli.run(new String[]{"place", "x@y"}).equals("usage: place <email> <total>") && cli.run(new String[]{"buy", "x@y", "3"}).equals("usage: place <email> <total>") && cli.run(new String[]{"place", "x@y", "-1"}).startsWith("error: ") && cli.run(new String[]{"place", "x@y", "abc"}).startsWith("error: ")
assert Check.throwsA(IllegalArgumentException.class, () -> core.placeOrder("x@y", 0)) && Check.message(() -> core.placeOrder("x@y", -2)).equals(http.handlePost("x@y", "-2").substring(4))
assert repo.getRecords().size() == 2 && Arrays.stream(HttpAdapter.class.getDeclaredFields()).allMatch(f -> f.getType() == OrderService.class)
```

```solution
interface OrderRepository {
    void save(String customerEmail, double total);
}

class RecordingOrderRepository implements OrderRepository {
    private final List<String> records = new ArrayList<>();

    @Override
    public void save(String customerEmail, double total) {
        records.add(customerEmail + ":" + total);
    }

    List<String> getRecords() {
        return records;
    }
}

class OrderService {
    private final OrderRepository repository;

    OrderService(OrderRepository repository) {
        this.repository = repository;
    }

    String placeOrder(String email, double total) {
        if (total <= 0) throw new IllegalArgumentException("total must be positive");
        repository.save(email, total);
        return "CONFIRMED";
    }
}

class HttpAdapter {
    private final OrderService service;

    HttpAdapter(OrderService service) {
        this.service = service;
    }

    String handlePost(String email, String totalText) {
        double total;
        try {
            total = Double.parseDouble(totalText.trim());
        } catch (NumberFormatException e) {
            return "400 total must be a number";
        }
        try {
            return "201 " + service.placeOrder(email, total);
        } catch (IllegalArgumentException e) {
            return "422 " + e.getMessage();
        }
    }
}

class CliAdapter {
    private final OrderService service;

    CliAdapter(OrderService service) {
        this.service = service;
    }

    String run(String[] args) {
        if (args.length != 3 || !args[0].equals("place")) return "usage: place <email> <total>";
        try {
            return service.placeOrder(args[1], Double.parseDouble(args[2]));
        } catch (IllegalArgumentException e) {
            return "error: " + e.getMessage();
        }
    }
}
```

## Challenge: checkout_ports

A core usually needs several driven ports. Write two port interfaces and the core that uses them:

- `interface PaymentPort { boolean charge(String email, double amount); }`
- `interface NotificationPort { void notify(String email, String text); }`
- `class CheckoutService`: its constructor takes both ports. `String checkout(String email, double amount)`:
  - if the charge succeeds, it notifies `"Paid $12.50"` (two decimals, `Locale.ROOT`) and returns `"PAID"`;
  - if it fails, it notifies `"Payment declined"` and returns `"DECLINED"`;
  - an amount of 0 or less throws `IllegalArgumentException` without charging or notifying anyone.

Both ports have one method, so the tests plug in lambdas: a stand-in payment provider and a list instead of an email server. Nothing in the core knows which real services sit behind them.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The constructor stores both ports: `this.payments = payments; this.notifications = notifications;`.
---
`if (amount <= 0) throw ...; if (payments.charge(email, amount)) { notifications.notify(email, "Paid $" + String.format(Locale.ROOT, "%.2f", amount)); return "PAID"; }`.
---
Charge exactly once. Calling `charge` again to check the answer would bill the customer twice.
```

```challenge
interface PaymentPort {
    // TODO
}

interface NotificationPort {
    // TODO
}

class CheckoutService {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
List<String> outbox = new ArrayList<>(); List<String> charges = new ArrayList<>();
CheckoutService ok = new CheckoutService((email, amount) -> { charges.add(email + " " + amount); return true; }, (email, text) -> outbox.add(email + ": " + text));
CheckoutService no = new CheckoutService((email, amount) -> { charges.add("declined " + email); return false; }, (email, text) -> outbox.add(email + ": " + text));
assert ok.checkout("ada@example.com", 12.5).equals("PAID") && outbox.equals(List.of("ada@example.com: Paid $12.50")) && charges.equals(List.of("ada@example.com 12.5"))
assert no.checkout("bo@example.com", 99).equals("DECLINED") && outbox.get(1).equals("bo@example.com: Payment declined") && charges.size() == 2
assert Check.throwsA(IllegalArgumentException.class, () -> ok.checkout("cy@example.com", 0)) && Check.throwsA(IllegalArgumentException.class, () -> no.checkout("cy@example.com", -3)) && charges.size() == 2 && outbox.size() == 2
assert ok.checkout("dee@example.com", 0.1 + 0.2).equals("PAID") && outbox.get(2).equals("dee@example.com: Paid $0.30") && charges.size() == 3
```

```solution
interface PaymentPort {
    boolean charge(String email, double amount);
}

interface NotificationPort {
    void notify(String email, String text);
}

class CheckoutService {
    private final PaymentPort payments;
    private final NotificationPort notifications;

    CheckoutService(PaymentPort payments, NotificationPort notifications) {
        this.payments = payments;
        this.notifications = notifications;
    }

    String checkout(String email, double amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
        if (payments.charge(email, amount)) {
            notifications.notify(email, "Paid $" + String.format(Locale.ROOT, "%.2f", amount));
            return "PAID";
        }
        notifications.notify(email, "Payment declined");
        return "DECLINED";
    }
}
```

## Challenge: results_not_status_codes

The core should speak in domain terms; HTTP is an adapter's business. Write:

- `interface PlaceResult {}` with two records implementing it: `record Placed(int orderId) implements PlaceResult {}` and `record Rejected(String reason) implements PlaceResult {}`.
- `class OrderCore` with `PlaceResult place(String email, int quantity)`. A blank email is `Rejected("email is required")`. A quantity outside 1–10 is `Rejected("quantity must be 1 to 10")`. Otherwise it is `Placed` with ids 1, 2, 3, … The core returns its answer instead of throwing, because a rejection is an expected outcome, not a crash.
- `class HttpMapper` with `static int status(PlaceResult r)` (`201` for `Placed`, `422` for `Rejected`) and `static String body(PlaceResult r)`: `"order 1"` or `"rejected: quantity must be 1 to 10"`.

The core never mentions 201 or 422. A CLI adapter could map the same results to exit codes.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A record can implement an interface: `record Placed(int orderId) implements PlaceResult {}`. The record gives you `orderId()`, `equals` and `toString`.
---
`HttpMapper.status`: `if (r instanceof Placed) return 201; if (r instanceof Rejected) return 422; throw new IllegalArgumentException("unknown result");`.
---
`body` uses pattern variables: `if (r instanceof Placed p) return "order " + p.orderId();`.
```

```challenge
interface PlaceResult {}

// TODO: record Placed, record Rejected

class OrderCore {
    // TODO
}

class HttpMapper {
    // TODO
}
```

```test
OrderCore core = new OrderCore();
PlaceResult first = core.place("ada@example.com", 2);
assert first.equals(new Placed(1)) && core.place("bo@example.com", 10).equals(new Placed(2)) && core.place("cy@example.com", 1).equals(new Placed(3))
assert core.place(" ", 2).equals(new Rejected("email is required")) && core.place("x@y", 0).equals(new Rejected("quantity must be 1 to 10")) && core.place("x@y", 11).equals(new Rejected("quantity must be 1 to 10"))
assert core.place("dee@example.com", 5).equals(new Placed(4)) && core.place(null, 5) instanceof Rejected
assert HttpMapper.status(new Placed(7)) == 201 && HttpMapper.status(new Rejected("no")) == 422 && HttpMapper.body(new Placed(7)).equals("order 7") && HttpMapper.body(new Rejected("quantity must be 1 to 10")).equals("rejected: quantity must be 1 to 10")
assert Arrays.stream(OrderCore.class.getDeclaredMethods()).noneMatch(m -> m.getReturnType() == int.class && m.getName().toLowerCase().contains("status"))
```

```solution
interface PlaceResult {}

record Placed(int orderId) implements PlaceResult {}

record Rejected(String reason) implements PlaceResult {}

class OrderCore {
    private int nextId = 1;

    PlaceResult place(String email, int quantity) {
        if (email == null || email.isBlank()) return new Rejected("email is required");
        if (quantity < 1 || quantity > 10) return new Rejected("quantity must be 1 to 10");
        return new Placed(nextId++);
    }
}

class HttpMapper {
    static int status(PlaceResult r) {
        if (r instanceof Placed) return 201;
        if (r instanceof Rejected) return 422;
        throw new IllegalArgumentException("unknown result: " + r);
    }

    static String body(PlaceResult r) {
        if (r instanceof Placed p) return "order " + p.orderId();
        if (r instanceof Rejected x) return "rejected: " + x.reason();
        throw new IllegalArgumentException("unknown result: " + r);
    }
}
```
