---
series: java-architecture
level: 4
title: The Strategy Pattern
lang: java
---

# The Strategy Pattern

Level 0 ended with a growing `if`/`else if` chain choosing a payment method — and the specific warning that every new payment method means editing a method that also computes totals and saves orders. This lesson names and applies the fix: the **Strategy pattern**, one of the Gang of Four's original 1994 catalog entries, documented there as: "define a family of algorithms, encapsulate each one, and make them interchangeable."

## The if/else chain, back for one more look

```java
public class Main {
    static double charge(String paymentMethod, double amount) {
        if (paymentMethod.equals("credit_card")) {
            System.out.println("Charging credit card: $" + amount + " (2.9% + $0.30 fee)");
            return amount * 1.029 + 0.30;
        } else if (paymentMethod.equals("paypal")) {
            System.out.println("Charging PayPal: $" + amount + " (3.5% fee)");
            return amount * 1.035;
        } else if (paymentMethod.equals("store_credit")) {
            System.out.println("Charging store credit: $" + amount + " (no fee)");
            return amount;
        } else {
            throw new IllegalArgumentException("Unknown payment method: " + paymentMethod);
        }
    }

    public static void main(String[] args) {
        System.out.println("Total charged: " + String.format(java.util.Locale.ROOT, "%.2f", charge("credit_card", 100.0)));
    }
}
```

```text
Charging credit card: $100.0 (2.9% + $0.30 fee)
Total charged: 103.20
```

The total is printed with `String.format(Locale.ROOT, "%.2f", ...)`. Printed raw, it would show `103.19999999999999`: a `double` can't hold most decimal fractions exactly. Real payment code keeps money in whole cents or in `BigDecimal`. Here the examples just round the amount for display.

**The problem, stated concretely:** every payment method's fee logic lives inside one method's branches, so adding Apple Pay means finding this method and inserting a fourth `else if` — the exact open/closed violation named in Level 0. Worse: there is no way to test "does the PayPal fee calculation work?" without also running the `if` chain that decides which branch it's in.

## Extracting each branch into its own strategy

```java
public class Main {
    // The STRATEGY interface: the one shape every payment method must satisfy.
    interface PaymentStrategy {
        double charge(double amount);
        String describe();
    }

    // Each concrete strategy is a self-contained algorithm — nothing else knows its fee math.
    static class CreditCardPayment implements PaymentStrategy {
        @Override public double charge(double amount) { return amount * 1.029 + 0.30; }
        @Override public String describe() { return "credit card (2.9% + $0.30)"; }
    }

    static class PayPalPayment implements PaymentStrategy {
        @Override public double charge(double amount) { return amount * 1.035; }
        @Override public String describe() { return "PayPal (3.5%)"; }
    }

    static class StoreCreditPayment implements PaymentStrategy {
        @Override public double charge(double amount) { return amount; }
        @Override public String describe() { return "store credit (no fee)"; }
    }

    // The class that USES a strategy never checks which one it got.
    static class PaymentProcessor {
        double process(PaymentStrategy strategy, double amount) {
            double charged = strategy.charge(amount);
            System.out.println("Processed via " + strategy.describe() + ": $" + String.format(java.util.Locale.ROOT, "%.2f", charged));
            return charged;
        }
    }

    public static void main(String[] args) {
        PaymentProcessor processor = new PaymentProcessor();
        processor.process(new CreditCardPayment(), 100.0);
        processor.process(new PayPalPayment(), 100.0);
        processor.process(new StoreCreditPayment(), 100.0);
    }
}
```

```text
Processed via credit card (2.9% + $0.30): $103.20
Processed via PayPal (3.5%): $103.50
Processed via store credit (no fee): $100.00
```

