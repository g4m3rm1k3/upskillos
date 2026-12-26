---
series: java-architecture
level: 1
title: Layered Architecture
lang: java
---

# Layered Architecture

Level 0 ended with `placeOrder` doing four unrelated jobs — calculation, decision, persistence, notification — all mixed into a method you could not test without charging a real credit card. **Layered architecture** is the standard, documented fix: split the system into layers, each with exactly one kind of responsibility, where each layer only ever talks to the layer directly beneath it. This is not a Java-specific idea — it is the default shape of nearly every backend framework in existence, including Spring (the framework most real Java teams use, which we are not running here but whose shape you are about to learn by hand).

## The three layers

```text
Request
  |
  v
CONTROLLER   -- receives input, has no business logic
  |
  v
SERVICE      -- the business rules; the ONLY layer that decides anything
  |
  v
REPOSITORY   -- persistence; knows how to save/load, knows nothing about rules
  |
  v
Database (a List, for now — a real database arrives in Level 2)
```

Each arrow only points one way. A `Repository` never calls a `Service`. A `Service` never talks directly to whatever received the original request. This one rule — **each layer depends only downward** — is what makes each layer independently understandable and independently testable.

## The Repository layer, first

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

    static class Order {
        String customerEmail;
        List<OrderLine> lines;
        double total;
        Order(String customerEmail, List<OrderLine> lines, double total) {
            this.customerEmail = customerEmail;
            this.lines = lines;
            this.total = total;
        }
    }

    // REPOSITORY: the only class allowed to know HOW orders are stored.
    static class OrderRepository {
        private final List<Order> savedOrders = new ArrayList<>();

        void save(Order order) {
            savedOrders.add(order);
            System.out.println("Repository: saved order for " + order.customerEmail);
        }

        int count() {
            return savedOrders.size();
        }
    }

    public static void main(String[] args) {
        OrderRepository repository = new OrderRepository();
        List<OrderLine> lines = new ArrayList<>();
        lines.add(new OrderLine("Keyboard", 1, 79.99));
        repository.save(new Order("alice@example.com", lines, 79.99));
        System.out.println("Orders stored: " + repository.count());
    }
}
```

```text
Repository: saved order for alice@example.com
Orders stored: 1
```

**Walkthrough:** `OrderRepository` wraps a `List<Order>` (standing in for a real database until Level 2) behind two methods, `save` and `count`. Nothing outside this class ever touches `savedOrders` directly — the `private final` list is only reachable through the methods this class chooses to expose.

**CS lens:** `private final List<Order> savedOrders` is **encapsulation**: the internal representation (a `List`) is hidden, and the only way to affect it is through the class's own methods. `final` means the *reference* `savedOrders` can never be reassigned to point at a different list after construction — you can still add to the list it points to, but you can never swap it out for another list entirely.

```check
A new rule arrives: "orders over $100 ship free". Which layer should hold it?
- [ ] The Controller, because it builds the response :: The controller only translates requests and responses; a second front door (a phone app, a CLI) would skip the rule.
- [x] The Service: it is the layer that decides things :: Every front door calls the service, so the rule applies everywhere, and a test can check it without any HTTP.
- [ ] The Repository, because it saves the order :: The repository stores whatever it is given; it shouldn't know prices or rules.
```

## The Service layer: where the rules live

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    // Repeated from above, so this example runs on its own:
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

    static class Order {
        String customerEmail;
        List<OrderLine> lines;
        double total;
        Order(String customerEmail, List<OrderLine> lines, double total) {
            this.customerEmail = customerEmail;
            this.lines = lines;
            this.total = total;
        }
    }

    static class OrderRepository {
        private final List<Order> savedOrders = new ArrayList<>();
    
        void save(Order order) {
            savedOrders.add(order);
            System.out.println("Repository: saved order for " + order.customerEmail);
        }
    
        int count() {
            return savedOrders.size();
        }
    }


    // SERVICE: the ONLY class that decides anything.
    static class OrderService {
        private final OrderRepository repository;

        OrderService(OrderRepository repository) {
            this.repository = repository;
        }

        Order placeOrder(String customerEmail, List<OrderLine> lines) {
            double total = calculateTotal(lines);
            Order order = new Order(customerEmail, lines, total);
            repository.save(order);
            return order;
        }

        private double calculateTotal(List<OrderLine> lines) {
            double total = 0;
            for (OrderLine line : lines) {
                total += line.quantity * line.unitPrice;
            }
            return total;
        }
    }

    public static void main(String[] args) {
        OrderRepository repository = new OrderRepository();
        OrderService service = new OrderService(repository);

        List<OrderLine> lines = List.of(new OrderLine("Keyboard", 1, 79.99));
        Order order = service.placeOrder("alice@example.com", lines);
        System.out.println("Placed order total: " + order.total);
    }
}
```

