'use strict';

const fs = require('node:fs');
const path = require('node:path');

const SCAN_PATTERNS = [
  { name: 'aws-arn', re: /\barn:aws[a-z-]*:[^\s"'<>)]+/gi },
  { name: 'email', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/g },
  {
    name: 'phone',
    re: /(?<![A-Za-z0-9_])\+\d{1,3}(?:[\s.-]\(\d{2,4}\)[\s.-]?\d{3,4}[\s.-]?\d{3,4}|[\s.-]\d{5,10}|(?:[\s.-]\d{2,4}){2,4})(?![A-Za-z0-9_:])/g,
  },
  { name: 'phone', re: /(?<![A-Za-z0-9_])\+\d{10,15}(?![A-Za-z0-9_:])/g },
  { name: 'phone', re: /(?<![A-Za-z0-9_])\(\d{3}\)[\s.-]?\d{3}[\s.-]\d{4}\b/g },
  { name: 'phone', re: /(?<![A-Za-z0-9_.-])\d{3}[-.\s]\d{3}[-.\s]\d{4}(?![A-Za-z0-9_.-])/g },
  { name: 'aws-account-12digit', re: /\b\d{12}\b/g },
  { name: 'postgres-url', re: /\bpostgres(?:ql)?:\/\/\S+/gi },
  { name: 'github-token', re: /(?<![A-Za-z0-9])gh[po]_[A-Za-z0-9_]*|\bgh[usr]_[A-Za-z0-9]{20,}/g },
  { name: 'github-pat', re: /(?<![A-Za-z0-9])github_pat_[A-Za-z0-9_]*/g },
  { name: 'vercel-deploy-hook', re: /(?:https?:\/\/)?api\.vercel\.com\/v\d+\/integrations\/deploy[^\s"'<>)]*/gi },
  { name: 'aws-access-key', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { name: 'sk-token', re: /\bsk-(?:proj-|ant-)?[A-Za-z0-9]{20,}/g },
  { name: 'slack-token', re: /\bxox[abpr]-[A-Za-z0-9-]{10,}/g },
  { name: 'bearer-token', re: /\bBearer\s+[A-Za-z0-9._~+/=-]{6,}/g },
  { name: 'private-key', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/g },
];

const REDACT_ONLY_PATTERNS = new Set([
  'github-token',
  'github-pat',
  'github-token-env',
  'vercel-deploy-hook',
  'vercel-deploy-hook-env',
]);

function maskSample(raw, patternName) {
  if (patternName && REDACT_ONLY_PATTERNS.has(patternName)) {
    return '[redacted]';
  }
  const s = String(raw ?? '');
  if (/(?:ghp|gho|github_pat)_|api\.vercel\.com\/v\d+\/integrations\/deploy/i.test(s)) {
    return '[redacted]';
  }
  if (s.length <= 6) return '***';
  return `${s.slice(0, 2)}***${s.slice(-2)}`;
}

function walkFiles(rootDir) {
  const results = [];
  function visit(current) {
    const entries = fs.readdirSync(current, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        visit(fullPath);
      } else if (entry.isFile()) {
        results.push(fullPath);
      }
    }
  }
  visit(rootDir);
  return results;
}

function scanDist(dir, opts = {}) {
  const resolvedDir = path.resolve(dir);
  const options = opts && typeof opts === 'object' ? opts : {};
  const env = options.env !== undefined ? options.env : process.env;
  const runtimeToken = (
    typeof options.githubToken === 'string'
      ? options.githubToken
      : env && typeof env.GITHUB_TOKEN === 'string'
        ? env.GITHUB_TOKEN
        : ''
  ).trim();
  const runtimeDeployHook = (
    env && typeof env.VERCEL_DASHBOARD_DEPLOY_HOOK === 'string'
      ? env.VERCEL_DASHBOARD_DEPLOY_HOOK
      : ''
  ).trim();

  const files = walkFiles(resolvedDir);
  const findings = [];

  for (const fullPath of files) {
    const relPath = path.relative(resolvedDir, fullPath).split(path.sep).join('/');
    const content = fs.readFileSync(fullPath, 'utf8');

    if (runtimeToken && content.includes(runtimeToken)) {
      findings.push({
        file: relPath,
        pattern: 'github-token-env',
        sample: '[redacted]',
      });
    }

    if (runtimeDeployHook && content.includes(runtimeDeployHook)) {
      findings.push({
        file: relPath,
        pattern: 'vercel-deploy-hook-env',
        sample: '[redacted]',
      });
    }

    for (const { name, re } of SCAN_PATTERNS) {
      re.lastIndex = 0;
      let match;
      while ((match = re.exec(content)) !== null) {
        findings.push({
          file: relPath,
          pattern: name,
          sample: maskSample(match[0], name),
        });
        if (match.index === re.lastIndex) {
          re.lastIndex += 1;
        }
      }
    }
  }

  return findings;
}

if (require.main === module) {
  const targetArg = process.argv[2] || path.resolve(__dirname, '../dist');
  const resolved = path.resolve(targetArg);
  if (!fs.existsSync(resolved)) {
    console.error(`scan-dist: directory not found: ${resolved}`);
    process.exit(1);
  }
  const findings = scanDist(resolved);
  if (findings.length > 0) {
    console.error(`scan-dist: found ${findings.length} potential leak(s) in ${targetArg}:`);
    for (const f of findings) {
      console.error(`  - ${f.file} [${f.pattern}] ${f.sample}`);
    }
    process.exit(1);
  }
  console.log(`scan-dist: 0 findings in ${targetArg}`);
}

module.exports = {
  scanDist,
};
