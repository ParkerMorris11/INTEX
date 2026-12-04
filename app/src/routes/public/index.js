// routes/public/index.js
// The public website, mounted at '/'. No login needed for any of these pages.
//
// Pages: Home, Our Work (3 pillars), Impact Map, Businesses, Accountability,
// Get Involved (+ donor / university / business paths), Contact, About, Privacy.
//
// Decisions worth knowing:
//   - Numbers are never typed into a page. They come from services/stats.js,
//     which only counts approved field entries and gives an "as of" date.
//   - If the database is down, pages still load with a friendly
//     "numbers unavailable" note instead of a crash.
//   - Database rows are read with SELECT pb.* and only SAFE fields are passed
//     to the views (never revenue, GPS or notes), so a schema tweak by the
//     DB lane doesn't break the page and private columns never leak.
//   - Copy is plain English at about a Grade 5-7 reading level.

const express = require('express');
const path = require('path');
const db = require('../../config/db');
const stats = require('../../services/stats');
const stripe = require('../../services/stripe');
const { getPublishedStories } = require('../../services/storiesAndCorrections');
// Office email and phones. The strings live under docs/branding/, which the
// scrubber already allows. The home view prints orgContact; it does not load it.
const orgContact = require(path.join(__dirname, '../../../../docs/branding/org-public-contact.js'));

const router = express.Router();

// ---------------------------------------------------------------------------
// Words for each pillar page. Kept here (not in the DB) because they're short
// and rarely change; the numbers next to them are live.
// ---------------------------------------------------------------------------
const PILLAR_COPY = {
  education: {
    title: 'Education',
    tagline: 'Helping kids stay in school.',
    intro: 'School costs money for fees, books and uniforms. Many families cannot pay. SR&C helps kids start school and stay there.',
    points: [
      'We help pay school costs so kids can keep learning.',
      'Staff register students for school, collect receipts, and check in.',
      'Our staff on the ground check in and report what they see.',
    ],
    peopleLabel: 'kids and students reached',
  },
  'water-shelter': {
    title: 'Water & Shelter',
    tagline: 'Clean water and safe homes.',
    intro: 'Clean water keeps families healthy. A safe home keeps them dry in storms. SR&C builds WASH stations (water, sanitation and hygiene) and helps fix homes.',
    points: [
      'Local SR&C crews build WASH stations at families\' homes.',
      'We help families make their homes safer.',
      'Local staff check each site and report back.',
    ],
    peopleLabel: 'people with clean water or safer homes',
  },
  jobs: {
    title: 'Local Jobs',
    tagline: 'Steady work for local people.',
    intro: 'A job first, then a business. SR&C hires local staff for WASH, repair, and field work, and is planning small pilots to test community businesses.',
    points: [
      'We hire and train local staff.',
      'We are planning small community business pilots that can sustain themselves.',
      'Local crews build WASH stations and repair homes as paid SR&C work.',
    ],
    peopleLabel: 'people with work through SR&C',
  },
};

// The three Get Involved paths. Each one pre-fills the inquiry form so the
// rules-based triage knows the inquiry type without guessing.
const INVOLVE_PATHS = {
  donor: {
    inquiryType: 'donor',
    title: 'Give or partner',
    intro: "We don't take gifts online yet. Tell us how you'd like to help and a person on our team will reply.",
    showGiving: true,
  },
  university: {
    inquiryType: 'university',
    title: 'Partner with us: universities',
    intro: 'Students and teachers can help solve real problems in the Solomon Islands. Tell us about your program and what you would like to work on.',
    showGiving: false,
  },
  business: {
    inquiryType: 'business',
    title: 'Partner with us: businesses',
    intro: 'Businesses can sponsor projects, share skills, or help local businesses grow. Tell us how you would like to help.',
    showGiving: false,
  },
};

