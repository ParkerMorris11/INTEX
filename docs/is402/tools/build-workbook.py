#!/usr/bin/env python3
"""Builds docs/is402/IS402_Team4-07_Workbook.xlsx.
Inputs: schema.json + extra.json + counts.txt (catalog dump of a database built from srca_init.sql, see tools/README in the delivery note),
        the baseline workbook (UNF/1NF/2NF/3NF tabs are carried over unchanged).
Usage: build-workbook.py DIR_WITH_JSON_AND_COUNTS
"""
import json, re, sys, pathlib, copy
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
root = pathlib.Path(__file__).resolve().parents[3]; here = pathlib.Path(__file__).resolve().parent
src = pathlib.Path(sys.argv[1])
S = json.load(open(src/'schema.json')); X = json.load(open(src/'extra.json'))
counts = dict(l.strip().split('|') for l in open(src/'counts.txt') if '|' in l)
dom = json.load(open(here/'domains.json'))
grp = {n: (g, v[0]) for g, v in dom.items() for n in v[2]}
# which migration creates each table
origin = {}
for f in sorted((root/'app/src/db/migrations').glob('[0-9][0-9][0-9]_*.sql')):
    for m in re.finditer(r'CREATE TABLE(?: IF NOT EXISTS)?\s+(?:public\.)?"?(\w+)"?', f.read_text(), re.I):
        origin.setdefault(m.group(1), f.name[:3])
origin['schema_migrations'] = 'ledger'
tabs = [t for t in S['tables'] if t['name'] != 'schema_migrations']
cons = S['cons']
pk = {c['table']: c['cols'] for c in cons if c['type'] == 'p'}
fk = {}
for c in cons:
    if c['type'] == 'f':
        for i, col in enumerate(c['cols']): fk.setdefault((c['table'], col), []).append(f"{c['rtable']}.{c['rcols'][i]}")
uq = {}
for c in cons:
    if c['type'] == 'u':
        for col in c['cols']: uq.setdefault((c['table'], col), []).append(c['name'] if len(c['cols']) > 1 else 'UQ')
def short(t):
    t = re.sub(r'^character varying\((\d+)\)$', r'varchar(\1)', t)
    return {'character varying': 'varchar', 'timestamp with time zone': 'timestamptz', 'timestamp(6) without time zone': 'timestamp', 'character(64)': 'char(64)', 'character(2)': 'char(2)', 'character(3)': 'char(3)'}.get(t, t)

base = openpyxl.load_workbook(root/'docs/is402/IS402_Team4-07_Normalization.xlsx')
wb = base
del wb['Surrogate Keys']
ref = base['3NF']  # style source
HF = copy.copy(ref['A4'].font); HFILL = copy.copy(ref['A4'].fill); HAL = copy.copy(ref['A4'].alignment); HB = copy.copy(ref['A4'].border)
TF = copy.copy(ref['A1'].font); NF = copy.copy(ref['A2'].font)
BODY = Font(name=ref['A5'].font.name, size=ref['A5'].font.size)
WRAP = Alignment(wrap_text=True, vertical='top')
thin = Side(style='thin', color='C9CED6'); BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
SAMPLE = PatternFill('solid', fgColor='FFF4CC')

def sheet(name, title, sub, headers, widths, rows, legend=None, keycols=None):
    ws = wb.create_sheet(name)
    ws['A1'] = title; ws['A1'].font = TF
    ws['A2'] = sub; ws['A2'].font = NF
    if legend: ws['A3'] = legend; ws['A3'].font = NF
    for i, h in enumerate(headers, 1):
        c = ws.cell(4, i, h); c.font = HF; c.fill = HFILL; c.alignment = HAL; c.border = HB
        ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width = widths[i - 1]
    for r, row in enumerate(rows, 5):
        for i, v in enumerate(row, 1):
            c = ws.cell(r, i, v); c.font = BODY; c.alignment = WRAP; c.border = BOX
    ws.freeze_panes = 'A5'
    ws.auto_filter.ref = f"A4:{openpyxl.utils.get_column_letter(len(headers))}{4 + len(rows)}"
    return ws

LEG = 'Key legend: primary key (PK) = bold + underline; foreign key (FK) = italic; PK that is also an FK = bold + underline + italic. Source: live catalog of a database built from srca_init.sql.'
nfk = sum(1 for c in cons if c['type'] == 'f' and c['table'] != 'schema_migrations')
ncols = sum(len(t['cols']) for t in tabs)

# Surrogate Keys (all tables)
rows = []
for n, t in enumerate(sorted(tabs, key=lambda t: (list(dom).index(grp[t['name']][0]), t['name'])), 1):
    p = pk.get(t['name'], [])
    parts = []
    for c in t['cols']:
        k = []
        if c['name'] in p: k.append('PK')
        if (t['name'], c['name']) in fk: k.append('FK -> ' + ', '.join(fk[(t['name'], c['name'])]))
        if (t['name'], c['name']) in uq: k.append('UQ')
        parts.append(c['name'] + (' (' + '; '.join(k) + ')' if k else ''))
    ptype = 'PK' if not any((t['name'], x) in fk for x in p) else 'PK + FK'
    rows.append([f"{n}. {t['name']}", '(' + ', '.join(p) + ')' if len(p) > 1 else (p[0] if p else ''), ptype, ', '.join(parts), f"{grp[t['name']][1]} (migration {origin.get(t['name'], '?')})"])
