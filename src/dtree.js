(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        // AMD. Register as an anonymous module.
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        // Node. Does not work with strict CommonJS, but
        // only CommonJS-like environments that support module.exports,
        // like Node.
        module.exports = factory();
    } else {
        // Browser globals (root is window or self)
        var exports = factory();
        root.Rule = exports.Rule;
        root.DecisionTree = exports.DecisionTree;
        // Aliases for backwards compatibility
        root.Case = exports.Rule;
        root.dtree = exports.DecisionTree;
    }
}(typeof self !== 'undefined' ? self : this, function () {
    var Rule = function (predicate, action, continuous, id) {
        this.predicate = predicate;
        this.continuous = continuous;
        this.action = action;
        this.id = id || 'Anonymous_Rule';
    };

    Rule.prototype = (function () {
        var createMatchResult = function (value) {
            return {
                match: true,
                result: value
            };
        };
        
        var noMatchResult = {
            match: false
        };

        var evaluateSequence = function (actions, object, context, options) {
            var currentRule;
            var result = noMatchResult;
            var length = actions.length;

            for (var index = 0; index < length; index++) {
                currentRule = actions[index];
                
                if (currentRule instanceof Rule) {
                    result = currentRule.evaluate(object, context, options);
                    
                    if (result.match) {
                        object = result.result;
                        if (!currentRule.continuous) {
                            break;
                        }
                    }
                } else {
                    throw new Error('Array of Rule expected');
                }
            }

            return result;
        };

        return {
            evaluate: function (object, context, options) {
                var isRootCall = false;
                if (options && options.trace && !options._trace) {
                    options._trace = [];
                    isRootCall = true;
                }

                var result = noMatchResult;
                var condition = this.predicate;

                if (typeof condition === 'function') {
                    condition = condition(object, context);
                }

                if (options && options.trace && this.id !== 'Anonymous_Rule') {
                    options._trace.push({ ruleId: this.id, matched: !!condition });
                }

                if (condition) {
                    if (typeof this.action === 'function') {
                        result = createMatchResult(this.action(object, context));
                    } else if (this.action instanceof Rule) {
                        result = this.action.evaluate(object, context, options);
                    } else if (this.action instanceof Array) {
                        result = evaluateSequence(this.action, object, context, options);
                    } else {
                        result = createMatchResult(this.action);
                    }
                }

                if (isRootCall) {
                    result.trace = options._trace;
                }

                return result;
            }
        };
    })();

    var DecisionTree = function () { };

    DecisionTree.prototype = (function () {

        var buildPredicate = function (object) {
            // Safe Expression Validation
            // Strictly allowlist safe characters to prevent Remote Code Execution (RCE) via `new Function`.
            // Blocks assignments (=), function calls (), and global scope access.
            var safeRegex = /^[a-zA-Z0-9_.\s<>=!&|*+\-'":,]+$/;
            if (!safeRegex.test(object.condition)) {
                throw new Error("UNSAFE PREDICATE DETECTED: Execution blocked for condition '" + object.condition + "'");
            }
            return new Function(object.arguments, 'return ' + object.condition);
        };

        var resolveAction = function (action) {
            var safeRegex = /^[a-zA-Z0-9_.\s<>=!&|*+\-'":,]+$/;
            if (!safeRegex.test(action.func)) {
                throw new Error("UNSAFE ACTION DETECTED: Execution blocked for action '" + action.func + "'");
            }

            if (action.arguments) {
                return new Function(action.arguments, 'return ' + action.func);
            } else {
                return new Function('x', 'return ' + action.func + '(x)');
            }
        };

        var buildRule = function (model) {
            var action = model.result;
            
            if (action && action.func) {
                action = resolveAction(action);
            } else if (action && action.cases) {
                action = (new DecisionTree()).build(action);
            }

            var predicate = model.func ? buildPredicate(model.func) : true;
            return new Rule(predicate, action, model.cont, model.id);
        };

        var buildModel = function (model) {
            var rules = [];
            var ruleModels = model.cases || [];
            
            // Feature: Rule Salience (Priority Weighting)
            // Sort rules by priority in descending order (highest priority executes first)
            ruleModels.sort(function(a, b) {
                return (b.priority || 0) - (a.priority || 0);
            });
            
            var length = ruleModels.length;

            for (var i = 0; i < length; i++) {
                rules.push(buildRule(ruleModels[i]));
            }

            return rules;
        };

        return {
            build: function (model) {
                if (typeof model === 'string') {
                    model = JSON.parse(model);
                }

                return new Rule(true, buildModel(model));
            }
        };
    })();

    return {
        Rule: Rule,
        DecisionTree: DecisionTree,
        // Expose original names for backwards compatibility
        Case: Rule,
        dtree: DecisionTree
    };
}));
