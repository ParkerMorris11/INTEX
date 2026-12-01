#!/usr/bin/env node
'use strict';

/**
 * eval_rubric.js — total the team self-grading scorecard by grade bucket.
 *
 *   npm run rubric                          score docs/guidelines/rubric_scorecard.json
 *   node scripts/eval_rubric.js --file X    score a filled-in copy (e.g. one per teammate)
 *   node scripts/eval_rubric.js --todo      only list criteria below Proficient or unscored
 *   node scripts/eval_rubric.js --validate  check the JSON only (used by npm run check)
 *
 * Grade = 5 buckets x 20%: IS 401, IS 402, IS 403, IS 404, Presentation.
 * Bucket score = sum(weight x level) / 100, where exemplary 1.0, proficient 0.8,
 * developing 0.5, missing 0. UNSCORED criteria count as 0 (so the total is a
 * floor, not a guess) and are listed so someone scores them.
 *
 * The levels are typed in by people. This script does not and cannot verify
 * live AWS, Trello, FigJam, Learning Suite or upload slots. "hints" only say a
 * repo file exists; they never change a score.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_FILE = path.join(ROOT, 'docs', 'guidelines', 'rubric_scorecard.json');
const BUCKETS = ['IS401', 'IS402', 'IS403', 'IS404', 'PRES'];

function argValue(argv, name) {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
}

/** "401-01..401-07" -> ["401-01", ..., "401-07"]; "CL-B07..CL-B12" works too. */
function expandReqs(list) {
  const out = [];
  for (const item of list) {
    const m = /^([A-Z0-9]+-[A-Z]?)(\d+)\.\.\1(\d+)$/.exec(item);
    if (!m) { out.push(item); continue; }
    const [, prefix, a, b] = m;
    if (Number(a) > Number(b)) { out.push(item); continue; } // backwards range: fails the catalog check
    for (let n = Number(a); n <= Number(b); n += 1) out.push(`${prefix}${String(n).padStart(a.length, '0')}`);
  }
  return out;
}

/** Every requirement ID that appears as a table row in docs/rubric/R*.md. */
function knownReqIds() {
  const dir = path.join(ROOT, 'docs', 'rubric');
  const ids = new Set();
  for (const f of fs.readdirSync(dir).filter((n) => /^R\d.*\.md$/.test(n))) {
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/^\|\s*([A-Z0-9]+-[A-Z]?\d+)\s*\|/gm)) ids.add(m[1]);
  }
  return ids;
}

/** The only level names allowed, and the share of a criterion's weight each one earns. */
const LEVELS = { exemplary: 1.0, proficient: 0.8, developing: 0.5, missing: 0.0 };

const isNum = (n) => typeof n === 'number' && Number.isFinite(n);
const own = (obj, k) => obj !== null && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, k);

