// Import the library
var dtreejs = require('../src/dtree.js');
var DecisionTree = dtreejs.DecisionTree;

console.log("Exploring Composed Complex Rules...\n====================================");

/**
 * Strategy 1: Nested / Hierarchical Trees
 * The engine natively supports nesting trees within the `result` of a parent rule.
 * This is incredibly useful for grouping complex geographic or categorical logic
 * without repeating predicates over and over.
 */

var internationalTaxModel = {
    cases: [
        // PARENT RULE: Is the customer from the US?
        {
            func: { arguments: "order", condition: "order.country === 'US'" },
            result: {
                // NESTED SUB-TREE: Only evaluates if the parent rule matches
                cases: [
                    {
                        func: { arguments: "order", condition: "order.state === 'CA'" },
                        result: { arguments: "order", func: "order.amount * 0.0725 // California Tax" }
                    },
                    {
                        func: { arguments: "order", condition: "order.state === 'NY'" },
                        result: { arguments: "order", func: "order.amount * 0.04 // New York Tax" }
                    },
                    {
                        result: { arguments: "order", func: "0 // Default US Tax" }
                    }
                ]
            }
        },
        // PARENT RULE: Is the customer from the EU?
        {
            func: { arguments: "order", condition: "order.country === 'EU'" },
            result: {
                cases: [
                    {
                        func: { arguments: "order", condition: "order.memberState === 'Germany'" },
                        result: { arguments: "order", func: "order.amount * 0.19 // VAT" }
                    },
                    {
                        result: { arguments: "order", func: "order.amount * 0.20 // Default EU VAT" }
                    }
                ]
            }
        }
    ]
};

var taxEngine = (new DecisionTree()).build(internationalTaxModel);

console.log("\n--- Strategy 1: Nested Rule Trees ---");
var order1 = { country: 'US', state: 'CA', amount: 100 };
var order2 = { country: 'EU', memberState: 'Germany', amount: 100 };

console.log("Order 1 (US-CA) Tax:", taxEngine.evaluate(order1).result); // Should be 7.25
console.log("Order 2 (EU-GER) Tax:", taxEngine.evaluate(order2).result); // Should be 19


/**
 * Strategy 2: Programmatic Rule Composition
 * Since rules are just JSON objects, you can use pure JavaScript to programmatically
 * build, compose, and reuse rule blocks before passing them to the engine.
 */

// A reusable sub-rule representing standard global discounts
var globalDiscounts = [
    {
        // We use a dedicated condition rule to check if loyalty discount applies
        func: { arguments: "amount, loyaltyYears", condition: "loyaltyYears > 5" },
        result: { arguments: "amount", func: "amount - 20" },
        cont: true
    },
    {
        func: { arguments: "amount", condition: "amount > 500" },
        result: { arguments: "amount", func: "amount * 0.9 // 10% off huge orders" },
        cont: true
    }
];

// A dynamic builder function that composes a region-specific pipeline
function buildRegionalPipeline(regionalTaxRule) {
    return {
        cases: [].concat(
            globalDiscounts,       // 1. Always apply global discounts first
            [regionalTaxRule]      // 2. Then apply the specific regional rule
        )
    };
}

var ukTaxRule = {
    result: { arguments: "amount", func: "amount * 1.20 // UK VAT" },
    cont: true
};

// Compose the final complex model in pure JS
var ukPipelineModel = buildRegionalPipeline(ukTaxRule);
var ukPipelineEngine = (new DecisionTree()).build(ukPipelineModel);

console.log("\n--- Strategy 2: Programmatic Composition ---");
// Base: 1000. 
// > 500 (-10%) -> 900. 
// UK VAT (+20%) -> 1080.
// Note: In continuous mode, the object passed from rule to rule is the *result* of the previous rule.
var finalPrice = ukPipelineEngine.evaluate(1000).result;
console.log("Composed UK Order Final Price:", finalPrice);
