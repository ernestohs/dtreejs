var istanbul = require('istanbul');
var vm = require('vm');
var code = "var a = 1; if (a>0) { a=2; } else { a=3; }";
var inst = new istanbul.Instrumenter();
var c = inst.instrumentSync(code, '/a.js');

var globalCov = { '/a.js': { s: {1: 0, 2: 0, 3: 0}, b: {}, f: {} } };
var sandbox = { __coverage__: globalCov };
vm.runInNewContext(c, sandbox);
console.log(JSON.stringify(globalCov));