// Giving ranges for the dropdown. USD only (team rule). These are categories,
// never exact amounts, so the CRM can mask them for staff without permission.
const GIVING_RANGES = [
  'Under $100',
  '$100 - $499',
  '$500 - $999',
  '$1,000 - $4,999',
  '$5,000 - $9,999',
  '$10,000+',
  'Not sure yet',
];

// Pillar checkboxes for the form. Values must be the DATABASE slugs, because
// the inquiry route links them with "pillars.slug = ANY(...)" and the triage
// table matches on them. If the DB is down we fall back to our public list.
async function formPillars() {
  try {
    const { rows } = await db.query('SELECT slug, name FROM pillars ORDER BY display_order, name');
    if (rows.length) {
      return rows.map((r) => {
        const pub = stats.publicPillarFor(r.slug);
        return { slug: r.slug, publicSlug: pub ? pub.slug : r.slug, name: r.name };
      });
    }
  } catch (err) {
    console.error('[public] pillar list failed:', err.message);
  }
  return Object.values(stats.PILLARS).map((p) => ({ slug: p.dbSlugs[0], publicSlug: p.slug, name: p.name }));
}

// "How would you like to help?" checkboxes. Values are support_types.support_key,
// which the inquiry route links via inquiry_support_types. Fallback = the seed list.
const FALLBACK_SUPPORT_TYPES = [
  { key: 'one_time_gift', label: 'Interested in a one-time gift' },
  { key: 'recurring_gift', label: 'Interested in giving regularly' },
  { key: 'grant_funding', label: 'Grant or foundation funding' },
  { key: 'business_partnership', label: 'Business partnership' },
  { key: 'student_project', label: 'University student project' },
  { key: 'mentoring', label: 'Mentoring or volunteering' },
  { key: 'in_kind', label: 'In-kind donation' },
];
// The "how would you like to help" choices. If the database is down, use the saved list.
async function formSupportTypes() {
  try {
    const { rows } = await db.query('SELECT support_key AS key, label FROM support_types ORDER BY display_order, label');
    if (rows.length) return rows;
  } catch (err) {
    console.error('[public] support type list failed:', err.message);
  }
  return FALLBACK_SUPPORT_TYPES;
}

// Which support box to pre-tick for each Get Involved path (visitors can change it).
const DEFAULT_SUPPORT_FOR_TYPE = {
  donor: 'one_time_gift',
  funder: 'grant_funding',
  business: 'business_partnership',
  university: 'student_project',
  volunteer_mentor: 'mentoring',
};

// Shared bits every inquiry form needs. `query` is req.query: the inquiry
// route redirects back with ?thanks=1 or ?error=missing.
async function formLocals(query, extra, req = null) {
  const [pillars, supportTypes] = await Promise.all([formPillars(), formSupportTypes()]);
  let formValues = {};
  if (req && req.session && req.session.inquiryDraft) {
    const draft = req.session.inquiryDraft;
    delete req.session.inquiryDraft;
    if (draft && draft.values && (!extra || !extra.sourcePage || draft.values.source_page === extra.sourcePage)) {
      formValues = draft.values;
    }
  }
  return Object.assign({
    givingRanges: GIVING_RANGES,
    pillars,
    supportTypes,
    defaultSupport: DEFAULT_SUPPORT_FOR_TYPE[(extra && extra.inquiryType) || 'other'] || null,
    inquiryType: 'other',
    showGiving: true,
    showTypeSelect: false,
    preselectPillar: null,
    formValues,
    sent: query.thanks === '1' || query.sent === '1',
    formError: ['missing', 'country_state', 'organization', 'giving_range', 'university_program'].includes(query.error) ? query.error : null,
  }, extra);
}

// A CMS button link must be one of our own pages ("/get-involved") or a full
// https:// address. Share the exact same validator as cmsSections.js.
const { safeCtaUrl: validateCtaUrl } = require('../../services/cmsSections');
// Keeps a button link only when it points at our site or a full https address.
function safeCtaUrl(url) {
  return validateCtaUrl(url) || null;
}

