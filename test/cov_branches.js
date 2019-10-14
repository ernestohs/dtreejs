var fs = require('fs');
var cov = JSON.parse(fs.readFileSync('coverage/coverage.json'));
var fileCov = cov[Object.keys(cov)[0]];
var branchMap = fileCov.branchMap;
var branchStats = fileCov.b;
for (var id in branchMap) {
  var b = branchMap[id];
  var stats = branchStats[id];
  for (var i = 0; i < stats.length; i++) {
    if (stats[i] === 0) {
      console.log('Uncovered branch: line ' + b.line + ', branch ' + i, b.locations[i]);
    }
  }
}
