/**
 * Live public impact stats computed strictly from approved field_entries.
 * Zero hardcoded metrics. Every stat returns an as-of date (MAX(entry_date)).
 *
 * Important aggregation rule (per RBAC spec §3.3):
 *  - Active local staff uses EACH business/crew's LATEST approved snapshot date
 *    (DISTINCT ON), so consecutive monthly reports never double-count headcount.
 */
const { pool } = require('../src/config/db');

async function getPublicStats() {
  const { rows } = await pool.query(`
    WITH approved AS (
      SELECT
        fe.project_business_id,
        fe.entry_type,
        fe.entry_date,
        fe.wash_stations_built,
        fe.people_served,
        fe.students_supported,
        fe.widows_supported,
        fe.active_employees
      FROM field_entries fe
      WHERE fe.review_status = 'approved'
    ),
    latest_headcount AS (
      SELECT DISTINCT ON (project_business_id)
        project_business_id,
        active_employees,
        entry_date
      FROM approved
      WHERE active_employees IS NOT NULL
      ORDER BY project_business_id, entry_date DESC
    )
    SELECT
      COALESCE(SUM(a.wash_stations_built), 0)::int AS wash_stations,
      MAX(a.entry_date) FILTER (WHERE a.wash_stations_built IS NOT NULL) AS wash_as_of,

      COALESCE(SUM(a.people_served) FILTER (WHERE a.entry_type = 'wash_station'), 0)::int AS wash_people_served,
      MAX(a.entry_date) FILTER (WHERE a.entry_type = 'wash_station' AND a.people_served IS NOT NULL) AS wash_people_as_of,

      COALESCE(SUM(a.students_supported), 0)::int AS children_in_school,
      MAX(a.entry_date) FILTER (WHERE a.students_supported IS NOT NULL) AS school_as_of,

      COALESCE(SUM(a.widows_supported), 0)::int AS widows_supported,
      MAX(a.entry_date) FILTER (WHERE a.widows_supported IS NOT NULL) AS widows_as_of,

      COALESCE((SELECT SUM(lh.active_employees) FROM latest_headcount lh), 0)::int AS local_staff,
      (SELECT MAX(lh.entry_date) FROM latest_headcount lh) AS staff_as_of,

      MAX(a.entry_date) AS overall_as_of
    FROM approved a;
  `);

  const r = rows[0] || {};
  const toIsoDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);

  return {
    generated_at: new Date().toISOString(),
    currency: 'USD',
    overall_as_of: toIsoDate(r.overall_as_of),
    metrics: {
      wash_stations: {
        value: r.wash_stations ?? 0,
        as_of: toIsoDate(r.wash_as_of),
      },
      wash_people_served: {
        value: r.wash_people_served ?? 0,
        display: (r.wash_people_served ?? 0) >= 450 ? `${r.wash_people_served}+` : String(r.wash_people_served ?? 0),
        as_of: toIsoDate(r.wash_people_as_of),
      },
      children_in_school: {
        value: r.children_in_school ?? 0,
        as_of: toIsoDate(r.school_as_of),
      },
      local_staff: {
        value: r.local_staff ?? 0,
        as_of: toIsoDate(r.staff_as_of),
      },
      widows_supported: {
        value: r.widows_supported ?? 0,
        as_of: toIsoDate(r.widows_as_of),
      },
    },
  };
}

module.exports = { getPublicStats };
