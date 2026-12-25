---
series: oop-design
level: 0
title: What Object-Oriented Design Is
lang: javascript
---

# What Object-Oriented Design Is

Object-oriented programming is often taught as "objects have data and methods." That is a description of syntax, not of design. The design question is: which things should be objects, what should each object know, and how should they communicate?

Object-oriented design (OOD) is a set of principles and practices for organising programs around objects that model real-world or conceptual entities. Done well, it produces code where each piece of the system has a clear responsibility, where change is localised to the piece that owns it, and where the system is easy to extend without modifying existing code. Done poorly, it produces a tangle of objects that all depend on each other, where changing anything requires changing everything. By the end of this lesson you will understand the value proposition of OOD and the four fundamental concepts it builds on.

## The problem OOD solves

```text
PROGRAMS WITHOUT OOD (procedural spaghetti):

  // All data is global or passed everywhere
  let userName = ''
  let userEmail = ''
  let userBalance = 0
  let cartItems = []
  let cartTotal = 0

  function updateCart(item) {
    cartItems.push(item)
    cartTotal += item.price
    // but also needs to check userBalance...
    // and also needs to notify the user...
    // and also needs to update the database...
    // ONE FUNCTION does everything
  }

  Problems:
    → Any code anywhere can modify userName, cartTotal, etc. (no ownership)
    → Changing how the cart works requires hunting through every function
    → Adding a new type of user requires changing many functions
    → Testing is hard — functions depend on global state
```

```text
PROGRAMS WITH OOD:

  class User {
    // Owns: name, email, balance
    // Knows how to: verify payment ability, describe itself
  }

  class Cart {
    // Owns: items, discount
    // Knows how to: add/remove items, calculate total
  }

  class Order {
    // Owns: items, user, status
    // Knows how to: place itself, be fulfilled
  }

  Benefits:
    → Each object owns its data and the operations on it
    → Changing cart behaviour only touches Cart
    → New user types can extend User without changing Cart or Order
    → Each class can be tested independently
```

## The four pillars of OOD

```text
1. ENCAPSULATION
   Bundle data (fields) with the operations that work on that data (methods).
   Hide internal state from external code — only expose what callers need.
   Why: changes to internal representation don't break callers.

2. INHERITANCE
   A class can extend another class, gaining its fields and methods.
   Why: model "is-a" relationships; avoid duplicating shared behaviour.
   Risk: overused inheritance creates deep hierarchies that are hard to change.

3. POLYMORPHISM
   Different objects can respond to the same interface in different ways.
   A Payment can be a CreditCard, BankTransfer, or CryptoWallet —
   all respond to .process(), each with different logic.
   Why: callers don't need to know the specific type; they just call the method.

4. ABSTRACTION
   Hide implementation details behind an interface.
   Callers interact with what an object DOES, not how it does it.
   Why: you can change the implementation (e.g., swap the database) without
   breaking callers, as long as the interface is preserved.
```

## Encapsulation in practice

```javascript
// WITHOUT encapsulation: caller manipulates internal state directly
const rawAccount = { balance: 1000, transactions: [] }
rawAccount.balance -= 200   // caller directly mutates internal state
rawAccount.transactions.push({ amount: -200, type: 'debit' })   // must also know to do this
// Problem: if the rule changes (minimum balance check), it must be enforced everywhere

// WITH encapsulation: the object owns its state and enforces its rules
class BankAccount {
  #balance         // private field — not accessible outside the class
  #transactions

  constructor(initialBalance) {
    this.#balance = initialBalance
    this.#transactions = []
  }

  debit(amount) {
    if (amount > this.#balance) throw new Error('Insufficient funds')
    this.#balance -= amount
    this.#transactions.push({ amount: -amount, type: 'debit', at: new Date() })
  }

  get balance() { return this.#balance }
  get transactionHistory() { return [...this.#transactions] }   // defensive copy
}

const account = new BankAccount(1000)
account.debit(200)
console.log(account.balance)   // 800
// account.#balance = 5000    // SyntaxError: private field
```

**What this shows:**

```text
WHAT ENCAPSULATION ACHIEVES:
  → The minimum-balance rule lives in ONE place (the debit method)
  → The caller cannot set account.balance directly
  → The transactions array cannot be mutated from outside (defensive copy)
  → When the rule changes, only BankAccount changes
```

**CS lens:** Private fields (`#balance`) are a language-enforced encapsulation boundary. The JavaScript engine enforces the access restriction at the bytecode level — there is no way to read `#balance` from outside the class except through the getter. This is **information hiding** at the language level: the implementation detail (how balance is stored) is hidden from callers; only the contract (you can read the balance, you can debit within limits) is visible. Every module system, package boundary, and API is applying the same principle at a different granularity.

