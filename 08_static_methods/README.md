# Static Methods and Properties

Static members belong to the class itself rather than to instances, which makes them ideal for utilities, shared counters, configuration and factory methods.

## The static keyword

Prefix a method or field with `static` to attach it to the class constructor instead of the prototype. Instances cannot see it.

```js
class MathUtils {
  static PI = 3.14159;

  static circleArea(r) {
    return MathUtils.PI * r * r;
  }
}

console.log(MathUtils.circleArea(2)); // 12.56636
console.log(MathUtils.PI); // 3.14159

const m = new MathUtils();
console.log(m.circleArea); // undefined (not on instances)
```

## Static methods are called on the class, not the instance

Use a static method when the logic does not need a particular instance's data. Built-ins follow this pattern: `Array.isArray`, `Object.keys`, `Number.parseInt`, `Promise.all`, `Date.now`.

```js
class Temperature {
  constructor(celsius) {
    this.celsius = celsius;
  }
  toFahrenheit() {
    return this.celsius * 1.8 + 32; // instance method: uses this instance
  }
  static compare(a, b) {
    return a.celsius - b.celsius; // static: works on any two instances
  }
}

const temps = [new Temperature(30), new Temperature(10), new Temperature(20)];
temps.sort(Temperature.compare);
console.log(temps.map((t) => t.celsius)); // [ 10, 20, 30 ]
console.log(temps[0].toFahrenheit()); // 50
```

Inside a static method, `this` is the class it was called on (when called as `ClassName.method()`), so statics can call other statics with `this.other()`.

## Static properties are shared state

A static field exists once, on the class. Every instance that updates it updates the same value, which makes it useful for counters, caches and configuration.

```js
class User {
  static count = 0;
  static #registry = new Map(); // private static

  constructor(name) {
    this.name = name;
    this.id = ++User.count;
    User.#registry.set(this.id, this);
  }

  static findById(id) {
    return User.#registry.get(id) ?? null;
  }
}

new User("Ashu");
new User("Ravi");
console.log(User.count); // 2
console.log(User.findById(2)?.name); // Ravi
console.log(User.findById(9)); // null
```

## Factory methods using static

A static factory is a named alternative constructor. It can validate input, parse different formats, return cached instances or pick a subclass, and the name documents intent better than overloaded constructor arguments.

```js
class Color {
  constructor(r, g, b) {
    Object.assign(this, { r, g, b });
  }

  static fromHex(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    return new this((n >> 16) & 255, (n >> 8) & 255, n & 255);
  }

  static black() {
    return new this(0, 0, 0);
  }

  toString() {
    return `rgb(${this.r}, ${this.g}, ${this.b})`;
  }
}

console.log(`${Color.fromHex("#ff8000")}`); // rgb(255, 128, 0)
console.log(`${Color.black()}`); // rgb(0, 0, 0)
```

Using `new this(...)` instead of `new Color(...)` means a subclass gets instances of itself, the same trick the `Serializable.deserialize` mixin uses in [mixins and composition](../12-mixins-composition/README.md).

```js
class Pastel extends Color {}
console.log(Pastel.fromHex("#ffffff") instanceof Pastel); // true
```

## Static members are inherited

`class B extends A` sets `Object.getPrototypeOf(B) === A`, so B inherits A's statics. `super.method()` works inside static methods too.

```js
class Model {
  static table = "models";
  static describe() {
    return `Table: ${this.table}`;
  }
}

class Product extends Model {
  static table = "products";
  static describe() {
    return `${super.describe()} (product model)`;
  }
}

console.log(Model.describe()); // Table: models
console.log(Product.describe()); // Table: products (product model)
console.log(Object.getPrototypeOf(Product) === Model); // true
```

## Static initialisation blocks

`static { ... }` runs once when the class is evaluated. Use it for setup that needs statements, such as try/catch or loops.

```js
class Config {
  static settings;
  static {
    const env = "production"; // imagine reading process.env here
    Config.settings = { env, debug: env !== "production" };
  }
}
console.log(Config.settings); // { env: 'production', debug: false }
```

## Static vs instance members

| Aspect              | Instance member                 | Static member                          |
| ------------------- | ------------------------------- | -------------------------------------- |
| Lives on            | Each object / `Class.prototype` | The class constructor itself           |
| Called as           | `obj.method()`                  | `ClassName.method()`                   |
| `this` refers to    | The instance                    | The class (or subclass) it was called on |
| Typical use         | Behaviour tied to object state  | Utilities, factories, counters, config |
| Inherited by subclass | Yes, via prototype chain      | Yes, via constructor chain             |

## Common interview questions

**Q: Can an instance call a static method?**
A: Not directly. Use `ClassName.method()` or `this.constructor.method()` from inside an instance method.

**Q: What is `this` in a static method?**
A: The constructor it was called on. `Product.describe()` gives `this === Product`, even if `describe` is defined on `Model`.

**Q: Why use a static factory instead of the constructor?**
A: Factories can have descriptive names, return cached or existing instances, choose a subclass, run async work before construction, and validate several input formats.

**Q: Are static properties shared between parent and child?**
A: A child reads the parent's static through inheritance, but assigning `Child.x = 1` creates an own property on the child that shadows the parent's.

## Key takeaways

- `static` members live on the class, not on instances or the prototype.
- Use them for helpers, shared state, configuration and named constructors.
- Inside a static method `this` is the class, so `new this()` keeps subclasses working.
- Statics are inherited through `extends`, and `super` works in them.
- `static #private` and `static {}` blocks give hidden class-level state and setup; more in [advanced patterns](../07-advanced/README.md).
