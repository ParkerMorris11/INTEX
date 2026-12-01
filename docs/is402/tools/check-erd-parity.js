#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { Parser } = require('@dbml/core');

const REPO_ROOT = path.resolve(__dirname, '../../..');
const DBML_PATH = process.argv[2] ? path.resolve(process.argv[2]) : path.join(REPO_ROOT, 'docs/is402/SRCA_ERD.dbml');
const MIGRATIONS_DIR = path.join(REPO_ROOT, 'app/src/db/migrations');

const unquote = (id) => id.trim().replace(/^"|"$/g, '').toLowerCase();
const parseCols = (s) => s.split(',').map(unquote).filter(Boolean);
const fkKey = (t, cols, rt, rcols) => `${t}(${cols.join(',')})->${rt}(${rcols.join(',')})`;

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
  const tables = new Map();
  const fks = new Set();
  const files = fs.readdirSync(dir).filter((f) => /^\d{3}_.*\.sql$/.test(f)).sort();

  for (const file of files) {
    const clean = stripCommentsAndBodies(fs.readFileSync(path.join(dir, file), 'utf8'));
    for (const rawStmt of splitTopLevel(clean, ';')) {
      const stmt = rawStmt.trim();
      const ct = stmt.match(/^CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?("?\w+"?)\s*\(([\s\S]+)\)$/i);
      if (ct) {
        const tbl = unquote(ct[1]);
        const cols = tables.get(tbl) || new Set();
        tables.set(tbl, cols);
        for (const rawClause of splitTopLevel(ct[2], ',')) {
          const cl = rawClause.trim();
          if (!cl) continue;
          const tfk = cl.match(/^(?:CONSTRAINT\s+"?\w+"?\s+)?FOREIGN\s+KEY\s*\(([^)]+)\)\s*REFERENCES\s+("?\w+"?)\s*\(([^)]+)\)/i);
          if (tfk) { fks.add(fkKey(tbl, parseCols(tfk[1]), unquote(tfk[2]), parseCols(tfk[3]))); continue; }
          if (/^(?:CONSTRAINT|PRIMARY\s+KEY|UNIQUE|CHECK|EXCLUDE|FOREIGN\s+KEY)\b/i.test(cl)) continue;
          const cm = cl.match(/^("?\w+"?)\s+([\s\S]+)$/);
          if (!cm) continue;
          const col = unquote(cm[1]);
          cols.add(col);
          const ref = cm[2].match(/\bREFERENCES\s+("?\w+"?)\s*\(([^)]+)\)/i);
          if (ref) fks.add(fkKey(tbl, [col], unquote(ref[1]), parseCols(ref[2])));
        }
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
        const addCol = act.match(/^ADD\s+(?:COLUMN\s+)?(?:IF\s+NOT\s+EXISTS\s+)?("?\w+"?)\s+([\s\S]+)$/i);
        if (addCol && !/^(?:CONSTRAINT|CHECK|UNIQUE|PRIMARY|FOREIGN)\b/i.test(addCol[1])) {
          const col = unquote(addCol[1]);
          cols.add(col);
          const ref = addCol[2].match(/\bREFERENCES\s+("?\w+"?)\s*\(([^)]+)\)/i);
          if (ref) fks.add(fkKey(tbl, [col], unquote(ref[1]), parseCols(ref[2])));
          continue;
        }
        const dropCol = act.match(/^DROP\s+(?:COLUMN\s+)?(?:IF\s+EXISTS\s+)?("?\w+"?)\b/i);
        if (dropCol && !/^(?:CONSTRAINT)\b/i.test(dropCol[1])) cols.delete(unquote(dropCol[1]));
      }
    }
  }
  return { tables, fks, fileCount: files.length };
}

function parseDbml(filePath) {
  const schema = Parser.parse(fs.readFileSync(filePath, 'utf8'), 'dbml').schemas[0];
  const tables = new Map();
  for (const t of schema.tables) tables.set(t.name.toLowerCase(), new Set(t.fields.map((f) => f.name.toLowerCase())));
  const refs = [];
  for (const r of schema.refs) {
    const [e0, e1] = r.endpoints;
    const child = e0.relation === '*' || (e0.relation === '1' && e1.relation !== '*') ? e0 : e1;
    const parent = child === e0 ? e1 : e0;
    refs.push(fkKey(child.tableName.toLowerCase(), child.fieldNames.map((f) => f.toLowerCase()),
                    parent.tableName.toLowerCase(), parent.fieldNames.map((f) => f.toLowerCase())));
  }
  return { tables, refs };
}

const sql = parseMigrations(MIGRATIONS_DIR);
const dbml = parseDbml(DBML_PATH);
const errors = [];

for (const t of sql.tables.keys()) if (!dbml.tables.has(t)) errors.push(`Missing table in DBML: ${t}`);
for (const t of dbml.tables.keys()) if (!sql.tables.has(t)) errors.push(`Extra table in DBML: ${t}`);
for (const [t, sqlCols] of sql.tables) {
  const dbmlCols = dbml.tables.get(t);
  if (!dbmlCols) continue;
  for (const c of sqlCols) if (!dbmlCols.has(c)) errors.push(`Missing column in DBML: ${t}.${c}`);
  for (const c of dbmlCols) if (!sqlCols.has(c)) errors.push(`Extra column in DBML: ${t}.${c}`);
}

const dbmlRefSet = new Set(dbml.refs);
if (dbmlRefSet.size !== dbml.refs.length) errors.push(`Duplicate refs in DBML (${dbml.refs.length - dbmlRefSet.size})`);
for (const ref of dbmlRefSet) if (!sql.fks.has(ref)) errors.push(`Bogus/mismatched DBML ref (not a real FK): ${ref}`);
for (const fk of sql.fks) if (!dbmlRefSet.has(fk)) errors.push(`Missing SQL FK in DBML: ${fk}`);

const totalCols = [...sql.tables.values()].reduce((n, s) => n + s.size, 0);
const status = errors.length === 0 ? 'PASS' : 'FAIL';
console.log(`${status}: ${path.basename(DBML_PATH)} vs ${sql.fileCount} migrations — tables ${dbml.tables.size}/${sql.tables.size}, columns ${[...dbml.tables.values()].reduce((n, s) => n + s.size, 0)}/${totalCols}, refs ${dbml.refs.length}/${sql.fks.size}`);
for (const e of errors) console.error(`  - ${e}`);
process.exit(errors.length === 0 ? 0 : 1);