```check
What is the main benefit of keeping `balance` private behind `deposit` and `withdraw`?
- [x] Every change goes through methods that enforce the rules, so the balance can't become invalid :: No code anywhere can set `balance = -500`; the class guarantees its own invariants.
- [ ] It makes the code run faster :: Encapsulation is about correctness and change, not speed.
- [ ] It hides the balance from the user interface :: The getter still shows it; only writing is controlled.
```

```check
`processOrder(order, payment)` calls `payment.process(amount)`. You add a gift-card payment type. What changes?
- [x] Only a new `GiftCardPayment` class with a `process` method :: `processOrder` depends on the method, not the type: that's polymorphism.
- [ ] `processOrder`, to add a branch for gift cards :: That's the `switch`-on-type design polymorphism replaces.
- [ ] Every existing payment class :: They don't know the new one exists.
```

## Polymorphism in practice

```javascript
// Three payment types with different implementations, same interface
class CreditCardPayment {
  constructor(cardNumber, cvv) {
    this.cardNumber = cardNumber
    this.cvv = cvv
  }

  async process(amount) {
    return await stripe.charge({ amount, card: this.cardNumber, cvv: this.cvv })
  }
}

class BankTransferPayment {
  constructor(routingNumber, accountNumber) {
    this.routingNumber = routingNumber
    this.accountNumber = accountNumber
  }

  async process(amount) {
    return await ach.initiate({ amount, routing: this.routingNumber, account: this.accountNumber })
  }
}

class WalletPayment {
  constructor(walletAddress) {
    this.walletAddress = walletAddress
  }

  async process(amount) {
    return await cryptoGateway.send({ amount, to: this.walletAddress })
  }
}

// The caller does not care which type of payment it is:
async function processOrder(order, payment) {
  const result = await payment.process(order.total)   // polymorphic call
  if (result.success) order.markPaid()
}

// Works with any payment type:
await processOrder(order, new CreditCardPayment('4111...', '123'))
await processOrder(order, new BankTransferPayment('021000021', '123456789'))
await processOrder(order, new WalletPayment('0x742d35Cc6...'))
```

**What this shows:**

```text
WHAT POLYMORPHISM ACHIEVES:
  → processOrder() works with any payment type — past, present, and future
  → Adding a new payment type doesn't require changing processOrder()
  → Each payment type can be tested in isolation
  → The order processing logic is decoupled from payment implementation details
```

**SE lens:** The power of polymorphism is not in the three current payment types — it is in the fourth, fifth, and sixth payment types you will add later. When `processOrder` is written against the interface (`.process(amount)`) rather than against specific types (checking `if payment instanceof CreditCard`), adding a new payment type is a pure addition — no existing code changes. This is the **open/closed principle**: open for extension, closed for modification. Every plugin system, every event system, and every strategy pattern is polymorphism applied at different scales.

**Common mistakes:**
- Over-encapsulating simple data objects — not everything needs to be a class. A plain object `{ name: 'Alice', email: '...' }` is fine for data that is just passed around. Classes add value when they own behaviour and enforce invariants.
- Using inheritance where composition would be better — extending a class to add one method is usually wrong. Prefer composition: pass the thing you need as a dependency, or implement the interface without inheriting the full parent.
- Using `instanceof` checks instead of polymorphism — `if (payment instanceof CreditCard)` in the caller means the caller knows about specific types. This defeats polymorphism. The type-specific logic belongs in the type itself.

**Debug tip:** When an OO design is getting complicated, draw it. A box per class, an arrow per dependency. If arrows cross in every direction, the design has too much coupling — objects depend on too many other objects. The goal is a design where arrows flow in one direction: high-level classes depend on abstractions; low-level classes implement them.

## Challenge: oop_concepts

Write a `BankAccount` class that protects its own rules.

