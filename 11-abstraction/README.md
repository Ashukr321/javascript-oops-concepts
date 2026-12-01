# Abstraction in JavaScript

Abstraction hides internal complexity and exposes only what callers need: a clear public interface over a private implementation.

## Hiding internal complexity

Abstraction is about "what it does", not "how it does it". A coffee machine has a button; you do not need to know how it heats water. In code, that means a small set of public methods while the details stay private. It works hand in hand with [encapsulation](../03-encapsulation/README.md): encapsulation is the mechanism (hiding data), abstraction is the design goal (a simple interface).

| Aspect        | Abstraction                                   | Encapsulation                                |
| ------------- | --------------------------------------------- | -------------------------------------------- |
| Question      | What should the outside world see?            | How do we protect the internals?             |
| Focus         | Design of the interface                       | Restricting access to state                  |
| JS tools      | Abstract base classes, small public APIs      | `#fields`, closures, getters/setters         |
| Example       | `machine.makeCoffee("Espresso")`              | `#waterLevel` cannot be touched              |

## Abstraction with a constructor function and closure

The pre-class approach: keep state in a local variable and expose only functions that close over it. This is the `BankAccount` from this folder's `index.js`.

```js
function BankAccount(owner, balance) {
  let _balance = balance; // hidden via closure

  this.owner = owner;

  this.deposit = function (amount) {
    if (amount <= 0) throw new Error("Deposit must be positive");
    _balance += amount;
    console.log(`Deposited ₹${amount}. New balance: ₹${_balance}`);
  };

  this.withdraw = function (amount) {
    if (amount > _balance) throw new Error("Insufficient funds");
    _balance -= amount;
    console.log(`Withdrew ₹${amount}. Remaining: ₹${_balance}`);
  };

  this.getBalance = function () {
    return _balance;
  };
}

const acc = new BankAccount("Ashutosh", 5000);
acc.deposit(1000); // Deposited ₹1000. New balance: ₹6000
acc.withdraw(2000); // Withdrew ₹2000. Remaining: ₹4000
console.log("Balance:", acc.getBalance()); // Balance: 4000
console.log(acc._balance); // undefined (truly hidden)
```

## Abstraction with a class and private members

With `#private` fields and methods, a class can expose one high-level method and hide every internal step.

```js
class CoffeeMachine {
  #waterLevel = 0;

  fillWater(ml) {
    this.#waterLevel += ml;
    console.log(`Water filled: ${this.#waterLevel}ml`);
  }

  makeCoffee(type) {
    if (this.#waterLevel < 200) {
      console.log("Not enough water! Fill at least 200ml.");
      return;
    }
    this.#heatWater();
    this.#brewCoffee(type);
    this.#waterLevel -= 200;
  }

  #heatWater() {
    console.log("Heating water internally...");
  }

  #brewCoffee(type) {
    console.log(`Brewing ${type} coffee...`);
  }
}

const machine = new CoffeeMachine();
machine.makeCoffee("Latte"); // Not enough water! Fill at least 200ml.
machine.fillWater(500); // Water filled: 500ml
machine.makeCoffee("Espresso");
// Heating water internally...
// Brewing Espresso coffee...
// machine.#heatWater(); // SyntaxError: private method
```

## Simulated abstract classes with new.target

JavaScript has no `abstract` keyword. You simulate one by checking `new.target` in the constructor: it holds the constructor that `new` was actually called with. If that is the base class itself, throw.

```js
class Shape {
  constructor(color) {
    if (new.target === Shape) {
      throw new Error("Shape is an abstract class. Cannot instantiate directly.");
    }
    this.color = color;
  }

  area() {
    throw new Error("Method area() must be implemented by subclass");
  }

  describe() {
    console.log(`This is a ${this.color} shape with area: ${this.area()}`);
  }
}

try {
  new Shape("green");
} catch (e) {
  console.log(e.message); // Shape is an abstract class. Cannot instantiate directly.
}
```

`new.target` is `undefined` when a function is called without `new`, so the same check also lets constructor functions detect a missing `new`.

## Abstract methods

An abstract method is a placeholder in the base class that throws until a subclass overrides it. `describe()` above is a concrete method that relies on the abstract `area()`; this is the template method pattern.

```js
class Circle extends Shape {
  constructor(color, radius) {
    super(color);
    this.radius = radius;
  }
  area() {
    return (Math.PI * this.radius ** 2).toFixed(2);
  }
}

class Rectangle extends Shape {
  constructor(color, w, h) {
    super(color);
    this.width = w;
    this.height = h;
  }
  area() {
    return this.width * this.height;
  }
}

new Circle("red", 7).describe(); // This is a red shape with area: 153.94
new Rectangle("blue", 5, 10).describe(); // This is a blue shape with area: 50

class Triangle extends Shape {} // forgot to implement area()
try {
  new Triangle("pink").describe();
} catch (e) {
  console.log(e.message); // Method area() must be implemented by subclass
}
```

The error only appears when the method is called. To fail earlier, check in the base constructor:

```js
class Repository {
  constructor() {
    if (new.target === Repository) throw new TypeError("Abstract class");
    for (const m of ["find", "save"]) {
      if (typeof this[m] !== "function") {
        throw new TypeError(`${new.target.name} must implement ${m}()`);
      }
    }
  }
}

class MemoryRepo extends Repository {
  #rows = [];
  find(id) {
    return this.#rows.find((r) => r.id === id);
  }
  save(row) {
    this.#rows.push(row);
  }
}

class BrokenRepo extends Repository {
  find() {}
}

const repo = new MemoryRepo();
repo.save({ id: 1, name: "Ashu" });
console.log(repo.find(1).name); // Ashu
try {
  new BrokenRepo();
} catch (e) {
  console.log(e.message); // BrokenRepo must implement save()
}
```

## Public interface vs private implementation

Callers should depend only on the interface. As long as the public methods keep their behaviour, the implementation can change freely, for example swapping `MemoryRepo` for a database repository without touching the code that calls `find` and `save`.

```js
function registerUser(repository, name) {
  repository.save({ id: Date.now(), name }); // knows only the interface
  return `Saved ${name}`;
}

console.log(registerUser(new MemoryRepo(), "Ravi")); // Saved Ravi
```

## Common interview questions

**Q: Does JavaScript have abstract classes?**
A: Not natively. You simulate them with a `new.target` check in the constructor and base methods that throw until overridden. TypeScript adds a real `abstract` keyword at compile time.

**Q: What is `new.target`?**
A: A meta-property available in functions and constructors. It is the constructor that `new` was invoked on (the subclass when called through `super`), or `undefined` when the function was called without `new`.

**Q: Abstraction vs encapsulation?**
A: Abstraction decides what to expose (a simple interface). Encapsulation enforces that the rest is hidden and protected. One is design, the other is mechanism.

**Q: How do you force subclasses to implement a method?**
A: Throw from the base implementation, or check `typeof this.method === "function"` in the base constructor so the error appears at construction time.

## Key takeaways

- Abstraction means exposing "what to do" while hiding "how it is done".
- Closures and `#private` members hide implementation details.
- `new.target === Base` blocks direct instantiation of an abstract class.
- Abstract methods throw until overridden; concrete base methods can call them (template method).
- Depend on interfaces, not implementations, so internals can change safely. Related: [polymorphism](../05-polymorphism/README.md).
