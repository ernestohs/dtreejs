// Import the library (ES5 CommonJS style)
var dtreejs = require('../src/dtree.js');
var DecisionTree = dtreejs.DecisionTree;

console.log("Testing Safe Parser Feature...\n==================================");

// 1. Safe Rule
var safeRuleModel = {
    cases: [
        {
            func: {
                arguments: "customer",
                condition: "customer.age > 21"
            },
            result: {
                arguments: "customer",
                func: "customer.basePremium * 2"
            }
        }
    ]
};

try {
    var safeEngine = (new DecisionTree()).build(safeRuleModel);
    var result = safeEngine.evaluate({ age: 25, basePremium: 100 });
    console.log("[SUCCESS] Safe rule compiled and evaluated:", result.result === 200);
} catch (e) {
    console.error("[ERROR] Safe rule failed:", e.message);
}

// 2. Malicious Rule (RCE Attempt)
var maliciousRuleModel = {
    cases: [
        {
            func: {
                arguments: "customer",
                // Attacker tries to execute global node.js methods
                condition: "process.exit(1) || customer.age > 21"
            },
            result: {
                arguments: "customer",
                func: "customer.basePremium"
            }
        }
    ]
};

try {
    var maliciousEngine = (new DecisionTree()).build(maliciousRuleModel);
    console.error("[ERROR] Malicious rule bypassed the parser!");
} catch (e) {
    console.log("[SUCCESS] Malicious rule correctly blocked by sandbox:");
    console.log("          -> " + e.message);
}