**Walkthrough:** `PaymentStrategy` declares the shape every payment method must have — `charge` and `describe` — with no bodies. Each concrete class (`CreditCardPayment`, `PayPalPayment`, `StoreCreditPayment`) implements that shape with its own fee math and nothing else. `PaymentProcessor.process` takes a `PaymentStrategy` as a parameter and calls `strategy.charge(amount)` — it never asks "which kind of strategy is this?" with an `if` or `instanceof`; it simply trusts the interface.

**CS lens:** This is **polymorphism** doing the exact job the `if`/`else if` chain used to do, but at the language level instead of by hand: calling `strategy.charge(amount)` runs whichever concrete class's `charge` method actually got passed in, decided at runtime by the real type of the object — this mechanism is called **dynamic dispatch**. The `if paymentMethod.equals("credit_card")` chain was manually re-implementing dynamic dispatch with string comparisons; the JVM already does this dispatch natively and correctly once the algorithms are expressed as separate classes implementing one interface.

```check
With the strategies extracted, adding Apple Pay means changing which existing classes?
- [x] None: you add one new class implementing `PaymentStrategy` :: That's the open/closed principle: open for new payment methods, closed for edits to the code that already works.
- [ ] `PaymentProcessor`, to add a case :: The processor only calls `strategy.charge`; it never lists the methods.
- [ ] Every strategy, to make room :: Strategies don't know about each other.
```

## Adding a new strategy: zero edits to existing code

```java
public class Main {
    // Repeated from above, so this example runs on its own:
    interface PaymentStrategy {
        double charge(double amount);
        String describe();
    }

    static class PaymentProcessor {
        double process(PaymentStrategy strategy, double amount) {
            double charged = strategy.charge(amount);
            System.out.println("Processed via " + strategy.describe() + ": $" + String.format(java.util.Locale.ROOT, "%.2f", charged));
            return charged;
        }
    }


    // NEW payment method. Notice: nothing above this line changes.
    static class ApplePayPayment implements PaymentStrategy {
        @Override public double charge(double amount) { return amount * 1.015; }
        @Override public String describe() { return "Apple Pay (1.5%)"; }
    }

    public static void main(String[] args) {
        PaymentProcessor processor = new PaymentProcessor();
        processor.process(new ApplePayPayment(), 100.0);
    }
}
```

```text
Processed via Apple Pay (1.5%): $101.50
```

**SE lens:** Adding Apple Pay required exactly one new class and zero edits to `PaymentProcessor`, `PaymentStrategy`, or any existing payment class. This is the open/closed principle, now satisfied rather than violated: the system is *open* to new payment strategies (write a new class) and *closed* to modification of existing ones (nothing already working had to be touched, retested, or re-reviewed). Compare this to Level 0's version, where the same feature required editing a method four other features already depended on.

## A second application: shipping, the same pattern again

```java
public class Main {
    interface ShippingStrategy {
        double cost(double orderWeightKg);
        String describe();
    }

    static class StandardShipping implements ShippingStrategy {
        @Override public double cost(double orderWeightKg) { return 4.99 + orderWeightKg * 0.50; }
        @Override public String describe() { return "Standard (3-5 days)"; }
    }

    static class ExpressShipping implements ShippingStrategy {
        @Override public double cost(double orderWeightKg) { return 14.99 + orderWeightKg * 1.00; }
        @Override public String describe() { return "Express (1-2 days)"; }
    }

    static class ShippingCalculator {
        double calculate(ShippingStrategy strategy, double weightKg) {
            double cost = strategy.cost(weightKg);
            System.out.println(strategy.describe() + " for " + weightKg + "kg: $" + String.format(java.util.Locale.ROOT, "%.2f", cost));
            return cost;
        }
    }

    public static void main(String[] args) {
        ShippingCalculator calculator = new ShippingCalculator();
        calculator.calculate(new StandardShipping(), 2.0);
        calculator.calculate(new ExpressShipping(), 2.0);
    }
}
```

```text
Standard (3-5 days) for 2.0kg: $5.99
Express (1-2 days) for 2.0kg: $16.99
```

