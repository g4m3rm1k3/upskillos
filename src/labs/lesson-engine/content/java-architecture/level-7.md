---
series: java-architecture
level: 7
title: Factory and Builder
lang: java
---

# Factory and Builder

The order system has grown: an order now optionally has a discount code, gift wrapping, a shipping address, and international customs details. Constructing one is starting to hurt. This lesson covers two more Gang of Four creational patterns — **Builder** ("separate the construction of a complex object from its representation") and **Factory Method** ("define an interface for creating an object, but let subclasses decide which class to instantiate") — each fixing a different construction problem.

## The telescoping constructor

```java
public class Main {
    static class Order {
        String customerEmail;
        double total;
        String discountCode;
        boolean giftWrapped;
        String shippingAddress;
        boolean isInternational;
        String customsDeclaration;

        // Every optional combination needs its own constructor, or every caller
        // must pass null/false for fields it doesn't care about.
        Order(String customerEmail, double total, String discountCode, boolean giftWrapped,
              String shippingAddress, boolean isInternational, String customsDeclaration) {
            this.customerEmail = customerEmail;
            this.total = total;
            this.discountCode = discountCode;
            this.giftWrapped = giftWrapped;
            this.shippingAddress = shippingAddress;
            this.isInternational = isInternational;
            this.customsDeclaration = customsDeclaration;
        }
    }

    public static void main(String[] args) {
        // What is "false" here? What is null? A reader must go count parameters to know.
        Order order = new Order("alice@example.com", 79.99, null, false,
            "123 Main St", false, null);
        System.out.println("Order for " + order.customerEmail + ", gift wrapped: " + order.giftWrapped);
    }
}
```

```text
Order for alice@example.com, gift wrapped: false
```

**The problem, stated concretely:** the call site `new Order("alice@example.com", 79.99, null, false, "123 Main St", false, null)` communicates nothing about which argument is which — a reader has to count positions and cross-reference the constructor signature to know that the fourth `false` means "not gift wrapped." Swap two `boolean` arguments by accident and the compiler will not catch it; the order will simply be silently wrong.

```check
`new Order("a@x", 10.0, null, false, null, false, null)`. What is the main danger of a constructor like this?
- [x] Arguments of the same type are easy to swap without any error, and nobody can tell what the fourth `false` means :: The compiler only checks types, and two `boolean`s or two `String`s in the wrong order still compile.
- [ ] It runs slowly :: Speed isn't the issue; readability and silent mix-ups are.
- [ ] Java limits constructors to five parameters :: There's no such limit; the limit is what a reader can keep track of.
```

## The Builder pattern

```java
public class Main {
    static class Order {
        final String customerEmail;
        final double total;
        final String discountCode;
        final boolean giftWrapped;
        final String shippingAddress;

        // Constructor is now private — the ONLY way to build an Order is through the Builder.
        private Order(Builder builder) {
            this.customerEmail = builder.customerEmail;
            this.total = builder.total;
            this.discountCode = builder.discountCode;
            this.giftWrapped = builder.giftWrapped;
            this.shippingAddress = builder.shippingAddress;
        }

        static class Builder {
            private String customerEmail;
            private double total;
            private String discountCode = null;      // sensible default
            private boolean giftWrapped = false;      // sensible default
            private String shippingAddress;

            Builder customerEmail(String value) { this.customerEmail = value; return this; }
            Builder total(double value)         { this.total = value; return this; }
            Builder discountCode(String value)  { this.discountCode = value; return this; }
            Builder giftWrapped(boolean value)   { this.giftWrapped = value; return this; }
            Builder shippingAddress(String value){ this.shippingAddress = value; return this; }

            Order build() {
                if (customerEmail == null) throw new IllegalStateException("customerEmail is required");
                if (shippingAddress == null) throw new IllegalStateException("shippingAddress is required");
                return new Order(this);
            }
        }
    }

    public static void main(String[] args) {
        // Every argument is now named. Optional fields can simply be omitted.
        Order order = new Order.Builder()
            .customerEmail("alice@example.com")
            .total(79.99)
            .shippingAddress("123 Main St")
            .giftWrapped(true)
            .build();

        System.out.println("Order for " + order.customerEmail + ", gift wrapped: " + order.giftWrapped
            + ", discount: " + order.discountCode);
    }
}
```

```text
Order for alice@example.com, gift wrapped: true, discount: null
```

