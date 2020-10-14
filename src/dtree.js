(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        const exports = factory();
        root.Rule = exports.Rule;
        root.DecisionTree = exports.DecisionTree;
        root.Case = exports.Rule;
        root.dtree = exports.DecisionTree;
    }
}(typeof self !== 'undefined' ? self : this, function () {
    class Rule {
        constructor(predicate, action, continuous, id = 'Anonymous_Rule') {
            this.predicate = predicate;
            this.continuous = continuous;
            this.action = action;
            this.id = id;
        }

        evaluate(object, context, options) {
            let isRootCall = false;
            if (options && options.trace && !options._trace) {
                options._trace = [];
                isRootCall = true;
            }

            let result = { match: false };
            let condition = this.predicate;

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

        static evaluateSequence(actions, object, context, options) {
            let result = { match: false };

            for (let i = 0; i < actions.length; i++) {
                const currentRule = actions[i];
                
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
    }

    class DecisionTree {
        static buildPredicate(object) {
            const safeRegex = /^[a-zA-Z0-9_.\s<>=!&|*+\-'":,]+$/;
            if (!safeRegex.test(object.condition)) {
                throw new Error(`UNSAFE PREDICATE DETECTED: Execution blocked for condition '${object.condition}'`);
            }
            return new Function(object.arguments, `return ${object.condition}`);
        }

        static resolveAction(action) {
            const safeRegex = /^[a-zA-Z0-9_.\s<>=!&|*+\-'":,]+$/;
            if (!safeRegex.test(action.func)) {
                throw new Error(`UNSAFE ACTION DETECTED: Execution blocked for action '${action.func}'`);
            }

            if (action.arguments) {
                return new Function(action.arguments, `return ${action.func}`);
            } else {
                return new Function('x', `return ${action.func}(x)`);
            }
        }

        static buildRule(model) {
            let action = model.result;
            
            if (action && action.func) {
                action = DecisionTree.resolveAction(action);
            } else if (action && action.cases) {
                action = new DecisionTree().build(action);
            }

            const predicate = model.func ? DecisionTree.buildPredicate(model.func) : true;
            return new Rule(predicate, action, model.cont, model.id);
        }

        static buildModel(model) {
            const rules = [];
            const ruleModels = model.cases || [];
            
            ruleModels.sort((a, b) => (b.priority || 0) - (a.priority || 0));
            
            for (let i = 0; i < ruleModels.length; i++) {
                rules.push(DecisionTree.buildRule(ruleModels[i]));
            }

            return rules;
        }

        build(model) {
            let parsedModel = model;
            if (typeof parsedModel === 'string') {
                parsedModel = JSON.parse(parsedModel);
            }

            return new Rule(true, DecisionTree.buildModel(parsedModel));
        }
    }

    return {
        Rule,
        DecisionTree,
        Case: Rule,
        dtree: DecisionTree
    };
}));
