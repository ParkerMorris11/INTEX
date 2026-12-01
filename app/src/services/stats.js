// stats.js
// Public impact numbers and map pins, computed live from the database.
//
// Ground rules (build items B08 + B10):
//   - Every public number comes from APPROVED field_entries only. Pending or
//     returned entries never count. Nothing is typed in by hand.
//   - Every set of numbers comes with an "as of" date.
//   - Map pins never include names, notes or anything that could identify a
//     child. Water stations and businesses are rounded to 2 decimal places
//     (about 1 km). Every other kind of entry (home visits, food support for
//     widows and single mothers, school fees) is about one family, and in a
//     small village 1 km can still point at one house, so those are rounded
//     to 1 decimal place (about 10 km).
//   - A photo is only offered on a pin if it is in the publishable_media view
//     (public + consent still current, checked by the database).
//
// The DB lane (migration 002/003) already defines safe views that do the
// approved-only filtering and rounding: public_impact_stats,
// public_pillar_stats, public_map_pins and publishable_media. We read those
// views instead of re-writing the SQL here, so there is ONE definition of
// "what counts" for the public site and the admin preview.
//
// The Nov 2026 baseline (105 WASH stations / 450+ people, 977 kids in school,
// 110 local staff, 65 widows & single mothers) is loaded by the SEED script
// as approved entries, so it flows through these same views.

const db = require('../config/db');

// ---------------------------------------------------------------------------
// Pillars. The public URL slugs are short and friendly; the database slugs
// may differ (the CMS uses 'clean-water-shelter' and 'job-creation', James's
// spec used 'basic-human-needs'), so each public pillar lists every slug it
// accepts. The first slug is the one we expect in the database (it is used
// for the form checkboxes if the pillars table can't be read).
// ---------------------------------------------------------------------------
const PILLARS = {
  education: {
    slug: 'education',
    dbSlugs: ['education'],
    name: 'Education',
  },
  'water-shelter': {
    slug: 'water-shelter',
    dbSlugs: ['clean-water-shelter', 'water-shelter', 'basic-human-needs', 'water', 'wash', 'water-and-shelter'],
    name: 'Water & Shelter',
  },
  jobs: {
    slug: 'jobs',
    dbSlugs: ['job-creation', 'jobs', 'employment'],
    name: 'Local Jobs',
  },
};

// Find which public pillar a database slug belongs to (or null).
function publicPillarFor(dbSlug) {
  const s = String(dbSlug || '').toLowerCase();
  return Object.values(PILLARS).find((p) => p.dbSlugs.includes(s)) || null;
}

