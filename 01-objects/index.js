// ```bash
// 1. object literal
// 2. constructor function 
// 3. values and methods 
// 4. access : 
//   1. dot operator 
//   2. bracket notation 
//   3. object destructuring 
//   4. spread operator 
//   5. option chaining  ?. 
// 5. Object prototype 
// 6. Object built in methods 
//   1. Object.keys()
//   2. Object.values()
//   3. Object.entries()
//   4. Object.freeze()
//   5. Object.seal()
//   6. Object.create()
//   7. Object.assign()
// ```
//  object literal

const users = {
  name: "ASHU",
  age: 23,
  email: "coderashukr321@gmail.com",
  address: {
    village: "balua"
  }
}

console.log(users.__proto__);
console.log(Object.getPrototypeOf(users)); // [[Object.prototype]]


users.firstName = "ASHUTOSH";

console.log(users);

class User {
  constructor(name, age) {
    // if properties not exits then automatically created this properties 
    this.name = name;
    this.age = age;
  }
}

// console.log(User)
const obj1 = new User("ashutosh", 21);

console.log(obj1);
// console.log(obj1);