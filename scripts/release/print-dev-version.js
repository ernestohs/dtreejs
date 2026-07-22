#!/usr/bin/env node
'use strict';

// Prints the preview version for a dev-branch build: ${major}.${minor}.${patch}-${gitHash}
// The major.minor.patch part previews what the next stable release would be
// if the current dev HEAD were promoted all the way to master right now.

const { execFileSync } = require('child_process');
const { computeNextStableVersion } = require('./versioning');

const shortSha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
const { nextVersion, bumpType, lastStableTag, commits } = computeNextStableVersion();

process.stderr.write(
  `base=${nextVersion} bump=${bumpType} lastStableTag=${lastStableTag || '(none)'} commitsSince=${commits.length}\n`
);
process.stdout.write(`${nextVersion}-${shortSha}\n`);
