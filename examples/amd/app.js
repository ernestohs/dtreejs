// Configure RequireJS path to point to the source dtree.js (without extension)
requirejs.config({
    paths: {
        'dtreejs': '../../src/dtree'
    }
});

// Require the dtreejs module using 2014 AMD conventions
requirejs(['dtreejs'], function (dtreejs) {
    var dtree = dtreejs.dtree;
    var Case = dtreejs.Case;

    var outputElement = document.getElementById('output');
    function log(message) {
        console.log(message);
        outputElement.textContent += message + '\n';
    }

    log("dtreejs loaded successfully via AMD (RequireJS)!");
    log("================================================");

    // Rule model representing insurance premium logic
    var premiumRuleModel = {
        cases: [
            // Rule 1: High risk (under 21 + accident history)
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
            // Rule 2: Young driver surcharge (under 25)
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
            // Rule 3: Safe driver discount (Age >= 25, 0 accidents)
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
            // Default Case
            {
                result: {
                    arguments: "customer",
                    func: "customer.basePremium"
                }
            }
        ]
    };

    // Build the engine
    var engine = (new dtree()).build(premiumRuleModel);

    // Evaluate standard profiles
    var profiles = [
        { name: "John (19, 1 accident)", age: 19, accidents: 1, basePremium: 100 },
        { name: "Sarah (24, 0 accidents)", age: 24, accidents: 0, basePremium: 100 },
        { name: "Emma (40, 0 accidents)", age: 40, accidents: 0, basePremium: 100 }
    ];

    log("\nEvaluating Insurance Rules:");
    log("---------------------------");
    profiles.forEach(function (profile) {
        var evaluation = engine.evaluate(profile);
        log("- " + profile.name.padEnd(25) + " -> Base: $" + profile.basePremium + " | Calculated: $" + evaluation.result);
    });
});
