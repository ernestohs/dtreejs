const expect = require('chai').expect;
const dtree = require('../src/dtree');
const DecisionTree = dtree.DecisionTree;
const Rule = dtree.Rule;
const testCases = require('./test_cases.json');

function buildRule(config) {
    if (config === 'not_a_rule') return 'not_a_rule';
    let predicate = config.predicate;
    if (config.predicateFunc) {
        predicate = new Function('obj', config.predicateFunc);
    }
    
    let action = config.action;
    if (config.actionFunc) {
        action = new Function('obj', config.actionFunc);
    } else if (config.actionRule) {
        action = buildRule(config.actionRule);
    } else if (config.actionRules) {
        action = config.actionRules.map(buildRule);
    }
    
    return new Rule(predicate, action, config.continuous, config.ruleId);
}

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
        testCases.filter(function(tc) { return tc.suite === 'Rule'; }).forEach(function(tc) {
            it(tc.name, function() {
                if (tc.expectedError) {
                    const rule = buildRule(tc.rule);
                    expect(function() {
                        rule.evaluate(tc.input, null, tc.options);
                    }).to.throw(tc.expectedError);
                } else {
                    const rule = buildRule(tc.rule);
                    const result = rule.evaluate(tc.input, null, tc.options);
                    
                    if (tc.hasOwnProperty('expectedMatch')) {
                        expect(result.match).to.equal(tc.expectedMatch);
                    }
                    if (tc.hasOwnProperty('expectedResult')) {
                        expect(result.result).to.deep.equal(tc.expectedResult);
                    }
                    if (tc.hasOwnProperty('expectedTrace')) {
                        expect(result.trace).to.be.an('array');
                        expect(result.trace).to.deep.equal(tc.expectedTrace);
                    }
                    if (tc.expectedTraceUndefined) {
                        expect(result.trace).to.be.undefined;
                    }
                }
            });
        });
    });

    describe('DecisionTree', function() {
        testCases.filter(function(tc) { return tc.suite === 'DecisionTree'; }).forEach(function(tc) {
            it(tc.name, function() {
                if (tc.expectedError) {
                    expect(function() {
                        new DecisionTree().build(tc.model);
                    }).to.throw(new RegExp(tc.expectedError));
                } else {
                    const engine = new DecisionTree().build(tc.model);
                    const result = engine.evaluate(tc.input);
                    
                    if (tc.hasOwnProperty('expectedMatch')) {
                        expect(result.match).to.equal(tc.expectedMatch);
                    }
                    if (tc.hasOwnProperty('expectedResult')) {
                        expect(result.result).to.deep.equal(tc.expectedResult);
                    }
                }
            });
        });
    });
});