ws = sheet('Surrogate Keys', 'Surrogate Keys: final PostgreSQL 16 schema (all 24 migrations)', f"Step 5 of 5, rebuilt Dec 4, 2026 from the real schema: {len(tabs)} tables, {ncols} columns, {nfk} foreign keys. Every name and key below is read from the database catalog, not typed by hand.", ['Table', 'Primary Key', 'Key Type', 'Columns, Foreign Keys (FK) & Unique Keys (UQ)', 'Domain / Migration that creates it'], [30, 26, 12, 110, 34], rows, LEG)
for r in range(5, 5 + len(rows)):
    ws.cell(r, 2).font = Font(name=BODY.name, size=BODY.size, bold=True, underline='single', italic=(rows[r - 5][2] == 'PK + FK'))
wb.move_sheet('Surrogate Keys', offset=0)

# Columns (data dictionary)
rows = []
for t in sorted(tabs, key=lambda t: t['name']):
    for i, c in enumerate(t['cols'], 1):
        rows.append([t['name'], i, c['name'], short(c['type']), 'NOT NULL' if c['notnull'] else 'null', c['default'] or ('identity' if c['identity'] else ''),
                     'PK' if c['name'] in pk.get(t['name'], []) else '', ', '.join(fk.get((t['name'], c['name']), [])), 'UQ' if (t['name'], c['name']) in uq else ''])
ws = sheet('Columns', 'Columns: data dictionary', f'{ncols} columns in {len(tabs)} tables. Read from information in the live catalog; defaults are PostgreSQL\'s own text.', ['Table', '#', 'Column', 'Type', 'Null?', 'Default', 'PK', 'FK -> table.column', 'Unique'], [30, 5, 34, 18, 11, 48, 6, 38, 8], rows)
for r in range(5, 5 + len(rows)):
    if ws.cell(r, 7).value: ws.cell(r, 3).font = Font(name=BODY.name, size=BODY.size, bold=True, underline='single')
    elif ws.cell(r, 8).value: ws.cell(r, 3).font = Font(name=BODY.name, size=BODY.size, italic=True)

# Relationships
rows = []
od = {'c': 'CASCADE', 'n': 'SET NULL', 'r': 'RESTRICT', 'a': 'NO ACTION'}
tcol = {t['name']: {c['name']: c for c in t['cols']} for t in tabs}
for c in sorted([c for c in cons if c['type'] == 'f'], key=lambda c: (c['rtable'], c['table'], c['cols'])):
    one = c['cols'] == pk.get(c['table']) or any(u['cols'] == c['cols'] for u in cons if u['type'] == 'u' and u['table'] == c['table'])
    opt = not all(tcol[c['table']][x]['notnull'] for x in c['cols'])
    rows.append([c['rtable'], ', '.join(c['rcols']), c['table'], ', '.join(c['cols']), '1:1' if one else '1:M',
                 'optional (child may have none)' if opt else 'mandatory (child must have a parent)', od[c['ondelete']], c['name']])
sheet('Relationships', 'Relationships: every foreign key', f'{len(rows)} foreign keys. Cardinality is 1:1 only where the FK columns are the child\'s PK or a unique key; otherwise 1:M (one parent, many children).', ['Parent table', 'Parent column(s)', 'Child table', 'Child FK column(s)', 'Cardinality', 'Optionality of the parent', 'On parent delete', 'Constraint name'], [30, 18, 30, 22, 12, 36, 16, 44], rows)

# Constraints
rows = []
for c in cons:
    if c['table'] == 'schema_migrations' or c['type'] not in 'cu': continue
    rows.append([c['table'], 'CHECK' if c['type'] == 'c' else 'UNIQUE', c['name'], c['def']])
for u in S['uidx']: rows.append([u['table'], 'UNIQUE INDEX (expression)', u['name'], u['def']])
sheet('Constraints', 'CHECK and UNIQUE constraints', f'{sum(1 for r in rows if r[1]=="CHECK")} CHECK, {sum(1 for r in rows if r[1]=="UNIQUE")} UNIQUE, {sum(1 for r in rows if "INDEX" in r[1])} unique expression index. Primary and foreign keys are on the Columns and Relationships tabs.', ['Table', 'Kind', 'Name', 'Definition (as PostgreSQL prints it)'], [30, 24, 46, 120], sorted(rows, key=lambda r: (r[0], r[1], r[2])))

