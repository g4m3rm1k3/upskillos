---
series: java-architecture
level: 5
title: The State Pattern
lang: java
---

# The State Pattern

An order is not just data — it moves through a lifecycle: placed, paid, shipped, delivered, or cancelled. The natural first instinct is a handful of booleans (`isPaid`, `isShipped`, `isCancelled`). This lesson shows exactly where that instinct breaks down, and replaces it with the **State pattern** — Gang of Four again — documented as: "allow an object to alter its behavior when its internal state changes; the object will appear to change its class."

## The boolean-flag version

```java
public class Main {
    static class Order {
        String customerEmail;
        boolean isPaid = false;
        boolean isShipped = false;
        boolean isDelivered = false;
        boolean isCancelled = false;

        Order(String customerEmail) {
            this.customerEmail = customerEmail;
        }

        void pay() {
            if (isCancelled) throw new IllegalStateException("Cannot pay a cancelled order");
            isPaid = true;
        }

        void ship() {
            if (!isPaid) throw new IllegalStateException("Cannot ship an unpaid order");
            if (isCancelled) throw new IllegalStateException("Cannot ship a cancelled order");
            isShipped = true;
        }

        void cancel() {
            if (isShipped) throw new IllegalStateException("Cannot cancel a shipped order");
            isCancelled = true;
        }
    }

    public static void main(String[] args) {
        Order order = new Order("alice@example.com");
        order.pay();
        order.ship();
        System.out.println("Paid: " + order.isPaid + ", Shipped: " + order.isShipped);

        try {
            order.cancel();
        } catch (IllegalStateException e) {
            System.out.println("Rejected: " + e.getMessage());
        }
    }
}
```

```text
Paid: true, Shipped: true
Rejected: Cannot cancel a shipped order
```

**The problem, stated concretely:** four booleans describe `2^4 = 16` theoretical combinations, but only five are actually valid order states (placed, paid, shipped, delivered, cancelled) — the other eleven (`isShipped = true` while `isPaid = false`, for instance) are nonsense states the type system does nothing to prevent. Every method has to re-check every other flag to guard against combinations that should never exist in the first place, and that guard logic only grows as more states are added (`isRefunded`? `isReturned`?).

```check
The flag version has `boolean isPaid, isShipped, isCancelled`. What's wrong with three independent booleans?
- [x] They allow combinations that mean nothing, such as shipped and cancelled but not paid, and every method has to guard against them :: Three booleans make 8 combinations; the business has 4 real states.
- [ ] Booleans use too much memory :: The cost is in correctness, not memory.
- [ ] Java can't compare booleans :: Comparing them is easy; keeping them consistent is the hard part.
```

## Naming the real states with an interface

```java
public class Main {
    static class Order {
        String customerEmail;
        OrderState state;

        Order(String customerEmail) {
            this.customerEmail = customerEmail;
            this.state = new PlacedState();  // every order starts here
        }

        void pay()   { state.pay(this); }
        void ship()  { state.ship(this); }
        void cancel(){ state.cancel(this); }

        void transitionTo(OrderState newState) {
            System.out.println(customerEmail + ": " + state.name() + " -> " + newState.name());
            this.state = newState;
        }
    }

    // STATE interface: every real state implements this shape.
    interface OrderState {
        String name();
        void pay(Order order);
        void ship(Order order);
        void cancel(Order order);
    }

    static class PlacedState implements OrderState {
        @Override public String name() { return "PLACED"; }
        @Override public void pay(Order order)  { order.transitionTo(new PaidState()); }
        @Override public void ship(Order order) { throw new IllegalStateException("Cannot ship an unpaid order"); }
        @Override public void cancel(Order order) { order.transitionTo(new CancelledState()); }
    }

    static class PaidState implements OrderState {
        @Override public String name() { return "PAID"; }
        @Override public void pay(Order order)  { throw new IllegalStateException("Order is already paid"); }
        @Override public void ship(Order order) { order.transitionTo(new ShippedState()); }
        @Override public void cancel(Order order) { order.transitionTo(new CancelledState()); }
    }

    static class ShippedState implements OrderState {
        @Override public String name() { return "SHIPPED"; }
        @Override public void pay(Order order)  { throw new IllegalStateException("Order is already paid"); }
        @Override public void ship(Order order) { throw new IllegalStateException("Order is already shipped"); }
        @Override public void cancel(Order order) { throw new IllegalStateException("Cannot cancel a shipped order"); }
    }

    static class CancelledState implements OrderState {
        @Override public String name() { return "CANCELLED"; }
        @Override public void pay(Order order)  { throw new IllegalStateException("Order is cancelled"); }
        @Override public void ship(Order order) { throw new IllegalStateException("Order is cancelled"); }
        @Override public void cancel(Order order) { throw new IllegalStateException("Order is already cancelled"); }
    }

    public static void main(String[] args) {
        Order order = new Order("bob@example.com");
        order.pay();
        order.ship();

        try {
            order.cancel();
        } catch (IllegalStateException e) {
            System.out.println("Rejected: " + e.getMessage());
        }
    }
}
```

