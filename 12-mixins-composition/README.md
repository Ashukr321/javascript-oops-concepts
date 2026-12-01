# Mixins and Composition

Mixins and composition build objects from small reusable behaviours instead of deep class hierarchies, following the rule favour composition over inheritance.

## The problem with deep inheritance

Single inheritance forces every ability into one tree. A duck flies, swims and runs; an eagle only flies; a fish only swims. Modelling that with `extends` leads to awkward classes like `FlyingSwimmingAnimal` and duplicated code. This is also the "gorilla-banana" problem: you wanted a banana but got the gorilla holding it and the whole jungle.

```text
Animal -> FlyingAnimal -> FlyingSwimmingAnimal -> ...   (rigid, gets messy)
Animal + CanFly + CanSwim + CanRun                       (mix only what you need)
```

## Object.assign mixins

A mixin is a plain object of methods. `Object.assign(Target.prototype, mixin)` copies those methods onto a class's prototype, so every instance gets them. The methods use `this`, so they work with any class that has the fields they expect.

```js
const CanFly = {
  fly() {
    console.log(`${this.name} is flying`);
  },
  land() {
    console.log(`${this.name} has landed`);
  },
};

const CanSwim = {
  swim() {
    console.log(`${this.name} is swimming`);
  },
  dive() {
    console.log(`${this.name} is diving`);
  },
};

const CanRun = {
  run() {
    console.log(`${this.name} is running`);
  },
};

class Animal {
  constructor(name) {
    this.name = name;
  }
  eat() {
    console.log(`${this.name} is eating`);
  }
}

class Duck extends Animal {}
Object.assign(Duck.prototype, CanFly, CanSwim, CanRun);

class Eagle extends Animal {}
Object.assign(Eagle.prototype, CanFly);

class Fish extends Animal {}
Object.assign(Fish.prototype, CanSwim);

const duck = new Duck("Donald");
duck.eat(); // Donald is eating
duck.fly(); // Donald is flying
duck.swim(); // Donald is swimming
duck.run(); // Donald is running

new Eagle("Sam").fly(); // Sam is flying
new Fish("Nemo").dive(); // Nemo is diving
console.log(typeof new Fish("Nemo").fly); // undefined
```

Limits of this approach: `instanceof CanFly` is impossible, later mixins silently overwrite methods with the same name, getters are flattened into plain values by `Object.assign`, and `super` does not work inside the copied methods.

## Mixin factories (functional mixins)

A mixin factory is a function that takes a base class and returns a new class extending it: `const Mixin = (Base) => class extends Base { ... }`. Because each mixin is a real class in the chain, it can have a constructor, call `super`, add static methods and keep private state.

```js
const Serializable = (Base) =>
  class extends Base {
    serialize() {
      return JSON.stringify(this);
    }
    static deserialize(json) {
      return Object.assign(new this(), JSON.parse(json));
    }
  };

const Timestamped = (Base) =>
  class extends Base {
    constructor(...args) {
      super(...args);
      this.createdAt = new Date().toISOString();
    }
  };

const Validatable = (Base) =>
  class extends Base {
    validate() {
      for (const [key, val] of Object.entries(this)) {
        if (val === null || val === undefined || val === "") {
          throw new Error(`Validation failed: "${key}" is empty`);
        }
      }
      return true;
    }
  };
```

## Composing behaviours: MixinA(MixinB(Base))

Wrap a base class in as many mixin factories as needed. The result is a normal prototype chain, read from the outside in.

```js
class BaseUser {
  constructor(name, email) {
    this.name = name;
    this.email = email;
  }
}

const User = Serializable(Timestamped(Validatable(BaseUser)));

const user = new User("Ashutosh", "ash@gmail.com");
console.log(user.createdAt); // e.g. 2026-12-01T10:00:00.000Z
console.log(user.validate()); // true
console.log(user.serialize());
// {"name":"Ashutosh","email":"ash@gmail.com","createdAt":"2026-12-01T10:00:00.000Z"}
console.log(user instanceof BaseUser); // true

const bad = new User("Ravi", "");
try {
  bad.validate();
} catch (e) {
  console.log(e.message); // Validation failed: "email" is empty
}
```

The chain is `user -> Serializable class -> Timestamped class -> Validatable class -> BaseUser -> Object`. See [prototypes](../06-prototypes/README.md) for how lookups walk it.

Name the classes inside the factories (`class Serializable extends Base`) if you want readable names in stack traces and `constructor.name`.

## Composition over inheritance

Composition skips classes entirely: build an object from small functions that each return one capability, then merge them. Shared state is passed in, and each capability closes over it.

```js
const withLogger = (state) => ({
  log: () => console.log(`[LOG] ${JSON.stringify(state)}`),
});

const withGreeting = (state) => ({
  greet: () => console.log(`Hello, I am ${state.name}!`),
});

const withAge = (state) => ({
  isAdult: () => state.age >= 18,
});

function createPerson(name, age) {
  const state = { name, age };
  return Object.assign({}, state, withLogger(state), withGreeting(state), withAge(state));
}

const person = createPerson("Ashutosh", 25);
person.greet(); // Hello, I am Ashutosh!
console.log(person.isAdult()); // true
person.log(); // [LOG] {"name":"Ashutosh","age":25}
```

Composition also works with classes through "has-a" relationships: an object holds other objects and delegates to them, which is how the Strategy pattern in [design patterns](../10-design-patterns/README.md) works.

```js
class Engine {
  start() {
    return "engine started";
  }
}

class Car {
  #engine = new Engine(); // Car HAS an Engine, it is not an Engine
  drive() {
    return `${this.#engine.start()}, driving`;
  }
}

console.log(new Car().drive()); // engine started, driving
```

## Inheritance vs mixins vs composition

| Approach            | Relationship | Reuse across unrelated types | `instanceof` support | Main risk                         |
| ------------------- | ------------ | ---------------------------- | -------------------- | --------------------------------- |
| `extends`           | is-a         | No (single parent)           | Yes                  | Rigid, fragile deep hierarchies   |
| `Object.assign` mixin | can-do     | Yes                          | No                   | Silent name collisions            |
| Mixin factory       | can-do       | Yes                          | Base class only      | Long, hard-to-read chains         |
| Object composition  | has-a        | Yes                          | No                   | More wiring code                  |

## Common interview questions

**Q: What is a mixin?**
A: A reusable bundle of methods added to a class or object without being its parent, used to share behaviour across unrelated classes.

**Q: Why prefer composition over inheritance?**
A: Composition keeps types small and flexible: you mix in only the behaviours you need and can change them independently, avoiding deep hierarchies and fragile base classes.

**Q: How does a mixin factory differ from `Object.assign`?**
A: A factory returns a real subclass, so it supports constructors, `super`, statics, private fields and correct getters. `Object.assign` only copies enumerable own properties.

**Q: What happens if two mixins define the same method?**
A: With `Object.assign`, the last one wins silently. With mixin factories, the outermost one wins but can call the inner one via `super.method()`.

## Key takeaways

- Mixins are reusable behaviour blocks mixed into classes.
- `Object.assign(Target.prototype, mixin)` is the simplest mixin.
- Mixin factories, `(Base) => class extends Base {}`, are composable and support `super`.
- Composition assembles objects from small capability functions or held objects.
- Prefer composition over [inheritance](../04-inheritance/README.md) when abilities cut across types.
