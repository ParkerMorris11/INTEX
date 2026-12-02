'use strict';
// Builds a throwaway repo root for tests: the real docs/requirements.json plus a frozen
// COMMAND_CENTER.md sample (test/fixtures/command-center.sample.md). main's live
// COMMAND_CENTER.md is marked stale and no longer carries the PR/domain tables these tests parse.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const REAL_ROOT = path.resolve(__dirname, '../../../..');
const SAMPLE_CC = path.resolve(__dirname, '../fixtures/command-center.sample.md');

let cached = null;
function fixtureRepoRoot() {
  if (cached && fs.existsSync(cached)) return cached;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'intex-dash-root-'));
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  fs.copyFileSync(SAMPLE_CC, path.join(root, 'docs', 'COMMAND_CENTER.md'));
  fs.copyFileSync(path.join(REAL_ROOT, 'docs', 'requirements.json'), path.join(root, 'docs', 'requirements.json'));
  process.on('exit', () => {
    try { fs.rmSync(root, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  });
  cached = root;
  return root;
}

module.exports = { fixtureRepoRoot, SAMPLE_CC, REAL_ROOT };