**Recurring pattern:** This is the Strategy pattern reappearing in a second, unrelated part of the same system — same shape (an interface, several interchangeable implementations, a caller that only knows the interface), different problem (shipping cost instead of payment fees). Recognizing "this is Strategy again" rather than learning `ShippingStrategy` as an unrelated new idea is the actual skill this repetition is building.

```check
`PaymentProcessor.process` gains the line `if (strategy instanceof PayPalPayment) amount += 1;`. What has this undone?
- [ ] Nothing: it is just one line :: That one line puts knowledge of a particular strategy back into the processor.
- [x] The processor depends on a concrete strategy again, so the PayPal rule is split across two classes and every new special case edits the processor :: Put the extra fee inside `PayPalPayment.charge`, where the PayPal rule lives.
- [ ] It won't compile, because interfaces forbid `instanceof` :: It compiles; Strategy is a design discipline, not a compiler rule.
```

## Recognition

```text
Today: Strategy — interchangeable algorithms behind one shared interface

Also recognized in: Java's own Comparator<T> passed into Collections.sort(),
the Comparator you pass to a stream's .sorted(), any HTTP client's configurable
retry/backoff policy, a game character's selectable attack/movement behavior,
and compression libraries that let you choose gzip vs zstd vs lz4 behind one
"compress(bytes)" interface.
```

## Challenge: payment_strategy_processor

Implement the payment strategies:

- `interface PaymentStrategy` with `double charge(double amount)` and `String describe()`.
- `CreditCardPayment` charges `amount * 1.029 + 0.30` (`"credit card (2.9% + $0.30)"`). `PayPalPayment` charges `amount * 1.035` (`"PayPal (3.5%)"`). `StoreCreditPayment` charges the amount unchanged (`"store credit (no fee)"`).
- `class PaymentProcessor` with `double process(PaymentStrategy strategy, double amount)`: an amount of 0 or less throws `IllegalArgumentException`. Otherwise it returns the strategy's charge rounded to whole cents: `Math.round(charge * 100) / 100.0`, so `103.19999999999999` becomes `103.2`.

The tests pass in a strategy of their own that your processor has never seen. That works only if `process` has no `if` or `instanceof` choosing between strategies.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Each strategy is a few lines: `class PayPalPayment implements PaymentStrategy { public double charge(double amount) { return amount * 1.035; } public String describe() { return "PayPal (3.5%)"; } }`.
---
`process`: check the amount, then `return Math.round(strategy.charge(amount) * 100) / 100.0;`.
---
Rounding belongs in the processor, written once, instead of in every strategy.
```

```challenge
interface PaymentStrategy {
    // TODO
}

class CreditCardPayment implements PaymentStrategy {
    // TODO
}

class PayPalPayment implements PaymentStrategy {
    // TODO
}

class StoreCreditPayment implements PaymentStrategy {
    // TODO
}

