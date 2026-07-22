#!/usr/bin/env node
'use strict';

// Prints the version for a release-candidate build: ${major}.${minor}.${patch}-rc${buildCount}
// buildCount is the number of rc tags already cut for this particular
// major.minor.patch (i.e. it resets whenever the previewed base version changes).

const { execFileSync } = require('child_process');
const { computeNextStableVersion } = require('./versioning');

const { nextVersion, bumpType, lastStableTag, commits } = computeNextStableVersion();

const existingRcTags = execFileSync('git', ['tag', '-l', `v${nextVersion}-rc*`], { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);

const buildNumber = existingRcTags.length + 1;

process.stderr.write(
  `base=${nextVersion} bump=${bumpType} lastStableTag=${lastStableTag || '(none)'} commitsSince=${commits.length} priorRcBuilds=${existingRcTags.length}\n`
);
process.stdout.write(`${nextVersion}-rc${buildNumber}\n`);