```text
bob@example.com: PLACED -> PAID
bob@example.com: PAID -> SHIPPED
Rejected: Cannot cancel a shipped order
```

**Walkthrough:** `Order` no longer stores four independent booleans — it stores exactly one field, `state`, typed as the `OrderState` interface. Calling `order.pay()` does not check any flags itself; it simply delegates to `state.pay(this)`, and whichever concrete state object is currently assigned decides what happens — `PlacedState.pay` transitions to `PaidState`, but `ShippedState.pay` throws, because you cannot pay for an order that already shipped. `transitionTo` is the one place a state change actually happens, and it prints the transition so you can see the lifecycle as it moves.

**CS lens:** This is a **finite state machine**, made explicit as real code instead of implicit in scattered boolean checks: a fixed set of named states (`PLACED`, `PAID`, `SHIPPED`, `CANCELLED`), and for each state, a fixed set of allowed transitions. Every transition rule now lives inside the one state class it belongs to (`ShippedState` knows it cannot be cancelled) instead of being re-derived from a combination of flags every time a method runs.

```check
In the State version, where does the rule "you can't ship an unpaid order" live?
- [ ] In `Order.ship()`, as an `if` :: `Order.ship()` only passes the call to the current state.
- [x] In `PlacedState.ship()`, which throws, because from Placed the only moves are pay and cancel :: Each state class lists what is possible from it, so a rule is in exactly one place.
- [ ] In the caller, which must check first :: Then every caller would need to remember the rule.
```

## Only reachable states can exist

```java
public class Main {
    // Repeated from above, so this example runs on its own:
    static class Order {
        String customerEmail;
        OrderState state;
    
        Order(String customerEmail) {
            this.customerEmail = customerEmail;
            this.state = new PlacedState();  // every order starts here
        }
    
        void pay()   { state.pay(this); }
        void ship()  { state.ship(this); }
        void cancel(){ state.cancel(this); }
    
        void transitionTo(OrderState newState) {
            System.out.println(customerEmail + ": " + state.name() + " -> " + newState.name());
            this.state = newState;
        }
    }

    interface OrderState {
        String name();
        void pay(Order order);
        void ship(Order order);
        void cancel(Order order);
    }

    static class PlacedState implements OrderState {
        @Override public String name() { return "PLACED"; }
        @Override public void pay(Order order)  { order.transitionTo(new PaidState()); }
        @Override public void ship(Order order) { throw new IllegalStateException("Cannot ship an unpaid order"); }
        @Override public void cancel(Order order) { order.transitionTo(new CancelledState()); }
    }

    static class PaidState implements OrderState {
        @Override public String name() { return "PAID"; }
        @Override public void pay(Order order)  { throw new IllegalStateException("Order is already paid"); }
        @Override public void ship(Order order) { order.transitionTo(new ShippedState()); }
        @Override public void cancel(Order order) { order.transitionTo(new CancelledState()); }
    }

    static class ShippedState implements OrderState {
        @Override public String name() { return "SHIPPED"; }
        @Override public void pay(Order order)  { throw new IllegalStateException("Order is already paid"); }
        @Override public void ship(Order order) { throw new IllegalStateException("Order is already shipped"); }
        @Override public void cancel(Order order) { throw new IllegalStateException("Cannot cancel a shipped order"); }
    }

    static class CancelledState implements OrderState {
        @Override public String name() { return "CANCELLED"; }
        @Override public void pay(Order order)  { throw new IllegalStateException("Order is cancelled"); }
        @Override public void ship(Order order) { throw new IllegalStateException("Order is cancelled"); }
        @Override public void cancel(Order order) { throw new IllegalStateException("Order is already cancelled"); }
    }


    public static void main(String[] args) {
        Order order = new Order("carol@example.com");

        // Attempting an invalid transition from PLACED:
        try {
            order.ship();  // cannot ship before paying
        } catch (IllegalStateException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        order.pay();
        try {
            order.pay();  // cannot pay twice
        } catch (IllegalStateException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        order.ship();
        System.out.println("Final state reached successfully.");
    }
}
```

