---
series: java-architecture
level: 0
title: From Script to System
lang: java
---

# From Script to System

Twenty-six levels of `java-fundamentals` taught you the language. This series teaches something the language cannot teach by itself: how experienced engineers *organise* Java code so it survives contact with a real, changing business. The project for the whole series is an **order processing system** — the kind of backend that sits behind almost every online store. Every pattern that follows (Repository, Strategy, State, Observer, Factory, hexagonal architecture) is not introduced because it's famous — each one is the documented, industry-standard fix for a specific pain this lesson makes you feel first, by writing the code that hurts.

## The whole problem, in one method

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    static class OrderLine {
        String productName;
        int quantity;
        double unitPrice;

        OrderLine(String productName, int quantity, double unitPrice) {
            this.productName = productName;
            this.quantity = quantity;
            this.unitPrice = unitPrice;
        }
    }

    // Everything the business does to place an order, in one place.
    static double placeOrder(String customerEmail, List<OrderLine> lines, String paymentMethod) {
        double total = 0;
        for (OrderLine line : lines) {
            total += line.quantity * line.unitPrice;
        }

        if (paymentMethod.equals("credit_card")) {
            System.out.println("Charging credit card $" + total);
        } else if (paymentMethod.equals("paypal")) {
            System.out.println("Charging PayPal $" + total);
        } else {
            throw new IllegalArgumentException("Unknown payment method: " + paymentMethod);
        }

        System.out.println("Saving order to database for " + customerEmail);
        System.out.println("Sending confirmation email to " + customerEmail);

        return total;
    }

    public static void main(String[] args) {
        List<OrderLine> lines = new ArrayList<>();
        lines.add(new OrderLine("Keyboard", 1, 79.99));
        lines.add(new OrderLine("Mouse", 2, 24.50));

        double total = placeOrder("alice@example.com", lines, "credit_card");
        System.out.println("Order total: " + total);
    }
}
```

```text
Charging credit card $128.99
Saving order to database for alice@example.com
Sending confirmation email to alice@example.com
Order total: 128.99
```

**Walkthrough:** `placeOrder` computes a total by summing `quantity * unitPrice` for every `OrderLine`, then branches on `paymentMethod` with `if`/`else if` to decide how to charge the customer, then prints two more lines pretending to save the order and email the customer, and finally returns the total. Nothing here is wrong, exactly — it runs, and it produces the right number.

**CS lens:** `placeOrder` currently has four distinct responsibilities living in one function body: computing a total (a calculation), choosing a payment mechanism (a decision), persisting the order (I/O), and notifying the customer (I/O). A method doing four unrelated jobs is not a bug today, but it is what every real defect in this series will trace back to.

```check
How many separate jobs does `placeOrder` do?
- [ ] One: it places an order :: Read it line by line: each block answers a different question.
- [x] Four: it calculates the total, decides how to charge, saves the order and sends the confirmation :: Each job changes for a different reason (a new tax rule, a new payment method, a new database, a new email template), and every such change edits the same method.
- [ ] Two: maths and printing :: Charging, saving and emailing are separate jobs, even when each is only a `println` here.
```

## What breaks first: adding a payment method

The business asks for one new feature: support Apple Pay.

```java
public class Main {
    static double placeOrder(String customerEmail, double total, String paymentMethod) {
        if (paymentMethod.equals("credit_card")) {
            System.out.println("Charging credit card $" + total);
        } else if (paymentMethod.equals("paypal")) {
            System.out.println("Charging PayPal $" + total);
        } else if (paymentMethod.equals("apple_pay")) {           // NEW branch
            System.out.println("Charging Apple Pay $" + total);  // NEW branch
        } else {
            throw new IllegalArgumentException("Unknown payment method: " + paymentMethod);
        }
        return total;
    }

