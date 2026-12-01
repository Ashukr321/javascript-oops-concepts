# The this Keyword

In JavaScript, this is decided by how a function is called, not where it is written, except in arrow functions, which inherit it from the surrounding scope.

## The rules in priority order

When a regular function runs, `this` is picked by the first rule that matches:

| Priority | Call style                         | `this` is                                 | Example                     |
| -------- | ---------------------------------- | ----------------------------------------- | --------------------------- |
| 1        | `new Fn()`                         | The newly created object                  | `new User("Ashu")`          |
| 2        | `fn.call/apply(obj)`, `fn.bind(obj)` | `obj`                                   | `greet.call(user)`          |
| 3        | `obj.fn()` (method call)           | `obj`, the thing left of the dot          | `user.greet()`              |
| 4        | Plain call `fn()`                  | `undefined` (strict) or `globalThis` (sloppy) | `greet()`               |
| n/a      | Arrow function                     | Whatever `this` was where it was defined  | `() => this`                |

## this in global scope

At the top level, `this` depends on the environment: `globalThis` (`window`) in a browser script, `module.exports` (`{}`) in a CommonJS Node file, and `undefined` in an ES module.

```js
// Run as a CommonJS file: node file.js
console.log(this); // {}
console.log(this === module.exports); // true

// In a browser <script>: this === window
// In an ES module (.mjs or type="module"): this === undefined
```

## this in a regular function

For a plain call, `this` is `undefined` in strict mode (classes and ES modules are always strict) and `globalThis` in sloppy mode.

```js
function sloppy() {
  return this === globalThis;
}
function strict() {
  "use strict";
  return this;
}

console.log(sloppy()); // true
console.log(strict()); // undefined
```

## this in a method

When a function is called as `obj.method()`, `this` is `obj`. It is the call site that matters: the same function gives a different `this` on a different object, and loses it entirely when detached.

```js
const user = {
  name: "Ashu",
  greet() {
    return `Hi, ${this?.name}`;
  },
};

console.log(user.greet()); // Hi, Ashu

const admin = { name: "Admin", greet: user.greet };
console.log(admin.greet()); // Hi, Admin (same function, different receiver)

const detached = user.greet;
console.log(detached()); // Hi, undefined (plain call: this is globalThis in sloppy, which has no name)

setTimeout(user.greet, 0); // also loses user: the timer never calls it as user.greet()
```

## this in an arrow function

Arrow functions do not have their own `this`. They use the `this` of the scope where they were created, and `call`, `apply`, `bind` and `new` cannot change it. That makes them perfect for callbacks inside methods, and wrong as object methods.

```js
const timer = {
  seconds: 0,
  start() {
    // the arrow keeps start()'s this, which is timer
    [1, 2, 3].forEach(() => this.seconds++);
    return this.seconds;
  },
  arrowMethod: () => typeof this, // this from module scope, NOT timer
};

console.log(timer.start()); // 3
console.log(timer.arrowMethod()); // object (module.exports in CommonJS, not timer)
```

## this with new

Calling a function or class with `new` creates a fresh object and binds `this` to it for the duration of the constructor. See [what new does](../01-objects/README.md).

```js
function Car(brand) {
  this.brand = brand;
}
const car = new Car("Tata");
console.log(car.brand); // Tata

class Bike {
  constructor(brand) {
    this.brand = brand;
  }
}
console.log(new Bike("Hero").brand); // Hero
```

## Explicit binding: call, apply, bind

All three let you choose `this`. `call` and `apply` invoke immediately (`apply` takes the arguments as an array). `bind` returns a new function with `this` permanently fixed, and partial arguments optionally pre-filled.

```js
function introduce(greeting, punctuation) {
  return `${greeting}, I am ${this.name}${punctuation}`;
}

const person = { name: "Ashutosh" };

console.log(introduce.call(person, "Hello", "!")); // Hello, I am Ashutosh!
console.log(introduce.apply(person, ["Hi", "."])); // Hi, I am Ashutosh.

const boundHey = introduce.bind(person, "Hey");
console.log(boundHey("?")); // Hey, I am Ashutosh?

// bind is permanent: a second bind or call cannot change it
console.log(boundHey.call({ name: "Other" }, "!")); // Hey, I am Ashutosh!
```

| Method  | Invokes now | Arguments         | Returns                |
| ------- | ----------- | ----------------- | ---------------------- |
| `call`  | Yes         | One by one        | The function's result  |
| `apply` | Yes         | As an array       | The function's result  |
| `bind`  | No          | One by one (partial) | A new bound function |

`new` beats `bind`: `new boundFn()` ignores the bound `this` and creates a new object.

## this inside classes and callbacks

Class bodies are strict, so a detached method gets `undefined` and throws when it touches `this.x`. Fix it with `bind` in the constructor or an arrow function field (trade-offs in [advanced patterns](../07-advanced/README.md)).

```js
class Counter {
  count = 0;
  constructor() {
    this.incBound = this.inc.bind(this);
  }
  inc() {
    return ++this.count;
  }
  incArrow = () => ++this.count;
}

const c = new Counter();
const { inc, incBound, incArrow } = c;
try {
  inc();
} catch (e) {
  console.log(e.constructor.name); // TypeError (this is undefined)
}
console.log(incBound()); // 1
console.log(incArrow()); // 2
```

## Common interview questions

**Q: How is `this` determined?**
A: By the call site: `new`, then explicit `call/apply/bind`, then method call on an object, then the default (`undefined` in strict mode, `globalThis` in sloppy). Arrow functions skip all of this and use the enclosing `this`.

**Q: Why does `setTimeout(obj.method, 100)` lose `this`?**
A: Only the function reference is passed. The timer later calls it as a plain function, so the method-call rule never applies. Use `() => obj.method()` or `obj.method.bind(obj)`.

**Q: Difference between `call`, `apply` and `bind`?**
A: `call` and `apply` invoke immediately with a chosen `this` (arguments listed or as an array). `bind` returns a new function with `this` locked in.

**Q: Can you change `this` of an arrow function with `call`?**
A: No. Arrow functions ignore the `this` argument of `call`, `apply` and `bind`, and cannot be used with `new`.

**Q: What is `this` inside a static method?**
A: The class it was called on. See [static methods](../08_static_methods/README.md).

## Key takeaways

- `this` is set at call time by how the function is called.
- Priority: `new` > explicit binding > method call > default binding.
- Strict mode (including classes and modules) makes the default `undefined`.
- Arrow functions inherit `this` lexically and cannot be rebound.
- Passing a method as a callback detaches it; fix with `bind`, a wrapper arrow, or an arrow class field.