class PaymentProcessor {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
PaymentProcessor p = new PaymentProcessor();
assert p.process(new CreditCardPayment(), 100) == 103.2 && p.process(new PayPalPayment(), 100) == 103.5 && p.process(new StoreCreditPayment(), 100) == 100.0
assert p.process(new CreditCardPayment(), 10) == 10.59 && p.process(new PayPalPayment(), 19.99) == 20.69
class HalfPrice implements PaymentStrategy { public double charge(double a) { return a / 2; } public String describe() { return "half"; } }
assert p.process(new HalfPrice(), 9.0) == 4.5 && p.process(new HalfPrice(), 0.03) == 0.02
assert new CreditCardPayment().describe().equals("credit card (2.9% + $0.30)") && new PayPalPayment().describe().equals("PayPal (3.5%)") && new StoreCreditPayment().describe().equals("store credit (no fee)")
assert Check.throwsA(IllegalArgumentException.class, () -> p.process(new StoreCreditPayment(), 0)) && Check.throwsA(IllegalArgumentException.class, () -> p.process(new PayPalPayment(), -1))
```

```solution
interface PaymentStrategy {
    double charge(double amount);
    String describe();
}

class CreditCardPayment implements PaymentStrategy {
    @Override public double charge(double amount) { return amount * 1.029 + 0.30; }
    @Override public String describe() { return "credit card (2.9% + $0.30)"; }
}

class PayPalPayment implements PaymentStrategy {
    @Override public double charge(double amount) { return amount * 1.035; }
    @Override public String describe() { return "PayPal (3.5%)"; }
}

class StoreCreditPayment implements PaymentStrategy {
    @Override public double charge(double amount) { return amount; }
    @Override public String describe() { return "store credit (no fee)"; }
}

class PaymentProcessor {
    double process(PaymentStrategy strategy, double amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
        return Math.round(strategy.charge(amount) * 100) / 100.0;
    }
}
```

## Challenge: shipping_strategies

Use the same pattern for shipping, and let the program choose a strategy at run time:

- `interface ShippingStrategy` with `double cost(double weightKg)` and `String describe()`.
- `StandardShipping`: $5.99 up to 5 kg, plus $1.00 for each kg **or part of a kg** above 5. So 5.5 kg costs $6.99, and 7 kg costs $7.99. `Math.ceil` rounds up. Description `"Standard (3-5 days)"`.
- `ExpressShipping`: $9.99 plus $3.50 per kg. Description `"Express (1-2 days)"`.
- `class ShippingCalculator` with `static ShippingStrategy cheapest(List<ShippingStrategy> options, double weightKg)`: the option with the lowest cost. No options, or a weight of 0 or less, throws `IllegalArgumentException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Standard: `double extra = Math.max(0, Math.ceil(weightKg - 5)); return 5.99 + extra;`.
---
`cheapest` keeps the best so far: `ShippingStrategy best = options.get(0); for (ShippingStrategy s : options) if (s.cost(weightKg) < best.cost(weightKg)) best = s;`.
---
`cheapest` never asks which kind of strategy it has; it only compares costs. A new carrier works with no changes to the calculator.
```

```challenge
interface ShippingStrategy {
    // TODO
}

class StandardShipping implements ShippingStrategy {
    // TODO
}

class ExpressShipping implements ShippingStrategy {
    // TODO
}

class ShippingCalculator {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
class Near { static boolean eq(double a, double b) { return Math.abs(a - b) < 1e-9; } }
assert Near.eq(new StandardShipping().cost(2), 5.99) && Near.eq(new StandardShipping().cost(5), 5.99) && Near.eq(new StandardShipping().cost(5.5), 6.99) && Near.eq(new StandardShipping().cost(7), 7.99)
assert Near.eq(new ExpressShipping().cost(2), 16.99) && Near.eq(new ExpressShipping().cost(1), 13.49)
class Pickup implements ShippingStrategy { public double cost(double w) { return 2.0; } public String describe() { return "Pickup"; } }
assert ShippingCalculator.cheapest(List.of(new ExpressShipping(), new StandardShipping()), 1) instanceof StandardShipping && ShippingCalculator.cheapest(List.of(new StandardShipping(), new ExpressShipping(), new Pickup()), 3).describe().equals("Pickup")
assert Check.throwsA(IllegalArgumentException.class, () -> ShippingCalculator.cheapest(List.of(), 2)) && Check.throwsA(IllegalArgumentException.class, () -> ShippingCalculator.cheapest(List.of(new StandardShipping()), 0))
assert new StandardShipping().describe().equals("Standard (3-5 days)") && new ExpressShipping().describe().equals("Express (1-2 days)")
```

```solution
interface ShippingStrategy {
    double cost(double weightKg);
    String describe();
}

class StandardShipping implements ShippingStrategy {
    @Override
    public double cost(double weightKg) {
        double extra = Math.max(0, Math.ceil(weightKg - 5));
        return 5.99 + extra;
    }

