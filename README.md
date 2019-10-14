# dtreejs

[![Build Status](https://travis-ci.org/ernestohs/dtreejs.svg?branch=master)](https://travis-ci.org/ernestohs/dtreejs)
[![Coverage Status](https://coveralls.io/repos/ernestohs/dtreejs/badge.svg?branch=master)](https://coveralls.io/r/ernestohs/dtreejs?branch=master)

> **A lightweight, dynamic decision tree and rule execution engine for JavaScript.**

`dtreejs` is a minimal, configuration-driven rule engine designed to evaluate complex, conditional business logic at runtime. It translates declarative JSON rule schemas into executable JavaScript functions, enabling developers to externalize business rules from application code.

---

## The Origin Story (Why `dtreejs`?)

In a large insurance ERP/CRM project, the development team argued that complex policies and rate calculation rules had to be hard-coded directly in the application database triggers and backend code. They claimed there was no quick, elegant, or maintainable way to dynamically evaluate conditional rules with multi-variable dependencies.

`dtreejs` was built to disprove that constraint. It provides a simple, serialization-friendly way to:
* **Decouple Business Logic:** Move policy criteria, tax logic, and risk multipliers out of hard-coded application loops and into serializable configuration files.
* **Update Rules Dynamically:** Modify rules in a database or via an API at runtime without redeploying backend services.
* **Chain Dependencies:** Pipeline computations sequentially so the output of one rule feeds into the evaluation criteria of the next.

---

## Features

* 🚀 **Extremely Lightweight:** Zero dependencies; core logic is under 120 lines of code.
* 📦 **Universal Module Support:** Packaged with UMD wrapper to run in Node.js, modern bundlers (Webpack, Vite, Rollup), or directly in the browser.
* 🌲 **Decision Tree Mode:** Evaluates rules sequentially and stops at the first successful match.
* ⛓️ **Continuous Pipeline Mode:** Cascades results through matching cases, enabling step-by-step data modification (e.g., adding taxes, applying sequential discounts).
* ⚙️ **Dynamic Compilation:** Translates JSON-defined predicate strings and actions into executable JavaScript functions at runtime.

---

## Installation

Install the package via npm (once published or linked):

```bash
npm install dtreejs
```

Or reference the script directly in browser environments via a standard script tag:

```html
<script src="path/to/dtree.js"></script>
```

Or load it using **AMD (RequireJS)**:

```javascript
requirejs.config({
    paths: {
        'dtreejs': 'path/to/dtree'
    }
});

requirejs(['dtreejs'], function (dtreejs) {
    var DecisionTree = dtreejs.DecisionTree;
    var Rule = dtreejs.Rule;
    // ...
});
```

A complete, runnable browser demonstration is available in the [examples/amd/](file:///home/ernestohs/r/dtreejs/examples/amd/) directory.

---

## Core Concepts

The engine operates on two core structures:

### 1. The `Rule`
A `Rule` represents a single node/rule. It contains:
* **Predicate (`func`):** A condition that evaluates the input data.
* **Action (`result`):** The output or operation to perform if the condition is met. Can be a static value, a function, a nested `Rule`, or an array of Rules.
* **Continuous Flag (`cont`):** When set to `true`, the engine continues evaluating subsequent rules using the action's output as the new input.
* **Priority (`priority`):** Optional integer. Rules are sorted descending by priority before compilation. High priority rules (e.g. 9999) evaluate first regardless of their array position.

### 2. The `DecisionTree` Engine
The builder class that parses a JSON/Object schema and compiles it into a nested structure of executable `Rule` instances.

---

## Usage Guide & Examples

### Example 1: Insurance Policy Premium Calculator (Decision Tree Mode)

In this mode, the engine stops evaluating as soon as it matches a rule. Here we define standard insurance risk categories:

```javascript
var dtreejs = require('dtreejs');
var DecisionTree = dtreejs.DecisionTree;

// 1. Define the Business Rules Model
var premiumRuleModel = {
  cases: [
    // Rule A: Underage driver with history of accidents (High Risk)
    {
      func: {
        arguments: "customer",
        condition: "customer.age < 21 && customer.accidents > 0"
      },
      result: {
        arguments: "customer",
        func: "customer.basePremium * 2.5"
      }
    },
    // Rule B: Standard young driver
    {
      func: {
        arguments: "customer",
        condition: "customer.age < 25"
      },
      result: {
        arguments: "customer",
        func: "customer.basePremium * 1.5"
      }
    },
    // Rule C: Senior driver adjustment
    {
      func: {
        arguments: "customer",
        condition: "customer.age >= 65"
      },
      result: {
        arguments: "customer",
        func: "customer.basePremium * 1.3"
      }
    },
    // Rule D: Safe driver discount (Age >= 25, 0 accidents)
    {
      func: {
        arguments: "customer",
        condition: "customer.age >= 25 && customer.accidents === 0"
      },
      result: {
        arguments: "customer",
        func: "customer.basePremium * 0.9"
      }
    },
    // Default Rule: Standard rate
    {
      result: {
        arguments: "customer",
        func: "customer.basePremium"
      }
    }
  ]
};

// 2. Build the engine
var engine = (new DecisionTree()).build(premiumRuleModel);

// 3. Evaluate profiles
console.log(engine.evaluate({ age: 19, accidents: 1, basePremium: 100 }));
// => { match: true, result: 250 } (High Risk)

console.log(engine.evaluate({ age: 35, accidents: 0, basePremium: 100 }));
// => { match: true, result: 90 } (Safe Driver Discount)
```

---

### Example 2: Sequential Tax & Discount Chaining (Continuous Pipeline Mode)

By setting `cont: true` on rules, the output of a matched rule becomes the input for the next evaluation step:

```javascript
var dtreejs = require('dtreejs');
var DecisionTree = dtreejs.DecisionTree;

var calculationPipeline = {
  cases: [
    // Step 1: Add a 10% premium tax (Always matches since there is no condition)
    {
      result: {
        arguments: "premium",
        func: "premium * 1.10"
      },
      cont: true
    },
    // Step 2: Deduct a flat $15 loyalty credit, but only if the premium is currently > $100
    {
      func: {
        arguments: "premium",
        condition: "premium > 100"
      },
      result: {
        arguments: "premium",
        func: "premium - 15"
      },
      cont: true
    }
  ]
};

var engine = (new DecisionTree()).build(calculationPipeline);

// Evaluation: (120 * 1.10) -> 132. Since 132 > 100, apply credit -> 132 - 15 = 117.
console.log(engine.evaluate(120));
// => { match: true, result: 117 }
```

You can find runnable versions of these scenarios in the [examples/](file:///home/ernestohs/r/dtreejs/examples/) directory.

---

### Example 3: Composed Complex Rules (Nested & Programmatic)

Because `dtreejs` relies entirely on standard JavaScript objects/JSON for its configuration, it naturally supports complex rule composition without requiring a bespoke templating language.

**Strategy A: Hierarchical / Nested Rule Trees**
A `Rule` action can be configured to contain its own `cases: [...]`. This recursively evaluates an entirely new sub-tree, which is perfect for isolating complex logic (like geographical routing) without repeating conditions.

```javascript
var internationalTaxModel = {
  cases: [
    {
      func: { arguments: "order", condition: "order.country === 'US'" },
      result: {
        // NESTED SUB-TREE: Evaluates ONLY if the parent rule matches
        cases: [
          {
            func: { arguments: "order", condition: "order.state === 'CA'" },
            result: { arguments: "order", func: "order.amount * 0.0725" }
          },
          {
            func: { arguments: "order", condition: "order.state === 'NY'" },
            result: { arguments: "order", func: "order.amount * 0.04" }
          }
        ]
      }
    }
  ]
};
```

**Strategy B: Programmatic Composition in JS**
You don't need to write monolithic JSON rule files. You can write reusable chunks of rules (e.g. global discounts) and dynamically assemble them using standard ES5 arrays before building the engine.

```javascript
// 1. Reusable global rule block
var globalDiscounts = [
  {
    func: { arguments: "amount", condition: "amount > 500" },
    result: { arguments: "amount", func: "amount * 0.9" },
    cont: true
  }
];

// 2. Specific regional rule
var ukTaxRule = {
  result: { arguments: "amount", func: "amount * 1.20" },
  cont: true
};

// 3. Programmatically compose them!
var ukPipelineModel = {
  cases: [].concat(globalDiscounts, [ukTaxRule])
};

var ukEngine = (new DecisionTree()).build(ukPipelineModel);
```

---

## API Reference

### `new DecisionTree()`
Instantiates a new rule compiler instance.

#### `.build(model)`
* **Parameters:** `model` (String (JSON) | Object) - The rule structure configuration.
* **Returns:** `Rule` - A root `Rule` representing the compiled tree.

---

### `Rule(predicate, action, continuous)`
Class representing a compiled rule node.

#### `.evaluate(inputData, context, options)`
* **Parameters:** 
  * `inputData` (any) - The primary data object to be evaluated by the rule predicates.
  * `context` (any) - *Optional*. A global context or environment metadata object passed alongside the primary data.
  * `options` (Object) - *Optional*. Configuration object.
    * `options.trace` (Boolean): If set to `true`, the engine will return an audit trail of which rules were evaluated.
* **Returns:** `{ match: boolean, result: any, trace?: Array }`
  * `match`: `true` if a rule condition was met and action executed.
  * `result`: The output value of the action (or input value if passed down in pipeline).
  * `trace`: Included if `options.trace` is enabled. Contains `{ ruleId, matched }` records.

---

## Security & Trust Boundary (Feature 5: Safe Parser)

> [!NOTE]
> **Safe Expression Validation Applied**
> 
> `dtreejs` historically compiled conditions using `new Function(...)`. To prevent **Remote Code Execution (RCE)** and **XSS** when loading external JSON rules, the engine now incorporates a strict `RegEx`-based Safe Parser. 
> 
> Any condition or function string containing parens for invocation `()`, assignments `=`, or unapproved variables will be explicitly blocked before compilation. This securely sandboxes the engine without needing a heavy AST parser.

---

## License

This project is licensed under the [MIT License](file:///home/ernestohs/r/dtreejs/LICENSE).