- `new BankAccount(owner, openingBalance = 0)`: the opening balance must be a number, zero or more, else `RangeError('Opening balance must be zero or more')`. `owner` is a public field.
- `deposit(amount)` and `withdraw(amount)`: the amount must be a positive number (`'10'` is not), else `RangeError('Amount must be a positive number')`. Withdrawing more than the balance throws `Error('Insufficient funds')` and changes nothing.
- `balance`: a getter. Store the balance in a **private field** (`#balance`), so `account.balance = 1000000` can't change it and it doesn't show up in `Object.keys` or `JSON.stringify`.
- `history()`: the transactions so far, as `{ type: 'deposit' | 'withdrawal', amount }`, returned as a **copy**: changing the returned array or its objects must not change the account.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Declare private fields at the top of the class body: `#balance` and `#history = []`. Only methods inside the class can touch them.
---
`get balance() { return this.#balance }`, with no setter, makes the property read-only from outside.
---
`history()` must copy the objects too: `this.#history.map((entry) => ({ ...entry }))`.
```

```challenge javascript
class BankAccount {
  // private balance, deposit, withdraw, balance getter, history()
}
```

```test
const errorOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const account = new BankAccount('Ada', 100)
account.deposit(50); account.withdraw(30)
assert account.balance === 120 && account.owner === 'Ada'
assert errorOf(() => account.withdraw(500)) === 'Insufficient funds' && account.balance === 120
assert errorOf(() => account.deposit(-5)) === 'Amount must be a positive number' && errorOf(() => account.deposit('10')) === 'Amount must be a positive number' && account.balance === 120
errorOf(() => { account.balance = 1000000 })
assert account.balance === 120 && !/120/.test(JSON.stringify(account)) && Object.keys(account).join() === 'owner'
const log = account.history(); log.push({ type: 'deposit', amount: 1000000 }); log[0].amount = 0
assert account.history().length === 2 && account.history()[0].amount === 50 && account.history()[1].type === 'withdrawal'
assert errorOf(() => new BankAccount('Bo', -1)) === 'Opening balance must be zero or more' && new BankAccount('Cy').balance === 0
```

```solution
class BankAccount {
  #balance
  #history = []

  constructor(owner, openingBalance = 0) {
    if (!Number.isFinite(openingBalance) || openingBalance < 0) {
      throw new RangeError('Opening balance must be zero or more')
    }
    this.owner = owner
    this.#balance = openingBalance
  }

  get balance() {
    return this.#balance
  }

  deposit(amount) {
    BankAccount.#checkAmount(amount)
    this.#balance += amount
    this.#history.push({ type: 'deposit', amount })
  }

  withdraw(amount) {
    BankAccount.#checkAmount(amount)
    if (amount > this.#balance) throw new Error('Insufficient funds')
    this.#balance -= amount
    this.#history.push({ type: 'withdrawal', amount })
  }

  history() {
    return this.#history.map((entry) => ({ ...entry }))
  }

  static #checkAmount(amount) {
    if (!Number.isFinite(amount) || amount <= 0) throw new RangeError('Amount must be a positive number')
  }
}
```

## Challenge: polymorphic_checkout

Write two payment classes with the same method, and a `checkout` that never asks which one it has.

- `new CardPayment(last4)`: `charge(amount)` returns `'card ending 4242 charged 30.00'`.
- `new GiftCardPayment(code, balance)`: `charge(amount)` takes the amount off a private balance and returns `'gift card GIFT-1 charged 30.00, 20.00 left'`; more than the balance throws `Error('Gift card balance too low')`.
- `checkout(cart, payment)`: totals the cart (`price * quantity`), rounds to cents, and returns `payment.charge(total)`.

The tests pay with a class you've never seen, so `checkout` must work with **any** object that has `charge`. They also read `checkout`'s source: no `instanceof`, `typeof`, `.type`, `constructor` or `switch`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Each class owns its behaviour: the card formats its own message, the gift card checks and reduces its own balance.
---
`checkout` is two lines: compute the total with `reduce`, then `return payment.charge(Math.round(total * 100) / 100)`.
---
`amount.toFixed(2)` gives the two decimals in the messages.
```

```challenge javascript
class CardPayment {
  // charge(amount)
}

class GiftCardPayment {
  // charge(amount), with a private balance
}

function checkout(cart, payment) {
  // total the cart, then charge the payment
}
```

```test
const errorOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const cart = [{ price: 12.5, quantity: 2 }, { price: 5, quantity: 1 }]
assert checkout(cart, new CardPayment('4242')) === 'card ending 4242 charged 30.00'
const gift = new GiftCardPayment('GIFT-1', 50)
assert checkout(cart, gift) === 'gift card GIFT-1 charged 30.00, 20.00 left' && errorOf(() => checkout(cart, gift)) === 'Gift card balance too low'
class CryptoPayment { charge(amount) { return `crypto ${amount}` } }
assert checkout([{ price: 0.1, quantity: 3 }], new CryptoPayment()) === 'crypto 0.3'
assert !/instanceof|\.type|typeof|constructor|switch/.test(checkout.toString()) && checkout([], new CardPayment('1111')) === 'card ending 1111 charged 0.00'
```

```solution
class CardPayment {
  constructor(last4) {
    this.last4 = last4
  }

  charge(amount) {
    return `card ending ${this.last4} charged ${amount.toFixed(2)}`
  }
}

class GiftCardPayment {
  #balance

  constructor(code, balance) {
    this.code = code
    this.#balance = balance
  }

  charge(amount) {
    if (amount > this.#balance) throw new Error('Gift card balance too low')
    this.#balance -= amount
    return `gift card ${this.code} charged ${amount.toFixed(2)}, ${this.#balance.toFixed(2)} left`
  }
}

function checkout(cart, payment) {
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  return payment.charge(Math.round(total * 100) / 100)
}
```