**Walkthrough:** `Order`'s own constructor is now `private`, taking a `Builder` rather than seven raw values — the only path to a real `Order` is through `Builder`. Each `Builder` method (`customerEmail(...)`, `total(...)`, and so on) sets one field and returns `this`, which is what allows the calls to be chained: `.customerEmail(...).total(...).shippingAddress(...)`. `build()` validates required fields are present before ever constructing the real `Order`, and only then calls the private constructor.

**CS lens:** Returning `this` from every setter method is called **method chaining** (sometimes "a fluent interface"). Each call reads left to right as a sentence: "build an order, with this email, this total, this address, gift wrapped." Compare this to the telescoping constructor, where the same information was encoded purely by *position* — the Builder replaces positional meaning with named meaning, at the cost of one extra class.

**SE lens:** Notice `discountCode` and `giftWrapped` both have defaults set directly in `Builder`'s field declarations — a caller who doesn't care about gift wrapping simply never calls `.giftWrapped(...)` at all, and it stays `false`. This is what actually solves the telescoping-constructor problem: optional parameters are genuinely optional now, instead of requiring every caller to pass a placeholder value for every field they don't use.

```check
Where should a Builder check that a required field, such as the customer's email, was set?
- [ ] In each setter :: A setter can't know whether you'll call it later.
- [x] In `build()`: it's the one moment the whole set of values is known, and it can refuse to create an invalid object :: Then no half-built `Order` can ever exist.
- [ ] In the code that uses the finished `Order` :: By then an invalid order is already loose in the system.
```

## The Factory Method pattern

Builder solves *how* to construct one kind of object with many optional fields. A different problem: choosing *which class* to construct based on runtime information.

```java
public class Main {
    interface Order {
        double calculateShippingCost();
        String describe();
    }

    static class DomesticOrder implements Order {
        double weightKg;
        DomesticOrder(double weightKg) { this.weightKg = weightKg; }
        @Override public double calculateShippingCost() { return 4.99 + weightKg * 0.50; }
        @Override public String describe() { return "Domestic order, " + weightKg + "kg"; }
    }

    static class InternationalOrder implements Order {
        double weightKg;
        String customsDeclaration;
        InternationalOrder(double weightKg, String customsDeclaration) {
            this.weightKg = weightKg;
            this.customsDeclaration = customsDeclaration;
        }
        @Override public double calculateShippingCost() { return 24.99 + weightKg * 2.00; }
        @Override public String describe() { return "International order, " + weightKg + "kg, customs: " + customsDeclaration; }
    }

    // FACTORY METHOD: hides which concrete class gets built behind one decision point.
    static class OrderFactory {
        static Order create(String countryCode, double weightKg) {
            if (countryCode.equals("US")) {
                return new DomesticOrder(weightKg);
            } else {
                return new InternationalOrder(weightKg, "Standard goods declaration");
            }
        }
    }

    public static void main(String[] args) {
        Order order1 = OrderFactory.create("US", 2.0);
        Order order2 = OrderFactory.create("CA", 2.0);

        System.out.println(order1.describe() + " -> $" + order1.calculateShippingCost());
        System.out.println(order2.describe() + " -> $" + order2.calculateShippingCost());
    }
}
```

```text
Domestic order, 2.0kg -> $5.99
International order, 2.0kg, customs: Standard goods declaration -> $28.99
```

**CS lens:** `OrderFactory.create` is where a runtime value (`countryCode`, only known when a real order comes in) determines a compile-time choice (which class gets instantiated). Calling code never writes `new DomesticOrder(...)` or `new InternationalOrder(...)` directly — it asks the factory for "an `Order`" and receives whichever concrete implementation fits, exactly the same programming-to-an-interface discipline from Level 2's Repository, now applied to object creation instead of persistence.

**SE lens:** Builder and Factory Method solve genuinely different problems and are easy to conflate because both are "creational" patterns: Builder is for *one* class with many optional parts; Factory Method is for *choosing among several classes* based on a condition. A real system often uses both together — an `OrderFactory` might decide *which* order type to build, then hand off to that type's own `Builder` to actually assemble it field by field.

## Recognition

```text
Today: Builder (fluent, validated construction) and Factory Method (runtime class choice)

Also recognized in: Java's own StringBuilder and Stream.builder(), Android's
AlertDialog.Builder, Spring's BeanFactory choosing which bean implementation
to wire up based on configuration, and any UI library's createElement(type, props)
function that returns a different component class depending on the "type" string.
```

## Challenge: order_builder_and_factory