```text
Repository: saved order for alice@example.com
Placed order total: 79.99
```

**Walkthrough:** `OrderService`'s constructor takes an `OrderRepository` and stores it in a field. `placeOrder` computes the total (the business rule that was tangled up with I/O in Level 0), builds an `Order`, hands it to `repository.save(order)`, and returns it. `OrderService` never touches a database directly, and never prints a receipt or sends an email — those belong to other layers.

**SE lens:** `calculateTotal` is now `private` — a detail internal to `OrderService`, invisible outside it, exactly like `savedOrders` was invisible outside `OrderRepository`. This is the same encapsulation idea from the Repository, reappearing here as a designed boundary rather than an accident: each layer only shows the outside world what it needs to, and hides how it does its job. `OrderService` receiving an already-constructed `OrderRepository` through its constructor (rather than creating one itself with `new OrderRepository()`) is the first appearance of **dependency injection** — Level 3 names and studies it properly; for now, just notice that `OrderService` never wrote the words `new OrderRepository()` anywhere in its own body.

## The Controller layer: the thin top

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    // Repeated from above, so this example runs on its own:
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

    static class Order {
        String customerEmail;
        List<OrderLine> lines;
        double total;
        Order(String customerEmail, List<OrderLine> lines, double total) {
            this.customerEmail = customerEmail;
            this.lines = lines;
            this.total = total;
        }
    }

    static class OrderRepository {
        private final List<Order> savedOrders = new ArrayList<>();
    
        void save(Order order) {
            savedOrders.add(order);
            System.out.println("Repository: saved order for " + order.customerEmail);
        }
    
        int count() {
            return savedOrders.size();
        }
    }

    static class OrderService {
        private final OrderRepository repository;
    
        OrderService(OrderRepository repository) {
            this.repository = repository;
        }
    
        Order placeOrder(String customerEmail, List<OrderLine> lines) {
            double total = calculateTotal(lines);
            Order order = new Order(customerEmail, lines, total);
            repository.save(order);
            return order;
        }
    
        private double calculateTotal(List<OrderLine> lines) {
            double total = 0;
            for (OrderLine line : lines) {
                total += line.quantity * line.unitPrice;
            }
            return total;
        }
    }


    // CONTROLLER: receives a request, delegates immediately, has NO business logic.
    static class OrderController {
        private final OrderService service;

        OrderController(OrderService service) {
            this.service = service;
        }

        String handlePlaceOrder(String customerEmail, List<OrderLine> lines) {
            Order order = service.placeOrder(customerEmail, lines);
            return "Order confirmed. Total: $" + order.total;
        }
    }

    public static void main(String[] args) {
        OrderRepository repository = new OrderRepository();
        OrderService service = new OrderService(repository);
        OrderController controller = new OrderController(service);

        List<OrderLine> lines = List.of(
            new OrderLine("Keyboard", 1, 79.99),
            new OrderLine("Mouse", 2, 24.50)
        );
        String response = controller.handlePlaceOrder("bob@example.com", lines);
        System.out.println(response);
    }
}
```

```text
Repository: saved order for bob@example.com
Order confirmed. Total: $128.99
```

**Walkthrough:** `OrderController.handlePlaceOrder` does exactly two things: call `service.placeOrder(...)` and format its result into a response string. It contains zero arithmetic and zero persistence code — if you deleted `OrderService` and `OrderRepository` entirely, `OrderController` would have nothing left to do, because it owns no logic of its own.

**CS lens:** This three-class chain — `OrderController` holds an `OrderService`, `OrderService` holds an `OrderRepository` — is a **composition** relationship (an object contains a reference to another object as a field), not inheritance. Each class is small enough to read completely in a few seconds, which is the actual, measurable benefit of layering: comprehension cost per class stays flat as the system grows, instead of one method accumulating every new requirement.

```check
A developer adds the discount maths inside `OrderController.handlePlaceOrder`. What goes wrong first?
- [x] Orders arriving by any other route (a batch import, a second API) get no discount, and testing the rule now needs a fake request :: Logic in the controller is logic only one entrance can reach.
- [ ] It doesn't compile :: It compiles fine. Layering is a rule people follow, not one Java enforces.
- [ ] Orders stop being saved :: Saving still works; the rule is just in the wrong place.
```

## What each layer can now do alone

```text
TESTABILITY, BEFORE AND AFTER:

  BEFORE (Level 0): placeOrder() did math + payment + save + email in one method.
    Testing the math required a real charge, a real save, a real email.

  AFTER (Level 1):
    OrderRepository — test save()/count() with no business logic involved at all.
    OrderService     — test placeOrder()'s total calculation by giving it a
                        repository (even a fake one — Level 9 does exactly this).
    OrderController   — test that it calls the service and formats a string;
                        it has no math to get wrong.
