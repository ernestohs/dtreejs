// Import the library (ES5 CommonJS style)
var dtreejs = require('../src/dtree.js');
var DecisionTree = dtreejs.DecisionTree;

console.log("Testing Audit Logging & Tracing Feature...\n==========================================");

var loanApprovalModel = {
    cases: [
        {
            id: "RULE_CREDIT_CHECK",
            func: {
                arguments: "applicant",
                condition: "applicant.creditScore < 600"
            },
            result: {
                arguments: "applicant",
                func: "'DENIED: Poor Credit'"
            }
        },
        {
            id: "RULE_INCOME_CHECK",
            func: {
                arguments: "applicant",
                condition: "applicant.income < 30000"
            },
            result: {
                arguments: "applicant",
                func: "'DENIED: Insufficient Income'"
            }
        },
        {
            id: "RULE_DEFAULT_APPROVAL",
            result: {
                arguments: "applicant",
                func: "'APPROVED'"
            }
        }
    ]
};

var engine = (new DecisionTree()).build(loanApprovalModel);

var applicant1 = { name: "Bob", creditScore: 550, income: 40000 };
console.log("\nEvaluating Applicant 1: " + applicant1.name);
var eval1 = engine.evaluate(applicant1, { trace: true });
console.log("Result:", eval1.result);
console.log("Audit Trace:");
console.log(JSON.stringify(eval1.trace, null, 2));


var applicant2 = { name: "Alice", creditScore: 750, income: 60000 };
console.log("\nEvaluating Applicant 2: " + applicant2.name);
var eval2 = engine.evaluate(applicant2, { trace: true });
console.log("Result:", eval2.result);
console.log("Audit Trace:");
console.log(JSON.stringify(eval2.trace, null, 2));