Implement both creational patterns:

- `class Order` with private final fields and getters `customerEmail()`, `total()`, `discountCode()` (may be `null`) and `giftWrapped()` (default `false`), a `private` constructor taking a `Builder`, and a nested `static class Builder` with chainable setters for each field plus `build()`. `build()` throws `IllegalStateException` when the email was never set or the total is negative. `static Builder builder()` on `Order` starts one.
- `interface ShippingCalculator` with `double cost(double weightKg)`. `DomesticShipping` costs `4.99 + weightKg * 0.50`, and `InternationalShipping` costs `24.99 + weightKg * 2.00`.
- `class ShippingFactory` with `static ShippingCalculator create(String countryCode)`: domestic for `"US"`, ignoring case and spaces, and international for any other code. A `null` or blank code throws `IllegalArgumentException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The `Builder` has the same fields, but not final, with defaults: `private boolean giftWrapped = false;`. Each setter ends with `return this;`. `build()` checks, then `return new Order(this);`.
---
`Order`'s private constructor copies from the builder: `this.customerEmail = b.customerEmail;`. A nested class can read its outer class's private members, and the other way round.
---
Factory: `String code = countryCode.trim().toUpperCase(Locale.ROOT); return code.equals("US") ? new DomesticShipping() : new InternationalShipping();`.
```

```challenge
class Order {
    // TODO: private final fields, getters, private Order(Builder b), static Builder builder(), static class Builder
}

interface ShippingCalculator {
    // TODO
}

class DomesticShipping implements ShippingCalculator {
    // TODO
}

class InternationalShipping implements ShippingCalculator {
    // TODO
}

class ShippingFactory {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
class Near { static boolean eq(double a, double b) { return Math.abs(a - b) < 1e-9; } }
Order gift = Order.builder().customerEmail("ada@example.com").total(42.5).giftWrapped(true).build();
assert gift.customerEmail().equals("ada@example.com") && gift.total() == 42.5 && gift.giftWrapped() && gift.discountCode() == null
assert !Order.builder().customerEmail("b@x").total(0).build().giftWrapped() && Order.builder().total(3).discountCode("SAVE10").customerEmail("c@x").build().discountCode().equals("SAVE10")
assert Check.throwsA(IllegalStateException.class, () -> Order.builder().total(10).build()) && Check.throwsA(IllegalStateException.class, () -> Order.builder().customerEmail("d@x").total(-1).build())
assert ShippingFactory.create("US") instanceof DomesticShipping && ShippingFactory.create(" us ") instanceof DomesticShipping && ShippingFactory.create("DE") instanceof InternationalShipping
assert Near.eq(ShippingFactory.create("US").cost(2), 5.99) && Near.eq(ShippingFactory.create("FR").cost(2), 28.99) && Check.throwsA(IllegalArgumentException.class, () -> ShippingFactory.create(" ")) && Check.throwsA(IllegalArgumentException.class, () -> ShippingFactory.create(null))
assert Arrays.stream(Order.class.getDeclaredConstructors()).allMatch(c -> java.lang.reflect.Modifier.isPrivate(c.getModifiers())) && Arrays.stream(Order.class.getDeclaredFields()).allMatch(f -> java.lang.reflect.Modifier.isFinal(f.getModifiers()))
```

```solution
class Order {
    private final String customerEmail;
    private final double total;
    private final String discountCode;
    private final boolean giftWrapped;

    private Order(Builder b) {
        this.customerEmail = b.customerEmail;
        this.total = b.total;
        this.discountCode = b.discountCode;
        this.giftWrapped = b.giftWrapped;
    }

    String customerEmail() { return customerEmail; }
    double total() { return total; }
    String discountCode() { return discountCode; }
    boolean giftWrapped() { return giftWrapped; }

    static Builder builder() {
        return new Builder();
    }

    static class Builder {
        private String customerEmail;
        private double total;
        private String discountCode;
        private boolean giftWrapped = false;

        Builder customerEmail(String value) { this.customerEmail = value; return this; }
        Builder total(double value) { this.total = value; return this; }
        Builder discountCode(String value) { this.discountCode = value; return this; }
        Builder giftWrapped(boolean value) { this.giftWrapped = value; return this; }

        Order build() {
            if (customerEmail == null) throw new IllegalStateException("customer email is required");
            if (total < 0) throw new IllegalStateException("total must not be negative");
            return new Order(this);
        }
    }
}

interface ShippingCalculator {
    double cost(double weightKg);
}

class DomesticShipping implements ShippingCalculator {
    @Override public double cost(double weightKg) { return 4.99 + weightKg * 0.50; }
}

class InternationalShipping implements ShippingCalculator {
    @Override public double cost(double weightKg) { return 24.99 + weightKg * 2.00; }
}

class ShippingFactory {
    static ShippingCalculator create(String countryCode) {
        if (countryCode == null || countryCode.isBlank()) throw new IllegalArgumentException("country code is required");
        String code = countryCode.trim().toUpperCase(Locale.ROOT);
        return code.equals("US") ? new DomesticShipping() : new InternationalShipping();
    }
}
```