// Pull the published CMS text blocks for a page, keyed by section_key. The
// keys are the ones the Site Editor manages (seeded in 02_demo_data.sql):
//   home:  hero, impact_intro      about: story, approach
// If the table is empty or missing, each page falls back to its built-in text.
async function cmsSections(pageSlug) {
  try {
    // Only the PUBLISHED copy is read here; drafts stay inside /admin.
    const { rows } = await db.query(
      `SELECT s.section_key, s.published_title, s.published_body,
              s.published_cta_label, s.published_cta_url,
              pm.id AS media_id, pm.alt_text AS media_alt
         FROM cms_sections s
         LEFT JOIN publishable_media pm ON pm.id = s.published_media_id
        WHERE s.page_slug = $1
          AND s.is_visible = TRUE
          AND s.is_archived = FALSE
          AND s.published_at IS NOT NULL
        ORDER BY s.display_order, s.id`,
      [pageSlug]
    );
    const out = {};
    rows.forEach((r) => {
      const ctaUrl = safeCtaUrl(r.published_cta_url);
      out[r.section_key] = {
        title: r.published_title,
        body_text: r.published_body,
        // A button needs both a label and a safe link, or we show none.
        cta_label: ctaUrl ? r.published_cta_label : null,
        cta_url: r.published_cta_label ? ctaUrl : null,
        media_id: r.media_id || null,
        media_alt: r.media_alt || '',
      };
    });
    return out;
  } catch (err) {
    console.error('[public] cms read failed:', err.message);
    return {};
  }
}

// Express 4 doesn't catch errors thrown inside async handlers, so every async
// route is wrapped: any surprise error goes to the app's normal error page.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Live numbers for the visual impact block (cards + chart). Every figure is
// read from the database; if the stats call fails the block simply hides.
async function impactData({ homeStats = null, pillarSlug = null, pillarStats = null } = {}) {
  const slugs = Object.keys(stats.PILLARS);
  const [home, ...perPillar] = await Promise.all([
    homeStats ? Promise.resolve(homeStats) : safely(() => stats.getHomeStats(), null),
    ...slugs.map((slug) => (pillarSlug === slug && pillarStats
      ? Promise.resolve(pillarStats)
      : safely(() => stats.getPillarStats(slug), null))),
  ]);
  if (!home) return null;
  const programReach = slugs.map((slug, i) => ({
    name: stats.PILLARS[slug].name,
    people: perPillar[i] ? perPillar[i].people : null,
  }));
  return { tiles: home.tiles, programReach, asOf: home.asOf, asOfLabel: home.asOfLabel };
}

// Wraps a stats call so a DB hiccup shows "unavailable" instead of a 500.
async function safely(fn, fallback) {
  try {
    return await fn();
  } catch (err) {
    console.error('[public] data read failed:', err.message);
    return fallback;
  }
}

// Only the public-safe fields of a project/business row.
function safeProject(r) {
  const pillar = stats.publicPillarFor(r.pillar_slug);
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    summary: r.summary || '',
    area: r.province_or_area || '',
    status: r.sustainability_status || '',
    startDate: r.start_date ? stats.isoDate(r.start_date) : null,
    sustainabilityNotes: r.sustainability_notes || '',
    mediaId: r.media_id || null,
    mediaAlt: r.media_alt || '',
    employees: r.computed_employees != null ? Number(r.computed_employees) : null,
    pillar: pillar ? pillar.slug : null,
    pillarName: pillar ? pillar.name : (r.pillar_name || ''),
  };
}

