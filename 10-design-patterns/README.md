# Design Patterns in JavaScript

Design patterns are proven solutions to common object design problems; Factory, Singleton, Observer, Module and Strategy cover most daily needs.

## Factory pattern

A factory is a function (or static method) that creates and returns objects, hiding which concrete type or setup is used. Callers ask for "a user" and do not need `new` or class names.

```js
function createUser(name, role = "viewer") {
  const permissions = {
    admin: ["read", "write", "delete"],
    editor: ["read", "write"],
    viewer: ["read"],
  };

  return {
    name,
    role,
    can(action) {
      return permissions[role].includes(action);
    },
  };
}

const admin = createUser("Ashu", "admin");
const guest = createUser("Ravi");
console.log(admin.can("delete")); // true
console.log(guest.can("write")); // false
```

A class-based factory can pick a subclass at runtime:

```js
class Car {
  wheels = 4;
}
class Bike {
  wheels = 2;
}

class VehicleFactory {
  static #types = { car: Car, bike: Bike };
  static create(type) {
    const Type = VehicleFactory.#types[type];
    if (!Type) throw new Error(`Unknown vehicle: ${type}`);
    return new Type();
  }
}

console.log(VehicleFactory.create("bike").wheels); // 2
```

## Singleton pattern

A singleton guarantees one shared instance, for things like a config store or a connection pool. In modern JavaScript the simplest singleton is a module export, because a module runs only once. The class version returns the cached instance from the constructor.

```js
class Database {
  static #instance = null;

  constructor(url) {
    if (Database.#instance) return Database.#instance;
    this.url = url;
    this.connectedAt = Date.now();
    Database.#instance = this;
  }

  static getInstance(url) {
    return new Database(url);
  }
}

const db1 = new Database("mongodb://localhost");
const db2 = Database.getInstance("mongodb://other");
console.log(db1 === db2); // true
console.log(db2.url); // mongodb://localhost

// Module singleton (in its own file):
// export const config = Object.freeze({ apiUrl: "/api" });
```

Singletons are global state in disguise: they make tests harder because state leaks between them. Prefer passing dependencies in when you can.

## Observer pattern

A subject keeps a list of subscribers and notifies them when something happens. It decouples the code that produces events from the code that reacts. Node's `EventEmitter` and the DOM's `addEventListener` are observers.

```js
class EventBus {
  #listeners = new Map();

  on(event, fn) {
    if (!this.#listeners.has(event)) this.#listeners.set(event, new Set());
    this.#listeners.get(event).add(fn);
    return () => this.#listeners.get(event).delete(fn); // unsubscribe
  }

  emit(event, payload) {
    for (const fn of this.#listeners.get(event) ?? []) fn(payload);
  }
}

const bus = new EventBus();
const off = bus.on("order", (o) => console.log(`Email: order ${o.id} placed`));
bus.on("order", (o) => console.log(`Stock: reduce ${o.qty}`));

bus.emit("order", { id: 101, qty: 2 });
// Email: order 101 placed
// Stock: reduce 2

off();
bus.emit("order", { id: 102, qty: 1 });
// Stock: reduce 1
```

## Module pattern

The module pattern uses an IIFE (immediately invoked function expression) and a closure to create private state with a public API. It was the standard before ES modules and is the same closure privacy shown in [encapsulation](../03-encapsulation/README.md).

```js
const CartModule = (function () {
  const items = []; // private

  function total() {
    return items.reduce((sum, i) => sum + i.price, 0);
  }

  return {
    add(name, price) {
      items.push({ name, price });
    },
    total,
    count: () => items.length,
  };
})();

CartModule.add("Book", 300);
CartModule.add("Pen", 20);
console.log(CartModule.total()); // 320
console.log(CartModule.count()); // 2
console.log(CartModule.items); // undefined
```

With ES modules, anything not exported is already private to the file, so `export` plays the role of the returned object.

## Strategy pattern

Strategy puts interchangeable algorithms behind one interface and lets you swap them at runtime instead of growing an `if/else` chain. It is [polymorphism](../05-polymorphism/README.md) through composition.

```js
const shippingStrategies = {
  standard: (weight) => 40 + weight * 10,
  express: (weight) => 100 + weight * 20,
  free: () => 0,
};

class Checkout {
  constructor(strategy = shippingStrategies.standard) {
    this.strategy = strategy;
  }
  setStrategy(strategy) {
    this.strategy = strategy;
  }
  shippingCost(weight) {
    return this.strategy(weight);
  }
}

const checkout = new Checkout();
console.log(checkout.shippingCost(2)); // 60
checkout.setStrategy(shippingStrategies.express);
console.log(checkout.shippingCost(2)); // 140
checkout.setStrategy(shippingStrategies.free);
console.log(checkout.shippingCost(2)); // 0
```

## Choosing a pattern

| Pattern   | Problem it solves                              | Typical JS example                       | Watch out for                      |
| --------- | ---------------------------------------------- | ---------------------------------------- | ---------------------------------- |
| Factory   | Creation logic or type choice is complex       | `createUser()`, `document.createElement` | Factories that grow huge switches  |
| Singleton | Exactly one shared instance                    | Config, logger, DB pool                  | Hidden global state, test leakage  |
| Observer  | Many parts react to one event                  | `EventEmitter`, DOM events               | Forgetting to unsubscribe (leaks)  |
| Module    | Private state with a public API                | IIFE, ES modules                         | Overkill when ES modules exist     |
| Strategy  | Swap an algorithm at runtime                   | Sort comparators, payment methods        | Too many tiny strategies           |

## Common interview questions

**Q: How do you implement a singleton in JavaScript?**
A: Export an instance from an ES module (modules are evaluated once), or have the class store its instance in a static private field and return it from the constructor or a `getInstance()` method.

**Q: Observer vs Pub/Sub?**
A: In Observer, subscribers register directly with the subject. In Pub/Sub, a broker or channel sits in between so publishers and subscribers never know about each other. The `EventBus` above is a simple broker.

**Q: Factory function vs class?**
A: Factories need no `new`, can return any type, and get privacy via closures. Classes share methods on the prototype (less memory) and support `instanceof` and `extends`.

**Q: How does Strategy differ from inheritance-based polymorphism?**
A: Strategy swaps behaviour by composition at runtime on the same object; inheritance fixes behaviour per subclass when the object is created.

## Key takeaways

- Factory: hide creation details behind a function or static method.
- Singleton: one instance; in JS, a module export is usually enough.
- Observer: subscribe and notify; always provide a way to unsubscribe.
- Module: closures for privacy; ES modules give it to you natively.
- Strategy: pass behaviour in as a function or object and swap it freely.
- Patterns combine well with [mixins and composition](../12-mixins-composition/README.md).
