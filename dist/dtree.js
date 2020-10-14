'use strict';

var _createClass = function () { function defineProperties(target, props) { for (var i = 0; i < props.length; i++) { var descriptor = props[i]; descriptor.enumerable = descriptor.enumerable || false; descriptor.configurable = true; if ("value" in descriptor) descriptor.writable = true; Object.defineProperty(target, descriptor.key, descriptor); } } return function (Constructor, protoProps, staticProps) { if (protoProps) defineProperties(Constructor.prototype, protoProps); if (staticProps) defineProperties(Constructor, staticProps); return Constructor; }; }();

var _typeof = typeof Symbol === "function" && typeof Symbol.iterator === "symbol" ? function (obj) { return typeof obj; } : function (obj) { return obj && typeof Symbol === "function" && obj.constructor === Symbol && obj !== Symbol.prototype ? "symbol" : typeof obj; };

function _classCallCheck(instance, Constructor) { if (!(instance instanceof Constructor)) { throw new TypeError("Cannot call a class as a function"); } }

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if ((typeof module === 'undefined' ? 'undefined' : _typeof(module)) === 'object' && module.exports) {
        module.exports = factory();
    } else {
        var exports = factory();
        root.Rule = exports.Rule;
        root.DecisionTree = exports.DecisionTree;
        root.Case = exports.Rule;
        root.dtree = exports.DecisionTree;
    }
})(typeof self !== 'undefined' ? self : undefined, function () {
    var Rule = function () {
        function Rule(predicate, action, continuous) {
            var id = arguments.length > 3 && arguments[3] !== undefined ? arguments[3] : 'Anonymous_Rule';

            _classCallCheck(this, Rule);

            this.predicate = predicate;
            this.continuous = continuous;
            this.action = action;
            this.id = id;
        }

        _createClass(Rule, [{
            key: 'evaluate',
            value: function evaluate(object, context, options) {
                var isRootCall = false;
                if (options && options.trace && !options._trace) {
                    options._trace = [];
                    isRootCall = true;
                }

                var result = { match: false };
                var condition = this.predicate;

                if (typeof condition === 'function') {
                    condition = condition(object, context);
                }

                if (options && options.trace && this.id !== 'Anonymous_Rule') {
                    options._trace.push({ ruleId: this.id, matched: !!condition });
                }

                if (condition) {
                    if (typeof this.action === 'function') {
                        result = { match: true, result: this.action(object, context) };
                    } else if (this.action instanceof Rule) {
                        result = this.action.evaluate(object, context, options);
                    } else if (this.action instanceof Array) {
                        result = Rule.evaluateSequence(this.action, object, context, options);
                    } else {
                        result = { match: true, result: this.action };
                    }
                }

                if (isRootCall) {
                    result.trace = options._trace;
                }

                return result;
            }
        }], [{
            key: 'evaluateSequence',
            value: function evaluateSequence(actions, object, context, options) {
                var result = { match: false };

                for (var i = 0; i < actions.length; i++) {
                    var currentRule = actions[i];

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
            }
        }]);

        return Rule;
    }();

    var DecisionTree = function () {
        function DecisionTree() {
            _classCallCheck(this, DecisionTree);
        }

        _createClass(DecisionTree, [{
            key: 'build',
            value: function build(model) {
                var parsedModel = model;
                if (typeof parsedModel === 'string') {
                    parsedModel = JSON.parse(parsedModel);
                }

                return new Rule(true, DecisionTree.buildModel(parsedModel));
            }
        }], [{
            key: 'buildPredicate',
            value: function buildPredicate(object) {
                var safeRegex = /^[a-zA-Z0-9_.\s<>=!&|*+\-'":,]+$/;
                if (!safeRegex.test(object.condition)) {
                    throw new Error('UNSAFE PREDICATE DETECTED: Execution blocked for condition \'' + object.condition + '\'');
                }
                return new Function(object.arguments, 'return ' + object.condition);
            }
        }, {
            key: 'resolveAction',
            value: function resolveAction(action) {
                var safeRegex = /^[a-zA-Z0-9_.\s<>=!&|*+\-'":,]+$/;
                if (!safeRegex.test(action.func)) {
                    throw new Error('UNSAFE ACTION DETECTED: Execution blocked for action \'' + action.func + '\'');
                }

                if (action.arguments) {
                    return new Function(action.arguments, 'return ' + action.func);
                } else {
                    return new Function('x', 'return ' + action.func + '(x)');
                }
            }
        }, {
            key: 'buildRule',
            value: function buildRule(model) {
                var action = model.result;

                if (action && action.func) {
                    action = DecisionTree.resolveAction(action);
                } else if (action && action.cases) {
                    action = new DecisionTree().build(action);
                }

                var predicate = model.func ? DecisionTree.buildPredicate(model.func) : true;
                return new Rule(predicate, action, model.cont, model.id);
            }
        }, {
            key: 'buildModel',
            value: function buildModel(model) {
                var rules = [];
                var ruleModels = model.cases || [];

                ruleModels.sort(function (a, b) {
                    return (b.priority || 0) - (a.priority || 0);
                });

                for (var i = 0; i < ruleModels.length; i++) {
                    rules.push(DecisionTree.buildRule(ruleModels[i]));
                }

                return rules;
            }
        }]);

        return DecisionTree;
    }();

    return {
        Rule: Rule,
        DecisionTree: DecisionTree,
        Case: Rule,
        dtree: DecisionTree
    };
});
