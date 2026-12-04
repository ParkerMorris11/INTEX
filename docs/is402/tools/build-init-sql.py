#!/usr/bin/env python3
"""Builds docs/is402/srca_init.sql from the real migration and seed files.
Nothing is rewritten: each file is copied verbatim under a banner. Usage: python3 build-init-sql.py
"""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parents[3]
mig = sorted((root/'app/src/db/migrations').glob('[0-9][0-9][0-9]_*.sql'))
seeds = [root/'app/src/db/seeds/01_reference.sql', root/'app/src/db/seeds/02_demo_data.sql']
bar = '-- ' + '=' * 77
out = []
out.append(f'''-- !!! WARNING: do NOT run this on the production RDS database. Production uses `npm run db:bootstrap`. !!!
{bar}
-- Solomon Rise & Care (SR&C) -- PostgreSQL 16 create + populate script
-- Team 4-07, IS 402 deliverable (rebuilt Dec 4, 2026 from the real files)
--
-- WHAT THIS IS
--   Part A  DDL: migrations {mig[0].name[:3]} to {mig[-1].name[:3]} from app/src/db/migrations/, copied
--           byte for byte, in order. No statement was edited.
--   Part B  Ledger: records the {len(mig)} migration files and their SHA-256 checksums in
--           schema_migrations, so the app's migrator sees them as applied.
--   Part C  DML: seeds/01_reference.sql (lookup data) and seeds/02_demo_data.sql
--           (the verified Nov 2026 figures plus clearly labelled DEMO rows).
--
-- HOW TO RUN (empty database only; PostgreSQL 15 or newer, tested on 16)
--   createdb srca_grading
--   psql -v ON_ERROR_STOP=1 -d srca_grading -f srca_init.sql
--
-- STAFF LOGINS
--   No password is stored in this file. The five demo staff users get an unusable
--   password and no roles. To make them usable, pass a bcrypt hash you made:
--     PGOPTIONS="-c srca.demo_password_hash=<bcrypt hash>" psql ... -f srca_init.sql
--
-- Least-privilege roles are in the separate roles_grants.sql (run it after this file).
{bar}

BEGIN;

-- The ledger table must exist before migration 012 (its function reads it).
-- Same definition migrate.js creates. The rows are inserted in Part B.
CREATE TABLE IF NOT EXISTS schema_migrations (
  filename    VARCHAR(255) PRIMARY KEY,
  checksum    CHAR(64) NOT NULL,
  applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
''')
sums = []
for i, f in enumerate(mig):
    t = f.read_text()
    sums.append((f.name, hashlib.sha256(t.encode()).hexdigest()))
    out.append(f'\n{bar}\n-- PART A, MIGRATION {i+1} of {len(mig)}: {f.name}\n{bar}\n{t.rstrip()}\n')
out.append(f'\n{bar}\n-- PART B: MIGRATION LEDGER ROWS\n{bar}\n')
out.append('''INSERT INTO schema_migrations (filename, checksum) VALUES
''' + ',\n'.join(f"  ('{n}', '{c}')" for n, c in sums) + '\nON CONFLICT (filename) DO NOTHING;\n')
for s in seeds:
    out.append(f'\n{bar}\n-- PART C, DML: {s.name}\n{bar}\n{s.read_text().rstrip()}\n')
out.append('\nCOMMIT;\n')
dst = root/'docs/is402/srca_init.sql'
dst.write_text('\n'.join(out))
print(dst, len(sums), 'migrations')
