# Objects in JavaScript

Objects are collections of key-value pairs and the foundation of every OOP feature in JavaScript, from classes to prototypes.

## Object literals

The simplest way to create an object is a literal: curly braces with `key: value` pairs. Keys are strings (or symbols); values can be anything, including other objects.

```js
const user = {
  name: "Ashu",
  age: 23,
  address: { village: "Balua" },
};

user.firstName = "Ashutosh"; // add a property later
console.log(user.firstName); // Ashutosh
console.log(user.address.village); // Balua
```

## Values and methods

A property whose value is a function is called a method. Inside a method, `this` refers to the object the method was called on. Use method shorthand instead of `key: function () {}`.

```js
const counter = {
  count: 0,
  increment() {
    this.count++;
    return this.count;
  },
};

console.log(counter.increment()); // 1
console.log(counter.increment()); // 2
```

See [the this keyword](../09-this%20keywords/README.md) for every way `this` can change.

## Constructor functions

Before ES6 classes, objects of the same shape were built with a regular function called with `new`. By convention the name starts with a capital letter. Shared methods go on the function's `prototype` so every instance reuses one copy.

```js
function User(name, age) {
  this.name = name;
  this.age = age;
}
User.prototype.greet = function () {
  return `Hi, I am ${this.name}`;
};

const u1 = new User("Ashutosh", 21);
console.log(u1.greet()); // Hi, I am Ashutosh
console.log(u1 instanceof User); // true
```

## What the new keyword does

Calling a function with `new` runs four steps:

1. Create a brand new empty object.
2. Link its `[[Prototype]]` to `Constructor.prototype`.
3. Run the constructor with `this` bound to the new object.
4. Return the new object (unless the constructor explicitly returns another object).

![What new does](./new-keyword.svg)

```js
function myNew(Constructor, ...args) {
  const obj = Object.create(Constructor.prototype); // steps 1 + 2
  const result = Constructor.apply(obj, args); // step 3
  return result !== null && typeof result === "object" ? result : obj; // step 4
}

const u2 = myNew(User, "Ravi", 30);
console.log(u2.greet()); // Hi, I am Ravi
```

## Accessing properties

### Dot operator

Use dot notation when the key is a valid identifier known at write time.

```js
const car = { brand: "Tata", model: "Nexon" };
console.log(car.brand); // Tata
console.log(car.color); // undefined (missing keys do not throw)
```

### Bracket notation

Use brackets when the key is dynamic, stored in a variable, or not a valid identifier.

```js
const key = "model";
const data = { "first-name": "Ashu", [key]: "Nexon" }; // computed key
console.log(data["first-name"]); // Ashu
console.log(data[key]); // Nexon
```

| Feature                     | Dot (`obj.key`) | Bracket (`obj[expr]`) |
| --------------------------- | --------------- | --------------------- |
| Key known while writing     | Yes             | Yes                   |
| Key stored in a variable    | No              | Yes                   |
| Keys with spaces or dashes  | No              | Yes                   |
| Symbol keys                 | No              | Yes                   |

### Object destructuring

Destructuring unpacks properties into variables. You can rename, set defaults, go nested, and collect the rest.

```js
const profile = { name: "Ashu", age: 23, city: "Patna", address: { pin: 800001 } };

const { name, age: years, country = "India", address: { pin }, ...rest } = profile;
console.log(name, years, country, pin); // Ashu 23 India 800001
console.log(rest); // { city: 'Patna' }
```

### Spread operator

`...` copies own enumerable properties into a new object. Later keys win. The copy is shallow: nested objects are still shared.

```js
const base = { theme: "dark", size: 12, nested: { a: 1 } };
const custom = { ...base, size: 14 };

console.log(custom.size); // 14
custom.nested.a = 99;
console.log(base.nested.a); // 99 (shallow copy shares nested objects)

const deep = structuredClone(base); // real deep copy
deep.nested.a = 1;
console.log(base.nested.a); // 99
```

### Optional chaining `?.`

`?.` stops and returns `undefined` if the value on its left is `null` or `undefined`, instead of throwing. It works for properties, brackets and calls. Pair it with `??` for a default.

```js
const order = { customer: { name: "Ashu" } };

console.log(order.customer?.name); // Ashu
console.log(order.shipping?.address?.city); // undefined
console.log(order.getTotal?.()); // undefined (method does not exist)
console.log(order.shipping?.city ?? "Not set"); // Not set
```

## Object prototype

Every object has a hidden `[[Prototype]]` link. For a literal, it points to `Object.prototype`, which is why `toString` and `hasOwnProperty` work on objects you never gave those methods. Details live in [prototypes](../06-prototypes/README.md).

