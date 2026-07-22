'use strict';

function commitLine(commit, repoUrl) {
  const scope = commit.scope ? `**${commit.scope}:** ` : '';
  const subject = commit.subject || commit.header;
  const link = repoUrl ? ` ([${commit.shortHash}](${repoUrl}/commit/${commit.hash}))` : ` (${commit.shortHash})`;
  return `- ${scope}${subject}${link}`;
}

function section(title, lines) {
  return lines.length === 0 ? '' : `### ${title}\n\n${lines.join('\n')}\n`;
}

function formatChangelogBody(commits, repoUrl) {
  const breaking = [];
  const features = [];
  const fixes = [];
  const other = [];

  commits.forEach((commit) => {
    (commit.notes || []).forEach((note) => {
      breaking.push(`- ${note.text} (${commit.shortHash})`);
    });

    const line = commitLine(commit, repoUrl);
    if (commit.type === 'feat') {
      features.push(line);
    } else if (commit.type === 'fix') {
      fixes.push(line);
    } else {
      other.push(line);
    }
  });

  return [
    section('⚠ BREAKING CHANGES', breaking),
    section('Features', features),
    section('Bug Fixes', fixes),
    section('Other Changes', other),
  ]
    .filter(Boolean)
    .join('\n');
}

module.exports = { formatChangelogBody };