```text
Blocked: Cannot ship an unpaid order
carol@example.com: PLACED -> PAID
Blocked: Order is already paid
carol@example.com: PAID -> SHIPPED
Final state reached successfully.
```

**SE lens:** With the boolean-flag version, "unpaid but shipped" was a state the *type system* allowed to exist — it just happened to be prevented by a guard clause someone remembered to write, in one specific method. With the State pattern, "unpaid but shipped" is not a state that can be *represented* at all: `order.state` can only ever be one concrete `OrderState` object at a time, and the only way to reach `ShippedState` is through `PaidState.ship()`, which only exists on `PaidState` in the first place. This is **making illegal states unrepresentable** — a stronger guarantee than "we remembered to check," because there is nothing left to remember.

## Recognition

```text
Today: State — an object's behavior changes based on which state object it currently holds

Also recognized in: TCP connection states (LISTEN, SYN_SENT, ESTABLISHED, CLOSED),
a traffic light controller, a video player (playing/paused/buffering/stopped),
a vending machine's coin-accepting logic, and every UI "wizard" component that
only allows Next/Back based on which step it's currently on.
```

## Challenge: order_state_machine

Implement the order lifecycle as a state machine:

- `interface OrderState` with `String name()`, `void pay(Order order)`, `void ship(Order order)` and `void cancel(Order order)`.
- `PlacedState` (`"PLACED"`: can pay or cancel), `PaidState` (`"PAID"`: can ship or cancel), `ShippedState` (`"SHIPPED"`) and `CancelledState` (`"CANCELLED"`): neither of the last two allows anything. A move a state doesn't allow throws `IllegalStateException`.
- `class Order`: the constructor takes the customer's email and starts in `PlacedState`. `pay()`, `ship()` and `cancel()` pass the call to the current state. `void transitionTo(OrderState next)` changes the state. `String currentStateName()` returns the state's name. `List<String> history()` lists every state the order has been in, starting with `"PLACED"`.

A rejected move changes nothing: neither the state nor the history.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Order` holds `private OrderState state = new PlacedState();` and a history list that starts as `["PLACED"]`. `transitionTo` sets `state` and adds `next.name()` to the history.
---
A state allows a move by calling `order.transitionTo(new PaidState());`, and refuses one with `throw new IllegalStateException("Cannot ship an unpaid order");`.
---
`history()` should return a copy, `new ArrayList<>(history)`, so a caller can't rewrite the order's past.
```