    public static void main(String[] args) {
        System.out.println(placeOrder("bob@example.com", 42.00, "apple_pay"));
    }
}
```

```text
Charging Apple Pay $42.0
42.0
```

**SE lens:** Adding Apple Pay required *editing* `placeOrder` — the same method that also computes totals, saves orders, and sends emails. Every one of those unrelated jobs is now at risk of being broken by a change that has nothing to do with them, and every future payment method (Google Pay, bank transfer, gift card) means editing this method again. This is the **open/closed principle** stated as a lived problem before it is named as a rule: a well-designed unit should be *open* to new payment methods being added, but *closed* to being edited every time one is. Level 4 of this series (Strategy) is the documented, industry-standard fix — not a personal preference, but the same fix Gang-of-Four's *Strategy* pattern and Martin Fowler's *Patterns of Enterprise Application Architecture* both converge on for exactly this shape of problem.

## What breaks second: testing anything at all

```java
public class Main {
    static double placeOrder(String customerEmail, double total, String paymentMethod) {
        if (paymentMethod.equals("credit_card")) {
            System.out.println("Charging credit card $" + total);   // real charge, in a test!
        }
        System.out.println("Saving order to database for " + customerEmail); // real DB, in a test!
        System.out.println("Sending confirmation email to " + customerEmail); // real email, in a test!
        return total;
    }

    public static void main(String[] args) {
        // Pretend this is a unit test verifying the total is computed correctly.
        // There is no way to check that number without ALSO charging a card,
        // touching a database, and sending a real email.
        double result = placeOrder("test@example.com", 100.0, "credit_card");
        System.out.println("Test would check: result == 100.0 -> " + (result == 100.0));
    }
}
```

```text
Charging credit card $100.0
Saving order to database for test@example.com
Sending confirmation email to test@example.com
Test would check: result == 100.0 -> true
```

**CS lens:** A function that does math and *also* performs irreversible side effects (charging money, writing to a database, sending an email) cannot be tested in isolation. There is no way to check "is the total right?" without also triggering everything else. This is the practical meaning of **coupling**: the calculation is coupled to the infrastructure, so you cannot exercise one without the other.

**SE lens:** This is the actual, felt reason layered architecture exists — not "professional code is organized into layers" as an abstract rule, but "I cannot verify my math is correct without charging a real credit card." Level 1 of this series takes exactly this method and pulls it apart into a **Controller** (receives the request), a **Service** (the business logic — the total calculation), and a **Repository** (persistence) — the layered architecture pattern documented across every serious backend textbook, including Fowler's *PoEAA* and the Spring Framework's own default project shape, precisely because it is the tried-and-tested fix for this exact pain.

```check
Why can't you write a quick test that checks only `placeOrder`'s total?
- [x] Calling it also charges, saves and emails, so the test can't run the maths without the side effects :: Pull the pure calculation into its own method; then a test can call it with three lines and check the number.
- [ ] Totals can't be tested in Java :: A method that takes lines and returns a number is the easiest thing there is to test.
- [ ] The total is a `double` :: The type is not the obstacle; the tangled side effects are.
```

## Recognition

The four-jobs-in-one-method problem you just felt is not specific to Java or to order processing:

```text
Today: One function doing calculation + decision + persistence + notification

Also recognized in: PHP scripts from the 2000s mixing SQL directly into HTML
templates, front-end "God components" that fetch data, compute derived state,
and render UI all in one file, database stored procedures that validate input,
run business rules, and email results, and shell scripts that parse arguments,
do the work, and log output all in one 200-line block
```

## Challenge: order_total_calculator

Pull the one pure job out of `placeOrder`: the calculation, with no printing, no saving, no charging.

`OrderLine` is given. Write `class Pricing` with `static double calculateOrderTotal(List<OrderLine> lines)`: the sum of `quantity * unitPrice` over every line, and `0.0` for an empty list.

Pure doesn't mean trusting. A quantity of 0 or less, or a negative price, throws `IllegalArgumentException` with a message naming the product, so the bad line can be found.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`double total = 0; for (OrderLine line : lines) total += line.quantity * line.unitPrice; return total;`
---
Check each line inside the loop, before adding it: `if (line.quantity <= 0) throw new IllegalArgumentException("bad quantity for " + line.productName);`.
---
`Pricing` holds only a static method, the same shape as `Math`. Nothing about it needs an object.
```