    @Override public String describe() { return "Standard (3-5 days)"; }
}

class ExpressShipping implements ShippingStrategy {
    @Override public double cost(double weightKg) { return 9.99 + 3.50 * weightKg; }
    @Override public String describe() { return "Express (1-2 days)"; }
}

class ShippingCalculator {
    static ShippingStrategy cheapest(List<ShippingStrategy> options, double weightKg) {
        if (options.isEmpty()) throw new IllegalArgumentException("no shipping options");
        if (weightKg <= 0) throw new IllegalArgumentException("weight must be positive");
        ShippingStrategy best = options.get(0);
        for (ShippingStrategy s : options) {
            if (s.cost(weightKg) < best.cost(weightKg)) best = s;
        }
        return best;
    }
}
```

## Challenge: strategy_registry

Level 0's `if (method.equals("credit_card"))` chain picked a branch from a string. A registry replaces the chain with a map from names to strategies:

- `interface FeeRule { double apply(double amount); }`. It has one method, so rules can be lambdas: `amount -> amount * 1.035`.
- `class PaymentRegistry`:
  - `void register(String key, FeeRule rule)`: keys are matched without regard to case or surrounding spaces. Registering a key twice throws `IllegalArgumentException`; silently replacing a payment rule is how bugs hide.
  - `double charge(String key, double amount)`: applies the rule and rounds to cents. An unknown key throws `IllegalArgumentException` naming it.
  - `Set<String> keys()`: the registered keys, normalised, in alphabetical order.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Normalise every key the same way in one helper: `private static String norm(String key) { return key.trim().toLowerCase(Locale.ROOT); }`.
---
`register`: `if (rules.containsKey(k)) throw ...; rules.put(k, rule);`. `charge`: `FeeRule rule = rules.get(norm(key)); if (rule == null) throw new IllegalArgumentException("unknown payment method: " + key);`.
---
A `TreeMap` keeps its keys sorted, so `keys()` can return `new TreeSet<>(rules.keySet())` or simply a copy of `rules.keySet()`.
```

```challenge
interface FeeRule {
    // TODO
}

class PaymentRegistry {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
PaymentRegistry registry = new PaymentRegistry();
registry.register("store_credit", a -> a); registry.register(" PayPal ", a -> a * 1.035); registry.register("credit_card", a -> a * 1.029 + 0.30);
assert registry.charge("credit_card", 100) == 103.2 && registry.charge("paypal", 100) == 103.5 && registry.charge("  STORE_CREDIT", 12.346) == 12.35
assert registry.keys().equals(new TreeSet<>(Set.of("credit_card", "paypal", "store_credit"))) && new ArrayList<>(registry.keys()).get(0).equals("credit_card")
assert Check.throwsA(IllegalArgumentException.class, () -> registry.register("PAYPAL", a -> a)) && registry.charge("paypal", 100) == 103.5
assert Check.throwsA(IllegalArgumentException.class, () -> registry.charge("bitcoin", 5)) && Check.message(() -> registry.charge("bitcoin", 5)).contains("bitcoin")
assert new PaymentRegistry().keys().isEmpty()
```

```solution
interface FeeRule {
    double apply(double amount);
}

class PaymentRegistry {
    private final Map<String, FeeRule> rules = new TreeMap<>();

    private static String norm(String key) {
        return key.trim().toLowerCase(Locale.ROOT);
    }

    void register(String key, FeeRule rule) {
        String k = norm(key);
        if (rules.containsKey(k)) throw new IllegalArgumentException("already registered: " + k);
        rules.put(k, rule);
    }

    double charge(String key, double amount) {
        FeeRule rule = rules.get(norm(key));
        if (rule == null) throw new IllegalArgumentException("unknown payment method: " + key);
        return Math.round(rule.apply(amount) * 100) / 100.0;
    }

    Set<String> keys() {
        return new TreeSet<>(rules.keySet());
    }
}
```
