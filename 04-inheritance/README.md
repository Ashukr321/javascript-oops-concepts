# Inheritance in JavaScript

Inheritance lets one class reuse and extend another, using extends and super on top of the prototype chain.

## extends: class inheritance

`class Child extends Parent` makes `Child.prototype` inherit from `Parent.prototype`, so every child instance can use parent methods. It also makes `Child` itself inherit from `Parent`, so static members are inherited too.

```js
class Animal {
  constructor(name) {
    this.name = name;
  }
  eat() {
    return `${this.name} is eating`;
  }
}

class Dog extends Animal {
  bark() {
    return `${this.name} says woof`;
  }
}

const rex = new Dog("Rex");
console.log(rex.eat()); // Rex is eating (inherited)
console.log(rex.bark()); // Rex says woof (own class)
console.log(rex instanceof Dog, rex instanceof Animal); // true true
console.log(Object.getPrototypeOf(Dog.prototype) === Animal.prototype); // true
```

## super(): calling the parent constructor

In a subclass constructor you must call `super(...)` before touching `this`. The parent constructor is what actually creates and initialises the object; until it runs, `this` does not exist.

```js
class Cat extends Animal {
  constructor(name, indoor) {
    super(name); // runs Animal's constructor
    this.indoor = indoor;
  }
}

console.log(new Cat("Tom", true)); // Cat { name: 'Tom', indoor: true }

class Broken extends Animal {
  constructor(name) {
    this.name = name; // used before super()
  }
}
try {
  new Broken("x");
} catch (e) {
  console.log(e.constructor.name); // ReferenceError
}
```

## super.method(): calling a parent method

`super.method()` calls the parent's version from inside an overriding method. It is the way to extend behaviour instead of replacing it.

```js
class Logger {
  log(msg) {
    return `[LOG] ${msg}`;
  }
}

class TimestampLogger extends Logger {
  log(msg) {
    return `${super.log(msg)} @ 10:00`;
  }
}

console.log(new TimestampLogger().log("started")); // [LOG] started @ 10:00
```

## Method overriding

A subclass method with the same name as a parent method shadows it, because lookup finds the child's version first on the prototype chain. This is the basis of runtime [polymorphism](../05-polymorphism/README.md).

```js
class Shape {
  area() {
    return 0;
  }
  describe() {
    return `Area is ${this.area()}`;
  }
}

class Square extends Shape {
  constructor(side) {
    super();
    this.side = side;
  }
  area() {
    return this.side ** 2; // overrides Shape#area
  }
}

console.log(new Shape().describe()); // Area is 0
console.log(new Square(4).describe()); // Area is 16 (parent method calls child override)
```

## Prototype-based inheritance (the old way)

Before ES6 you wired inheritance by hand: call the parent constructor with the child's `this`, then link the prototypes with `Object.create`, then restore `constructor`.

```js
function Vehicle(wheels) {
  this.wheels = wheels;
}
Vehicle.prototype.describe = function () {
  return `${this.wheels} wheels`;
};

function Bike(brand) {
  Vehicle.call(this, 2); // like super(2)
  this.brand = brand;
}
Bike.prototype = Object.create(Vehicle.prototype); // link the chain
Bike.prototype.constructor = Bike; // repair the constructor reference
Bike.prototype.ride = function () {
  return `Riding a ${this.brand} with ${this.describe()}`;
};

const bike = new Bike("Hero");
console.log(bike.ride()); // Riding a Hero with 2 wheels
console.log(bike instanceof Vehicle); // true
console.log(bike.constructor.name); // Bike
```

| Step                    | ES5 manual                                      | ES6 class                  |
| ----------------------- | ----------------------------------------------- | -------------------------- |
| Call parent constructor | `Parent.call(this, ...args)`                    | `super(...args)`           |
| Link prototypes         | `Child.prototype = Object.create(Parent.prototype)` | `extends Parent`       |
| Fix `constructor`       | `Child.prototype.constructor = Child`           | Automatic                  |
| Call parent method      | `Parent.prototype.m.call(this)`                 | `super.m()`                |
| Inherit statics         | `Object.setPrototypeOf(Child, Parent)`          | Automatic                  |

## Inheritance chain depth

Chains can be any length. Each `extends` adds one link. Lookups walk from the instance up to `Object.prototype`, so deep chains are slower to reason about (and slightly slower to resolve).

```js
class A {
  who() {
    return "A";
  }
}
class B extends A {}
class C extends B {
  who() {
    return `C -> ${super.who()}`;
  }
}

const obj = new C();
console.log(obj.who()); // C -> A

const chain = [];
for (let p = Object.getPrototypeOf(obj); p; p = Object.getPrototypeOf(p)) {
  chain.push(p.constructor.name);
}
console.log(chain); // [ 'C', 'B', 'A', 'Object' ]
```

Shallow hierarchies (one or two levels) are easy to change. Deep ones become fragile: a change in a base class ripples to every descendant (the "fragile base class" problem). When you need to mix unrelated abilities, prefer [mixins and composition](../12-mixins-composition/README.md).

## Extending built-ins

You can extend native classes like `Error`, `Array` and `Map`.

```js
class ValidationError extends Error {
  constructor(field) {
    super(`${field} is invalid`);
    this.name = "ValidationError";
  }
}

const err = new ValidationError("email");
console.log(err.message); // email is invalid
console.log(err instanceof Error); // true
```

## Common interview questions

**Q: Why must `super()` come before `this` in a subclass constructor?**
A: In a derived class the parent constructor allocates the object. Until `super()` returns there is no `this`, so accessing it throws a `ReferenceError`.

**Q: Does JavaScript support multiple inheritance?**
A: No. An object has exactly one prototype. Combine behaviours with [mixins](../12-mixins-composition/README.md) instead.

**Q: What does `extends` set up under the hood?**
A: Two prototype links: `Child.prototype -> Parent.prototype` (instance methods) and `Child -> Parent` (static methods).

**Q: Can you extend `null` or an expression?**
A: `extends` accepts any expression that evaluates to a constructor (or `null`), which is how mixin factories like `class extends Mixin(Base)` work.

## Key takeaways

- `extends` links both the instance prototype chain and the static chain.
- Call `super()` first in a subclass constructor; use `super.method()` to extend parent behaviour.
- Overriding works because lookup finds the closest method on the [prototype chain](../06-prototypes/README.md).
- The ES5 pattern is `Parent.call(this)` + `Object.create(Parent.prototype)` + fixing `constructor`.
- Keep hierarchies shallow; reach for composition when abilities cut across types.
