/**
 * One version, stated once: package.json. This script makes sure the lock file and the changelog
 * agree with it, so no release can go out without notes.
 *
 *   node scripts/version.mjs          check
 *   node scripts/version.mjs notes    print the changelog section of the current version
 */
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const { version } = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));
const changelog = read('CHANGELOG.md');

const problems = [];
if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
  problems.push(`"${version}" in package.json is not a MAJOR.MINOR.PATCH version.`);
}
if (lock.version !== version || lock.packages[''].version !== version) {
  problems.push('package-lock.json has another version. Use "npm version <x.y.z> --no-git-tag-version".');
}
if (!changelog.includes('\n## [Unreleased]\n')) problems.push('CHANGELOG.md needs an "## [Unreleased]" section.');

const sections = changelog.split(/^## /m).slice(1);
const releases = sections.filter((s) => !s.startsWith('[Unreleased]'));
const [heading = '', ...body] = (releases[0] ?? '').split('\n');
const notes = body.join('\n').split(/^\[/m)[0].trim();
const match = heading.match(/^\[(.+)\] - (\d{4}-\d{2}-\d{2})$/);
if (!match) problems.push('The newest release in CHANGELOG.md must look like "## [1.2.3] - 2026-01-31".');
else {
  if (match[1] !== version) problems.push(`CHANGELOG.md is at ${match[1]} but package.json is at ${version}.`);
  if (!notes) problems.push(`CHANGELOG.md has no notes for ${match[1]}.`);
}

if (problems.length) {
  console.error(problems.map((p) => `- ${p}`).join('\n'));
  process.exit(1);
}
console.log(process.argv[2] === 'notes' ? notes : `Version ${version} is consistent.`);
