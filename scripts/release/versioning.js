'use strict';

/**
 * Shared version-computation logic for the dev / candidate / master pipeline.
 *
 * The "last stable tag" (a plain `vX.Y.Z` tag, created only on master releases)
 * is the single source of truth for the released major.minor.patch. Every other
 * channel previews what that number would become if promoted right now, based on
 * Conventional Commits made since that tag: any BREAKING CHANGE note -> major,
 * else any `feat` commit -> minor, else -> patch.
 */

const { execFileSync } = require('child_process');
const semver = require('semver');
const conventionalCommitsParser = require('conventional-commits-parser');
const angularBump = require('conventional-changelog-angular/conventional-recommended-bump');

const STABLE_TAG_PATTERN = /^v(\d+\.\d+\.\d+)$/;
const BUMP_LEVELS = ['major', 'minor', 'patch'];
const RECORD_SEP = '';
const FIELD_SEP = '';

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function getLastStableTag() {
  const tags = git(['tag', '-l', 'v*'])
    .split('\n')
    .filter((tag) => STABLE_TAG_PATTERN.test(tag));

  if (tags.length === 0) {
    return null;
  }

  tags.sort((a, b) => semver.compare(a.slice(1), b.slice(1)));
  return tags[tags.length - 1];
}

function getCommitsSince(tag) {
  const range = tag ? `${tag}..HEAD` : 'HEAD';
  const raw = git(['log', range, `--format=%H${FIELD_SEP}%B${RECORD_SEP}`]);

  return raw
    .split(RECORD_SEP)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const sepIndex = entry.indexOf(FIELD_SEP);
      return {
        hash: entry.slice(0, sepIndex),
        message: entry.slice(sepIndex + FIELD_SEP.length).trim(),
      };
    });
}

function parseCommits(commits) {
  return commits.map(({ hash, message }) => {
    const parsed = conventionalCommitsParser.sync(message, angularBump.parserOpts);
    parsed.hash = hash;
    parsed.shortHash = hash.slice(0, 7);
    return parsed;
  });
}

function recommendedBumpType(parsedCommits) {
  const { level } = angularBump.whatBump(parsedCommits);
  return BUMP_LEVELS[level];
}

function computeNextStableVersion() {
  const lastStableTag = getLastStableTag();
  const baseVersion = lastStableTag
    ? lastStableTag.slice(1)
    : require('../../package.json').version;

  const commits = parseCommits(getCommitsSince(lastStableTag));
  const bumpType = commits.length === 0 ? 'patch' : recommendedBumpType(commits);
  const nextVersion = semver.inc(baseVersion, bumpType);

  return { lastStableTag, baseVersion, nextVersion, bumpType, commits };
}

module.exports = {
  STABLE_TAG_PATTERN,
  getLastStableTag,
  getCommitsSince,
  parseCommits,
  recommendedBumpType,
  computeNextStableVersion,
};
