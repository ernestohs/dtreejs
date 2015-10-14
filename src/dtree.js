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
        root.Case = exports.Case;
        root.dtree = exports.dtree;
    }
}(typeof self !== 'undefined' ? self : this, function () {
    var Case = function (predicate, action, cont) {
        this.predicate = predicate;
        this.cont = cont;
        this.action = action;
    };

    Case.prototype = (function () {
        var doesmatch = function (value) {
            return {
                match: true,
                result: value
            }
        };
        var nomatch = {
            match: false
        };

        var _batch = function (actions, object) {
            var decision;
            var result = nomatch;
            var length = actions.length;

            for (var index = 0; index < length; index++) {
                decision = actions[index];
                if (decision instanceof Case) {
                    result = decision.evaluate(object);
                    if (result.match) {
                        object = result.result;
                        if (!decision.cont) break;
                    }
                } else throw ('Array of Case expected');
            }

            return result;
        };

        return {
            evaluate: function (object) {
                var result = nomatch;
                var match = this.predicate;

                if (match instanceof Function) match = match(object);

                if (match) switch (true) {
                    case this.action instanceof Function:
                        result = doesmatch(this.action(object));
                        break;
                    case this.action instanceof Case:
                        result = this.action.evaluate(object);
                        break;
                    case this.action instanceof Array:
                        result = _batch(this.action, object);
                        break;
                    default:
                        result = doesmatch(this.action);
                        break;
                }

                return result;
            }
        };
    })();

    var dtree = function () { };

    dtree.prototype = (function () {

        var buildPredicate = function (object) {
            return new Function(object.arguments, 'return ' + object.condition);
        };

        var resolve = function (action) {
            var result;

            if (action.arguments) result = new Function(action.arguments, 'return ' + action.func);

            else result = new Function('x', 'return ' + action.func + '(x)');
            return result;
        };

        var buildCase = function (model) {
            var action = model.result;
            if (action && action.func) {
                action = resolve(action);
            }

            else if (action && action.cases) {
                action = (new dtree).build(action);
            }

            return new Case(model.func ? buildPredicate(model.func) : true, action, model.cont);
        };

        var buildModel = function (model) {
            var cases = [];
            var casesModel = model.cases;
            var length = casesModel.length;

            for (var i = 0; i < length; i++) {
                cases.push(buildCase(casesModel[i]));
            };

            return cases;
        }

        return {
            build: function (model) {
                if (typeof model === 'string') {
                    model = JSON.parse(model);
                }

                return new Case(true, buildModel(model));
            }
        };
    })();

    return {
        Case: Case,
        dtree: dtree
    };
}));