```challenge
class OrderLine {
    final String productName;
    final int quantity;
    final double unitPrice;

    OrderLine(String productName, int quantity, double unitPrice) {
        this.productName = productName;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
    }
}

class Pricing {
    static double calculateOrderTotal(List<OrderLine> lines) {
        // TODO
        throw new UnsupportedOperationException("TODO");
    }
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
class Near { static boolean eq(double a, double b) { return Math.abs(a - b) < 1e-9; } }
assert Pricing.calculateOrderTotal(List.of()) == 0.0 && Pricing.calculateOrderTotal(List.of(new OrderLine("Widget", 3, 10.0))) == 30.0
assert Near.eq(Pricing.calculateOrderTotal(List.of(new OrderLine("Keyboard", 1, 79.99), new OrderLine("Mouse", 2, 24.50))), 128.99)
assert Pricing.calculateOrderTotal(List.of(new OrderLine("Bulk", 4, 2.5), new OrderLine("Free sample", 1, 0))) == 10.0
assert Check.throwsA(IllegalArgumentException.class, () -> Pricing.calculateOrderTotal(List.of(new OrderLine("Pen", 0, 1.0)))) && Check.throwsA(IllegalArgumentException.class, () -> Pricing.calculateOrderTotal(List.of(new OrderLine("Pen", 1, -1.0))))
assert Check.message(() -> Pricing.calculateOrderTotal(List.of(new OrderLine("Ink", 1, 2.0), new OrderLine("Stapler", -2, 5.0)))).contains("Stapler")
```

```solution
class OrderLine {
    final String productName;
    final int quantity;
    final double unitPrice;

    OrderLine(String productName, int quantity, double unitPrice) {
        this.productName = productName;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
    }
}

class Pricing {
    static double calculateOrderTotal(List<OrderLine> lines) {
        double total = 0;
        for (OrderLine line : lines) {
            if (line.quantity <= 0) throw new IllegalArgumentException("bad quantity for " + line.productName);
            if (line.unitPrice < 0) throw new IllegalArgumentException("negative price for " + line.productName);
            total += line.quantity * line.unitPrice;
        }
        return total;
    }
}
```

## Challenge: payment_decision

The second job tangled in `placeOrder` is deciding how to charge. Pull out the decision as a pure function that returns what should happen instead of doing it. Then it can be tested without charging anyone.

Write `class Payments` with `static String paymentMessage(String method, double total)`:

- `"credit_card"` → `"Charge credit card $30.00"`
- `"paypal"` → `"Send PayPal request for $30.00"`
- `"store_credit"` → `"Deduct $30.00 from store credit"`

