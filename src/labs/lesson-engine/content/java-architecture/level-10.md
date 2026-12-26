---
series: java-architecture
level: 10
title: Java Architecture — Putting It Together
lang: java
---

# Java Architecture — Putting It Together

Ten levels ago, `placeOrder` was one method doing four unrelated jobs, untestable without charging a real credit card. This capstone assembles everything since into one coherent order processing system, and traces one order through every pattern to show how they cooperate rather than compete.

## The complete domain core

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    // ---- PORTS (Level 8): interfaces the domain core defines for itself ----
    interface OrderRepository {
        void save(Order order);
    }

    interface PaymentStrategy {  // Level 4
        double charge(double amount);
        String describe();
    }

    interface OrderObserver {  // Level 6
        void onTransition(String customerEmail, String oldState, String newState);
    }

    // ---- STATE (Level 5): the order lifecycle, as real classes, not booleans ----
    interface OrderState {
        String name();
        void ship(Order order);
        void cancel(Order order);
    }

    static class PaidState implements OrderState {
        @Override public String name() { return "PAID"; }
        @Override public void ship(Order order) { order.transitionTo(new ShippedState()); }
        @Override public void cancel(Order order) { order.transitionTo(new CancelledState()); }
    }

    static class ShippedState implements OrderState {
        @Override public String name() { return "SHIPPED"; }
        @Override public void ship(Order order) { throw new IllegalStateException("Already shipped"); }
        @Override public void cancel(Order order) { throw new IllegalStateException("Cannot cancel a shipped order"); }
    }

    static class CancelledState implements OrderState {
        @Override public String name() { return "CANCELLED"; }
        @Override public void ship(Order order) { throw new IllegalStateException("Order is cancelled"); }
        @Override public void cancel(Order order) { throw new IllegalStateException("Already cancelled"); }
    }

    // ---- THE DOMAIN OBJECT: built via Builder (Level 7), observed (Level 6), stateful (Level 5) ----
    static class Order {
        final String customerEmail;
        final double total;
        OrderState state;
        private final List<OrderObserver> observers = new ArrayList<>();

        private Order(Builder builder) {
            this.customerEmail = builder.customerEmail;
            this.total = builder.total;
            this.state = new PaidState();  // this build path always starts already paid
        }

        void addObserver(OrderObserver observer) { observers.add(observer); }

        void transitionTo(OrderState newState) {
            String oldState = state.name();
            state = newState;
            for (OrderObserver observer : observers) observer.onTransition(customerEmail, oldState, newState.name());
        }

        void ship()   { state.ship(this); }
        void cancel() { state.cancel(this); }

        static class Builder {
            private String customerEmail;
            private double total;
            Builder customerEmail(String value) { this.customerEmail = value; return this; }
            Builder total(double value) { this.total = value; return this; }
            Order build() {
                if (customerEmail == null) throw new IllegalStateException("customerEmail is required");
                if (total <= 0) throw new IllegalArgumentException("Order total must be positive");
                return new Order(this);
            }
        }
    }

    // ---- THE SERVICE (Level 1, 3): pure domain logic, dependencies injected ----
    static class OrderService {
        private final OrderRepository repository;
        private final PaymentStrategy paymentStrategy;

        OrderService(OrderRepository repository, PaymentStrategy paymentStrategy) {
            this.repository = repository;
            this.paymentStrategy = paymentStrategy;
        }

        Order placeOrder(String customerEmail, double subtotal) {
            double charged = paymentStrategy.charge(subtotal);
            System.out.println("Charged via " + paymentStrategy.describe() + ": $" + String.format(java.util.Locale.ROOT, "%.2f", charged));

            Order order = new Order.Builder()
                .customerEmail(customerEmail)
                .total(charged)
                .build();

            repository.save(order);
            return order;
        }
    }

    // ---- ADAPTERS (Level 2, 8): concrete, swappable implementations of the ports ----
    static class InMemoryOrderRepository implements OrderRepository {
        private final List<Order> savedOrders = new ArrayList<>();
        @Override public void save(Order order) {
            savedOrders.add(order);
            System.out.println("Repository: saved order for " + order.customerEmail);
        }
        int count() { return savedOrders.size(); }
    }

    static class CreditCardPayment implements PaymentStrategy {
        @Override public double charge(double amount) { return amount * 1.029 + 0.30; }
        @Override public String describe() { return "credit card"; }
    }

    public static void main(String[] args) {
        InMemoryOrderRepository repository = new InMemoryOrderRepository();
        OrderService service = new OrderService(repository, new CreditCardPayment());

        Order order = service.placeOrder("alice@example.com", 100.0);

        order.addObserver((email, oldState, newState) ->
            System.out.println("[LOG] " + email + ": " + oldState + " -> " + newState));

        order.ship();

        try {
            order.cancel();
        } catch (IllegalStateException e) {
            System.out.println("Rejected: " + e.getMessage());
        }

        System.out.println("Orders in repository: " + repository.count());
    }
}
```

```text
Charged via credit card: $103.20
Repository: saved order for alice@example.com
[LOG] alice@example.com: PAID -> SHIPPED
Rejected: Cannot cancel a shipped order
Orders in repository: 1
```

```check
In the complete core, which pattern decides **how much** the customer is charged?
- [ ] State :: State decides which moves are allowed next, not prices.
- [x] Strategy: the injected `PaymentStrategy` computes the charge, and swapping it changes the fee without touching `OrderService` :: Each pattern owns one question: Strategy answers "how much?", State answers "what next?", Repository answers "where is it stored?".
- [ ] Builder :: The builder only assembles the finished `Order`.
```

## Tracing one order through every pattern

```text
service.placeOrder("alice@example.com", 100.0) flows through:

  1. STRATEGY (Level 4): paymentStrategy.charge(100.0)
     -> CreditCardPayment computes 100.0 * 1.029 + 0.30 = 103.2
     -> OrderService never knew or cared it was specifically a credit card

  2. BUILDER (Level 7): new Order.Builder().customerEmail(...).total(103.2).build()
     -> validates customerEmail is present and total is positive
     -> constructs the Order only after validation passes
     -> Order starts life in PaidState (STATE, Level 5)

  3. REPOSITORY (Level 2 + DEPENDENCY INJECTION, Level 3): repository.save(order)
     -> OrderService depends on the OrderRepository INTERFACE only
     -> InMemoryOrderRepository was handed in from main() (the composition root)

  4. OBSERVER (Level 6): order.addObserver(...)
     -> Order announces its own transitions; it doesn't know who's listening

  5. STATE (Level 5): order.ship()
     -> PaidState.ship() transitions to ShippedState, which notifies observers
     -> order.cancel() afterward is rejected: ShippedState.cancel() throws,
        because "cancel a shipped order" was never a reachable transition