// Friendly date for the "as of" line, e.g. "Nov 30, 2026".
// node-postgres turns a DATE column into midnight server-local time, so we
// read it back in local time too (otherwise it can slip a day).
function formatAsOf(date) {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

// YYYY-MM-DD for the <time datetime=""> attribute.
function isoDate(date) {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const toInt = (v) => Number(v) || 0;

// Entry types that describe a shared place (a water station, a business), not
// a family's home. Only these keep the ~1 km pin; anything else, including any
// entry type added later, gets the coarser ~10 km pin by default.
const SITE_ENTRY_TYPES = new Set(['wash_station', 'business_metrics']);

/** Round a coordinate to `places` decimals (the view already did 2). */
function roundCoord(value, places) {
  if (value === null || value === undefined) return null;
  const f = 10 ** places;
  return Math.round(Number(value) * f) / f;
}

// ---------------------------------------------------------------------------
// Home tiles
// ---------------------------------------------------------------------------
// Returns { tiles: [{key, value, label, detail}], asOf, asOfLabel, ... }.
async function getHomeStats() {
  const { rows } = await db.query('SELECT * FROM public_impact_stats');
  const s = rows[0] || {};

  // The four headline tiles. Labels are short and plain (Grade 5-7).
  const tiles = [
    {
      key: 'wash',
      value: toInt(s.wash_stations),
      label: 'WASH stations built',
      detail: `serving ${toInt(s.wash_people_served).toLocaleString('en-US')} people`,
    },
    { key: 'school', value: toInt(s.children_in_school), label: 'kids in school', detail: null },
    { key: 'staff', value: toInt(s.local_staff), label: 'local staff with jobs', detail: null },
    { key: 'widows', value: toInt(s.widows_supported), label: 'widows & single mothers supported', detail: null },
  ];

  return {
    tiles,
    washPeople: toInt(s.wash_people_served),
    activeProjects: toInt(s.active_projects),
    asOf: isoDate(s.as_of_date),
    asOfLabel: formatAsOf(s.as_of_date),
    lastApprovedAt: s.last_approved_at || null,
  };
}

// ---------------------------------------------------------------------------
// Pillar page numbers
// ---------------------------------------------------------------------------
async function getPillarStats(publicSlug) {
  const pillar = PILLARS[publicSlug];
  if (!pillar) return null;
  const { rows } = await db.query(
    `SELECT COALESCE(SUM(people_served), 0)::int    AS people,
            COALESCE(SUM(approved_entries), 0)::int AS entries,
            MAX(as_of_date)                         AS as_of_date
       FROM public_pillar_stats
      WHERE slug = ANY($1::text[])`,
    [pillar.dbSlugs]
  );
  const r = rows[0] || {};
  return {
    people: toInt(r.people),
    entries: toInt(r.entries),
    asOf: isoDate(r.as_of_date),
    asOfLabel: formatAsOf(r.as_of_date),
  };
}

// ---------------------------------------------------------------------------
// Map pins
// ---------------------------------------------------------------------------
// Two kinds of pins:
//   1. approved + public field entries (public_map_pins view: already rounded)
//   2. public businesses, at their generalized public location
// The photo id comes ONLY from publishable_media, which re-checks consent.
async function getMapPins() {
  const entryPins = await db.query(
    `SELECT mp.entry_id, mp.entry_type, mp.entry_date, mp.units_count, mp.people_served,
            mp.pillar_slug, mp.pillar_name, mp.project_name, mp.province_or_area,
            mp.lat::float AS lat, mp.lng::float AS lng,
            (SELECT pm.id FROM publishable_media pm
              WHERE pm.entry_id = mp.entry_id
                AND pm.mime_type LIKE 'image/%'
              ORDER BY pm.id LIMIT 1) AS photo_media_id
       FROM public_map_pins mp
      ORDER BY mp.entry_date DESC
      LIMIT 2000`
  );

  const businessPins = await db.query(
    `SELECT pb.id,
            COALESCE(pb.published_name, pb.name) AS name,
            COALESCE(pb.published_area, pb.province_or_area) AS province_or_area,
            COALESCE(pb.published_sustainability_status, pb.sustainability_status) AS sustainability_status,
            p.slug AS pillar_slug, p.name AS pillar_name,
            ROUND(COALESCE(pb.published_latitude, pb.public_latitude), 2)::float  AS lat,
            ROUND(COALESCE(pb.published_longitude, pb.public_longitude), 2)::float AS lng,
            pm.id AS photo_media_id
       FROM projects_businesses pb
       JOIN pillars p ON p.id = COALESCE(pb.published_pillar_id, pb.pillar_id)
       LEFT JOIN publishable_media pm ON pm.id = pb.published_media_id
      WHERE pb.record_kind = 'business'
        AND pb.is_public = TRUE
        AND pb.is_active = TRUE
        AND pb.published_at IS NOT NULL
        AND COALESCE(pb.published_latitude, pb.public_latitude) IS NOT NULL
        AND COALESCE(pb.published_longitude, pb.public_longitude) IS NOT NULL`
  );

  const pins = entryPins.rows.map((r) => {
    const pillar = publicPillarFor(r.pillar_slug);
    const places = SITE_ENTRY_TYPES.has(r.entry_type) ? 2 : 1;
    return {
      kind: 'entry',
      id: r.entry_id,
      lat: roundCoord(r.lat, places),
      lng: roundCoord(r.lng, places),
      pillar: pillar ? pillar.slug : null,
      pillar_name: pillar ? pillar.name : (r.pillar_name || 'SR&C project'),
      title: r.project_name || null,
      area: r.province_or_area || null,
      entry_type: r.entry_type,
      units_count: r.units_count,
      people_served: r.people_served,
      date: isoDate(r.entry_date),
      // Served by /api/public/media/:id, which re-checks consent every time.
      photo_url: r.photo_media_id ? `/api/public/media/${r.photo_media_id}` : null,
    };
  });

  businessPins.rows.forEach((b) => {
    const pillar = publicPillarFor(b.pillar_slug);
    pins.push({
      kind: 'business',
      id: b.id,
      lat: b.lat,
      lng: b.lng,
      pillar: pillar ? pillar.slug : 'jobs',
      pillar_name: pillar ? pillar.name : (b.pillar_name || 'Local Jobs'),
      title: b.name,
      area: b.province_or_area || null,
      status: b.sustainability_status || null,
      people_served: null,
      date: null,
      photo_url: b.photo_media_id ? `/api/public/media/${b.photo_media_id}` : null,
    });
  });

  return pins;
}

// ---------------------------------------------------------------------------
// Consent-checked media lookup (for the public photo route)
// ---------------------------------------------------------------------------
// Returns the row only if the database still says it may be shown publicly.
async function getPublishableMedia(mediaId) {
  const { rows } = await db.query(
    `SELECT pm.id, pm.storage_kind, pm.s3_key, pm.mime_type, m.file_bytes
       FROM publishable_media pm
       JOIN media_assets m ON m.id = pm.id
      WHERE pm.id = $1
      LIMIT 1`,
    [mediaId]
  );
  return rows[0] || null;
}

module.exports = {
  PILLARS,
  publicPillarFor,
  formatAsOf,
  isoDate,
  getHomeStats,
  getPillarStats,
  getMapPins,
  getPublishableMedia,
};
