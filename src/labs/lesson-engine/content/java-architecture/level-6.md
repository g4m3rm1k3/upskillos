---
series: java-architecture
level: 6
title: The Observer Pattern
lang: java
---

# The Observer Pattern

Level 5's `Order.transitionTo` is the one place every state change flows through. The business now wants to react to those transitions: email the customer when an order ships, log every transition for analytics, alert the warehouse when an order is cancelled. The naive move is to add each of these directly inside `transitionTo`. This lesson shows why that naive move recreates Level 0's original problem, and applies the **Observer pattern** — Gang of Four again — documented as: "define a one-to-many dependency between objects so that when one object changes state, all its dependents are notified automatically."

## The naive version: Order calls everyone directly

```java
public class Main {
    static class Order {
        String customerEmail;
        String state = "PLACED";

        Order(String customerEmail) { this.customerEmail = customerEmail; }

        void transitionTo(String newState) {
            this.state = newState;

            // Order now knows about email, logging, AND the warehouse.
            if (newState.equals("SHIPPED")) {
                System.out.println("[EMAIL] Your order has shipped, " + customerEmail);
            }
            System.out.println("[LOG] " + customerEmail + " -> " + newState);
            if (newState.equals("CANCELLED")) {
                System.out.println("[WAREHOUSE] Stop fulfillment for " + customerEmail);
            }
        }
    }

    public static void main(String[] args) {
        Order order = new Order("alice@example.com");
        order.transitionTo("PAID");
        order.transitionTo("SHIPPED");
    }
}
```

```text
[LOG] alice@example.com -> PAID
[EMAIL] Your order has shipped, alice@example.com
[LOG] alice@example.com -> SHIPPED
```

**The problem, stated concretely:** `Order` — a class whose entire job, per Level 1's layering, is to represent an order and its lifecycle — now also contains email-sending logic, logging logic, and warehouse-alerting logic. Adding SMS notifications means editing `Order` again. Adding a new team's analytics hook means editing `Order` again. `Order` has become the same kind of dumping ground `placeOrder` was in Level 0, just relocated.

## Observers: Order announces, it doesn't call

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    // OBSERVER interface: the one shape every listener must satisfy.
    interface OrderObserver {
        void onTransition(String customerEmail, String oldState, String newState);
    }

    // The SUBJECT: it holds a list of observers and knows nothing about what they do.
    static class Order {
        String customerEmail;
        String state = "PLACED";
        private final List<OrderObserver> observers = new ArrayList<>();

        Order(String customerEmail) { this.customerEmail = customerEmail; }

        void addObserver(OrderObserver observer) {
            observers.add(observer);
        }

        void transitionTo(String newState) {
            String oldState = this.state;
            this.state = newState;
            for (OrderObserver observer : observers) {
                observer.onTransition(customerEmail, oldState, newState);
            }
        }
    }

    public static void main(String[] args) {
        Order order = new Order("bob@example.com");

        // Each concern subscribes independently. Order doesn't know any of their names.
        order.addObserver((email, oldState, newState) ->
            System.out.println("[LOG] " + email + ": " + oldState + " -> " + newState));

        order.addObserver((email, oldState, newState) -> {
            if (newState.equals("SHIPPED")) System.out.println("[EMAIL] Your order has shipped, " + email);
        });

        order.transitionTo("PAID");
        order.transitionTo("SHIPPED");
    }
}
```

```text
[LOG] bob@example.com: PLACED -> PAID
[LOG] bob@example.com: PAID -> SHIPPED
[EMAIL] Your order has shipped, bob@example.com
```

**Walkthrough:** `OrderObserver` is a **functional interface** — an interface with exactly one abstract method (`onTransition`) — which is what lets it be implemented with a **lambda expression** (`(email, oldState, newState) -> { ... }`) instead of a full named class. `(params) -> expression` or `(params) -> { statements }` is shorthand for "an object implementing this one-method interface, whose method body is exactly this." `order.addObserver(...)` registers each lambda in the `observers` list; `transitionTo` loops over that list and calls `onTransition` on every one of them, in the order they were added — it never asks what any of them actually does.

**CS lens:** `Order` is the **subject** in Observer-pattern terminology; each registered listener is an **observer**. The subject holds a collection of observers through the interface type only — it has no idea whether an observer sends an email, writes a log line, or does nothing at all. This is the same programming-to-an-interface idea from Level 2's Repository, applied to notification instead of persistence: `Order` depends on the shape `OrderObserver`, never on any specific concrete listener.

```check
In the naive version, `Order.transitionTo` calls the email service, the audit log and the analytics tracker directly. What happens when marketing wants a fourth reaction?
- [x] Someone edits `Order`, a core class, for a concern that has nothing to do with orders :: Every new listener means changing, and re-testing, the class at the centre of the system.
- [ ] Nothing; `Order` already calls everyone :: It calls only the three it was written to know about.
- [ ] Marketing subclasses `Order` :: Inheritance would only tangle `Order` further; observers avoid touching it at all.
```

## Adding a new concern with zero edits to Order

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    // Repeated from above, so this example runs on its own:
    interface OrderObserver {
        void onTransition(String customerEmail, String oldState, String newState);
    }

    static class Order {
        String customerEmail;
        String state = "PLACED";
        private final List<OrderObserver> observers = new ArrayList<>();
    
        Order(String customerEmail) { this.customerEmail = customerEmail; }
    
        void addObserver(OrderObserver observer) {
            observers.add(observer);
        }
    
        void transitionTo(String newState) {
            String oldState = this.state;
            this.state = newState;
            for (OrderObserver observer : observers) {
                observer.onTransition(customerEmail, oldState, newState);
            }
        }
    }


    public static void main(String[] args) {
        Order order = new Order("carol@example.com");

        List<String> auditTrail = new ArrayList<>();
        // NEW observer, invented after Order was already fully written. Order's source is untouched.
        order.addObserver((email, oldState, newState) ->
            auditTrail.add(email + " moved from " + oldState + " to " + newState));

        order.transitionTo("PAID");
        order.transitionTo("SHIPPED");
        order.transitionTo("DELIVERED");

        System.out.println("Audit trail has " + auditTrail.size() + " entries:");
        auditTrail.forEach(entry -> System.out.println("  " + entry));
    }
}
```