```challenge
interface OrderState {
    // TODO
}

class PlacedState implements OrderState {
    // TODO
}

class PaidState implements OrderState {
    // TODO
}

class ShippedState implements OrderState {
    // TODO
}

class CancelledState implements OrderState {
    // TODO
}

class Order {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
class Run { static Order paidAndShipped() { Order o = new Order("bob@example.com"); o.pay(); o.ship(); return o; } }
assert new Order("a@x").currentStateName().equals("PLACED") && Run.paidAndShipped().currentStateName().equals("SHIPPED") && Run.paidAndShipped().history().equals(List.of("PLACED", "PAID", "SHIPPED"))
Order shipped = Run.paidAndShipped();
assert Check.throwsA(IllegalStateException.class, () -> shipped.cancel()) && Check.throwsA(IllegalStateException.class, () -> shipped.pay()) && shipped.currentStateName().equals("SHIPPED") && shipped.history().size() == 3
Order fresh = new Order("c@x");
assert Check.throwsA(IllegalStateException.class, () -> fresh.ship()) && fresh.currentStateName().equals("PLACED") && fresh.history().equals(List.of("PLACED"))
class Cancel { static boolean fromPaid() { Order o = new Order("d@x"); o.pay(); o.cancel(); return o.currentStateName().equals("CANCELLED") && o.history().equals(List.of("PLACED", "PAID", "CANCELLED")); } static boolean deadEnd() { Order o = new Order("e@x"); o.cancel(); try { o.pay(); return false; } catch (IllegalStateException e) { } try { o.cancel(); return false; } catch (IllegalStateException e) { } return o.history().equals(List.of("PLACED", "CANCELLED")); } }
assert Cancel.fromPaid() && Cancel.deadEnd()
class Copy { static boolean safe() { Order o = new Order("f@x"); o.history().add("SHIPPED"); return o.history().equals(List.of("PLACED")); } }
assert Copy.safe() && Check.throwsA(IllegalStateException.class, () -> { Order o = new Order("g@x"); o.pay(); o.pay(); })
```

```solution
interface OrderState {
    String name();
    void pay(Order order);
    void ship(Order order);
    void cancel(Order order);
}

class PlacedState implements OrderState {
    @Override public String name() { return "PLACED"; }
    @Override public void pay(Order order) { order.transitionTo(new PaidState()); }
    @Override public void ship(Order order) { throw new IllegalStateException("Cannot ship an unpaid order"); }
    @Override public void cancel(Order order) { order.transitionTo(new CancelledState()); }
}

class PaidState implements OrderState {
    @Override public String name() { return "PAID"; }
    @Override public void pay(Order order) { throw new IllegalStateException("Order is already paid"); }
    @Override public void ship(Order order) { order.transitionTo(new ShippedState()); }
    @Override public void cancel(Order order) { order.transitionTo(new CancelledState()); }
}

class ShippedState implements OrderState {
    @Override public String name() { return "SHIPPED"; }
    @Override public void pay(Order order) { throw new IllegalStateException("Order is already paid"); }
    @Override public void ship(Order order) { throw new IllegalStateException("Order is already shipped"); }
    @Override public void cancel(Order order) { throw new IllegalStateException("Cannot cancel a shipped order"); }
}

class CancelledState implements OrderState {
    @Override public String name() { return "CANCELLED"; }
    @Override public void pay(Order order) { throw new IllegalStateException("Order is cancelled"); }
    @Override public void ship(Order order) { throw new IllegalStateException("Order is cancelled"); }
    @Override public void cancel(Order order) { throw new IllegalStateException("Order is already cancelled"); }
}

class Order {
    private final String customerEmail;
    private OrderState state = new PlacedState();
    private final List<String> history = new ArrayList<>(List.of("PLACED"));

    Order(String customerEmail) {
        this.customerEmail = customerEmail;
    }

    void pay() { state.pay(this); }
    void ship() { state.ship(this); }
    void cancel() { state.cancel(this); }

    void transitionTo(OrderState next) {
        state = next;
        history.add(next.name());
    }

    String currentStateName() { return state.name(); }

    List<String> history() { return new ArrayList<>(history); }
}
```

## Challenge: subscription_states

A state object can carry data. Build a subscription with these states:

- `TRIAL`: `pay` → `ACTIVE`; `missPayment` → `CANCELLED` (the trial ended unpaid); `cancel` → `CANCELLED`.
- `ACTIVE`: `pay` keeps it `ACTIVE` (a renewal); `missPayment` → `PAST_DUE`; `cancel` → `CANCELLED`.
- `PAST_DUE`: `pay` → `ACTIVE`; `missPayment` counts misses, and the **third** miss in a row → `CANCELLED`; `cancel` → `CANCELLED`.
- `CANCELLED`: every action throws `IllegalStateException`.