// Reads public projects/businesses. Only rows staff published with is_public = TRUE show.
// We list the columns by name so private ones never reach the page.
async function publicProjects({ kind, pillarSlug } = {}) {
  const dbSlugs = pillarSlug
    ? ((stats.PILLARS[pillarSlug] && stats.PILLARS[pillarSlug].dbSlugs) || [pillarSlug])
    : null;
  const { rows } = await db.query(
    `SELECT pb.id, pb.slug,
            pb.published_name AS name,
            pb.published_summary AS summary,
            pb.published_area AS province_or_area,
            pb.published_sustainability_status AS sustainability_status,
            pb.published_start_date AS start_date,
            pb.published_sustainability_notes AS sustainability_notes,
            pm.id AS media_id, pm.alt_text AS media_alt,
            (SELECT fe.active_employees FROM field_entries fe
              WHERE fe.project_id = pb.id AND fe.entry_type = 'business_metrics'
                AND fe.review_status = 'approved' AND fe.active_employees IS NOT NULL
              ORDER BY fe.entry_date DESC, fe.approved_at DESC LIMIT 1) AS computed_employees,
            pb.record_kind, p.slug AS pillar_slug, p.name AS pillar_name
       FROM projects_businesses pb
       JOIN pillars p ON p.id = pb.published_pillar_id
       LEFT JOIN publishable_media pm ON pm.id = pb.published_media_id
      WHERE pb.is_public = TRUE
        AND pb.published_at IS NOT NULL
        AND pb.published_is_active = TRUE
        AND ($1::text IS NULL OR pb.record_kind = $1)
        AND ($2::text[] IS NULL OR p.slug = ANY($2::text[]))
      ORDER BY pb.published_display_order, name
      LIMIT 500`,
    [kind || null, dbSlugs]
  );
  return rows.map(safeProject);
}

async function publicBusinessBySlug(slug) {
  const { rows } = await db.query(
    `SELECT pb.id, pb.slug,
            pb.published_name AS name,
            pb.published_summary AS summary,
            pb.published_area AS province_or_area,
            pb.published_sustainability_status AS sustainability_status,
            pb.published_start_date AS start_date,
            pb.published_sustainability_notes AS sustainability_notes,
            pm.id AS media_id, pm.alt_text AS media_alt,
            (SELECT fe.active_employees FROM field_entries fe
              WHERE fe.project_id = pb.id AND fe.entry_type = 'business_metrics'
                AND fe.review_status = 'approved' AND fe.active_employees IS NOT NULL
              ORDER BY fe.entry_date DESC, fe.approved_at DESC LIMIT 1) AS computed_employees,
            pb.record_kind, p.slug AS pillar_slug, p.name AS pillar_name
       FROM projects_businesses pb
       JOIN pillars p ON p.id = pb.published_pillar_id
       LEFT JOIN publishable_media pm ON pm.id = pb.published_media_id
      WHERE pb.is_public = TRUE
        AND pb.published_at IS NOT NULL
        AND pb.published_is_active = TRUE
        AND pb.record_kind = 'business'
        AND pb.slug = $1
      LIMIT 1`,
    [slug]
  );
  return rows[0] ? safeProject(rows[0]) : null;
}

// ---------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------
router.get('/', wrap(async (req, res) => {
  const pillarSlugs = Object.keys(PILLAR_COPY);
  const [homeStats, cms, ...pillarRows] = await Promise.all([
    safely(() => stats.getHomeStats(), null),
    cmsSections('home'),
    ...pillarSlugs.map((slug) => safely(() => stats.getPillarStats(slug), null)),
  ]);
  const pillarStats = {};
  pillarSlugs.forEach((slug, i) => { pillarStats[slug] = pillarRows[i]; });
  res.render('public/home', {
    title: null,
    active: 'home',
    heroHeader: true, // the header may float over the hero (full mode only, see public-top.ejs)
    homePreview: true, // home uses the merged site/ preview, not the older public shell
    // This page has no italic text, so it does not request the italic font file.
    quoteFont: false,
    stats: homeStats,
    cms,
    pillarCopy: PILLAR_COPY,
    pillarStats,
    orgContact,
  });
}));