## Challenge: http_request_builder

Builders shine when some combinations are invalid. Write an immutable `class Request` with `url()`, `method()`, `headers()` and `body()`, built through `Request.builder(String url)`. The URL is required, so it is the builder's one constructor argument.

- `method(String)`: `"GET"` by default; stored in upper case. Only `GET`, `POST`, `PUT` and `DELETE` are accepted, and anything else throws `IllegalArgumentException` straight away.
- `header(String name, String value)`: can be called many times. Names are stored in lower case, so `Content-Type` and `content-type` are the same header, and the later value wins.
- `body(String)`: optional. `build()` throws `IllegalStateException` if a `GET` or `DELETE` has a body, or if the URL doesn't start with `http://` or `https://`.
- `headers()` returns a map nobody can change, and the finished `Request` doesn't change if the builder is used again.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
In the builder: `private final Map<String, String> headers = new TreeMap<>();` and `headers.put(name.toLowerCase(Locale.ROOT), value);`.
---
In `Request`'s constructor, copy the map: `this.headers = Map.copyOf(b.headers);`. Without the copy, a later `header(...)` call on the builder would change a `Request` that was already built.
---
`build()`: `if (body != null && (method.equals("GET") || method.equals("DELETE"))) throw new IllegalStateException(method + " requests have no body");`.
```

```challenge
class Request {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
Request get = Request.builder("https://api.example.com/orders").header("Accept", "application/json").build();
assert get.method().equals("GET") && get.url().equals("https://api.example.com/orders") && get.body() == null && get.headers().equals(Map.of("accept", "application/json"))
Request post = Request.builder("http://shop.test/orders").method("post").header("Content-Type", "text/plain").header("content-type", "application/json").body("{}").build();
assert post.method().equals("POST") && post.headers().get("content-type").equals("application/json") && post.headers().size() == 1 && post.body().equals("{}")
assert Check.throwsA(IllegalArgumentException.class, () -> Request.builder("https://x.test").method("PATCHY")) && Check.throwsA(IllegalStateException.class, () -> Request.builder("https://x.test").body("data").build()) && Check.throwsA(IllegalStateException.class, () -> Request.builder("https://x.test").method("DELETE").body("x").build())
assert Check.throwsA(IllegalStateException.class, () -> Request.builder("ftp://x.test").build()) && Check.throwsA(UnsupportedOperationException.class, () -> get.headers().put("x", "y"))
class Run { static boolean frozen() { var b = Request.builder("https://x.test").header("A", "1"); Request first = b.build(); b.header("B", "2"); return first.headers().size() == 1 && b.build().headers().size() == 2; } }
assert Run.frozen()
```

```solution
class Request {
    private final String url;
    private final String method;
    private final Map<String, String> headers;
    private final String body;

    private Request(Builder b) {
        this.url = b.url;
        this.method = b.method;
        this.headers = Map.copyOf(b.headers);
        this.body = b.body;
    }

    String url() { return url; }
    String method() { return method; }
    Map<String, String> headers() { return headers; }
    String body() { return body; }

    static Builder builder(String url) {
        return new Builder(url);
    }

    static class Builder {
        private final String url;
        private String method = "GET";
        private final Map<String, String> headers = new TreeMap<>();
        private String body;

        Builder(String url) {
            this.url = url;
        }

        Builder method(String value) {
            String m = value.toUpperCase(Locale.ROOT);
            if (!List.of("GET", "POST", "PUT", "DELETE").contains(m)) throw new IllegalArgumentException("unsupported method: " + value);
            this.method = m;
            return this;
        }

        Builder header(String name, String value) {
            headers.put(name.toLowerCase(Locale.ROOT), value);
            return this;
        }

        Builder body(String value) {
            this.body = value;
            return this;
        }

