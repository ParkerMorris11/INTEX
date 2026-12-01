#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { Parser } = require('@dbml/core');

const REPO_ROOT = path.resolve(__dirname, '../../..');
const DBML_PATH = process.argv[2] ? path.resolve(process.argv[2]) : path.join(REPO_ROOT, 'docs/is402/SRCA_ERD.dbml');
const MIGRATIONS_DIR = path.join(REPO_ROOT, 'app/src/db/migrations');
// The ERD is frozen at migrations 001-011 (402-10: later changes go in SCHEMA_DELTA.md, not the ERD).
const MIGRATION_RANGE = Array.from({ length: 11 }, (_, i) => String(i + 1).padStart(3, '0'));

const unquote = (id) => id.trim().replace(/^"|"$/g, '').toLowerCase();
const parseCols = (s) => s.split(',').map(unquote).filter(Boolean);
const fkKey = (t, cols, rt, rcols) => `${t}(${cols.join(',')})->${rt}(${rcols.join(',')})`;
const setKey = (cols) => [...cols].sort().join(',');
const noStrings = (s) => s.replace(/'(?:[^']|'')*'/g, "''");
const colFlags = (def) => ({ nn: /\b(?:NOT\s+NULL|PRIMARY\s+KEY)\b/i.test(noStrings(def)), uq: /\bUNIQUE\b/i.test(noStrings(def)),
  pk: /\bPRIMARY\s+KEY\b/i.test(noStrings(def)) });
// Table-level PRIMARY KEY / UNIQUE (...) clause, with optional CONSTRAINT name and NULLS NOT DISTINCT.
const keyClause = (cl) => cl.match(/^(?:CONSTRAINT\s+"?\w+"?\s+)?(PRIMARY\s+KEY|UNIQUE)\s*(?:NULLS\s+(?:NOT\s+)?DISTINCT\s*)?\(([^)]+)\)/i);

function stripCommentsAndBodies(sql) {
  let out = '';
  for (let i = 0; i < sql.length; ) {
    if (sql[i] === '$' && sql[i + 1] === '$') {
      const end = sql.indexOf('$$', i + 2);
      i = end === -1 ? sql.length : end + 2;
    } else if (sql[i] === '-' && sql[i + 1] === '-') {
      const nl = sql.indexOf('\n', i + 2);
      i = nl === -1 ? sql.length : nl;
    } else if (sql[i] === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      i = end === -1 ? sql.length : end + 2;
    } else if (sql[i] === "'") {
      out += sql[i++];
      while (i < sql.length) {
        out += sql[i];
        if (sql[i++] === "'") {
          if (sql[i] === "'") out += sql[i++];
          else break;
        }
      }
    } else {
      out += sql[i++];
    }
  }
  return out;
}