// ---------------------------------------------------------------------------
// Our Work: one page per pillar
// ---------------------------------------------------------------------------
router.get('/our-work', (req, res) => res.redirect(302, '/our-work/education'));

router.get('/our-work/:pillar', wrap(async (req, res, next) => {
  const slug = req.params.pillar;
  const copy = PILLAR_COPY[slug];
  if (!copy) return next(); // unknown pillar -> the app's normal 404 page

  const dbSlugs = (stats.PILLARS[slug] && stats.PILLARS[slug].dbSlugs) || [slug];
  const [pillarStats, projects, stories] = await Promise.all([
    safely(() => stats.getPillarStats(slug), null),
    safely(() => publicProjects({ pillarSlug: slug }), []),
    safely(() => getPublishedStories(dbSlugs), []),
  ]);
  const impact = await impactData({ pillarSlug: slug, pillarStats });

  res.render('public/pillar', {
    heroHeader: true, // page hero: the header may float over it in full mode
    title: copy.title,
    description: copy.tagline + ' ' + copy.intro,
    active: 'work',
    slug,
    copy,
    allPillars: PILLAR_COPY,
    stats: pillarStats,
    impact,
    projectCount: projects.length,
    projects,
    stories,
  });
}));

// ---------------------------------------------------------------------------
// Impact map (Leaflet + OpenStreetMap, data from /api/public/map)
// ---------------------------------------------------------------------------
router.get('/map', wrap(async (req, res) => {
  // Server-render the safe public table so records remain available without JS
  // or if a later client refresh fails. null means the DB query failed.
  const initialPins = await safely(() => stats.getMapPins(), null);
  res.render('public/map', {
    title: 'Impact Map',
    description: 'See where SR&C works across the Solomon Islands.',
    active: 'map',
    loadMap: true, // tells the layout to add Leaflet + map.js
    initialPins,
  });
}));

// ---------------------------------------------------------------------------
// Businesses: real rows from projects_businesses (record_kind = 'business')
// ---------------------------------------------------------------------------
router.get('/businesses', wrap(async (req, res) => {
  const businesses = await safely(() => publicProjects({ kind: 'business' }), null);
  res.render('public/businesses', {
    title: 'Local Businesses',
    description: 'Local businesses SR&C helps start and grow.',
    active: 'businesses',
    businesses,
  });
}));

// One public business page. A bad link falls through to the normal not-found page.
router.get('/businesses/:slug', wrap(async (req, res, next) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  if (!/^[a-z0-9-]+$/.test(slug)) return next();
  const business = await publicBusinessBySlug(slug);
  if (!business) return next();
  res.render('public/business-detail', {
    title: business.name,
    description: business.summary.slice(0, 150),
    active: 'businesses',
    business,
  });
}));

// ---------------------------------------------------------------------------
// Accountability: public documents if any are uploaded; otherwise a clearly
// marked placeholder (we don't make anything up about SR&C's finances).
// ---------------------------------------------------------------------------
router.get('/accountability', wrap(async (req, res) => {
  const docs = await safely(async () => {
    const { rows } = await db.query(
      `SELECT ad.title, ad.reporting_period, ad.summary, ad.doc_category,
              pm.id AS media_id, ad.external_url
         FROM accountability_documents ad
         LEFT JOIN publishable_media pm ON pm.id = ad.media_id
        WHERE ad.is_public = TRUE
        ORDER BY ad.display_order, ad.created_at DESC
        LIMIT 100`
    );
    return rows.map((d) => ({
      title: d.title,
      period: d.reporting_period || '',
      summary: d.summary || '',
      category: d.doc_category || '',
      // Uploaded files go through the public media route only while still in
      // publishable_media (consent active); otherwise use external_url if set.
      url: d.media_id ? `/api/public/media/${d.media_id}` : safeCtaUrl(d.external_url),
    }));
  }, []);
  const homeStats = await safely(() => stats.getHomeStats(), null);
  const impact = await impactData({ homeStats });
  res.render('public/accountability', {
    title: 'Accountability',
    description: 'How SR&C counts its work and shares its reports.',
    active: 'accountability',
    docs,
    annualReports: docs.filter((d) => d.category === 'annual_report'),
    governanceDocs: docs.filter((d) => d.category !== 'annual_report'),
    stats: homeStats,
    impact,
  });
}));