        Request build() {
            if (url == null || !(url.startsWith("http://") || url.startsWith("https://"))) throw new IllegalStateException("not an http(s) URL: " + url);
            if (body != null && (method.equals("GET") || method.equals("DELETE"))) throw new IllegalStateException(method + " requests have no body");
            return new Request(this);
        }
    }
}
```

## Challenge: notification_factory

A factory decides **which class** to build from the input, so callers never write that `if` chain themselves. Write:

- `interface Notifier` with `String send(String text)`, which returns a description of what it sent.
- `EmailNotifier(String address)` → `"email to ada@example.com: Your order shipped"`.
- `SmsNotifier(String number)` → `"sms to +447700900123: ..."`. An SMS holds at most 160 characters, so longer text is cut to 157 characters plus `"..."`.
- `WebhookNotifier(String url)` → `"POST https://hooks.example.com/orders: ..."`.
- `class NotifierFactory` with `static Notifier forAddress(String address)`, which picks by the address's shape: one containing `@` is an email; `+` followed by 8 to 15 digits is a phone number; one starting with `https://` is a webhook. Anything else, `null` included, throws `IllegalArgumentException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Order the tests so each shape is unambiguous: `if (address.startsWith("https://")) return new WebhookNotifier(address);`, then the phone pattern, then `contains("@")`.
---
A phone number: `address.matches("\\+\\d{8,15}")`. In the regular expression, `\\+` is a literal plus sign and `\\d{8,15}` means 8 to 15 digits.
---
`SmsNotifier.send`: `String t = text.length() > 160 ? text.substring(0, 157) + "..." : text;`.
```

```challenge
interface Notifier {
    // TODO
}

class EmailNotifier implements Notifier {
    // TODO
}

class SmsNotifier implements Notifier {
    // TODO
}

class WebhookNotifier implements Notifier {
    // TODO
}

class NotifierFactory {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
assert NotifierFactory.forAddress("ada@example.com") instanceof EmailNotifier && NotifierFactory.forAddress("+447700900123") instanceof SmsNotifier && NotifierFactory.forAddress("https://hooks.example.com/orders") instanceof WebhookNotifier
assert NotifierFactory.forAddress("ada@example.com").send("Your order shipped").equals("email to ada@example.com: Your order shipped") && NotifierFactory.forAddress("https://h.test/x?u=a@b").send("hi").equals("POST https://h.test/x?u=a@b: hi")
assert NotifierFactory.forAddress("+12025550123").send("hi").equals("sms to +12025550123: hi") && NotifierFactory.forAddress("+12025550123").send("x".repeat(200)).equals("sms to +12025550123: " + "x".repeat(157) + "...") && NotifierFactory.forAddress("+12025550123").send("y".repeat(160)).endsWith("y".repeat(160))
assert Check.throwsA(IllegalArgumentException.class, () -> NotifierFactory.forAddress("12345")) && Check.throwsA(IllegalArgumentException.class, () -> NotifierFactory.forAddress("+1234")) && Check.throwsA(IllegalArgumentException.class, () -> NotifierFactory.forAddress("http://insecure.test"))
assert Check.throwsA(IllegalArgumentException.class, () -> NotifierFactory.forAddress(null)) && Check.throwsA(IllegalArgumentException.class, () -> NotifierFactory.forAddress("+1234567890123456"))
```

```solution
interface Notifier {
    String send(String text);
}

class EmailNotifier implements Notifier {
    private final String address;

    EmailNotifier(String address) { this.address = address; }

    @Override public String send(String text) { return "email to " + address + ": " + text; }
}

class SmsNotifier implements Notifier {
    private final String number;

    SmsNotifier(String number) { this.number = number; }

    @Override
    public String send(String text) {
        String t = text.length() > 160 ? text.substring(0, 157) + "..." : text;
        return "sms to " + number + ": " + t;
    }
}

class WebhookNotifier implements Notifier {
    private final String url;

    WebhookNotifier(String url) { this.url = url; }

    @Override public String send(String text) { return "POST " + url + ": " + text; }
}

class NotifierFactory {
    static Notifier forAddress(String address) {
        if (address == null) throw new IllegalArgumentException("address is required");
        if (address.startsWith("https://")) return new WebhookNotifier(address);
        if (address.matches("\\+\\d{8,15}")) return new SmsNotifier(address);
        if (address.contains("@")) return new EmailNotifier(address);
        throw new IllegalArgumentException("can't tell how to reach: " + address);
    }
}
```