The old `if` chain did nothing at all for an unknown method: the order was saved and never charged. Here an unknown method, `null` included, throws `IllegalArgumentException` naming it, and so does a total of 0 or less. Format money with `String.format(Locale.ROOT, "%.2f", total)`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Check the total first, then decide: `return switch (method) { case "credit_card" -> "Charge credit card $" + money; ... default -> throw new IllegalArgumentException("unknown payment method: " + method); };`.
---
`switch` on a `null` string throws `NullPointerException`, not the exception the spec asks for. Check `method == null` before the switch.
---
A function that returns a description of the action, instead of doing it, is the same idea as a query planner or a "dry run": the decision becomes data you can check.
```

```challenge
class Payments {
    static String paymentMessage(String method, double total) {
        // TODO
        throw new UnsupportedOperationException("TODO");
    }
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
assert Payments.paymentMessage("credit_card", 30).equals("Charge credit card $30.00") && Payments.paymentMessage("paypal", 30).equals("Send PayPal request for $30.00")
assert Payments.paymentMessage("store_credit", 30).equals("Deduct $30.00 from store credit") && Payments.paymentMessage("credit_card", 128.989).equals("Charge credit card $128.99")
assert Check.throwsA(IllegalArgumentException.class, () -> Payments.paymentMessage("bitcoin", 10)) && Check.message(() -> Payments.paymentMessage("bitcoin", 10)).contains("bitcoin")
assert Check.throwsA(IllegalArgumentException.class, () -> Payments.paymentMessage(null, 10)) && Check.throwsA(IllegalArgumentException.class, () -> Payments.paymentMessage("Credit_Card", 10))
assert Check.throwsA(IllegalArgumentException.class, () -> Payments.paymentMessage("paypal", 0)) && Check.throwsA(IllegalArgumentException.class, () -> Payments.paymentMessage("paypal", -5))
```

```solution
class Payments {
    static String paymentMessage(String method, double total) {
        if (total <= 0) throw new IllegalArgumentException("total must be positive: " + total);
        if (method == null) throw new IllegalArgumentException("unknown payment method: null");
        String money = String.format(Locale.ROOT, "%.2f", total);
        return switch (method) {
            case "credit_card" -> "Charge credit card $" + money;
            case "paypal" -> "Send PayPal request for $" + money;
            case "store_credit" -> "Deduct $" + money + " from store credit";
            default -> throw new IllegalArgumentException("unknown payment method: " + method);
        };
    }
}
```

## Challenge: receipt_text

The fourth job, the confirmation email, mixes two things: **what** the email says and **sending** it. The text is pure and can be tested; sending can't. Write `class Receipts` with `static String receipt(String customerEmail, List<OrderLine> lines)`, which returns lines joined with `"\n"`:

```text
Order for alice@example.com
1 x Keyboard @ 79.99 = 79.99
2 x Mouse @ 24.50 = 49.00
Total: 128.99
```

Every amount has two decimals (`Locale.ROOT`). An empty order throws `IllegalArgumentException`: there is nothing to confirm.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Build the lines in a `List<String>`: the heading, one line per item, then the total. `String.join("\n", parts)` joins them without a line break at the end.
---
One item line: `String.format(Locale.ROOT, "%d x %s @ %.2f = %.2f", line.quantity, line.productName, line.unitPrice, line.quantity * line.unitPrice)`.
---
Add up the unrounded line totals and round only once, for the `Total:` line.
```

```challenge
class OrderLine {
    final String productName;
    final int quantity;
    final double unitPrice;

    OrderLine(String productName, int quantity, double unitPrice) {
        this.productName = productName;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
    }
}

class Receipts {
    static String receipt(String customerEmail, List<OrderLine> lines) {
        // TODO
        throw new UnsupportedOperationException("TODO");
    }
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
List<OrderLine> lines = List.of(new OrderLine("Keyboard", 1, 79.99), new OrderLine("Mouse", 2, 24.50));
assert Receipts.receipt("alice@example.com", lines).equals("Order for alice@example.com\n1 x Keyboard @ 79.99 = 79.99\n2 x Mouse @ 24.50 = 49.00\nTotal: 128.99")
assert Receipts.receipt("bo@x.org", List.of(new OrderLine("Pen", 3, 0.1))).equals("Order for bo@x.org\n3 x Pen @ 0.10 = 0.30\nTotal: 0.30")
assert Receipts.receipt("a@b.c", lines).split("\n").length == 4 && !Receipts.receipt("a@b.c", lines).endsWith("\n")
assert Check.throwsA(IllegalArgumentException.class, () -> Receipts.receipt("a@b.c", List.of()))
assert Receipts.receipt("c@d.e", List.of(new OrderLine("Desk", 1, 1250))).endsWith("Total: 1250.00")
```

```solution
class OrderLine {
    final String productName;
    final int quantity;
    final double unitPrice;

    OrderLine(String productName, int quantity, double unitPrice) {
        this.productName = productName;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
    }
}

class Receipts {
    static String receipt(String customerEmail, List<OrderLine> lines) {
        if (lines.isEmpty()) throw new IllegalArgumentException("an order needs at least one line");
        List<String> parts = new ArrayList<>();
        parts.add("Order for " + customerEmail);
        double total = 0;
        for (OrderLine line : lines) {
            double lineTotal = line.quantity * line.unitPrice;
            parts.add(String.format(Locale.ROOT, "%d x %s @ %.2f = %.2f", line.quantity, line.productName, line.unitPrice, lineTotal));
            total += lineTotal;
        }
        parts.add(String.format(Locale.ROOT, "Total: %.2f", total));
        return String.join("\n", parts);
    }
}
```