ALL OF IT sits behind the HEXAGON (Level 8): OrderService and Order form the
domain core; OrderRepository and PaymentStrategy are ports; InMemoryOrderRepository
and CreditCardPayment are adapters. Swap either adapter for a real one and
nothing above this line changes — which is exactly what Level 9's contract
tests exist to verify before that swap ever reaches production.
```

**CS lens:** No single pattern here does the whole job — each one owns exactly one axis of change. Strategy varies *how payment happens*. Builder varies *how construction happens*. State varies *what's currently allowed*. Observer varies *who finds out*. Repository varies *where data lives*. This is **orthogonality**: each axis can change independently of the others, because none of them depend on each other's internals — only on the domain core's interfaces.

**SE lens:** This is also, concretely, why the system is testable at all (Level 9): every one of those five ports can be replaced with a fake, a stub, or a spy without editing `OrderService` or `Order`. A system with this shape can add a new payment method, a new notification channel, or a new persistence backend as an isolated, independently reviewable change — which is the actual, measurable difference between a system that survives five years of changing business requirements and one that gets rewritten from scratch at year two.

```check
A five-minute prototype is one method that calculates, charges and prints. Should it get all of this course's patterns on day one?
- [x] No: patterns earn their place when a real pain appears, such as code that can't be tested or the same method edited for every feature :: Adding them early costs code and reading time before there is anything to gain.
- [ ] Yes: good code always uses every pattern :: Patterns solve particular problems. Without the problem, they're extra code to read.
- [ ] Only the Builder :: No single pattern is required everywhere; each answers one kind of pain.
```

## Common mistakes with this many patterns at once

```text
- OVER-ENGINEERING: not every project needs all six patterns from day one. Level 0's
  monolithic placeOrder was genuinely fine for a five-minute prototype. Patterns
  earn their place when a REAL pain (untestable code, an editing-the-same-method-
  for-every-feature problem) actually shows up — not because the pattern is famous.

