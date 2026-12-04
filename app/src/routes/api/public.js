// routes/api/public.js
// Public JSON API, mounted at /api/public. No login needed.
//
//   GET /api/public/stats      -> live Home numbers from approved field entries
//   GET /api/public/map        -> approved entries + public businesses as pins
//   GET /api/public/media/:id  -> one public photo/file, consent checked EVERY time
//
// Nothing here contains personal data. Responses are not cached, so an
// approval (or a consent withdrawal) shows up on the very next refresh.

const fs = require('fs');
const path = require('path');
const express = require('express');
const stats = require('../../services/stats');

const router = express.Router();

// Live home numbers from approved field reports only.
router.get('/stats', async (req, res) => {
  try {
    const data = await stats.getHomeStats();
    // no-cache: the browser must check back each time (B08 "approve -> number changes").
    res.set('Cache-Control', 'no-cache');
    res.json({
      tiles: data.tiles,
      wash_people_served: data.washPeople,
      active_projects: data.activeProjects,
      as_of: data.asOf,
      as_of_label: data.asOfLabel,
      source: 'approved field entries only',
    });
  } catch (err) {
    console.error('[api/public] stats failed:', err.message);
    res.status(503).json({ error: 'Numbers are not available right now. Please try again soon.' });
  }
});

// Map pins for approved work. Family spots are rounded.
router.get('/map', async (req, res) => {
  try {
    const pins = await stats.getMapPins();
    res.set('Cache-Control', 'no-store');
    res.json({
      pins,
      count: pins.length,
      precision: 'Locations are rounded to protect families: about 1 km for water stations and businesses, about 10 km for visits to families.',
      generated_at: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[api/public] map failed:', err.message);
    res.status(503).json({ error: 'Map pins are not available right now.', pins: [] });
  }
});

// ---------------------------------------------------------------------------
// Public photo/file route.
// We stream the file through our server instead of handing out an S3 link,
// because a link would keep working for a while after consent is withdrawn.
// Here every request re-checks the publishable_media view, and we tell
// browsers and the service worker never to keep a copy (no-store).
// ---------------------------------------------------------------------------
const LOCAL_UPLOAD_DIR = path.join(__dirname, '..', '..', '..', 'uploads');

// One public photo. Permission is checked again on every request.
router.get('/media/:id', async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  res.set('Cache-Control', 'no-store, max-age=0');
  if (!Number.isInteger(id) || id <= 0) return res.status(404).end();

  try {
    const media = await stats.getPublishableMedia(id);
    // Not public, or consent withdrawn: act like it doesn't exist.
    if (!media) return res.status(404).end();

    res.type(media.mime_type);
    res.set('X-Content-Type-Options', 'nosniff');

    // Small compressed photos can live in Postgres (decision D2 option).
    if (media.storage_kind === 'db' && media.file_bytes) {
      return res.send(media.file_bytes);
    }

    if (media.storage_kind === 's3' && media.s3_key) {
      const bucket = process.env.S3_BUCKET || process.env.PHOTOS_BUCKET;
      if (bucket) {
        const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
        const s3 = new S3Client({ region: process.env.AWS_REGION || 'ap-southeast-2' });
        const out = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: media.s3_key }));
        if (out.ContentLength) res.set('Content-Length', String(out.ContentLength));
        return out.Body.pipe(res);
      }
      // Dev laptop without a bucket: photos.js saves to app/uploads/<key>.
      const file = path.join(LOCAL_UPLOAD_DIR, media.s3_key);
      if (file.startsWith(LOCAL_UPLOAD_DIR + path.sep) && fs.existsSync(file)) {
        return res.sendFile(file);
      }
    }
    return res.status(404).end();
  } catch (err) {
    console.error('[api/public] media failed:', err.message);
    return res.status(404).end();
  }
});

module.exports = router;