# Views, triggers, functions
rows = [[v['name'], ', '.join(v['cols']), next(d['def'] for d in X['viewdefs'] if d['name'] == v['name']).strip()] for v in S['views']]
sheet('Views', 'Views', f'{len(rows)} views. Public numbers on the site come from views over approved field entries only.', ['View', 'Columns', 'Definition'], [30, 70, 120], rows)
rows = [[t['table'], t['name'], t['def']] for t in X['triggers']] + [['(function)', f['name'] + '(' + f['args'] + ')', 'returns ' + f['ret']] for f in X['funcs']]
sheet('Triggers & Functions', 'Triggers and functions', f"{len(X['triggers'])} triggers and {len(X['funcs'])} functions in schema public.", ['Table', 'Name', 'Definition'], [30, 52, 120], rows)

# Sample data
rows = []
for t in sorted(tabs, key=lambda t: t['name']):
    n = int(counts[t['name']]); rows.append([t['name'], n, 'empty after a plain run' if n == 0 else 'rows from seeds 01 / 02'])
ws = sheet('Sample Data', 'Row counts after srca_init.sql (a plain run)', 'Counts are real: measured on an empty PostgreSQL 16 database after running srca_init.sql. Lookup rows come from seeds/01_reference.sql. seeds/02_demo_data.sql holds the verified Nov 2026 figures and rows its header calls DEMO. Treat everything except those figures as SAMPLE data, not client records.', ['Table', 'Rows', 'Note'], [34, 10, 40], rows)
for r in range(5, 5 + len(rows)):
    if ws.cell(r, 2).value == 0: ws.cell(r, 2).fill = SAMPLE

# Added after baseline
rows = []
byo = {}
for t in tabs: byo.setdefault(origin.get(t['name'], '?'), []).append(t['name'])
for m in sorted(byo): rows.append([m, len(byo[m]), ', '.join(sorted(byo[m])), 'baseline (frozen 001-011)' if m <= '011' else 'added after the baseline'])
sheet('Migrations', 'Tables created by each migration', 'Parsed from CREATE TABLE statements in app/src/db/migrations/. Migrations that only ALTER existing tables or add views are not listed here.', ['Migration', 'Tables', 'Table names', 'Status'], [12, 8, 120, 30], rows)

# Overview first
ws = wb.create_sheet('Overview', 0)
lines = [
 ('SR&C IS 402 workbook (Team 4-07)', TF),
 ('Rebuilt Dec 4, 2026 from the real repository files. Nothing here was typed from memory.', NF),
 ('', None),
 ('What is in this workbook', Font(bold=True)),
 ('UNF, 1NF, 2NF, 3NF: the normalization steps, carried over unchanged from the corrected baseline workbook (docs/is402/IS402_Team4-07_Normalization.xlsx). They analyse the baseline model (migrations 001-011, 33 tables) and use working names.', None),
 (f'Surrogate Keys: REBUILT. All {len(tabs)} tables of the final schema (migrations 001-024), with primary keys, foreign keys and unique keys read from the database catalog.', None),
 (f'Columns ({ncols}), Relationships ({nfk}), Constraints, Views (13), Triggers & Functions, Sample Data, Migrations: new reference tabs, all generated from the same database.', None),
 ('', None),
 ('Where the facts come from', Font(bold=True)),
 ('1. docs/is402/srca_init.sql, built by docs/is402/tools/build-init-sql.py from the 24 migration files and 2 seed files (copied unchanged).', None),
 ('2. That script was run on an empty PostgreSQL 16 database; the catalog was then dumped with docs/is402/tools/schema-introspect.sql.', None),
 ('3. The schema produced by srca_init.sql was compared with the schema produced by the app\'s own `npm run db:bootstrap` (24 migrations): 0 differing lines.', None),
 ('', None),
 ('Not verified', Font(bold=True)),
 ('The UNF to 3NF tabs were not re-derived. They describe the 33-table baseline and have not been re-checked against the 59-table final schema. Tables added after the baseline are on the Migrations tab.', None),
 ('Sample Data: the Nov 2026 headline figures (105 WASH stations, 977 children in school, 65 widows, 110 local staff) come from the seed file header, which calls them SR&C\'s verified figures. I did not check them against the client.', None),
 ('The production database (srca.life / RDS) was not touched or compared. This workbook describes what the repository builds, not what is deployed.', None),
 ('The portal slot for each file (workbook, ERD, SQL script) is still unconfirmed in the repo notes.', None),
]
ws.column_dimensions['A'].width = 150
for i, (t, f) in enumerate(lines, 1):
    c = ws.cell(i, 1, t); c.alignment = Alignment(wrap_text=True, vertical='top')
    if f: c.font = f
order = ['Overview', 'UNF', '1NF', '2NF', '3NF', 'Surrogate Keys', 'Columns', 'Relationships', 'Constraints', 'Views', 'Triggers & Functions', 'Sample Data', 'Migrations']
wb._sheets = [wb[n] for n in order]
out = root/'docs/is402/IS402_Team4-07_Workbook.xlsx'
wb.save(out); print(out, [ (w.title, w.max_row) for w in wb])
