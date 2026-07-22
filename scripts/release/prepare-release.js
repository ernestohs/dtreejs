#!/usr/bin/env node
'use strict';

// Run on merge to master. Computes the final ${major}.${minor}.${patch}, bumps
// package.json, prepends a CHANGELOG.md entry, and writes release-notes.md
// (version details + changelog) ready for `gh release create --notes-file`.
// The caller is expected to append a Benchmarks section before creating the
// release, then commit package.json + CHANGELOG.md and tag the result.

const fs = require('fs');
const path = require('path');
const { computeNextStableVersion } = require('./versioning');
const { formatChangelogBody } = require('./changelog');

const ROOT = path.join(__dirname, '..', '..');
const pkgPath = path.join(ROOT, 'package.json');
const changelogPath = path.join(ROOT, 'CHANGELOG.md');
const notesPath = path.join(ROOT, 'release-notes.md');

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const repoUrl = (pkg.repository && pkg.repository.url ? pkg.repository.url : '')
  .replace(/^git\+/, '')
  .replace(/\.git$/, '');

const { lastStableTag, nextVersion, bumpType, commits } = computeNextStableVersion();

if (commits.length === 0) {
  process.stderr.write('No commits since the last stable release; nothing to publish.\n');
  process.exit(1);
}

const date = process.env.RELEASE_DATE || new Date().toISOString().slice(0, 10);
const changelogBody = formatChangelogBody(commits, repoUrl);

pkg.version = nextVersion;
fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);

const changelog = fs.readFileSync(changelogPath, 'utf8');
const heading = `## [${nextVersion}] - ${date}\n\n`;
const insertAt = changelog.indexOf('\n## ');
const updatedChangelog =
  insertAt === -1
    ? `${changelog}\n${heading}${changelogBody}\n`
    : `${changelog.slice(0, insertAt + 1)}${heading}${changelogBody}\n${changelog.slice(insertAt + 1)}`;
fs.writeFileSync(changelogPath, updatedChangelog);

const notes = `## Version details

- **Version:** \`${nextVersion}\`
- **Previous stable:** \`${lastStableTag ? lastStableTag.slice(1) : '(none)'}\`
- **Bump type:** ${bumpType}
- **Commits included:** ${commits.length}

${changelogBody}`;
fs.writeFileSync(notesPath, notes);

process.stdout.write(`${nextVersion}\n`);
