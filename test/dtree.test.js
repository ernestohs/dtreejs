const expect = require('chai').expect;
const dtree = require('../src/dtree');
const DecisionTree = dtree.DecisionTree;
const Rule = dtree.Rule;

describe('dtreejs', function() {
    describe('Environment', function() {
        it('should register browser globals if module and define are undefined', function() {
            const fs = require('fs');
            const vm = require('vm');
            const istanbul = require('istanbul');
            const covKey = Object.keys(global).filter(function(k) { return k.indexOf('$$cov_') === 0; })[0];
            const code = fs.readFileSync(__dirname + '/../src/dtree.js', 'utf8');
            const instrumenter = new istanbul.Instrumenter({ coverageVariable: covKey || '__coverage__' });
            const filepath = require('path').resolve(__dirname + '/../src/dtree.js');
            const instrumentedCode = instrumenter.instrumentSync(code, filepath);
            
            const sandbox = { self: {} };
            vm.runInNewContext(instrumentedCode, sandbox);
            
            expect(sandbox.self.Rule).to.be.a('function');
            expect(sandbox.self.DecisionTree).to.be.a('function');
            expect(sandbox.self.Case).to.equal(sandbox.self.Rule);
            expect(sandbox.self.dtree).to.equal(sandbox.self.DecisionTree);

            // Manually merge coverage
            if (covKey && sandbox[covKey] && global[covKey]) {
                const myCov = sandbox[covKey][filepath];
                const globalCov = global[covKey][filepath];
                if (myCov && globalCov) {
                    for (let key in myCov.s) { globalCov.s[key] += myCov.s[key]; }
                    for (let key in myCov.b) { 
                        if (myCov.b[key] && globalCov.b[key]) {
                            globalCov.b[key][0] += myCov.b[key][0]; 
                            globalCov.b[key][1] += myCov.b[key][1]; 
                        }
                    }
                }
            }
        });

        it('should use `this` as root if `self` is undefined', function() {
            const fs = require('fs');
            const vm = require('vm');
            const istanbul = require('istanbul');
            const covKey = Object.keys(global).filter(function(k) { return k.indexOf('$$cov_') === 0; })[0];
            const code = fs.readFileSync(__dirname + '/../src/dtree.js', 'utf8');
            const instrumenter = new istanbul.Instrumenter({ coverageVariable: covKey || '__coverage__' });
            const filepath = require('path').resolve(__dirname + '/../src/dtree.js');
            const instrumentedCode = instrumenter.instrumentSync(code, filepath);
            
            const sandbox = {}; // no self
            vm.runInNewContext(instrumentedCode, sandbox);
            expect(sandbox.Rule).to.be.a('function');

            // Manually merge coverage
            if (covKey && sandbox[covKey] && global[covKey]) {
                const myCov = sandbox[covKey][filepath];
                const globalCov = global[covKey][filepath];
                if (myCov && globalCov) {
                    for (let key in myCov.s) { globalCov.s[key] += myCov.s[key]; }
                    for (let key in myCov.b) { 
                        if (myCov.b[key] && globalCov.b[key]) {
                            globalCov.b[key][0] += myCov.b[key][0]; 
                            globalCov.b[key][1] += myCov.b[key][1]; 
                        }
                    }
                }
            }
        });

        it('should register via AMD if define is present', function() {
            const oldDefine = global.define;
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
            const oldDefine = global.define;
            global.define = function() {};
            global.define.amd = false;
            
            delete require.cache[require.resolve('../src/dtree')];
            const dtree = require('../src/dtree');
            
            expect(dtree.Rule).to.be.a('function');
            global.define = oldDefine;
        });

        it('should fall through CommonJS if module.exports is falsy', function() {
            const fs = require('fs');
            const vm = require('vm');
            const istanbul = require('istanbul');
            const covKey = Object.keys(global).filter(function(k) { return k.indexOf('$$cov_') === 0; })[0];
            const code = fs.readFileSync(__dirname + '/../src/dtree.js', 'utf8');
            const instrumenter = new istanbul.Instrumenter({ coverageVariable: covKey || '__coverage__' });
            const filepath = require('path').resolve(__dirname + '/../src/dtree.js');
            const instrumentedCode = instrumenter.instrumentSync(code, filepath);
            
            const sandbox = { module: {}, self: {} };
            vm.runInNewContext(instrumentedCode, sandbox);
            expect(sandbox.self.Rule).to.be.a('function');

            if (covKey && sandbox[covKey] && global[covKey]) {
                const myCov = sandbox[covKey][filepath];
                const globalCov = global[covKey][filepath];
                if (myCov && globalCov) {
                    for (let key in myCov.s) { globalCov.s[key] += myCov.s[key]; }
                    for (let key in myCov.b) { 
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
            const rule = new Rule(true, 'success');
            const result = rule.evaluate({});
            expect(result.match).to.be.true;
            expect(result.result).to.equal('success');
        });

        it('should fail evaluation on false predicate', function() {
            const rule = new Rule(false, 'success');
            const result = rule.evaluate({});
            expect(result.match).to.be.false;
        });

        it('should support function as predicate', function() {
            const predicate = function(obj) { return obj.val > 5; };
            const rule = new Rule(predicate, 'success');
            
            expect(rule.evaluate({val: 6}).match).to.be.true;
            expect(rule.evaluate({val: 4}).match).to.be.false;
        });

        it('should support function as action', function() {
            const action = function(obj) { return obj.val * 2; };
            const rule = new Rule(true, action);
            
            expect(rule.evaluate({val: 5}).result).to.equal(10);
        });

        it('should support Rule as action (nested)', function() {
            const nestedRule = new Rule(true, 'nested_success');
            const rule = new Rule(true, nestedRule);
            
            const res = rule.evaluate({});
            expect(res.match).to.be.true;
            expect(res.result).to.equal('nested_success');
        });

        it('should evaluate a sequence of rules', function() {
            const action1 = new Rule(true, {val: 1}, true); // continuous
            const action2 = new Rule(true, {val: 2}, false); // not continuous
            const action3 = new Rule(true, {val: 3}, true); // should not reach
            
            const rule = new Rule(true, [action1, action2, action3]);
            const res = rule.evaluate({});
            
            expect(res.match).to.be.true;
            expect(res.result).to.deep.equal({val: 2});
        });

        it('should continue sequence if a rule does not match', function() {
            const action1 = new Rule(false, {val: 1}, true); // continuous but false
            const action2 = new Rule(true, {val: 2}, false); // not continuous, true
            const rule = new Rule(true, [action1, action2]);
            const res = rule.evaluate({});
            expect(res.match).to.be.true;
            expect(res.result).to.deep.equal({val: 2});
        });

        it('should throw an error if an array action contains non-Rules', function() {
            const rule = new Rule(true, [new Rule(true, 1, true), 'not_a_rule']);
            expect(function() {
                rule.evaluate({});
            }).to.throw('Array of Rule expected');
        });

        it('should track trace if option is provided', function() {
            const rule1 = new Rule(true, 'res', false, 'rule1');
            const rootRule = new Rule(true, [rule1], false, 'root');
            
            const options = { trace: true };
            const result = rootRule.evaluate({}, null, options);
            
            expect(result.trace).to.be.an('array');
            expect(result.trace[0].ruleId).to.equal('root');
            expect(result.trace[1].ruleId).to.equal('rule1');
        });
        
        it('should handle anonymous rules in trace', function() {
            const rule1 = new Rule(true, 'res'); // no ID
            const options = { trace: true };
            const result = rule1.evaluate({}, null, options);
            expect(result.trace).to.be.an('array');
            expect(result.trace.length).to.equal(0);
        });

        it('should not trace if trace option is false', function() {
            const rule = new Rule(true, 'success');
            const result = rule.evaluate({}, null, { trace: false });
            expect(result.trace).to.be.undefined;
        });
    });

    describe('DecisionTree', function() {
        it('should parse a string JSON model', function() {
            const engine = new DecisionTree().build('{"cases": [{"func": {"arguments": "x", "condition": "x > 5"}, "result": {"arguments": "x", "func": "x * 2"}}]}');
            expect(engine.evaluate(10).result).to.equal(20);
        });

        it('should prioritize rules based on salience', function() {
            const model = {
                cases: [
                    { id: 'low', priority: 10, result: { arguments: 'x', func: "'low'" } },
                    { id: 'high', priority: 100, result: { arguments: 'x', func: "'high'" } },
                    { id: 'none', result: { arguments: 'x', func: "'none'" } } // priority undefined defaults to 0
                ]
            };
            const engine = new DecisionTree().build(model);
            expect(engine.evaluate({}).result).to.equal('high'); // Executes high first
        });

        it('should prioritize rules based on salience with zero and negative priorities', function() {
            const model = {
                cases: [
                    { id: 'zero', priority: 0, result: { arguments: 'x', func: "'zero'" } },
                    { id: 'negative', priority: -10, result: { arguments: 'x', func: "'neg'" } },
                ]
            };
            const engine = new DecisionTree().build(model);
            expect(engine.evaluate({}).result).to.equal('zero');
        });

        it('should block unsafe predicate conditions', function() {
            const model = {
                cases: [
                    { func: { arguments: "x", condition: "console.log(x)" }, result: { arguments: "x", func: "'fail'" } }
                ]
            };
            expect(function() {
                new DecisionTree().build(model);
            }).to.throw(/UNSAFE PREDICATE DETECTED/);
        });

        it('should block unsafe action functions', function() {
            const model = {
                cases: [
                    { result: { func: "console.log('x')" } }
                ]
            };
            expect(function() {
                new DecisionTree().build(model);
            }).to.throw(/UNSAFE ACTION DETECTED/);
        });

        it('should handle actions without arguments implicitly', function() {
            const model = {
                cases: [
                    { result: { func: "Math.abs" } }
                ]
            };
            const engine = new DecisionTree().build(model);
            expect(engine.evaluate(-5).result).to.equal(5);
        });

        it('should recursively build cases', function() {
            const model = {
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
            const engine = new DecisionTree().build(model);
            expect(engine.evaluate(5).result).to.equal('positive');
        });
        
        it('should build rule if no predicate func is provided (defaults to true)', function() {
            const model = {
                cases: [
                    { result: { arguments: "x", func: "'always'" } }
                ]
            };
            const engine = new DecisionTree().build(model);
            expect(engine.evaluate(1).result).to.equal('always');
        });
        
        it('should handle null model properly', function() {
            const engine = new DecisionTree().build({});
            expect(engine.evaluate(1).match).to.be.false;
        });

        it('should build rule if action has no func or cases', function() {
            const model = { cases: [ { result: { other: "thing" } } ] };
            const engine = new DecisionTree().build(model);
            expect(engine.evaluate(1).result).to.deep.equal({ other: "thing" });
        });
    });
});
