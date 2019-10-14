var expect = require('chai').expect;
var dtree = require('../src/dtree');
var DecisionTree = dtree.DecisionTree;
var Rule = dtree.Rule;

describe('dtreejs', function() {
    describe('Environment', function() {
        it('should register browser globals if module and define are undefined', function() {
            var fs = require('fs');
            var vm = require('vm');
            var istanbul = require('istanbul');
            var covKey = Object.keys(global).filter(function(k) { return k.indexOf('$$cov_') === 0; })[0];
            var code = fs.readFileSync(__dirname + '/../src/dtree.js', 'utf8');
            var instrumenter = new istanbul.Instrumenter({ coverageVariable: covKey || '__coverage__' });
            var filepath = require('path').resolve(__dirname + '/../src/dtree.js');
            var instrumentedCode = instrumenter.instrumentSync(code, filepath);
            
            var sandbox = { self: {} };
            vm.runInNewContext(instrumentedCode, sandbox);
            
            expect(sandbox.self.Rule).to.be.a('function');
            expect(sandbox.self.DecisionTree).to.be.a('function');
            expect(sandbox.self.Case).to.equal(sandbox.self.Rule);
            expect(sandbox.self.dtree).to.equal(sandbox.self.DecisionTree);

            // Manually merge coverage
            if (covKey && sandbox[covKey] && global[covKey]) {
                var myCov = sandbox[covKey][filepath];
                var globalCov = global[covKey][filepath];
                if (myCov && globalCov) {
                    for (var key in myCov.s) { globalCov.s[key] += myCov.s[key]; }
                    for (key in myCov.b) { 
                        if (myCov.b[key] && globalCov.b[key]) {
                            globalCov.b[key][0] += myCov.b[key][0]; 
                            globalCov.b[key][1] += myCov.b[key][1]; 
                        }
                    }
                }
            }
        });

        it('should use `this` as root if `self` is undefined', function() {
            var fs = require('fs');
            var vm = require('vm');
            var istanbul = require('istanbul');
            var covKey = Object.keys(global).filter(function(k) { return k.indexOf('$$cov_') === 0; })[0];
            var code = fs.readFileSync(__dirname + '/../src/dtree.js', 'utf8');
            var instrumenter = new istanbul.Instrumenter({ coverageVariable: covKey || '__coverage__' });
            var filepath = require('path').resolve(__dirname + '/../src/dtree.js');
            var instrumentedCode = instrumenter.instrumentSync(code, filepath);
            
            var sandbox = {}; // no self
            vm.runInNewContext(instrumentedCode, sandbox);
            expect(sandbox.Rule).to.be.a('function');

            // Manually merge coverage
            if (covKey && sandbox[covKey] && global[covKey]) {
                var myCov = sandbox[covKey][filepath];
                var globalCov = global[covKey][filepath];
                if (myCov && globalCov) {
                    for (var key in myCov.s) { globalCov.s[key] += myCov.s[key]; }
                    for (key in myCov.b) { 
                        if (myCov.b[key] && globalCov.b[key]) {
                            globalCov.b[key][0] += myCov.b[key][0]; 
                            globalCov.b[key][1] += myCov.b[key][1]; 
                        }
                    }
                }
            }
        });

        it('should register via AMD if define is present', function() {
            var oldDefine = global.define;
            global.define = function(deps, factory) {
                global.define.registered = factory();
            };
            global.define.amd = true;
            
            delete require.cache[require.resolve('../src/dtree')];
            require('../src/dtree');
            
            expect(global.define.registered.Rule).to.be.a('function');
            
            global.define = oldDefine;
            delete require.cache[require.resolve('../src/dtree')];
            require('../src/dtree');
        });

        it('should fall through AMD if define.amd is falsy', function() {
            var oldDefine = global.define;
            global.define = function() {};
            global.define.amd = false;
            
            delete require.cache[require.resolve('../src/dtree')];
            var dtree = require('../src/dtree');
            
            expect(dtree.Rule).to.be.a('function');
            global.define = oldDefine;
        });

        it('should fall through CommonJS if module.exports is falsy', function() {
            var fs = require('fs');
            var vm = require('vm');
            var istanbul = require('istanbul');
            var covKey = Object.keys(global).filter(function(k) { return k.indexOf('$$cov_') === 0; })[0];
            var code = fs.readFileSync(__dirname + '/../src/dtree.js', 'utf8');
            var instrumenter = new istanbul.Instrumenter({ coverageVariable: covKey || '__coverage__' });
            var filepath = require('path').resolve(__dirname + '/../src/dtree.js');
            var instrumentedCode = instrumenter.instrumentSync(code, filepath);
            
            var sandbox = { module: {}, self: {} };
            vm.runInNewContext(instrumentedCode, sandbox);
            expect(sandbox.self.Rule).to.be.a('function');

            if (covKey && sandbox[covKey] && global[covKey]) {
                var myCov = sandbox[covKey][filepath];
                var globalCov = global[covKey][filepath];
                if (myCov && globalCov) {
                    for (var key in myCov.s) { globalCov.s[key] += myCov.s[key]; }
                    for (key in myCov.b) { 
                        if (myCov.b[key] && globalCov.b[key]) {
                            globalCov.b[key][0] += myCov.b[key][0]; 
                            globalCov.b[key][1] += myCov.b[key][1]; 
                        }
                    }
                }
            }
        });
    });

    describe('Rule', function() {
        it('should evaluate a simple primitive predicate and action', function() {
            var rule = new Rule(true, 'success');
            var result = rule.evaluate({});
            expect(result.match).to.be.true;
            expect(result.result).to.equal('success');
        });

        it('should fail evaluation on false predicate', function() {
            var rule = new Rule(false, 'success');
            var result = rule.evaluate({});
            expect(result.match).to.be.false;
        });

        it('should support function as predicate', function() {
            var predicate = function(obj) { return obj.val > 5; };
            var rule = new Rule(predicate, 'success');
            
            expect(rule.evaluate({val: 6}).match).to.be.true;
            expect(rule.evaluate({val: 4}).match).to.be.false;
        });

        it('should support function as action', function() {
            var action = function(obj) { return obj.val * 2; };
            var rule = new Rule(true, action);
            
            expect(rule.evaluate({val: 5}).result).to.equal(10);
        });

        it('should support Rule as action (nested)', function() {
            var nestedRule = new Rule(true, 'nested_success');
            var rule = new Rule(true, nestedRule);
            
            var res = rule.evaluate({});
            expect(res.match).to.be.true;
            expect(res.result).to.equal('nested_success');
        });

        it('should evaluate a sequence of rules', function() {
            var action1 = new Rule(true, {val: 1}, true); // continuous
            var action2 = new Rule(true, {val: 2}, false); // not continuous
            var action3 = new Rule(true, {val: 3}, true); // should not reach
            
            var rule = new Rule(true, [action1, action2, action3]);
            var res = rule.evaluate({});
            
            expect(res.match).to.be.true;
            expect(res.result).to.deep.equal({val: 2});
        });

        it('should continue sequence if a rule does not match', function() {
            var action1 = new Rule(false, {val: 1}, true); // continuous but false
            var action2 = new Rule(true, {val: 2}, false); // not continuous, true
            var rule = new Rule(true, [action1, action2]);
            var res = rule.evaluate({});
            expect(res.match).to.be.true;
            expect(res.result).to.deep.equal({val: 2});
        });

        it('should throw an error if an array action contains non-Rules', function() {
            var rule = new Rule(true, [new Rule(true, 1, true), 'not_a_rule']);
            expect(function() {
                rule.evaluate({});
            }).to.throw('Array of Rule expected');
        });

        it('should track trace if option is provided', function() {
            var rule1 = new Rule(true, 'res', false, 'rule1');
            var rootRule = new Rule(true, [rule1], false, 'root');
            
            var options = { trace: true };
            var result = rootRule.evaluate({}, null, options);
            
            expect(result.trace).to.be.an('array');
            expect(result.trace[0].ruleId).to.equal('root');
            expect(result.trace[1].ruleId).to.equal('rule1');
        });
        
        it('should handle anonymous rules in trace', function() {
            var rule1 = new Rule(true, 'res'); // no ID
            var options = { trace: true };
            var result = rule1.evaluate({}, null, options);
            expect(result.trace).to.be.an('array');
            expect(result.trace.length).to.equal(0);
        });

        it('should not trace if trace option is false', function() {
            var rule = new Rule(true, 'success');
            var result = rule.evaluate({}, null, { trace: false });
            expect(result.trace).to.be.undefined;
        });
    });

    describe('DecisionTree', function() {
        it('should parse a string JSON model', function() {
            var engine = new DecisionTree().build('{"cases": [{"func": {"arguments": "x", "condition": "x > 5"}, "result": {"arguments": "x", "func": "x * 2"}}]}');
            expect(engine.evaluate(10).result).to.equal(20);
        });

        it('should prioritize rules based on salience', function() {
            var model = {
                cases: [
                    { id: 'low', priority: 10, result: { arguments: 'x', func: "'low'" } },
                    { id: 'high', priority: 100, result: { arguments: 'x', func: "'high'" } },
                    { id: 'none', result: { arguments: 'x', func: "'none'" } } // priority undefined defaults to 0
                ]
            };
            var engine = new DecisionTree().build(model);
            expect(engine.evaluate({}).result).to.equal('high'); // Executes high first
        });

        it('should prioritize rules based on salience with zero and negative priorities', function() {
            var model = {
                cases: [
                    { id: 'zero', priority: 0, result: { arguments: 'x', func: "'zero'" } },
                    { id: 'negative', priority: -10, result: { arguments: 'x', func: "'neg'" } },
                ]
            };
            var engine = new DecisionTree().build(model);
            expect(engine.evaluate({}).result).to.equal('zero');
        });

        it('should block unsafe predicate conditions', function() {
            var model = {
                cases: [
                    { func: { arguments: "x", condition: "console.log(x)" }, result: { arguments: "x", func: "'fail'" } }
                ]
            };
            expect(function() {
                new DecisionTree().build(model);
            }).to.throw(/UNSAFE PREDICATE DETECTED/);
        });

        it('should block unsafe action functions', function() {
            var model = {
                cases: [
                    { result: { func: "console.log('x')" } }
                ]
            };
            expect(function() {
                new DecisionTree().build(model);
            }).to.throw(/UNSAFE ACTION DETECTED/);
        });

        it('should handle actions without arguments implicitly', function() {
            var model = {
                cases: [
                    { result: { func: "Math.abs" } }
                ]
            };
            var engine = new DecisionTree().build(model);
            expect(engine.evaluate(-5).result).to.equal(5);
        });

        it('should recursively build cases', function() {
            var model = {
                cases: [
                    {
                        func: { arguments: "x", condition: "x > 0" },
                        result: {
                            cases: [
                                { result: { arguments: "x", func: "'positive'" } }
                            ]
                        }
                    }
                ]
            };
            var engine = new DecisionTree().build(model);
            expect(engine.evaluate(5).result).to.equal('positive');
        });
        
        it('should build rule if no predicate func is provided (defaults to true)', function() {
            var model = {
                cases: [
                    { result: { arguments: "x", func: "'always'" } }
                ]
            };
            var engine = new DecisionTree().build(model);
            expect(engine.evaluate(1).result).to.equal('always');
        });
        
        it('should handle null model properly', function() {
            var engine = new DecisionTree().build({});
            expect(engine.evaluate(1).match).to.be.false;
        });

        it('should build rule if action has no func or cases', function() {
            var model = { cases: [ { result: { other: "thing" } } ] };
            var engine = new DecisionTree().build(model);
            expect(engine.evaluate(1).result).to.deep.equal({ other: "thing" });
        });
    });
});
