# Advanced OOP Patterns in JavaScript

Advanced object techniques that combine classes, prototypes and the meta-programming APIs: iterators, descriptors, proxies, private state and type conversion.

## Iterable classes with Symbol.iterator

An object is iterable if it has a `[Symbol.iterator]` method returning an iterator. A generator method is the shortest way to write one. Once iterable, the object works with `for...of`, spread, destructuring and `Array.from`.

```js
class Range {
  constructor(start, end, step = 1) {
    Object.assign(this, { start, end, step });
  }
  *[Symbol.iterator]() {
    for (let n = this.start; n <= this.end; n += this.step) yield n;
  }
}

const r = new Range(1, 9, 2);
console.log([...r]); // [ 1, 3, 5, 7, 9 ]
for (const n of new Range(1, 3)) console.log(n); // 1, 2, 3
const [first, second] = r;
console.log(first, second); // 1 3
```

The same protocol written by hand, to show what a generator does for you:

```js
class Countdown {
  constructor(from) {
    this.from = from;
  }
  [Symbol.iterator]() {
    let current = this.from;
    return {
      next: () => (current >= 0 ? { value: current--, done: false } : { value: undefined, done: true }),
    };
  }
}
console.log(Array.from(new Countdown(3))); // [ 3, 2, 1, 0 ]
```

## Getters on prototypes

Class getters are defined once on `ClassName.prototype` as accessor properties, not copied to instances. That means they are inherited, overridable, and do not appear in `Object.keys` or `JSON.stringify`.

```js
class Rect {
  constructor(w, h) {
    this.w = w;
    this.h = h;
  }
  get area() {
    return this.w * this.h;
  }
}

const rect = new Rect(3, 4);
console.log(rect.area); // 12
console.log(Object.hasOwn(rect, "area")); // false
console.log(typeof Object.getOwnPropertyDescriptor(Rect.prototype, "area").get); // function
console.log(JSON.stringify(rect)); // {"w":3,"h":4}

class Square extends Rect {
  get area() {
    return `${super.area} (square)`;
  }
}
console.log(new Square(2, 2).area); // 4 (square)
```

## Object.defineProperty and property descriptors

Every property has a descriptor. Data properties have `value` and `writable`; accessor properties have `get` and `set`. Both have `enumerable` and `configurable`. Properties created by `defineProperty` default all flags to `false`.

| Flag           | Meaning when `false`                                         | Default via `=` | Default via `defineProperty` |
| -------------- | ------------------------------------------------------------ | --------------- | ---------------------------- |
| `writable`     | Value cannot be reassigned                                   | `true`          | `false`                      |
| `enumerable`   | Hidden from `for...in`, `Object.keys`, spread, JSON          | `true`          | `false`                      |
| `configurable` | Cannot delete it or change its flags (except writable to false) | `true`       | `false`                      |

```js
const config = {};
Object.defineProperty(config, "apiVersion", { value: "v2", enumerable: true });
Object.defineProperty(config, "secret", { value: "xyz" }); // non-enumerable, read-only

config.apiVersion = "v3"; // ignored (TypeError in strict mode)
console.log(config.apiVersion); // v2
console.log(Object.keys(config)); // [ 'apiVersion' ]
console.log(config.secret); // xyz

console.log(Object.getOwnPropertyDescriptor(config, "apiVersion"));
// { value: 'v2', writable: false, enumerable: true, configurable: false }

const temp = { c: 25 };
Object.defineProperty(temp, "f", {
  get() {
    return this.c * 1.8 + 32;
  },
  enumerable: false,
});
console.log(temp.f); // 77
```

## Proxy and Reflect for objects

A `Proxy` wraps an object and intercepts operations (get, set, has, deleteProperty and more) through "traps". `Reflect` has one method per trap that performs the default behaviour, so traps can add logic and then forward.

```js
function createValidated(target) {
  return new Proxy(target, {
    set(obj, key, value, receiver) {
      if (key === "age" && (!Number.isInteger(value) || value < 0)) {
        throw new TypeError(`Invalid age: ${value}`);
      }
      return Reflect.set(obj, key, value, receiver);
    },
    get(obj, key, receiver) {
      if (!(key in obj)) return `<no ${String(key)}>`;
      return Reflect.get(obj, key, receiver);
    },
    deleteProperty(obj, key) {
      if (key === "id") return false; // refuse
      return Reflect.deleteProperty(obj, key);
    },
  });
}

const person = createValidated({ id: 1, name: "Ashu" });
person.age = 25;
console.log(person.age); // 25
console.log(person.email); // <no email>
try {
  person.age = -1;
} catch (e) {
  console.log(e.message); // Invalid age: -1
}
console.log(delete person.id); // false (TypeError in strict mode)
```

Proxies power reactivity systems (Vue 3), validation layers and mock objects. They have a performance cost, so use them at boundaries, not in hot loops.