function splitTopLevel(str, sep = ',') {
  const parts = [];
  let depth = 0, inStr = false, start = 0;
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (c === "'") { inStr = !inStr; continue; }
    if (inStr) continue;
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === sep && depth === 0) {
      parts.push(str.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(str.slice(start));
  return parts;
}

function parseMigrations(dir) {
  const tables = new Map(), keys = new Map(), fks = new Set(), missing = [];
  const all = fs.readdirSync(dir).filter((f) => /^\d{3}_.*\.sql$/.test(f)).sort();
  const files = MIGRATION_RANGE.map((n) => all.find((f) => f.startsWith(`${n}_`)) || (missing.push(n), null)).filter(Boolean);
  const addKey = (tbl, kind, cols) => {
    const k = keys.get(tbl); if (kind === 'pk') k.pk = setKey(cols);
    else if (cols.length === 1) tables.get(tbl).get(cols[0]).uq = true; else k.uqs.add(setKey(cols));
    if (kind === 'pk') cols.forEach((c) => { tables.get(tbl).get(c).nn = true; });
  };

  for (const file of files) {
    const clean = stripCommentsAndBodies(fs.readFileSync(path.join(dir, file), 'utf8'));
    for (const rawStmt of splitTopLevel(clean, ';')) {
      const stmt = rawStmt.trim();
      const ct = stmt.match(/^CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?("?\w+"?)\s*\(([\s\S]+)\)$/i);
      if (ct) {
        const tbl = unquote(ct[1]);
        const cols = tables.get(tbl) || new Map();
        tables.set(tbl, cols); if (!keys.has(tbl)) keys.set(tbl, { pk: '', uqs: new Set() });
        const tblKeys = [];
        for (const rawClause of splitTopLevel(ct[2], ',')) {
          const cl = rawClause.trim();
          if (!cl) continue;
          const tfk = cl.match(/^(?:CONSTRAINT\s+"?\w+"?\s+)?FOREIGN\s+KEY\s*\(([^)]+)\)\s*REFERENCES\s+("?\w+"?)\s*\(([^)]+)\)/i);
          if (tfk) { fks.add(fkKey(tbl, parseCols(tfk[1]), unquote(tfk[2]), parseCols(tfk[3]))); continue; }
          const kc = keyClause(cl);
          if (kc) { tblKeys.push([/^P/i.test(kc[1]) ? 'pk' : 'uq', parseCols(kc[2])]); continue; }
          if (/^(?:CONSTRAINT|PRIMARY\s+KEY|UNIQUE|CHECK|EXCLUDE|FOREIGN\s+KEY)\b/i.test(cl)) continue;
          const cm = cl.match(/^("?\w+"?)\s+([\s\S]+)$/);
          if (!cm) continue;
          const col = unquote(cm[1]), fl = colFlags(cm[2]);
          cols.set(col, { nn: fl.nn, uq: fl.uq && !fl.pk });
          if (fl.pk) tblKeys.push(['pk', [col]]);
          const ref = cm[2].match(/\bREFERENCES\s+("?\w+"?)\s*\(([^)]+)\)/i);
          if (ref) fks.add(fkKey(tbl, [col], unquote(ref[1]), parseCols(ref[2])));
        }
        for (const [kind, kcols] of tblKeys) addKey(tbl, kind, kcols);
        continue;
      }
      const at = stmt.match(/^ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?("?\w+"?)\s+([\s\S]+)$/i);
      if (!at) continue;
      const tbl = unquote(at[1]);
      const cols = tables.get(tbl);
      if (!cols) continue;
      for (const rawAct of splitTopLevel(at[2], ',')) {
        const act = rawAct.trim();
        const addFk = act.match(/^ADD\s+(?:CONSTRAINT\s+"?\w+"?\s+)?FOREIGN\s+KEY\s*\(([^)]+)\)\s*REFERENCES\s+("?\w+"?)\s*\(([^)]+)\)/i);
        if (addFk) { fks.add(fkKey(tbl, parseCols(addFk[1]), unquote(addFk[2]), parseCols(addFk[3]))); continue; }
        const alt = act.match(/^ALTER\s+(?:COLUMN\s+)?("?\w+"?)\s+(SET|DROP)\s+NOT\s+NULL/i);
        if (alt && cols.has(unquote(alt[1]))) { cols.get(unquote(alt[1])).nn = /SET/i.test(alt[2]); continue; }
        const addKc = act.match(/^ADD\s+([\s\S]+)$/i) && keyClause(act.replace(/^ADD\s+/i, ''));
        if (addKc) { addKey(tbl, /^P/i.test(addKc[1]) ? 'pk' : 'uq', parseCols(addKc[2])); continue; }
        const addCol = act.match(/^ADD\s+(?:COLUMN\s+)?(?:IF\s+NOT\s+EXISTS\s+)?("?\w+"?)\s+([\s\S]+)$/i);
        if (addCol && !/^(?:CONSTRAINT|CHECK|UNIQUE|PRIMARY|FOREIGN)\b/i.test(addCol[1])) {
          const col = unquote(addCol[1]), fl = colFlags(addCol[2]);
          cols.set(col, { nn: fl.nn, uq: fl.uq && !fl.pk });
          if (fl.pk) addKey(tbl, 'pk', [col]);
          const ref = addCol[2].match(/\bREFERENCES\s+("?\w+"?)\s*\(([^)]+)\)/i);
          if (ref) fks.add(fkKey(tbl, [col], unquote(ref[1]), parseCols(ref[2])));
          continue;
        }
        const dropCol = act.match(/^DROP\s+(?:COLUMN\s+)?(?:IF\s+EXISTS\s+)?("?\w+"?)\b/i);
        if (dropCol && !/^(?:CONSTRAINT)\b/i.test(dropCol[1])) cols.delete(unquote(dropCol[1]));
      }
    }
  }
  // A FK is 1:1 when its columns are the child's whole PK or exactly a UNIQUE key; otherwise many-to-one.
  const fkKind = new Map();
  for (const fk of fks) {
    const [, t, c] = fk.match(/^(\w+)\(([^)]+)\)/), cs = c.split(','), k = keys.get(t);
    const uniq = k.pk === setKey(cs) || (cs.length === 1 ? tables.get(t).get(cs[0]).uq : k.uqs.has(setKey(cs)));
    fkKind.set(fk, uniq ? '1-1' : 'n-1');
  }
  return { tables, keys, fks: fkKind, fileCount: files.length, missing };
}