```text
Audit trail has 3 entries:
  carol@example.com moved from PLACED to PAID
  carol@example.com moved from PAID to SHIPPED
  carol@example.com moved from SHIPPED to DELIVERED
```

**SE lens:** This new audit-trail observer required zero changes to `Order` — the same open/closed payoff Strategy gave you in Level 4, now applied to a completely different problem shape: not "which algorithm runs" but "who gets told when something happens." Observer and Strategy are often confused because both use an interface and both avoid `if`/`else` chains, but they solve different problems: Strategy picks **one** interchangeable algorithm to run; Observer notifies **all** interested parties without the subject needing to know who they are or how many there are.

## What breaks without it

```java
public class Main {
    static class Order {
        String state = "PLACED";
        // Imagine transitionTo() called emailService.send(...) directly, right here.
    }

    public static void main(String[] args) {
        // To test "does transitioning to SHIPPED update state correctly?" you would
        // ALSO have to have a working email service, logger, and warehouse system
        // available — or the test crashes on something unrelated to what it's testing.
        System.out.println("Without Observer: testing state transitions requires every notification system to also work.");
        System.out.println("With Observer: a test can register zero observers, or a single fake one, and check nothing else.");
    }
}
```

```text
Without Observer: testing state transitions requires every notification system to also work.
With Observer: a test can register zero observers, or a single fake one, and check nothing else.
```

**What breaks:** Coupling `Order` directly to email/logging/warehouse code means a unit test for "does `transitionTo` update `state` correctly?" also exercises (or must fake) every one of those systems, exactly like Level 0's `placeOrder` could not be tested without a real charge. Level 9 (Testing the Architecture) relies on Observer for precisely this reason: a test attaches one minimal fake observer, asserts what it recorded, and never touches a real email service at all.

```check
`Order` notifies observers in a loop. One observer throws an exception. With a plain loop, what happens to the observers after it?
- [ ] They still run :: An exception leaves the loop at once.
- [x] They never hear about the transition: one broken listener silently starves the rest :: Robust event code catches each observer's failure separately, as one of this level's challenges does.
- [ ] Java retries the failed observer :: Nothing retries on its own.
```

## Recognition

```text
Today: Observer — a subject notifies a list of observers without knowing what they do

Also recognized in: every GUI button's onClick listener list, JavaScript's
addEventListener, Java's own PropertyChangeListener, RxJava/Reactive Streams
subscribers, a stock ticker pushing price updates to many subscribed displays,
and pub/sub messaging systems like Kafka or RabbitMQ at the distributed-systems
scale — the same "announce, don't call" idea, just across a network instead
of inside one process.
```

## Challenge: observable_order

Make `Order` announce its transitions to any number of observers, without knowing who they are:

- `interface OrderObserver` with `void onTransition(String customerEmail, String oldState, String newState)`.
- `class Order`: the constructor takes the email and starts in `"PLACED"`. `addObserver` and `removeObserver`. `transitionTo(String newState)` changes the state and tells every observer, in the order they were added. A "transition" to the state the order is already in changes nothing and notifies no one. `String getState()`.
- Two observers: `class AuditLog` records `"bob@example.com: PLACED -> PAID"` in `List<String> entries()`. `class ShippingEmailer` records `"To bob@example.com: your order has shipped"` in `List<String> sent()`, but only when the new state is `"SHIPPED"`.

