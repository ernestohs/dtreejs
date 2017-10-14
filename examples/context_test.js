// Import the library (ES5 CommonJS style)
var dtreejs = require('../src/dtree.js');
var DecisionTree = dtreejs.DecisionTree;

console.log("Testing Context Injection Feature...\n======================================");

var promoRuleModel = {
    cases: [
        {
            func: {
                arguments: "customer, ctx",
                // Uses 'ctx' to read external context variables
                condition: "ctx.activePromo === 'HOLIDAY_50' && customer.loyaltyYears > 2"
            },
            result: {
                arguments: "customer, ctx",
                func: "customer.basePremium - 50"
            }
        },
        {
            result: {
                arguments: "customer",
                func: "customer.basePremium"
            }
        }
    ]
};

var engine = (new DecisionTree()).build(promoRuleModel);

var customer = { name: "Alice", loyaltyYears: 3, basePremium: 100 };

// Scenario A: No active promo
var contextA = { activePromo: null };
console.log("Scenario A (No Promo): Calculated = $" + engine.evaluate(customer, contextA).result);

// Scenario B: Active promo
var contextB = { activePromo: "HOLIDAY_50" };
console.log("Scenario B (Holiday Promo): Calculated = $" + engine.evaluate(customer, contextB).result);
