# Encapsulation in JavaScript

Encapsulation bundles data with the methods that use it and hides internal state so it can only change through a controlled public interface.

## Why encapsulate

Without encapsulation any code can put an object into an invalid state. With it, the object owns its rules: outside code asks, the object decides.

```js
const account = { balance: 100 };
account.balance = -5000; // nothing stops this
console.log(account.balance); // -5000
```

## Public properties and methods

Everything you put on `this` or in the class body without a `#` is public: readable and writable from anywhere.

```js
class Product {
  constructor(name, price) {
    this.name = name; // public
    this.price = price; // public
  }
  label() {
    return `${this.name}: Rs ${this.price}`; // public method
  }
}

const p = new Product("Pen", 10);
p.price = 0; // allowed, maybe not what we want
console.log(p.label()); // Pen: Rs 0
```

## Private fields with #field (ES2022)

A name starting with `#` is truly private: it only exists inside the class body. Accessing it outside is a `SyntaxError` at parse time, not a runtime `undefined`. Private methods (`#helper()`) work the same way.

```js
class BankAccount {
  #balance = 0;

  constructor(owner, initial) {
    this.owner = owner;
    this.#deposit(initial);
  }

  #deposit(amount) {
    if (amount <= 0) throw new RangeError("Deposit must be positive");
    this.#balance += amount;
  }

  deposit(amount) {
    this.#deposit(amount);
    return this.#balance;
  }

  getBalance() {
    return this.#balance;
  }
}

const acc = new BankAccount("Ashutosh", 5000);
console.log(acc.deposit(1000)); // 6000
console.log(acc.balance); // undefined (no public property)
console.log(Object.keys(acc)); // [ 'owner' ]
// acc.#balance; // SyntaxError: Private field '#balance' must be declared in an enclosing class
```

Use `#field in obj` to check whether an object has a private field (a reliable brand check):

```js
class Token {
  #secret = 1;
  static isToken(obj) {
    return #secret in obj;
  }
}
console.log(Token.isToken(new Token())); // true
console.log(Token.isToken({})); // false
```

## Getters: get prop() for controlled reads

A getter looks like a property to the caller but runs a function. Use it for computed values or read-only views of private state.

```js
class Circle {
  #radius;
  constructor(radius) {
    this.#radius = radius;
  }
  get radius() {
    return this.#radius;
  }
  get area() {
    return +(Math.PI * this.#radius ** 2).toFixed(2);
  }
}

const c = new Circle(7);
console.log(c.radius); // 7
console.log(c.area); // 153.94
c.radius = 100; // no setter: silently ignored here (TypeError in strict mode or ES modules)
console.log(c.radius); // 7
```

## Setters: set prop(val) for controlled writes

A setter runs when someone assigns to the property, so you can validate or transform the value.

```js
class Person {
  #age = 0;

  get age() {
    return this.#age;
  }

  set age(value) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`Invalid age: ${value}`);
    }
    this.#age = value;
  }
}

const person = new Person();
person.age = 25;
console.log(person.age); // 25

try {
  person.age = -3;
} catch (e) {
  console.log(e.message); // Invalid age: -3
}
console.log(person.age); // 25 (unchanged)
```

## Closure-based privacy (the old way)

Before `#fields`, privacy came from closures: variables declared inside a function are invisible outside it, but the functions created there can still use them. The [abstraction](../11-abstraction/README.md) notes use this same `BankAccount` idea.

```js
function createCounter() {
  let count = 0; // private via closure

  return {
    increment() {
      return ++count;
    },
    reset() {
      count = 0;
    },
    get value() {
      return count;
    },
  };
}

const counter = createCounter();
counter.increment();
counter.increment();
console.log(counter.value); // 2
console.log(counter.count); // undefined
```

## The underscore convention

`_name` is only a naming convention meaning "please do not touch". It is not private at all.

```js
class Legacy {
  constructor() {
    this._secret = 42;
  }
}
console.log(new Legacy()._secret); // 42 (fully accessible)
```

## Comparing privacy techniques

| Technique           | Truly private | Shared methods on prototype | Works with `JSON.stringify` | Notes                                   |
| ------------------- | ------------- | --------------------------- | --------------------------- | --------------------------------------- |
| `_underscore`       | No            | Yes                         | Included                    | Convention only                         |
| Closure             | Yes           | No (methods per object)     | Excluded                    | Works everywhere, more memory           |
| `WeakMap`           | Yes           | Yes                         | Excluded                    | Pre-ES2022 pattern, see [advanced](../07-advanced/README.md) |
| `#field`            | Yes           | Yes                         | Excluded                    | Modern default; hard error on misuse    |

## Common interview questions

**Q: What is encapsulation?**
A: Grouping data and the behaviour that operates on it into one unit, and restricting direct access to internal state so it changes only through defined methods.

**Q: Are `#private` fields inherited by subclasses?**
A: The field exists on subclass instances, but subclass code cannot access it by name. Only code written inside the declaring class body can read `#field`.

**Q: Getter/setter vs a plain method like `getAge()`?**
A: Both work. Accessors keep property syntax (`p.age = 5`) while running validation, so you can turn a plain property into a guarded one without changing callers.

**Q: How did people make private members before ES2022?**
A: With closures (constructor or factory function scope) or a module-level `WeakMap` keyed by the instance.

**Q: Can you get around a closure or `#field` with reflection?**
A: No. `Object.keys`, `Reflect.ownKeys` and `JSON.stringify` do not see them. That is the difference from `_underscore`.

## Key takeaways

- Public members are anything on `this` or the prototype without `#`.
- `#field` and `#method()` are enforced by the language; misuse is a `SyntaxError`.
- Getters give read access and computed values; setters validate writes.
- Closures were the pre-class way to get privacy and are still used in factory functions and the module pattern.
- `_underscore` is a hint, not protection.