```

**SE lens:** This is the direct payoff of the layering, stated concretely rather than abstractly: each layer can now be tested by itself, because each layer has exactly one reason to change. This idea — a class should have exactly one reason to change — is the **Single Responsibility Principle**, the "S" in SOLID, and it is not a slogan; here it is the literal, mechanical reason `OrderService` can be tested without a database and `OrderRepository` can be tested without business rules.

## Challenge: three_layer_order_flow

Build the three layers of order placement. `OrderLine` and `Order` are given.

- `class OrderRepository`: `void save(Order order)` and `int count()`. It only stores.
- `class OrderService`: its constructor takes an `OrderRepository`. `Order placeOrder(String customerEmail, List<OrderLine> lines)` is where the rules live: a blank email or an empty list throws `IllegalArgumentException` and saves nothing. Otherwise it totals the lines (`quantity * unitPrice`), saves the order and returns it.
- `class OrderController`: its constructor takes an `OrderService`. `String handlePlaceOrder(...)` with the same parameters returns `"Order confirmed. Total: $128.99"` (two decimals, `Locale.ROOT`). When the service rejects the order, it returns `"Order rejected: "` followed by the exception's message. Turning an exception into a response is the controller's job; deciding is not.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The controller has a `try` around one call: `Order order = service.placeOrder(email, lines); return "Order confirmed. Total: $" + String.format(Locale.ROOT, "%.2f", order.total);`, with `catch (IllegalArgumentException e) { return "Order rejected: " + e.getMessage(); }`.
---
In the service, check both rules first, then compute, then `repository.save(order)`. Saving before checking would store an order the rules reject.
---
`email == null || email.isBlank()`, and `lines == null || lines.isEmpty()`.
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

class Order {
    final String customerEmail;
    final List<OrderLine> lines;
    final double total;

    Order(String customerEmail, List<OrderLine> lines, double total) {
        this.customerEmail = customerEmail;
        this.lines = lines;
        this.total = total;
    }
}

class OrderRepository {
    // TODO
}

class OrderService {
    // TODO
}

class OrderController {
    // TODO
}
```

```test
OrderRepository repository = new OrderRepository();
OrderController controller = new OrderController(new OrderService(repository));
assert controller.handlePlaceOrder("bob@example.com", List.of(new OrderLine("Keyboard", 1, 79.99), new OrderLine("Mouse", 2, 24.50))).equals("Order confirmed. Total: $128.99") && repository.count() == 1
assert controller.handlePlaceOrder("dave@example.com", List.of(new OrderLine("Gadget", 1, 5.0))).equals("Order confirmed. Total: $5.00") && repository.count() == 2
assert controller.handlePlaceOrder("eve@example.com", List.of()).startsWith("Order rejected: ") && controller.handlePlaceOrder(" ", List.of(new OrderLine("Pen", 1, 1))).startsWith("Order rejected: ") && repository.count() == 2
class Run { static boolean serviceAlone() { OrderRepository r = new OrderRepository(); Order o = new OrderService(r).placeOrder("a@b.c", List.of(new OrderLine("Pen", 3, 2.0))); return o.total == 6.0 && o.customerEmail.equals("a@b.c") && r.count() == 1; } static boolean throwsFromService() { try { new OrderService(new OrderRepository()).placeOrder("a@b.c", List.of()); return false; } catch (IllegalArgumentException e) { return true; } } }
assert Run.serviceAlone() && Run.throwsFromService()
assert new OrderRepository().count() == 0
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

class Order {
    final String customerEmail;
    final List<OrderLine> lines;
    final double total;

    Order(String customerEmail, List<OrderLine> lines, double total) {
        this.customerEmail = customerEmail;
        this.lines = lines;
        this.total = total;
    }
}

class OrderRepository {
    private final List<Order> savedOrders = new ArrayList<>();

    void save(Order order) {
        savedOrders.add(order);
    }

    int count() {
        return savedOrders.size();
    }
}

class OrderService {
    private final OrderRepository repository;

    OrderService(OrderRepository repository) {
        this.repository = repository;
    }

    Order placeOrder(String customerEmail, List<OrderLine> lines) {
        if (customerEmail == null || customerEmail.isBlank()) throw new IllegalArgumentException("customer email is required");
        if (lines == null || lines.isEmpty()) throw new IllegalArgumentException("an order needs at least one line");
        double total = 0;
        for (OrderLine line : lines) total += line.quantity * line.unitPrice;
        Order order = new Order(customerEmail, lines, total);
        repository.save(order);
        return order;
    }
}

class OrderController {
    private final OrderService service;

    OrderController(OrderService service) {
        this.service = service;
    }

    String handlePlaceOrder(String customerEmail, List<OrderLine> lines) {
        try {
            Order order = service.placeOrder(customerEmail, lines);
            return "Order confirmed. Total: $" + String.format(Locale.ROOT, "%.2f", order.total);
        } catch (IllegalArgumentException e) {
            return "Order rejected: " + e.getMessage();
        }
    }
}
```

