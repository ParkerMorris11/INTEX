#!/usr/bin/env python3
"""schema.json (from schema-introspect.sql) -> docs/is402/SRCA_ERD.dbml. Usage: build-dbml.py schema.json"""
import json, sys, pathlib, re
here = pathlib.Path(__file__).resolve().parent
d = json.load(open(sys.argv[1])); dom = json.load(open(here/'domains.json'))
SKIP = {'schema_migrations'}  # migration ledger, not a domain table
def ty(t):
    t = re.sub(r'^character varying\((\d+)\)$', r'varchar(\1)', t)
    t = {'character varying':'varchar','timestamp with time zone':'timestamptz','timestamp(6) without time zone':'timestamp','character(64)':'char(64)','character(2)':'char(2)','character(3)':'char(3)'}.get(t, t)
    return t
tabs = [t for t in d['tables'] if t['name'] not in SKIP]
names = {t['name'] for t in tabs}
grp = {n: g for g, v in dom.items() for n in v[2]}
missing = names - set(grp); extra = set(grp) - names
assert not missing and not extra, (missing, extra)
cons = [c for c in d['cons'] if c['table'] in names]
pk = {c['table']: c['cols'] for c in cons if c['type'] == 'p'}
uq = {}
for c in cons:
    if c['type'] == 'u': uq.setdefault(c['table'], []).append(c['cols'])
fks = [c for c in cons if c['type'] == 'f']
nfk = len(fks)
o = [f'''// Solomon Rise & Care (SR&C): PostgreSQL 16 ERD, {len(tabs)} tables, migrations 001-024
// Generated from the live catalog of a database built by srca_init.sql (tools/schema-introspect.sql + tools/build-dbml.py).
// Excluded: schema_migrations (the migration ledger). Views are listed in the workbook, not drawn.
// Expression/partial unique indexes are not expressible here; they are listed in the workbook "Constraints" tab.

Project SRCA_INTEX_F26 {{
  database_type: "PostgreSQL"
  Note: "Team 4-07, IS 402 ERD ({len(tabs)} tables, {nfk} foreign keys, {len(dom)} domains)"
}}
''']
for t in tabs:
    n = t['name']; p = pk.get(n, [])
    o.append(f'Table {n} {{')
    for c in t['cols']:
        f = []
        if len(p) == 1 and c['name'] == p[0]: f.append('pk')
        elif c['notnull'] or c['name'] in p: f.append('not null')
        if any(u == [c['name']] for u in uq.get(n, [])): f.append('unique')
        o.append(f"  {c['name']} {ty(c['type'])}" + (f" [{', '.join(f)}]" if f else ''))
    ix = []
    if len(p) > 1: ix.append(f"    ({', '.join(p)}) [pk]")
    for u in uq.get(n, []):
        if len(u) > 1: ix.append(f"    ({', '.join(u)}) [unique]")
    if ix: o.append('  indexes {\n' + '\n'.join(ix) + '\n  }')
    o.append('}\n')
for g, v in dom.items():
    o.append(f"TableGroup {re.sub(r'[^A-Za-z0-9]+','_',v[0]).strip('_')} {{\n" + ''.join(f'  {x}\n' for x in v[2]) + '}\n')
tcol = {t['name']: {c['name']: c for c in t['cols']} for t in tabs}
for c in sorted(fks, key=lambda c: (c['table'], c['cols'])):
    ch, pa = c['table'], c['rtable']
    one = c['cols'] == pk.get(ch) or c['cols'] in uq.get(ch, [])
    opt = not all(tcol[ch][x]['notnull'] for x in c['cols'])
    rel = '-' if one else '>'
    l = c['cols'][0] if len(c['cols']) == 1 else '(' + ', '.join(c['cols']) + ')'
    r = c['rcols'][0] if len(c['rcols']) == 1 else '(' + ', '.join(c['rcols']) + ')'
    note = {'c':'on delete cascade','n':'on delete set null','r':'on delete restrict','a':'on delete no action'}[c['ondelete']]
    # '-' refs are symmetric in DBML; list the parent (referenced) side first so tools that treat the first endpoint as the one side draw the arrow correctly
    lhs, rhs = (f'{pa}.{r}', f'{ch}.{l}') if one else (f'{ch}.{l}', f'{pa}.{r}')
    o.append(f"Ref: {lhs} {rel} {rhs} // {'optional (0..1)' if opt else 'mandatory (1..1)'}{', one-to-one' if one else ''}, {note}")
out = here.parent/'SRCA_ERD.dbml'
out.write_text('\n'.join(o) + '\n'); print(out, len(tabs), 'tables', nfk, 'FKs')