- SKIPPING THE PORT: implementing OrderService against a concrete
  InMemoryOrderRepository directly (Level 2's mistake) silently reintroduces
  every later problem — no swappable adapters, no fakes for testing, no hexagon.

- FORGETTING transitionTo IS THE ONLY DOOR: if any code sets order.state directly
  instead of going through a state's own transition method, the State pattern's
  entire guarantee (illegal transitions are unrepresentable) is gone — a single
  direct assignment can undo everything Level 5 built.

- BUILDING THE FACTORY AND THE BUILDER AS ONE OBJECT: Level 7 kept them separate
  on purpose — Factory decides WHICH class; Builder assembles ONE class's fields.
  Merging them produces a class that both branches on type and juggles optional
  fields, which is the exact tangle these patterns exist to prevent.
```

## Course status

Eleven levels, starting from one four-job method that could not be tested without charging a real credit card, ending with a domain core assembled from Repository, Dependency Injection, Strategy, State, Observer, Builder, Factory, and Hexagonal Architecture — each one introduced only after its absence caused a specific, felt problem, and each one traceable to a documented, industry-standard catalog entry (Gang of Four, Fowler's *PoEAA*, Cockburn's Ports and Adapters) rather than invented from scratch. This is also the shape real Spring Boot applications take once their `@Service`, `@Repository`, and `@Autowired` annotations are read as what they actually automate: everything you just built by hand.

## Challenge: complete_order_capstone

Build the smallest version of the whole system: Strategy for payment, Builder for construction, Repository behind an injected interface, State for the lifecycle, and Observer for notifications. The two interfaces `PaymentStrategy` (`double charge(double amount)`) and `OrderRepository` (`void save(Order order)`, `int count()`) are given.

- `class FlatFeePayment implements PaymentStrategy`: charges `amount + 1.00`.
- `class Order`: `customerEmail()`, `total()`, `state()` (starts `"PAID"`), a private constructor and a nested `Builder` whose `build()` throws `IllegalStateException` without an email. `void ship()` moves `PAID` → `SHIPPED` and otherwise throws `IllegalStateException`. `void cancel()` moves `PAID` → `CANCELLED` and otherwise throws.
- `class InMemoryOrderRepository implements OrderRepository`.
- `class OrderService(OrderRepository, PaymentStrategy)`: `Order placeOrder(String email, double subtotal)` rejects a subtotal of 0 or less with `IllegalArgumentException`, charges through the strategy, builds and saves the order with the charged total, and tells every listener added with `onPlaced(Consumer<Order> listener)`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`placeOrder`: check the subtotal, `double charged = payment.charge(subtotal); Order order = new Order.Builder().customerEmail(email).total(charged).build(); repository.save(order); listeners.forEach(l -> l.accept(order)); return order;`.
---
The state can be a `String` with guarded methods: `void ship() { if (!state.equals("PAID")) throw new IllegalStateException("can only ship a paid order"); state = "SHIPPED"; }`.
---
Each part depends only on what it needs: the service on the two interfaces, the order on nothing. The tests plug in a strategy and a repository of their own to check that.
```

```challenge
interface PaymentStrategy {
    double charge(double amount);
}

interface OrderRepository {
    void save(Order order);
    int count();
}

class FlatFeePayment implements PaymentStrategy {
    // TODO
}

class Order {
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
InMemoryOrderRepository repo = new InMemoryOrderRepository();
OrderService service = new OrderService(repo, new FlatFeePayment());
List<String> heard = new ArrayList<>();
service.onPlaced(o -> heard.add(o.customerEmail() + " " + o.total()));
Order order = service.placeOrder("ada@example.com", 49);
assert order.total() == 50 && order.state().equals("PAID") && repo.count() == 1 && heard.equals(List.of("ada@example.com 50.0"))
order.ship();
assert order.state().equals("SHIPPED") && Check.throwsA(IllegalStateException.class, () -> order.ship()) && Check.throwsA(IllegalStateException.class, () -> order.cancel())
class Tape implements OrderRepository { int saves; public void save(Order o) { saves++; } public int count() { return saves; } }
Tape tape = new Tape(); Order cheap = new OrderService(tape, amount -> amount * 2).placeOrder("bo@example.com", 4);
assert cheap.total() == 8 && tape.saves == 1 && Check.throwsA(IllegalArgumentException.class, () -> service.placeOrder("cy@example.com", 0)) && repo.count() == 1 && heard.size() == 1
assert Check.throwsA(IllegalStateException.class, () -> new Order.Builder().total(5).build())
class Run { static boolean cancelled() { Order o = new Order.Builder().customerEmail("d@x").total(3).build(); o.cancel(); try { o.ship(); return false; } catch (IllegalStateException e) { return o.state().equals("CANCELLED"); } } }
assert Run.cancelled()
```

```solution
interface PaymentStrategy {
    double charge(double amount);
}

interface OrderRepository {
    void save(Order order);
    int count();
}

class FlatFeePayment implements PaymentStrategy {
    @Override public double charge(double amount) { return amount + 1.00; }
}

class Order {
    private final String customerEmail;
    private final double total;
    private String state = "PAID";

    private Order(Builder b) {
        this.customerEmail = b.customerEmail;
        this.total = b.total;
    }

    String customerEmail() { return customerEmail; }
    double total() { return total; }
    String state() { return state; }

    void ship() {
        if (!state.equals("PAID")) throw new IllegalStateException("can only ship a paid order");
        state = "SHIPPED";
    }

    void cancel() {
        if (!state.equals("PAID")) throw new IllegalStateException("can only cancel a paid order");
        state = "CANCELLED";
    }

    static class Builder {
        private String customerEmail;
        private double total;

        Builder customerEmail(String value) { this.customerEmail = value; return this; }
        Builder total(double value) { this.total = value; return this; }

        Order build() {
            if (customerEmail == null) throw new IllegalStateException("customer email is required");
            return new Order(this);
        }
    }
}

class InMemoryOrderRepository implements OrderRepository {
    private final List<Order> orders = new ArrayList<>();

    @Override public void save(Order order) { orders.add(order); }
    @Override public int count() { return orders.size(); }
}

class OrderService {
    private final OrderRepository repository;
    private final PaymentStrategy payment;
    private final List<Consumer<Order>> listeners = new ArrayList<>();

    OrderService(OrderRepository repository, PaymentStrategy payment) {
        this.repository = repository;
        this.payment = payment;
    }

    void onPlaced(Consumer<Order> listener) {
        listeners.add(listener);
    }

    Order placeOrder(String email, double subtotal) {
        if (subtotal <= 0) throw new IllegalArgumentException("subtotal must be positive");
        double charged = payment.charge(subtotal);
        Order order = new Order.Builder().customerEmail(email).total(charged).build();
        repository.save(order);
        for (Consumer<Order> l : listeners) l.accept(order);
        return order;
    }
}
```

## Challenge: pricing_policy

Strategies can be combined. Build a pricing policy from small rules:

- `interface PriceRule { double apply(double price); }`
- `class Rules` with three static factory methods that return rules: `percentOff(double percent)` (10 means 10% off), `flatOff(double amount)`, and `cap(double maximum)`, which never charges more than `maximum`. A percentage outside 0–100, or a negative amount, throws `IllegalArgumentException` when the rule is created.
- `class PricingPolicy` built with `PricingPolicy.builder().add(rule).add(rule).floor(1.00).build()`. `double priceFor(double basePrice)` applies the rules in the order they were added, never goes below the floor (0 if none was set), and rounds to cents.

So `percentOff(10)` then `flatOff(5)` on 100 is 85, while `flatOff(5)` then `percentOff(10)` is 85.50. Order matters, which is why the builder keeps it.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`static PriceRule percentOff(double percent) { if (percent < 0 || percent > 100) throw ...; return price -> price * (1 - percent / 100); }`. Each factory method returns a lambda.
---
The builder collects `List<PriceRule>` and a `floor`. `build()` copies the list into the policy, so later `add` calls on the same builder don't change a built policy.
---
`priceFor`: `double p = basePrice; for (PriceRule r : rules) p = r.apply(p); p = Math.max(p, floor); return Math.round(p * 100) / 100.0;`.
```

```challenge
interface PriceRule {
    // TODO
}

class Rules {
    // TODO: percentOff, flatOff, cap
}

class PricingPolicy {
    // TODO: builder(), priceFor, nested Builder with add, floor, build
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
PricingPolicy a = PricingPolicy.builder().add(Rules.percentOff(10)).add(Rules.flatOff(5)).build();
PricingPolicy b = PricingPolicy.builder().add(Rules.flatOff(5)).add(Rules.percentOff(10)).build();
assert a.priceFor(100) == 85 && b.priceFor(100) == 85.5 && PricingPolicy.builder().build().priceFor(19.999) == 20
assert PricingPolicy.builder().add(Rules.flatOff(50)).floor(1).build().priceFor(30) == 1 && PricingPolicy.builder().add(Rules.flatOff(50)).build().priceFor(30) == 0
assert PricingPolicy.builder().add(Rules.cap(40)).build().priceFor(55) == 40 && PricingPolicy.builder().add(Rules.cap(40)).build().priceFor(12.5) == 12.5 && PricingPolicy.builder().add(Rules.percentOff(33)).build().priceFor(10) == 6.7
assert Check.throwsA(IllegalArgumentException.class, () -> Rules.percentOff(101)) && Check.throwsA(IllegalArgumentException.class, () -> Rules.percentOff(-1)) && Check.throwsA(IllegalArgumentException.class, () -> Rules.flatOff(-2))
class Run { static boolean frozen() { var builder = PricingPolicy.builder().add(Rules.flatOff(1)); PricingPolicy first = builder.build(); builder.add(Rules.flatOff(1)); return first.priceFor(10) == 9 && builder.build().priceFor(10) == 8; } }
assert Run.frozen()
```

```solution
interface PriceRule {
    double apply(double price);
}

class Rules {
    static PriceRule percentOff(double percent) {
        if (percent < 0 || percent > 100) throw new IllegalArgumentException("percent must be 0 to 100");
        return price -> price * (1 - percent / 100);
    }

    static PriceRule flatOff(double amount) {
        if (amount < 0) throw new IllegalArgumentException("amount must not be negative");
        return price -> price - amount;
    }

    static PriceRule cap(double maximum) {
        return price -> Math.min(price, maximum);
    }
}

class PricingPolicy {
    private final List<PriceRule> rules;
    private final double floor;

    private PricingPolicy(List<PriceRule> rules, double floor) {
        this.rules = rules;
        this.floor = floor;
    }

    static Builder builder() {
        return new Builder();
    }

    double priceFor(double basePrice) {
        double p = basePrice;
        for (PriceRule r : rules) p = r.apply(p);
        p = Math.max(p, floor);
        return Math.round(p * 100) / 100.0;
    }

    static class Builder {
        private final List<PriceRule> rules = new ArrayList<>();
        private double floor = 0;

        Builder add(PriceRule rule) { rules.add(rule); return this; }
        Builder floor(double value) { this.floor = value; return this; }

        PricingPolicy build() {
            return new PricingPolicy(List.copyOf(rules), floor);
        }
    }
}
```

## Challenge: reserve_then_pay

A checkout touches two outside systems, and either can say no. Leave nothing half done. Write:

- `interface InventoryPort { boolean reserve(String sku, int qty); void release(String sku, int qty); }`
- `interface PaymentPort { boolean charge(double amount); }`
- `class CheckoutService(InventoryPort, PaymentPort)` with `String checkout(Map<String, Integer> items, double amount)`:
  1. Reserve each item in order. If one can't be reserved, release every item already reserved and return `"OUT_OF_STOCK: <sku>"`.
  2. Then charge. If the charge is declined, release **all** the reservations and return `"DECLINED"`.
  3. Otherwise return `"CONFIRMED"`. Reservations stay.

An empty order throws `IllegalArgumentException` before touching either port. The tests use a fake warehouse that checks stock goes back to exactly where it started after every failure.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep the reservations you've made in a list as you go: `List<Map.Entry<String, Integer>> reserved = new ArrayList<>();`. After each successful `reserve`, add `Map.entry(sku, qty)`.
---
Write one private helper, `releaseAll(reserved)`, and call it on both failure paths. Two copies of the clean-up would drift apart.
---
Only charge after every item is reserved. Charging first would leave you holding the customer's money for goods you can't send.
```

```challenge
interface InventoryPort {
    // TODO
}

interface PaymentPort {
    // TODO
}

class CheckoutService {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
class Warehouse implements InventoryPort { final Map<String, Integer> stock = new HashMap<>(Map.of("pen", 5, "ink", 1, "pad", 2)); public boolean reserve(String sku, int qty) { int have = stock.getOrDefault(sku, 0); if (have < qty) return false; stock.put(sku, have - qty); return true; } public void release(String sku, int qty) { stock.merge(sku, qty, Integer::sum); } }
class Card implements PaymentPort { final boolean ok; int calls; Card(boolean ok) { this.ok = ok; } public boolean charge(double amount) { calls++; return ok; } }
Warehouse w = new Warehouse(); Card yes = new Card(true); Card no = new Card(false);
Map<String, Integer> start = Map.copyOf(w.stock);
LinkedHashMap<String, Integer> cart = new LinkedHashMap<>(); cart.put("pen", 2); cart.put("ink", 2); cart.put("pad", 1);
assert new CheckoutService(w, yes).checkout(cart, 10).equals("OUT_OF_STOCK: ink") && w.stock.equals(start) && yes.calls == 0
LinkedHashMap<String, Integer> fine = new LinkedHashMap<>(); fine.put("pen", 2); fine.put("pad", 2);
assert new CheckoutService(w, no).checkout(fine, 10).equals("DECLINED") && w.stock.equals(start) && no.calls == 1
assert new CheckoutService(w, yes).checkout(fine, 10).equals("CONFIRMED") && w.stock.get("pen") == 3 && w.stock.get("pad") == 0 && yes.calls == 1
assert Check.throwsA(IllegalArgumentException.class, () -> new CheckoutService(w, yes).checkout(Map.of(), 5)) && yes.calls == 1 && new CheckoutService(w, yes).checkout(new LinkedHashMap<>(Map.of("pen", 3)), 1).equals("CONFIRMED") && w.stock.get("pen") == 0
```

```solution
interface InventoryPort {
    boolean reserve(String sku, int qty);
    void release(String sku, int qty);
}

interface PaymentPort {
    boolean charge(double amount);
}

class CheckoutService {
    private final InventoryPort inventory;
    private final PaymentPort payments;

    CheckoutService(InventoryPort inventory, PaymentPort payments) {
        this.inventory = inventory;
        this.payments = payments;
    }

    String checkout(Map<String, Integer> items, double amount) {
        if (items.isEmpty()) throw new IllegalArgumentException("an order needs at least one item");
        List<Map.Entry<String, Integer>> reserved = new ArrayList<>();
        for (Map.Entry<String, Integer> item : items.entrySet()) {
            if (!inventory.reserve(item.getKey(), item.getValue())) {
                releaseAll(reserved);
                return "OUT_OF_STOCK: " + item.getKey();
            }
            reserved.add(Map.entry(item.getKey(), item.getValue()));
        }
        if (!payments.charge(amount)) {
            releaseAll(reserved);
            return "DECLINED";
        }
        return "CONFIRMED";
    }

    private void releaseAll(List<Map.Entry<String, Integer>> reserved) {
        for (Map.Entry<String, Integer> r : reserved) inventory.release(r.getKey(), r.getValue());
    }
}
```