## Challenge: order_history_layers

Add a feature through all three layers, each doing only its own part. `Order` (with `customerEmail` and `total`) is given.

- `OrderRepository`: `void save(Order order)` and `List<Order> findByCustomer(String email)`, in the order they were saved, or an empty list.
- `OrderService(OrderRepository)`: `Order placeOrder(String email, double total)` (a total of 0 or less throws `IllegalArgumentException`) and `double lifetimeSpend(String email)`, the sum of that customer's orders.
- `OrderController(OrderService)`: `String handleSpend(String email)` returns `"alice@example.com has spent $150.00 over 2 order(s)"`, or `"bob@example.com has no orders yet"`.

The controller needs a count as well as a sum, so the service also offers `int orderCount(String email)`. The controller never reaches past the service to the repository.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`findByCustomer`: loop over the saved orders and keep those whose `customerEmail.equals(email)`. Return a new list.
---
`lifetimeSpend` sums `findByCustomer(email)`; `orderCount` is its `size()`. Both live in the service, because "what counts as spend" is a rule.
---
The controller: `int n = service.orderCount(email); if (n == 0) return email + " has no orders yet"; return email + " has spent $" + String.format(Locale.ROOT, "%.2f", service.lifetimeSpend(email)) + " over " + n + " order(s)";`.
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

class OrderRepository {
    // TODO
}

class OrderService {
    // TODO
}

class OrderController {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
OrderRepository repo = new OrderRepository();
OrderService service = new OrderService(repo);
OrderController controller = new OrderController(service);
service.placeOrder("alice@example.com", 100); service.placeOrder("bob@example.com", 7.5); service.placeOrder("alice@example.com", 50);
assert repo.findByCustomer("alice@example.com").size() == 2 && repo.findByCustomer("alice@example.com").get(1).total == 50 && repo.findByCustomer("nobody").isEmpty()
assert service.lifetimeSpend("alice@example.com") == 150 && service.orderCount("bob@example.com") == 1 && service.lifetimeSpend("carol@example.com") == 0
assert controller.handleSpend("alice@example.com").equals("alice@example.com has spent $150.00 over 2 order(s)") && controller.handleSpend("bob@example.com").equals("bob@example.com has spent $7.50 over 1 order(s)")
assert controller.handleSpend("carol@example.com").equals("carol@example.com has no orders yet")
assert Check.throwsA(IllegalArgumentException.class, () -> service.placeOrder("x@y.z", 0)) && service.orderCount("x@y.z") == 0 && Arrays.stream(OrderController.class.getDeclaredFields()).noneMatch(f -> f.getType() == OrderRepository.class)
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

class OrderRepository {
    private final List<Order> orders = new ArrayList<>();

    void save(Order order) {
        orders.add(order);
    }

    List<Order> findByCustomer(String email) {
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

    Order placeOrder(String email, double total) {
        if (total <= 0) throw new IllegalArgumentException("total must be positive");
        Order order = new Order(email, total);
        repository.save(order);
        return order;
    }

    double lifetimeSpend(String email) {
        double sum = 0;
        for (Order o : repository.findByCustomer(email)) sum += o.total;
        return sum;
    }

    int orderCount(String email) {
        return repository.findByCustomer(email).size();
    }
}

class OrderController {
    private final OrderService service;

    OrderController(OrderService service) {
        this.service = service;
    }