```js
const obj = { a: 1 };
console.log(Object.getPrototypeOf(obj) === Object.prototype); // true
console.log(obj.toString()); // [object Object]
console.log(Object.hasOwn(obj, "a")); // true
console.log(Object.hasOwn(obj, "toString")); // false (inherited)
```

## Object built-in methods

### Object.keys(), Object.values(), Object.entries()

These return arrays of an object's own enumerable string keys, values, or `[key, value]` pairs.

```js
const scores = { math: 90, science: 85 };

console.log(Object.keys(scores)); // [ 'math', 'science' ]
console.log(Object.values(scores)); // [ 90, 85 ]
console.log(Object.entries(scores)); // [ [ 'math', 90 ], [ 'science', 85 ] ]

for (const [subject, score] of Object.entries(scores)) {
  console.log(`${subject}: ${score}`); // math: 90, then science: 85
}

console.log(Object.fromEntries([["x", 1]])); // { x: 1 } (the reverse)
```

### Object.freeze() and Object.seal()

`freeze` makes an object fully read-only. `seal` blocks adding or deleting properties but still lets you change existing ones. Both are shallow. In strict mode, forbidden writes throw a `TypeError`; in sloppy mode they fail silently.

```js
const frozen = Object.freeze({ a: 1, inner: { b: 2 } });
frozen.a = 100; // ignored (TypeError in strict mode)
frozen.inner.b = 3; // allowed: freeze is shallow
console.log(frozen.a, frozen.inner.b); // 1 3

const sealed = Object.seal({ a: 1 });
sealed.a = 2; // allowed
sealed.z = 9; // ignored
delete sealed.a; // ignored
console.log(sealed); // { a: 2 }
console.log(Object.isFrozen(frozen), Object.isSealed(sealed)); // true true
```

| Action                   | Normal | `Object.preventExtensions` | `Object.seal` | `Object.freeze` |
| ------------------------ | ------ | -------------------------- | ------------- | --------------- |
| Add new property         | Yes    | No                         | No            | No              |
| Delete property          | Yes    | Yes                        | No            | No              |
| Change existing value    | Yes    | Yes                        | Yes           | No              |
| Reconfigure descriptor   | Yes    | Yes                        | No            | No              |

### Object.create()

`Object.create(proto)` makes a new object whose prototype is `proto`. It is prototype-based creation without any constructor. `Object.create(null)` gives a bare dictionary with no inherited keys.

```js
const animal = {
  speak() {
    return `${this.name} makes a sound`;
  },
};

const dog = Object.create(animal);
dog.name = "Rex";
console.log(dog.speak()); // Rex makes a sound
console.log(Object.getPrototypeOf(dog) === animal); // true

const dict = Object.create(null);
console.log("toString" in dict); // false
```

### Object.assign()

`Object.assign(target, ...sources)` copies own enumerable properties from the sources into the target and returns the target. It mutates the target, which is why it is the classic tool for [mixins](../12-mixins-composition/README.md).

```js
const defaults = { retries: 3, timeout: 1000 };
const options = Object.assign({}, defaults, { timeout: 5000 });
console.log(options); // { retries: 3, timeout: 5000 }
console.log(defaults.timeout); // 1000 (untouched because the target was {})
```

## Common interview questions

**Q: What is the difference between `Object.freeze` and `const`?**
A: `const` stops the variable from being reassigned. `Object.freeze` stops the object's properties from changing. A `const` object can still be mutated; a frozen object in a `let` can still be reassigned.

**Q: Spread vs `Object.assign`?**
A: Both make shallow copies of own enumerable properties. Spread always creates a new object; `Object.assign` mutates and returns its first argument and triggers setters on it.

**Q: What does `new` do?**
A: It creates an empty object, links its prototype to `Constructor.prototype`, runs the constructor with `this` set to that object, and returns it unless the constructor returns a different object.

**Q: How do you deep clone an object?**
A: Use `structuredClone(obj)`. `JSON.parse(JSON.stringify(obj))` loses functions, `undefined`, `Date` objects and `Map`/`Set`.

**Q: `in` vs `Object.hasOwn`?**
A: `in` checks the whole prototype chain; `Object.hasOwn` checks only the object's own properties.

## Key takeaways

- Object literals are the fastest way to create one-off objects; constructor functions and [classes](../02-classes-constructor/README.md) create many objects of the same shape.
- Use dot notation for fixed keys and brackets for dynamic keys.
- Destructuring, spread and `?.` make reading and copying objects safe and short.
- Spread, `Object.assign`, `freeze` and `seal` are all shallow.
- `Object.keys/values/entries` only see own enumerable string keys.
- `Object.create(proto)` sets the prototype directly; `new` does it through `Constructor.prototype`.
