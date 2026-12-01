# Classes and Constructors

ES6 classes are a cleaner syntax over constructor functions and prototypes for creating many objects that share the same shape and behaviour.

## Class syntax is sugar over prototypes

A `class` declaration still creates a function, and its methods still live on `ClassName.prototype`. The syntax is new; the object model underneath is the same one described in [prototypes](../06-prototypes/README.md).

```js
class User {
  constructor(name) {
    this.name = name;
  }
  greet() {
    return `Hi, ${this.name}`;
  }
}

console.log(typeof User); // function
console.log(Object.hasOwn(User.prototype, "greet")); // true
```

The same thing written the pre-ES6 way:

```js
function UserFn(name) {
  this.name = name;
}
UserFn.prototype.greet = function () {
  return `Hi, ${this.name}`;
};

console.log(new UserFn("Ashu").greet()); // Hi, Ashu
```

Classes are not only sugar, though. They add real rules:

| Behaviour                          | Constructor function     | `class`                         |
| ---------------------------------- | ------------------------ | ------------------------------- |
| Callable without `new`             | Yes (bug-prone)          | No, throws `TypeError`          |
| Hoisted and usable before line     | Yes                      | No (temporal dead zone)         |
| Body runs in strict mode           | Only if you opt in       | Always                          |
| Methods enumerable in `for...in`   | Yes                      | No                              |
| Private `#fields`, `static` blocks | No                       | Yes                             |
| `extends` / `super`                | Manual prototype wiring  | Built in                        |

```js
try {
  User("x");
} catch (e) {
  console.log(e.constructor.name); // TypeError
}
```

## The constructor() method

`constructor` runs once per `new` call. It is where you set up instance state from arguments. A class has at most one constructor; if you omit it, JavaScript supplies an empty one (`constructor() {}`, or `constructor(...args) { super(...args); }` in a subclass).

```js
class Point {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
}

console.log(new Point(3, 4)); // Point { x: 3, y: 4 }
console.log(new Point()); // Point { x: 0, y: 0 }
```

You can validate inside the constructor and throw early:

```js
class Age {
  constructor(value) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`Invalid age: ${value}`);
    }
    this.value = value;
  }
}

try {
  new Age(-5);
} catch (e) {
  console.log(e.message); // Invalid age: -5
}
```

## Instance properties

Instance properties belong to each object separately. Set them with `this.prop = value` in the constructor, or declare them as class fields at the top of the class body (ES2022). Fields are created before the constructor body runs.

```js
class Cart {
  items = []; // class field: a fresh array per instance
  currency = "INR";

  constructor(owner) {
    this.owner = owner; // assigned in the constructor
  }
}

const a = new Cart("Ashu");
const b = new Cart("Ravi");
a.items.push("book");
console.log(a.items, b.items); // [ 'book' ] []
console.log(Object.keys(a)); // [ 'items', 'currency', 'owner' ]
```

## Instance methods live on the prototype

Methods written in the class body are stored once on `ClassName.prototype` and shared by every instance. That saves memory compared to creating a new function per object.

```js
class Dog {
  constructor(name) {
    this.name = name;
  }
  bark() {
    return `${this.name} says woof`;
  }
}

const d1 = new Dog("Rex");
const d2 = new Dog("Bruno");
console.log(d1.bark === d2.bark); // true (one shared function)
console.log(Object.hasOwn(d1, "bark")); // false
console.log(d2.bark()); // Bruno says woof
```

An arrow-function class field is the exception: it is created per instance, which costs memory but keeps `this` bound. See [advanced patterns](../07-advanced/README.md) for when that trade-off is worth it.

## new ClassName(): the instantiation flow

`new Dog("Rex")` follows the same four steps described in [objects](../01-objects/README.md), with one addition: class fields are initialised right after the object is created (in a base class) or right after `super()` returns (in a subclass).

```js
class Demo {
  field = console.log("1. field initialiser runs");
  constructor() {
    console.log("2. constructor body runs");
  }
}

const demo = new Demo();
// 1. field initialiser runs
// 2. constructor body runs
console.log(Object.getPrototypeOf(demo) === Demo.prototype); // true
console.log(demo instanceof Demo); // true
console.log(demo.constructor.name); // Demo
```

## Class expressions and getters

Classes can be anonymous values, passed around like any function. They can also define accessors with `get` and `set` (covered in depth in [encapsulation](../03-encapsulation/README.md)).

```js
const Temperature = class {
  constructor(celsius) {
    this.celsius = celsius;
  }
  get fahrenheit() {
    return this.celsius * 1.8 + 32;
  }
};

const t = new Temperature(25);
console.log(t.fahrenheit); // 77
```

## Common interview questions

**Q: Are JavaScript classes real classes like in Java?**
A: No. They are a syntax over prototype-based inheritance. A class is a function and methods are properties on its `prototype` object, but classes add strict mode, `new`-only calls, private fields and `super`.

**Q: What happens if you do not write a constructor?**
A: A default one is added. In a base class it is empty; in a derived class it forwards all arguments to `super(...args)`.

**Q: Are classes hoisted?**
A: The declaration is hoisted but stays uninitialised (temporal dead zone), so using it before the line throws a `ReferenceError`.

**Q: Class field vs property assigned in the constructor?**
A: Both end up as own properties. Fields are defined with `Object.defineProperty` semantics before the constructor body runs; constructor assignments run in order inside the body.

**Q: Why put methods in the class body rather than in the constructor?**
A: Body methods are shared on the prototype. Functions created in the constructor are duplicated for every instance.

## Key takeaways

- A class is a function; its methods live on `ClassName.prototype`.
- `constructor()` sets up per-instance state and can validate arguments.
- Class fields declare instance properties at the top of the class and run before the constructor body.
- Classes must be called with `new`, are always strict, and are not usable before their declaration.
- Next steps: [encapsulation](../03-encapsulation/README.md) and [inheritance](../04-inheritance/README.md).
