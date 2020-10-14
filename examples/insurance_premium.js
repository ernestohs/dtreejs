/**
 * dtreejs - Insurance Premium Calculator Example
 * 
 * This example demonstrates how dtreejs can be used to evaluate dynamic business rules
 * for an Insurance ERP/CRM system without hard-coding rules in the application logic.
 * 
 * Run this example using: node examples/insurance_premium.js
 */

// Import the library (ES5 CommonJS style)
const dtreejs = require('../src/dtree.js');
const DecisionTree = dtreejs.DecisionTree;

// 1. Define the Business Rules Model in JSON
// In a real ERP/CRM, this JSON would be loaded dynamically from a Database or API.
const premiumRuleModel = {
    cases: [
        // Rule 1: High risk drivers (e.g. under 21 with a history of accidents)
        {
            func: {
                arguments: "customer",
                condition: "customer.age < 21 && customer.accidents > 0"
            },
            result: {
                arguments: "customer",
                // High base premium plus high risk multiplier
                func: "customer.basePremium * 2.5"
            }
        },
        // Rule 2: Young drivers under 25 (standard youth premium rate)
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
        // Rule 3: Senior drivers (risk adjustment for elderly)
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
        // Rule 4: Safe driver discount (no accidents and age >= 25)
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
        // Rule 5: Default case (Standard adult premium rate)
        {
            result: {
                arguments: "customer",
                func: "customer.basePremium"
            }
        },
        // Rule 6: FRAUD CHECK (Has extreme priority so it executes FIRST, regardless of its position in the array)
        {
            priority: 9999,
            func: {
                arguments: "customer",
                condition: "customer.accidents >= 3"
            },
            result: {
                arguments: "customer",
                func: "999999 // Deny coverage"
            }
        }
    ]
};

// 2. Build the Decision Tree
console.log("Compiling business rules using DecisionTree...");
const premiumEngine = (new DecisionTree()).build(premiumRuleModel);

// 3. Test Customers profiles
const customers = [
    { name: "John (Teen, 1 accident)", age: 19, accidents: 1, basePremium: 100 },
    { name: "Sarah (Young adult, safe)", age: 24, accidents: 0, basePremium: 100 },
    { name: "David (Adult, 1 accident)", age: 40, accidents: 1, basePremium: 100 },
    { name: "Emma (Adult, safe driver)", age: 40, accidents: 0, basePremium: 100 },
    { name: "Robert (Senior driver)", age: 72, accidents: 0, basePremium: 100 },
    { name: "Victor (Fraudster)", age: 30, accidents: 4, basePremium: 100 }
];

// Helper for string padding in ES5
const padEnd = function(str, targetLength) {
    while (str.length < targetLength) {
        str += ' ';
    }
    return str;
}

console.log("\nEvaluating insurance premium rates:\n==================================================");

customers.forEach((customer) => {
    let evaluation = premiumEngine.evaluate(customer);
    if (evaluation.match) {
        console.log("- " + padEnd(customer.name, 25) + " | Base: $" + customer.basePremium + " | Calculated: $" + evaluation.result);
    } else {
        console.log("- " + padEnd(customer.name, 25) + " | No matching premium rule found.");
    }
});

// 4. Demonstration of Continuous (Pipeline) Mode
// Let's chain sequential rules:
// - Step 1: Base tax application (add 10%)
// - Step 2: Safe driver cashback ($15 off)
console.log("\n==================================================");
console.log("Demonstrating Continuous (Pipeline) Evaluation:");
console.log("==================================================");

const discountPipelineModel = {
    cases: [
        // Case 1: Apply standard 10% premium tax (cont: true)
        {
            result: {
                arguments: "premium",
                func: "premium * 1.10"
            },
            cont: true
        },
        // Case 2: Apply safe driver flat $15 rebate if input premium > 100 (cont: true)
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

const pipelineEngine = (new DecisionTree()).build(discountPipelineModel);

const initialPremium = 120;
const pipelineResult = pipelineEngine.evaluate(initialPremium);
console.log("Initial Premium: $" + initialPremium);
console.log("Step 1 (Tax 10%): $" + (initialPremium * 1.1));
console.log("Step 2 (Safe Driver rebate -$15): $" + ((initialPremium * 1.1) - 15));
console.log("Final Pipeline Result: $" + pipelineResult.result);