`OrderObserver` has one method, so a test can also register a lambda.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Order` keeps `private final List<OrderObserver> observers = new ArrayList<>();`. `transitionTo`: `if (newState.equals(state)) return; String old = state; state = newState; for (OrderObserver o : observers) o.onTransition(customerEmail, old, newState);`.
---
Change the state **before** notifying. An observer that calls `getState()` should see the new state.
---
`ShippingEmailer` checks `"SHIPPED".equals(newState)` itself. Deciding which transitions matter is the observer's job, not the order's.
```

```challenge
interface OrderObserver {
    // TODO
}

class Order {
    // TODO
}

class AuditLog implements OrderObserver {
    // TODO
}

class ShippingEmailer implements OrderObserver {
    // TODO
}
```

```test
Order order = new Order("bob@example.com");
AuditLog audit = new AuditLog(); ShippingEmailer emailer = new ShippingEmailer(); List<String> seen = new ArrayList<>();
order.addObserver(audit); order.addObserver(emailer); order.addObserver((email, from, to) -> seen.add(to + "@" + order.getState()));
order.transitionTo("PAID"); order.transitionTo("PAID"); order.transitionTo("SHIPPED");
assert order.getState().equals("SHIPPED") && audit.entries().equals(List.of("bob@example.com: PLACED -> PAID", "bob@example.com: PAID -> SHIPPED"))
assert emailer.sent().equals(List.of("To bob@example.com: your order has shipped")) && seen.equals(List.of("PAID@PAID", "SHIPPED@SHIPPED"))
order.removeObserver(audit); order.transitionTo("DELIVERED");
assert audit.entries().size() == 2 && seen.size() == 3 && emailer.sent().size() == 1
class Run { static List<String> order() { List<String> calls = new ArrayList<>(); Order o = new Order("a@x"); o.addObserver((e, f, t) -> calls.add("first")); o.addObserver((e, f, t) -> calls.add("second")); o.transitionTo("PAID"); return calls; } }
assert Run.order().equals(List.of("first", "second")) && new Order("z@x").getState().equals("PLACED")
```

```solution
interface OrderObserver {
    void onTransition(String customerEmail, String oldState, String newState);
}

class Order {
    private final String customerEmail;
    private String state = "PLACED";
    private final List<OrderObserver> observers = new ArrayList<>();

    Order(String customerEmail) {
        this.customerEmail = customerEmail;
    }

    void addObserver(OrderObserver observer) {
        observers.add(observer);
    }

    void removeObserver(OrderObserver observer) {
        observers.remove(observer);
    }

    void transitionTo(String newState) {
        if (newState.equals(state)) return;
        String old = state;
        state = newState;
        for (OrderObserver o : observers) o.onTransition(customerEmail, old, newState);
    }

    String getState() {
        return state;
    }
}

class AuditLog implements OrderObserver {
    private final List<String> entries = new ArrayList<>();

    @Override
    public void onTransition(String customerEmail, String oldState, String newState) {
        entries.add(customerEmail + ": " + oldState + " -> " + newState);
    }

    List<String> entries() {
        return entries;
    }
}

class ShippingEmailer implements OrderObserver {
    private final List<String> sent = new ArrayList<>();

    @Override
    public void onTransition(String customerEmail, String oldState, String newState) {
        if ("SHIPPED".equals(newState)) sent.add("To " + customerEmail + ": your order has shipped");
    }

    List<String> sent() {
        return sent;
    }
}
```

## Challenge: isolated_observers

An observer is someone else's code, and it can fail. One broken listener must not stop the others from hearing about a transition, and must not undo the transition itself.

Write `interface OrderObserver` (`void onTransition(String oldState, String newState)`) and `class Order`, starting in `"PLACED"`, with `addObserver`, `transitionTo(String newState)` and `getState()`. In `transitionTo`, call each observer inside its own `try`. Catch `RuntimeException`, record `"observer 2 failed: <message>"` (numbered from 1 in the order added), and carry on with the next one. `List<String> failures()` returns everything recorded so far.

The state changes even if every observer fails: the order really did move.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Loop with an index so you can number them: `for (int i = 0; i < observers.size(); i++) { try { observers.get(i).onTransition(old, newState); } catch (RuntimeException e) { failures.add("observer " + (i + 1) + " failed: " + e.getMessage()); } }`.
---
Set `state = newState` before the loop. If the state changed after it, a failure inside the loop could stop it from changing at all.
---
Catch `RuntimeException`, not `Throwable`. An `OutOfMemoryError` isn't a misbehaving listener, and hiding it would make things worse.
```

```challenge
interface OrderObserver {
    // TODO
}