Write `interface SubscriptionState` (`name()`, `pay(Subscription s)`, `missPayment(Subscription s)`, `cancel(Subscription s)`), one class per state, and `class Subscription` with `pay()`, `missPayment()`, `cancel()`, `status()` (the state's name), and `void transitionTo(SubscriptionState next)`.

Keep the miss count **inside** `PastDueState` (`new PastDueState(1)`, then `new PastDueState(2)`), not in `Subscription`. The count only means something while past due.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`ActiveState.missPayment(s)` is `s.transitionTo(new PastDueState(1));`. `PastDueState` has a `private final int missed;`.
---
`PastDueState.missPayment(s)`: `if (missed + 1 >= 3) s.transitionTo(new CancelledState()); else s.transitionTo(new PastDueState(missed + 1));`.
---
Paying while past due goes back to `new ActiveState()`, and a later miss starts again at `new PastDueState(1)`: the count resets because the old state object is gone.
```

```challenge
interface SubscriptionState {
    // TODO
}

// TODO: TrialState, ActiveState, PastDueState, CancelledState

class Subscription {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
class Run { static String after(String actions) { Subscription s = new Subscription(); for (char c : actions.toCharArray()) { if (c == 'p') s.pay(); else if (c == 'm') s.missPayment(); else s.cancel(); } return s.status(); } }
assert new Subscription().status().equals("TRIAL") && Run.after("p").equals("ACTIVE") && Run.after("pp").equals("ACTIVE") && Run.after("m").equals("CANCELLED")
assert Run.after("pm").equals("PAST_DUE") && Run.after("pmm").equals("PAST_DUE") && Run.after("pmmm").equals("CANCELLED") && Run.after("pmp").equals("ACTIVE")
assert Run.after("pmmpmm").equals("PAST_DUE") && Run.after("pmmpmmm").equals("CANCELLED") && Run.after("c").equals("CANCELLED") && Run.after("pmc").equals("CANCELLED")
assert Check.throwsA(IllegalStateException.class, () -> Run.after("cp")) && Check.throwsA(IllegalStateException.class, () -> Run.after("cc")) && Check.throwsA(IllegalStateException.class, () -> Run.after("pmmmm"))
assert Arrays.stream(Subscription.class.getDeclaredFields()).noneMatch(f -> f.getType() == int.class)
```

```solution
interface SubscriptionState {
    String name();
    void pay(Subscription s);
    void missPayment(Subscription s);
    void cancel(Subscription s);
}

class TrialState implements SubscriptionState {
    @Override public String name() { return "TRIAL"; }
    @Override public void pay(Subscription s) { s.transitionTo(new ActiveState()); }
    @Override public void missPayment(Subscription s) { s.transitionTo(new CancelledState()); }
    @Override public void cancel(Subscription s) { s.transitionTo(new CancelledState()); }
}

class ActiveState implements SubscriptionState {
    @Override public String name() { return "ACTIVE"; }
    @Override public void pay(Subscription s) { }
    @Override public void missPayment(Subscription s) { s.transitionTo(new PastDueState(1)); }
    @Override public void cancel(Subscription s) { s.transitionTo(new CancelledState()); }
}

class PastDueState implements SubscriptionState {
    private final int missed;

    PastDueState(int missed) { this.missed = missed; }

    @Override public String name() { return "PAST_DUE"; }
    @Override public void pay(Subscription s) { s.transitionTo(new ActiveState()); }

    @Override
    public void missPayment(Subscription s) {
        if (missed + 1 >= 3) s.transitionTo(new CancelledState());
        else s.transitionTo(new PastDueState(missed + 1));
    }

    @Override public void cancel(Subscription s) { s.transitionTo(new CancelledState()); }
}

class CancelledState implements SubscriptionState {
    @Override public String name() { return "CANCELLED"; }
    @Override public void pay(Subscription s) { throw new IllegalStateException("subscription is cancelled"); }
    @Override public void missPayment(Subscription s) { throw new IllegalStateException("subscription is cancelled"); }
    @Override public void cancel(Subscription s) { throw new IllegalStateException("subscription is already cancelled"); }
}

class Subscription {
    private SubscriptionState state = new TrialState();

    void pay() { state.pay(this); }
    void missPayment() { state.missPayment(this); }
    void cancel() { state.cancel(this); }

    String status() { return state.name(); }

    void transitionTo(SubscriptionState next) { state = next; }
}
```

## Challenge: transition_table

When states have no behaviour of their own, only rules about where they can go next, a table is lighter than a class per state. Write:

- `enum Status { PLACED, PAID, SHIPPED, DELIVERED, CANCELLED }` with `Set<Status> next()`: `PLACED` → `PAID` or `CANCELLED`; `PAID` → `SHIPPED` or `CANCELLED`; `SHIPPED` → `DELIVERED`; `DELIVERED` and `CANCELLED` → nothing. Also `boolean isFinal()`, true when there is nowhere left to go.
- `class Shipment`: starts as `PLACED`. `Status status()`. `void moveTo(Status next)` changes the status only if `next` is allowed, and otherwise throws `IllegalStateException` with a message like `"SHIPPED -> CANCELLED is not allowed"`.

Because the whole table is in one `switch`, you can read every allowed move at a glance. That's the reason to choose this over the State pattern when the states have no behaviour.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
An enum can have methods: `Set<Status> next() { return switch (this) { case PLACED -> EnumSet.of(PAID, CANCELLED); ... case DELIVERED, CANCELLED -> EnumSet.noneOf(Status.class); }; }`.
---
`isFinal()` is `next().isEmpty()`.
---
`moveTo`: `if (!status.next().contains(next)) throw new IllegalStateException(status + " -> " + next + " is not allowed"); status = next;`.
```

```challenge
enum Status {
    PLACED, PAID, SHIPPED, DELIVERED, CANCELLED;

    // TODO: next() and isFinal()
}

class Shipment {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
assert Status.PLACED.next().equals(EnumSet.of(Status.PAID, Status.CANCELLED)) && Status.PAID.next().equals(EnumSet.of(Status.SHIPPED, Status.CANCELLED)) && Status.SHIPPED.next().equals(EnumSet.of(Status.DELIVERED))
assert Status.DELIVERED.isFinal() && Status.CANCELLED.isFinal() && !Status.SHIPPED.isFinal() && !Status.PLACED.isFinal() && Status.CANCELLED.next().isEmpty()
class Run { static Shipment walk(Status... steps) { Shipment s = new Shipment(); for (Status st : steps) s.moveTo(st); return s; } }
assert new Shipment().status() == Status.PLACED && Run.walk(Status.PAID, Status.SHIPPED, Status.DELIVERED).status() == Status.DELIVERED && Run.walk(Status.PAID, Status.CANCELLED).status() == Status.CANCELLED
assert Check.throwsA(IllegalStateException.class, () -> Run.walk(Status.SHIPPED)) && Check.message(() -> Run.walk(Status.PAID, Status.SHIPPED, Status.CANCELLED)).equals("SHIPPED -> CANCELLED is not allowed") && Check.throwsA(IllegalStateException.class, () -> Run.walk(Status.PLACED))
Shipment s = Run.walk(Status.PAID);
assert Check.throwsA(IllegalStateException.class, () -> s.moveTo(Status.DELIVERED)) && s.status() == Status.PAID
```

```solution
enum Status {
    PLACED, PAID, SHIPPED, DELIVERED, CANCELLED;

    Set<Status> next() {
        return switch (this) {
            case PLACED -> EnumSet.of(PAID, CANCELLED);
            case PAID -> EnumSet.of(SHIPPED, CANCELLED);
            case SHIPPED -> EnumSet.of(DELIVERED);
            case DELIVERED, CANCELLED -> EnumSet.noneOf(Status.class);
        };
    }

    boolean isFinal() {
        return next().isEmpty();
    }
}

class Shipment {
    private Status status = Status.PLACED;

    Status status() {
        return status;
    }

    void moveTo(Status next) {
        if (!status.next().contains(next)) throw new IllegalStateException(status + " -> " + next + " is not allowed");
        status = next;
    }
}
```
