# Polymorphism in JavaScript

Polymorphism means one interface with many behaviours: the same method call does different things depending on the object that receives it.

## Same method name, different behaviour

The caller writes one line of code. Each object answers in its own way. This is what lets you add new types without changing the code that uses them.

```js
class Animal {
  constructor(name) {
    this.name = name;
  }
  speak() {
    return `${this.name} makes a sound`;
  }
}

class Dog extends Animal {
  speak() {
    return `${this.name} barks`;
  }
}

class Cat extends Animal {
  speak() {
    return `${this.name} meows`;
  }
}

const animals = [new Dog("Rex"), new Cat("Tom"), new Animal("Generic")];
for (const a of animals) {
  console.log(a.speak());
}
// Rex barks
// Tom meows
// Generic makes a sound
```

## Method overriding (runtime polymorphism)

Which `speak` runs is decided at runtime, by walking the receiver's [prototype chain](../06-prototypes/README.md). A parent method that calls `this.someMethod()` will reach the child's override. This is also how the template-method idea in [abstraction](../11-abstraction/README.md) works.

```js
class Payment {
  constructor(amount) {
    this.amount = amount;
  }
  fee() {
    return 0;
  }
  total() {
    return this.amount + this.fee(); // dispatches to the subclass fee()
  }
}

class CardPayment extends Payment {
  fee() {
    return this.amount * 0.02;
  }
}

class UpiPayment extends Payment {} // keeps the default fee

console.log(new CardPayment(1000).total()); // 1020
console.log(new UpiPayment(1000).total()); // 1000
```

## Duck typing (structural polymorphism)

"If it walks like a duck and quacks like a duck, it is a duck." JavaScript does not need a shared parent class: any object with the right method works. You check for the capability, not the type.

```js
const duck = { quack: () => "Quack!" };
const robot = { quack: () => "Beep quack" };
const person = {
  name: "Ashu",
  quack() {
    return `${this.name} imitates a duck`;
  },
};

function makeItQuack(thing) {
  if (typeof thing.quack !== "function") {
    throw new TypeError("Object cannot quack");
  }
  return thing.quack();
}

[duck, robot, person].forEach((x) => console.log(makeItQuack(x)));
// Quack!
// Beep quack
// Ashu imitates a duck
```

Built-in protocols are duck typing too. Anything with a `[Symbol.iterator]` method works with `for...of` and spread (see [advanced patterns](../07-advanced/README.md)), and anything with a `then` method is treated as a promise by `await`.

## instanceof type check

`obj instanceof C` returns `true` if `C.prototype` appears anywhere on `obj`'s prototype chain. Use it when behaviour truly depends on the class.

```js
const d = new Dog("Rex");
console.log(d instanceof Dog); // true
console.log(d instanceof Animal); // true
console.log(d instanceof Object); // true
console.log(d instanceof Cat); // false

function describe(a) {
  if (a instanceof Dog) return "a dog";
  if (a instanceof Cat) return "a cat";
  return "some animal";
}
console.log(describe(new Cat("Tom"))); // a cat
```

`instanceof` has limits: it fails across realms (an array from an iframe is not `instanceof Array` in the parent page, which is why `Array.isArray` exists), and it says nothing about plain objects that just happen to have the right methods. A class can customise it with `static [Symbol.hasInstance]`.

```js
class Quacker {
  static [Symbol.hasInstance](obj) {
    return typeof obj?.quack === "function";
  }
}
console.log(duck instanceof Quacker); // true (duck typing via instanceof)
```

## Overloading is simulated

JavaScript has no compile-time method overloading: a later method with the same name replaces the earlier one. You simulate it by inspecting arguments.

```js
class Calculator {
  add(a, b) {
    if (Array.isArray(a)) return a.reduce((s, n) => s + n, 0);
    if (typeof a === "string") return `${a}${b}`;
    return a + b;
  }
}

const calc = new Calculator();
console.log(calc.add(2, 3)); // 5
console.log(calc.add([1, 2, 3])); // 6
console.log(calc.add("Hi ", "there")); // Hi there
```

## Kinds of polymorphism

| Kind                        | How it works in JS                         | Example                              |
| --------------------------- | ------------------------------------------ | ------------------------------------ |
| Subtype (runtime)           | Subclass overrides a parent method         | `Dog#speak` vs `Cat#speak`           |
| Duck typing (structural)    | Any object with the right shape is accepted| Objects with `quack()`               |
| Ad hoc (overloading)        | One function checks argument types         | `add(a, b)` above                    |
| Parametric (generic)        | Functions that work for any value type     | `Array.prototype.map`                |

## Common interview questions

**Q: What is polymorphism in JavaScript?**
A: The ability to call the same method on different objects and get behaviour specific to each one, usually through overriding or duck typing.

**Q: Does JavaScript support method overloading?**
A: Not natively. The last definition with a given name wins. You emulate overloading by checking `arguments`, types or optional parameters.

**Q: Duck typing vs `instanceof`?**
A: `instanceof` checks ancestry on the prototype chain. Duck typing checks whether the object has the needed methods. Duck typing is more flexible and works across realms and with plain objects.

**Q: How does a parent method end up calling a child's override?**
A: `this` is the instance, and `this.method()` looks the name up starting at the instance's own prototype, which is the child's prototype.

## Key takeaways

- One call site, many behaviours: the receiver decides what runs.
- Overriding gives runtime polymorphism through the prototype chain.
- Duck typing checks capabilities, not classes, and is idiomatic in JavaScript.
- `instanceof` checks the prototype chain and can be customised with `Symbol.hasInstance`.
- Overloading is done manually by inspecting arguments.