## WeakMap-based privacy

Before `#fields`, a module-level `WeakMap` keyed by the instance gave real privacy with shared prototype methods. Entries are garbage-collected when the instance is, so it does not leak memory.

```js
const _balance = new WeakMap();

class Wallet {
  constructor(amount) {
    _balance.set(this, amount);
  }
  spend(n) {
    const b = _balance.get(this);
    if (n > b) throw new Error("Insufficient funds");
    _balance.set(this, b - n);
    return b - n;
  }
}

const w = new Wallet(500);
console.log(w.spend(200)); // 300
console.log(Object.keys(w), JSON.stringify(w)); // [] {}
```

## Private static members

`static #x` is private to the class itself and only reachable through the class name inside its body. Combined with a `static {}` initialisation block, it gives class-level hidden state.

```js
class IdGenerator {
  static #next = 1;
  static #prefix;

  static {
    IdGenerator.#prefix = "USR"; // runs once when the class is defined
  }

  static create() {
    return `${IdGenerator.#prefix}-${IdGenerator.#next++}`;
  }
}

console.log(IdGenerator.create()); // USR-1
console.log(IdGenerator.create()); // USR-2
console.log(IdGenerator.next); // undefined
```

Use the class name rather than `this` inside private static methods: `this` would be a subclass when called as `Sub.create()`, and subclasses do not have the parent's private static fields.

## Class fields vs prototype methods

An arrow function in a class field is created per instance and captures `this` lexically, so it survives being detached (event handlers, callbacks). A normal method is shared on the prototype but loses `this` when detached. See [the this keyword](../09-this%20keywords/README.md).

```js
class Button {
  label = "Save";
  handleField = () => `clicked ${this.label}`; // own property, bound
  handleMethod() {
    return `clicked ${this?.label}`; // on prototype, unbound
  }
}

const b1 = new Button();
const b2 = new Button();
const { handleField, handleMethod } = b1;
console.log(handleField()); // clicked Save
console.log(handleMethod()); // clicked undefined (this is undefined)
console.log(b1.handleField === b2.handleField); // false (one per instance)
console.log(b1.handleMethod === b2.handleMethod); // true (shared)
```

| Aspect              | Prototype method      | Arrow class field          |
| ------------------- | --------------------- | -------------------------- |
| Memory              | One shared copy       | One copy per instance      |
| `this` when detached| Lost                  | Always the instance        |
| Overridable / `super`| Yes                  | Awkward (no `super.field`) |
| Visible in `Object.keys` | No               | Yes                        |

## toString and Symbol.toPrimitive

JavaScript converts objects to primitives with `Symbol.toPrimitive` if present, otherwise `valueOf` / `toString`. The hint is `"string"`, `"number"` or `"default"` (used by `+` and `==`). `Symbol.toStringTag` customises `Object.prototype.toString`.

```js
class Money {
  constructor(amount, currency) {
    this.amount = amount;
    this.currency = currency;
  }
  [Symbol.toPrimitive](hint) {
    if (hint === "number") return this.amount;
    return `${this.amount.toFixed(2)} ${this.currency}`;
  }
  get [Symbol.toStringTag]() {
    return "Money";
  }
}

const price = new Money(99.5, "INR");
console.log(`${price}`); // 99.50 INR
console.log(+price); // 99.5
console.log(price * 2); // 199
console.log(price + "!"); // 99.50 INR! (hint "default")
console.log(Object.prototype.toString.call(price)); // [object Money]

class Tag {
  toString() {
    return "<tag>";
  }
}
console.log(`${new Tag()}`); // <tag>
```

## Common interview questions

**Q: How do you make a custom class work with `for...of`?**
A: Implement `[Symbol.iterator]()` returning an object with a `next()` method, or write it as a generator method `*[Symbol.iterator]()`.

**Q: What are the default descriptor flags for `Object.defineProperty`?**
A: `writable`, `enumerable` and `configurable` all default to `false`, unlike normal assignment where they are all `true`.

**Q: Why use `Reflect` inside Proxy traps?**
A: It performs the original operation with the correct receiver and return value, so getters, setters and inheritance keep working.

**Q: `WeakMap` privacy vs `#fields`?**
A: Both are truly private. `#fields` are built into the language and faster; `WeakMap` works in older engines and allows friend-like sharing within a module.

**Q: Arrow function class field or prototype method?**
A: Use prototype methods by default. Use arrow fields when the method will be passed as a callback and needs a stable `this`.

## Key takeaways

- `Symbol.iterator` makes any class work with the iteration syntax.
- Class getters live on the prototype as accessor descriptors.
- `defineProperty` gives fine control over writable, enumerable and configurable.
- `Proxy` intercepts operations; `Reflect` forwards them correctly.
- `WeakMap`, `#private` and `static #private` all provide real privacy.
- `Symbol.toPrimitive` controls how an object becomes a string or number.
