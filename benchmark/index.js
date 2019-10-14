var Benchmark = require('benchmark');
var dtreejs = require('../src/dtree.js');
var DecisionTree = dtreejs.DecisionTree;

var benchSuite = new Benchmark.Suite();

var simpleModel = {
    cases: [
        { func: { arguments: "x", condition: "x > 10" }, result: { arguments: "x", func: "'high'" } },
        { func: { arguments: "x", condition: "x <= 10" }, result: { arguments: "x", func: "'low'" } }
    ]
};

var engine = new DecisionTree().build(simpleModel);

benchSuite.add('DecisionTree#build', function() {
    new DecisionTree().build(simpleModel);
})
.add('Rule#evaluate (simple)', function() {
    engine.evaluate(15);
})
.add('Rule#evaluate (nested)', function() {
    engine.evaluate(5);
})
.on('cycle', function(event) {
    console.log(String(event.target));
})
.on('complete', function() {
    console.log('Fastest is ' + this.filter('fastest').pluck('name'));
})
.run({ 'async': false });