// ---------------------------------------------------------------------------
// Get Involved: overview + three pre-filled paths
// ---------------------------------------------------------------------------
router.get('/get-involved', wrap(async (req, res) => {
  res.render('public/get-involved', await formLocals(req.query, {
    heroHeader: true,
    title: 'Get Involved',
    description: 'Give, partner as a university, or partner as a business. This page does not take a payment.',
    active: 'involved',
    paths: INVOLVE_PATHS,
    giveDemo: stripe.isEnabled(), // links to /give only while the test-mode demo is switched on
    overview: true,
    path: INVOLVE_PATHS.donor,
    pathKey: 'donor',
    inquiryType: 'donor',
    showGiving: true,
    sourcePage: '/get-involved',
    boardSubmit: true,
  }));
}));

// One way to help. The form starts with that choice already picked.
router.get('/get-involved/:path', wrap(async (req, res, next) => {
  const path = INVOLVE_PATHS[req.params.path];
  if (!path) return next();
  // ?pillar=education lets a pillar page link straight to a ticked box.
  const preselectPillar = stats.PILLARS[req.query.pillar] ? req.query.pillar : null;
  res.render('public/involve-form', await formLocals(req.query, {
    heroHeader: true,
    title: path.title,
    description: path.intro,
    active: 'involved',
    paths: INVOLVE_PATHS,
    path,
    pathKey: req.params.path,
    inquiryType: path.inquiryType,
    showGiving: path.showGiving,
    preselectPillar,
    sourcePage: '/get-involved/' + req.params.path,
    boardSubmit: true,
  }, req));
}));

// ---------------------------------------------------------------------------
// Contact: same inquiry form, visitor picks the type
// ---------------------------------------------------------------------------
router.get('/contact', wrap(async (req, res) => {
  res.render('public/contact', await formLocals(req.query, {
    heroHeader: true,
    title: 'Contact',
    description: 'Send SR&C a message.',
    active: 'contact',
    inquiryType: 'other',
    showTypeSelect: true,
    sourcePage: '/contact',
  }, req));
}));

// ---------------------------------------------------------------------------
// About + Privacy (static text; About is a marked placeholder)
// ---------------------------------------------------------------------------
router.get('/about', wrap(async (req, res) => {
  const [cms, team, aboutStats] = await Promise.all([
    cmsSections('about'),
    safely(async () => {
      const { rows } = await db.query(
        `SELECT tp.entity_type, tp.name, tp.role_or_category, tp.bio_or_description,
                tp.website_url, pm.id AS media_id, pm.alt_text AS media_alt
           FROM team_and_partners tp
           LEFT JOIN publishable_media pm ON pm.id = tp.media_id
          WHERE tp.is_public = TRUE
          ORDER BY tp.entity_type, tp.display_order, tp.id`
      );
      return rows;
    }, []),
    safely(() => stats.getHomeStats(), null),
  ]);
  res.render('public/about', {
    heroHeader: true,
    title: 'About',
    description: 'About Solomon Rise & Care (SR&C).',
    active: 'about',
    cms,
    team,
    stats: aboutStats,
  });
}));

// The privacy page. The words are on the page. No private data is loaded here.
router.get('/privacy', (req, res) => {
  res.render('public/privacy', {
    title: 'Privacy',
    description: 'How SR&C protects your data and the families we serve.',
    active: '',
  });
});

module.exports = router;
module.exports.PILLAR_COPY = PILLAR_COPY;
module.exports.GIVING_RANGES = GIVING_RANGES;