function validate(card, ids = knownReqIds()) {
  const errors = [];
  if (ids.size === 0) errors.push('no requirement IDs found in docs/rubric/R*.md; cannot check the catalog');

  // Levels: exactly the documented keys, with exactly the documented values.
  const levels = card && card.levels;
  if (!levels || typeof levels !== 'object' || Array.isArray(levels)) {
    errors.push('"levels" must be an object');
  } else {
    const keys = Object.keys(levels).sort();
    if (JSON.stringify(keys) !== JSON.stringify(Object.keys(LEVELS).sort())) errors.push(`"levels" must have exactly: ${Object.keys(LEVELS).join(', ')}`);
    for (const [k, v] of Object.entries(LEVELS)) if (own(levels, k) && levels[k] !== v) errors.push(`levels.${k} must be ${v}`);
  }

  const buckets = Array.isArray(card && card.buckets) ? card.buckets : [];
  const got = buckets.map((b) => b && b.id);
  if (JSON.stringify(got) !== JSON.stringify(BUCKETS)) errors.push(`buckets must be ${BUCKETS.join(', ')} in that order (got ${got.join(', ')})`);
  const seen = new Set();
  for (const b of buckets) {
    if (!b || !Array.isArray(b.criteria) || b.criteria.length === 0) {
      errors.push(`${b && b.id}: "criteria" must be a non-empty array`);
      continue;
    }
    let total = 0;
    for (const c of b.criteria) {
      const id = (c && c.id) || '(no id)';
      if (!c || typeof c.id !== 'string' || !c.id) errors.push(`${b.id}: a criterion has no id`);
      else if (seen.has(c.id)) errors.push(`${c.id}: duplicate id`);
      else seen.add(c.id);
      if (!isNum(c.weight) || c.weight < 0) errors.push(`${id}: weight must be a number >= 0`);
      else total += c.weight;
      if (c.bonus !== undefined && (!isNum(c.bonus) || c.bonus < 0)) errors.push(`${id}: bonus must be a number >= 0`);
      if (!(c.level === null || (typeof c.level === 'string' && own(LEVELS, c.level)))) {
        errors.push(`${id}: level must be null or one of ${Object.keys(LEVELS).join(', ')}`);
      }
      if (!Array.isArray(c.reqs) || c.reqs.length === 0 || c.reqs.some((r) => typeof r !== 'string' || !r)) {
        errors.push(`${id}: reqs must be a non-empty list of requirement IDs`);
      } else {
        for (const r of expandReqs(c.reqs)) if (!ids.has(r)) errors.push(`${id}: requirement ${r} is not in docs/rubric/R*.md`);
      }
    }
    if (total !== 100) errors.push(`${b.id}: weights add up to ${total}, not 100`);
  }
  return errors;
}

function score(card) {
  const levels = LEVELS; // validated to match card.levels before scoring
  return card.buckets.map((b) => {
    let pts = 0;
    let bonus = 0;
    const todo = [];
    for (const c of b.criteria) {
      const v = c.level === null ? null : levels[c.level];
      if (c.bonus) { if (v) bonus += c.bonus * v; }
      else if (v !== null) pts += c.weight * v;
      if (v === null || v < levels.proficient) todo.push(c);
    }
    return { bucket: b, pct: pts, bonus, todo, scored: b.criteria.filter((c) => c.level !== null).length };
  });
}

function hintStatus(c) {
  return (c.hints || []).map((h) => `${fs.existsSync(path.join(ROOT, h)) ? 'present' : 'MISSING'}: ${h}`);
}

function main(argv = process.argv.slice(2), log = console.log) {
  const file = path.resolve(argValue(argv, '--file') || DEFAULT_FILE);
  const card = JSON.parse(fs.readFileSync(file, 'utf8'));
  const errors = validate(card);
  if (errors.length) {
    for (const e of errors) log(`INVALID ${e}`);
    return 1;
  }
  if (argv.includes('--validate')) {
    log(`rubric scorecard OK: ${path.relative(process.cwd(), file)} (5 buckets, weights 100 each, every requirement ID exists)`);
    return 0;
  }

  const rows = score(card);
  const todoOnly = argv.includes('--todo');
  if (!todoOnly) {
    log('Bucket (20% each)                               Score   Scored');
    for (const r of rows) {
      log(`${r.bucket.name.padEnd(46)} ${r.pct.toFixed(1).padStart(6)}%  ${r.scored}/${r.bucket.criteria.length}${r.bonus ? `  (+${r.bonus.toFixed(1)} pt EC)` : ''}`);
    }
    const overall = rows.reduce((s, r) => s + r.pct, 0) / rows.length;
    log(`${'OVERALL (average of the 5 buckets)'.padEnd(46)} ${overall.toFixed(1).padStart(6)}%`);
    log('Unscored criteria count as 0, so this is a floor. Team-proposed weights, not official.\n');
  }
  log('Below Proficient or unscored (fix or score these next):');
  for (const r of rows) {
    for (const c of r.todo) {
      log(`  ${c.id.padEnd(7)} ${String(c.level || 'UNSCORED').padEnd(10)} w${String(c.weight || `+${c.bonus}`).padEnd(3)} ${c.name}  [${(c.reqs || []).join(', ')}]`);
      for (const h of hintStatus(c)) log(`           ${h}`);
    }
  }
  return 0;
}

if (require.main === module) process.exit(main());

module.exports = { main, validate, score, expandReqs };