    String handleSpend(String email) {
        int n = service.orderCount(email);
        if (n == 0) return email + " has no orders yet";
        return email + " has spent $" + String.format(Locale.ROOT, "%.2f", service.lifetimeSpend(email)) + " over " + n + " order(s)";
    }
}
```

## Challenge: cart_layers

Raw input from a form arrives as text. Turning text into numbers is the controller's job; the rules are the service's. `OrderLine` is given.

- `CartRepository`: `void add(OrderLine line)` and `List<OrderLine> all()`.
- `CartService(CartRepository)`: `void addItem(String product, int quantity, double unitPrice)`. A quantity outside 1–99 throws `IllegalArgumentException("quantity must be 1 to 99")`, and a negative price throws too. `double total()` adds up the cart.
- `CartController(CartService)`: `String handleAdd(String product, String quantityText, String priceText)`. On success it returns `"Added 2 x Mouse. Cart total: $49.00"`. Text that isn't a number returns `"Bad request: quantity and price must be numbers"`, and the service is never called. A rule the service rejects returns `"Rejected: "` plus its message.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
In the controller: `int qty; double price; try { qty = Integer.parseInt(quantityText.trim()); price = Double.parseDouble(priceText.trim()); } catch (NumberFormatException e) { return "Bad request: quantity and price must be numbers"; }`.
---
Then a second `try` around `service.addItem(...)` catches `IllegalArgumentException` for the `"Rejected: "` reply.
---
`NumberFormatException` is itself an `IllegalArgumentException`. Keep the two `try` blocks separate, so a parsing problem is never reported as a rejected rule.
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

class CartRepository {
    // TODO
}

class CartService {
    // TODO
}

class CartController {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } static String message(Runnable action) { try { action.run(); return ""; } catch (Throwable e) { return String.valueOf(e.getMessage()); } } }
CartRepository repo = new CartRepository();
CartController controller = new CartController(new CartService(repo));
assert controller.handleAdd("Mouse", "2", "24.50").equals("Added 2 x Mouse. Cart total: $49.00") && controller.handleAdd("Pad", " 1 ", "3").equals("Added 1 x Pad. Cart total: $52.00")
assert controller.handleAdd("Pen", "two", "1.00").equals("Bad request: quantity and price must be numbers") && controller.handleAdd("Pen", "2", "").equals("Bad request: quantity and price must be numbers") && repo.all().size() == 2
assert controller.handleAdd("Pen", "100", "1").equals("Rejected: quantity must be 1 to 99") && controller.handleAdd("Pen", "0", "1").equals("Rejected: quantity must be 1 to 99") && repo.all().size() == 2
assert Check.throwsA(IllegalArgumentException.class, () -> new CartService(new CartRepository()).addItem("Pen", 1, -0.5)) && controller.handleAdd("Pen", "1", "-1").startsWith("Rejected: ")
assert new CartService(new CartRepository()).total() == 0 && repo.all().get(0).productName.equals("Mouse")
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

class CartRepository {
    private final List<OrderLine> lines = new ArrayList<>();

    void add(OrderLine line) {
        lines.add(line);
    }

    List<OrderLine> all() {
        return new ArrayList<>(lines);
    }
}

class CartService {
    private final CartRepository repository;

    CartService(CartRepository repository) {
        this.repository = repository;
    }

    void addItem(String product, int quantity, double unitPrice) {
        if (quantity < 1 || quantity > 99) throw new IllegalArgumentException("quantity must be 1 to 99");
        if (unitPrice < 0) throw new IllegalArgumentException("price must not be negative");
        repository.add(new OrderLine(product, quantity, unitPrice));
    }

    double total() {
        double sum = 0;
        for (OrderLine line : repository.all()) sum += line.quantity * line.unitPrice;
        return sum;
    }
}

class CartController {
    private final CartService service;

    CartController(CartService service) {
        this.service = service;
    }

    String handleAdd(String product, String quantityText, String priceText) {
        int quantity;
        double price;
        try {
            quantity = Integer.parseInt(quantityText.trim());
            price = Double.parseDouble(priceText.trim());
        } catch (NumberFormatException e) {
            return "Bad request: quantity and price must be numbers";
        }
        try {
            service.addItem(product, quantity, price);
        } catch (IllegalArgumentException e) {
            return "Rejected: " + e.getMessage();
        }
        return "Added " + quantity + " x " + product + ". Cart total: $" + String.format(Locale.ROOT, "%.2f", service.total());
    }
}
```