class Order {
    // TODO
}
```

```test
Order order = new Order();
List<String> heard = new ArrayList<>();
order.addObserver((from, to) -> heard.add("A:" + to)); order.addObserver((from, to) -> { throw new IllegalStateException("mail server down"); }); order.addObserver((from, to) -> heard.add("C:" + to));
order.transitionTo("PAID");
assert order.getState().equals("PAID") && heard.equals(List.of("A:PAID", "C:PAID"))
assert order.failures().equals(List.of("observer 2 failed: mail server down"))
order.transitionTo("SHIPPED");
assert order.failures().size() == 2 && order.failures().get(1).equals("observer 2 failed: mail server down") && heard.size() == 4
class Run { static String allFail() { Order o = new Order(); o.addObserver((f, t) -> { throw new RuntimeException("x"); }); o.addObserver((f, t) -> { throw new IllegalArgumentException("y"); }); o.transitionTo("CANCELLED"); return o.getState() + " " + o.failures(); } }
assert Run.allFail().equals("CANCELLED [observer 1 failed: x, observer 2 failed: y]") && new Order().failures().isEmpty() && new Order().getState().equals("PLACED")
```

```solution
interface OrderObserver {
    void onTransition(String oldState, String newState);
}

class Order {
    private String state = "PLACED";
    private final List<OrderObserver> observers = new ArrayList<>();
    private final List<String> failures = new ArrayList<>();

    void addObserver(OrderObserver observer) {
        observers.add(observer);
    }

    void transitionTo(String newState) {
        String old = state;
        state = newState;
        for (int i = 0; i < observers.size(); i++) {
            try {
                observers.get(i).onTransition(old, newState);
            } catch (RuntimeException e) {
                failures.add("observer " + (i + 1) + " failed: " + e.getMessage());
            }
        }
    }

    String getState() {
        return state;
    }

    List<String> failures() {
        return new ArrayList<>(failures);
    }
}
```

## Challenge: event_bus

An event bus is Observer with the observers and the announcers fully apart: neither knows the other, only the topic name. Write `class EventBus`:

- `Runnable subscribe(String topic, Consumer<String> handler)`: registers the handler and returns a `Runnable` that unsubscribes it when run. Running it twice is harmless.
- `int publish(String topic, String payload)`: passes the payload to every handler of that topic, in subscription order, and returns how many there were. A topic nobody listens to returns 0.

`Consumer<String>` (from `java.util.function`, already imported) is a function that takes a `String` and returns nothing: `handler.accept(payload)`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep `private final Map<String, List<Consumer<String>>> handlers = new HashMap<>();`. Subscribe with `handlers.computeIfAbsent(topic, k -> new ArrayList<>()).add(handler);`.
---
The unsubscribe function remembers which handler it belongs to: `return () -> handlers.get(topic).remove(handler);`. `remove` on a handler that's already gone does nothing, so running it twice is harmless.
---
`publish`: copy the list first, `new ArrayList<>(handlers.getOrDefault(topic, List.of()))`. A handler that unsubscribes itself while being called then can't break the loop.
```

```challenge
class EventBus {
    // TODO
}
```

```test
EventBus bus = new EventBus();
List<String> log = new ArrayList<>();
Runnable stopA = bus.subscribe("order.paid", p -> log.add("A " + p)); bus.subscribe("order.paid", p -> log.add("B " + p)); bus.subscribe("order.shipped", p -> log.add("S " + p));
assert bus.publish("order.paid", "#1") == 2 && log.equals(List.of("A #1", "B #1"))
assert bus.publish("order.refunded", "#1") == 0 && bus.publish("order.shipped", "#2") == 1 && log.get(2).equals("S #2")
stopA.run(); stopA.run();
assert bus.publish("order.paid", "#3") == 1 && log.get(3).equals("B #3") && log.size() == 4
class Run { static int selfRemoving() { EventBus b = new EventBus(); List<Runnable> holder = new ArrayList<>(); int[] calls = {0}; holder.add(b.subscribe("t", p -> { calls[0]++; holder.get(0).run(); })); b.subscribe("t", p -> calls[0]++); b.publish("t", "x"); b.publish("t", "y"); return calls[0]; } }
assert Run.selfRemoving() == 3
```

```solution
class EventBus {
    private final Map<String, List<Consumer<String>>> handlers = new HashMap<>();

    Runnable subscribe(String topic, Consumer<String> handler) {
        handlers.computeIfAbsent(topic, k -> new ArrayList<>()).add(handler);
        return () -> handlers.get(topic).remove(handler);
    }

    int publish(String topic, String payload) {
        List<Consumer<String>> current = new ArrayList<>(handlers.getOrDefault(topic, List.of()));
        for (Consumer<String> h : current) h.accept(payload);
        return current.size();
    }
}
```