function parseDbml(filePath) {
  const schema = Parser.parse(fs.readFileSync(filePath, 'utf8'), 'dbml').schemas[0];
  const tables = new Map(), keys = new Map();
  for (const t of schema.tables) {
    const name = t.name.toLowerCase(), pk = t.fields.filter((f) => f.pk).map((f) => f.name.toLowerCase()), uqs = new Set();
    tables.set(name, new Map(t.fields.map((f) => [f.name.toLowerCase(), { nn: Boolean(f.not_null || f.pk), uq: Boolean(f.unique) }])));
    for (const ix of t.indexes || []) {
      const cs = ix.columns.map((c) => String(c.value).toLowerCase());
      if (ix.pk) { pk.push(...cs); cs.forEach((c) => { tables.get(name).get(c).nn = true; }); } else if (ix.unique && cs.length > 1) uqs.add(setKey(cs));
      else if (ix.unique) tables.get(name).get(cs[0]).uq = true;
    }
    keys.set(name, { pk: setKey(pk), uqs });
  }
  const refs = [];
  for (const r of schema.refs) {
    // `>` puts the FK on endpoint 0, `<` and `-` (1:1) put it on endpoint 1 (same rule @dbml/core's SQL export uses).
    const [e0, e1] = r.endpoints, child = e0.relation === '*' ? e0 : e1, parent = child === e0 ? e1 : e0;
    const kind = e0.relation === '*' && e1.relation === '*' ? 'n-n' : e0.relation === '1' && e1.relation === '1' ? '1-1' : 'n-1';
    refs.push({ kind, key: fkKey(child.tableName.toLowerCase(), child.fieldNames.map((f) => f.toLowerCase()),
                    parent.tableName.toLowerCase(), parent.fieldNames.map((f) => f.toLowerCase())) });
  }
  return { tables, keys, refs };
}

const sql = parseMigrations(MIGRATIONS_DIR);
const dbml = parseDbml(DBML_PATH);
const errors = sql.missing.map((n) => `Missing migration ${n}_*.sql (ERD is pinned to 001-011)`);

for (const t of sql.tables.keys()) if (!dbml.tables.has(t)) errors.push(`Missing table in DBML: ${t}`);
for (const t of dbml.tables.keys()) if (!sql.tables.has(t)) errors.push(`Extra table in DBML: ${t}`);
for (const [t, sqlCols] of sql.tables) {
  const dbmlCols = dbml.tables.get(t);
  if (!dbmlCols) continue;
  for (const c of sqlCols.keys()) if (!dbmlCols.has(c)) errors.push(`Missing column in DBML: ${t}.${c}`);
  for (const c of dbmlCols.keys()) if (!sqlCols.has(c)) errors.push(`Extra column in DBML: ${t}.${c}`);
  for (const [c, s] of sqlCols) {
    const d = dbmlCols.get(c); if (!d) continue;
    if (d.nn !== s.nn) errors.push(`Nullability mismatch ${t}.${c}: SQL ${s.nn ? 'NOT NULL' : 'nullable'}, DBML ${d.nn ? 'not null' : 'nullable'}`);
    if (d.uq !== s.uq) errors.push(`Single-column UNIQUE mismatch ${t}.${c}: SQL ${s.uq}, DBML ${d.uq}`);
  }
  const sk = sql.keys.get(t), dk = dbml.keys.get(t);
  if (sk.pk !== dk.pk) errors.push(`PK mismatch ${t}: SQL (${sk.pk}), DBML (${dk.pk})`);
  for (const u of sk.uqs) if (!dk.uqs.has(u)) errors.push(`Missing composite UNIQUE in DBML: ${t}(${u})`);
  for (const u of dk.uqs) if (!sk.uqs.has(u)) errors.push(`Extra composite UNIQUE in DBML: ${t}(${u})`);
}

const dbmlRefSet = new Map(dbml.refs.map((r) => [r.key, r.kind]));
if (dbmlRefSet.size !== dbml.refs.length) errors.push(`Duplicate refs in DBML (${dbml.refs.length - dbmlRefSet.size})`);
for (const [ref, kind] of dbmlRefSet) {
  if (!sql.fks.has(ref)) errors.push(`Bogus/mismatched DBML ref (not a real FK): ${ref}`);
  else if (sql.fks.get(ref) !== kind) errors.push(`Cardinality mismatch ${ref}: SQL ${sql.fks.get(ref)}, DBML ${kind}`);
}
for (const fk of sql.fks.keys()) if (!dbmlRefSet.has(fk)) errors.push(`Missing SQL FK in DBML: ${fk}`);

const totalCols = [...sql.tables.values()].reduce((n, s) => n + s.size, 0);
const kinds = [...sql.fks.values()].filter((k) => k === '1-1').length;
const status = errors.length === 0 ? 'PASS' : 'FAIL';
console.log(`${status}: ${path.basename(DBML_PATH)} vs ${sql.fileCount} migrations — tables ${dbml.tables.size}/${sql.tables.size}, columns ${[...dbml.tables.values()].reduce((n, s) => n + s.size, 0)}/${totalCols}, refs ${dbml.refs.length}/${sql.fks.size} (${kinds} one-to-one); nullability, PK and UNIQUE keys compared`);
for (const e of errors) console.error(`  - ${e}`);
process.exit(errors.length === 0 ? 0 : 1);
