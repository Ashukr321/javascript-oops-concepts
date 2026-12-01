# Prototypes and the Prototype Chain

Every JavaScript object links to a prototype object, and property lookups walk this chain until they find a match or reach null.

## Every object has [[Prototype]]

`[[Prototype]]` is an internal slot holding a reference to another object (or `null`). When you read a property the object does not have, JavaScript looks on its prototype, then the prototype's prototype, and so on.

```js
const parent = { greet: () => "hello from parent" };
const child = Object.create(parent);
child.own = 1;

console.log(child.greet()); // hello from parent (found on the prototype)
console.log(Object.getPrototypeOf(child) === parent); // true
```

## __proto__ vs Object.getPrototypeOf()

`__proto__` is a legacy accessor on `Object.prototype` that reads and writes `[[Prototype]]`. It is kept for compatibility. Use the `Object` / `Reflect` methods in real code.

| API                                | Purpose            | Recommended | Notes                                              |
| ---------------------------------- | ------------------ | ----------- | -------------------------------------------------- |
| `obj.__proto__`                    | Read/write proto   | No          | Missing on `Object.create(null)` objects           |
| `Object.getPrototypeOf(obj)`       | Read proto         | Yes         | Works on every object                              |
| `Object.setPrototypeOf(obj, p)`    | Change proto       | Sparingly   | Slow: deoptimises the object                       |
| `Object.create(p)`                 | Create with proto  | Yes         | Set the proto once, at creation                    |
| `Func.prototype`                   | Proto for `new`    | n/a         | A normal property on functions, not the object's own proto |

```js
const arr = [];
console.log(arr.__proto__ === Array.prototype); // true
console.log(Object.getPrototypeOf(arr) === Array.prototype); // true

const bare = Object.create(null);
console.log(bare.__proto__); // undefined (no Object.prototype to inherit it from)
console.log(Object.getPrototypeOf(bare)); // null
```

Do not confuse `F.prototype` with `Object.getPrototypeOf(F)`. The first is the object that instances created by `new F()` will inherit from. The second is `F`'s own prototype, which for functions is `Function.prototype`.

```js
function F() {}
console.log(Object.getPrototypeOf(new F()) === F.prototype); // true
console.log(Object.getPrototypeOf(F) === Function.prototype); // true
```

## Prototype chain lookup order

Reading `obj.x`:

1. Check `obj`'s own properties.
2. If missing, move to `Object.getPrototypeOf(obj)` and repeat.
3. Stop when found, or return `undefined` after reaching `null`.

Writing `obj.x = v` does not walk the chain: it creates or updates an own property on `obj` (unless an inherited setter or read-only property intercepts it). That is called shadowing.

![Prototype chain](./prototype-chain.svg)

```js
class User {
  constructor(name) {
    this.name = name;
  }
  greet() {
    return `Hi ${this.name}`;
  }
}

const u = new User("Ashu");
console.log(u.name); // Ashu            -> own property
console.log(u.greet()); // Hi Ashu      -> User.prototype
console.log(u.toString()); // [object Object] -> Object.prototype
console.log(u.fly); // undefined        -> reached null

u.greet = () => "shadowed!"; // own property now hides the prototype method
console.log(u.greet()); // shadowed!
console.log(new User("Ravi").greet()); // Hi Ravi (other instances unaffected)
```

## Object.prototype: root of all chains

Almost every chain ends at `Object.prototype`, whose own prototype is `null`. That is where `toString`, `hasOwnProperty`, `valueOf` and `isPrototypeOf` come from.

```js
console.log(Object.getPrototypeOf(Object.prototype)); // null
console.log(Object.getPrototypeOf(Array.prototype) === Object.prototype); // true
console.log(Object.getPrototypeOf(Function.prototype) === Object.prototype); // true
```

Because everything shares it, adding to `Object.prototype` (or any built-in prototype) affects every object in the program. That is "prototype pollution" and should never be done in app code.

## hasOwnProperty(): own vs inherited

`in` searches the whole chain. `Object.hasOwn(obj, key)` (ES2022) and `obj.hasOwnProperty(key)` only look at the object itself. Prefer `Object.hasOwn`: it also works for objects with a `null` prototype.

```js
const u2 = new User("Ravi");
console.log("name" in u2, "greet" in u2); // true true
console.log(Object.hasOwn(u2, "name")); // true
console.log(Object.hasOwn(u2, "greet")); // false (inherited)
console.log(u2.hasOwnProperty("name")); // true

for (const key in u2) console.log(key); // name (class methods are non-enumerable)
```

## Class methods live on ClassName.prototype

A [class](../02-classes-constructor/README.md) is a constructor function. Its methods are put on `ClassName.prototype`, its instance fields go on each instance, and `static` members go on the class itself.

```js
class Counter {
  count = 0; // own property of every instance
  static created = 0; // property of Counter itself
  inc() {
    return ++this.count;
  } // on Counter.prototype
}

const c = new Counter();
console.log(Object.getOwnPropertyNames(c)); // [ 'count' ]
console.log(Object.getOwnPropertyNames(Counter.prototype)); // [ 'constructor', 'inc' ]
console.log(Object.hasOwn(Counter, "created")); // true
console.log(Counter.prototype.constructor === Counter); // true
```

With `extends`, the chain simply gets longer: `instance -> Child.prototype -> Parent.prototype -> Object.prototype -> null`. See [inheritance](../04-inheritance/README.md).

## Adding methods to a prototype at runtime

Because instances look methods up live, adding to a prototype is instantly visible to every existing instance.

```js
User.prototype.shout = function () {
  return this.name.toUpperCase();
};
console.log(u2.shout()); // RAVI
```

## Common interview questions

**Q: What is the difference between `prototype` and `__proto__`?**
A: `prototype` is a property on functions; it becomes the `[[Prototype]]` of objects created with `new`. `__proto__` is an accessor on every object that exposes that object's own `[[Prototype]]`.

**Q: How does property lookup work?**
A: Own properties first, then each object up the `[[Prototype]]` chain, ending at `null`, where the result is `undefined`.

**Q: What is at the end of every prototype chain?**
A: `Object.prototype`, whose prototype is `null` (except for objects made with `Object.create(null)`, which have `null` directly).

**Q: Why are prototype methods more memory-efficient than methods in the constructor?**
A: One function on the prototype is shared by all instances; functions created in the constructor are new copies per instance.

**Q: What is prototype pollution?**
A: Modifying a shared prototype such as `Object.prototype`, often through unsafe merges of user input with keys like `__proto__`, which then affects every object.

## Key takeaways

- Each object has a single `[[Prototype]]` link; lookups walk it until `null`.
- Use `Object.getPrototypeOf` / `Object.create` instead of `__proto__`.
- Reads walk the chain; writes create own properties that shadow inherited ones.
- `Object.hasOwn` tells own from inherited; `in` checks the whole chain.
- Classes put methods on `ClassName.prototype`, fields on instances and statics on the class.
