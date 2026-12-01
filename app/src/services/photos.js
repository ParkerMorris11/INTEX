'use strict';

/**
 * Field photo storage service (James's lane).
 *
 * How a photo gets from a phone to storage:
 *   1. The phone has already shrunk the photo (max 1280px, ~0.7 JPEG). The
 *      canvas re-encode also dropped all EXIF data, including GPS, so we never
 *      receive the original camera file or where it was taken.
 *   2. With an S3 bucket configured: the phone asks for a presigned PUT URL and
 *      uploads straight to S3, so photo bytes never pass through our small
 *      Beanstalk server. Then it calls "complete" and we record it.
 *   3. Without a bucket (a laptop in development, or if the team picks the
 *      Postgres option in decision D2 via PHOTO_STORAGE=db): the phone POSTs
 *      the ~150 KB photo to us and we keep the bytes in media_assets.file_bytes
 *      (storage_kind = 'db'). The schema supports both on purpose.
 *
 * Retries never duplicate: field_entry_photos.photo_uuid is UNIQUE and comes
 * from the phone, and the S3 key is built from it too.
 *
 * Photos are always stored private (is_public = false). Showing one publicly
 * is a separate, consent-checking route owned by another lane.
 */

const db = require('../config/db');

// Only compressed JPEG/WebP from the phone. The phone targets 100–300 KB;
// 1.5 MB is a generous ceiling that still stops a raw 10 MB camera file.
const ALLOWED_TYPES = { 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const MAX_PHOTO_BYTES = 1.5 * 1024 * 1024;

// Where a person's photo may be used, narrowest first. These match the CHECK
// on consent_records.permitted_uses. Anything missing or unknown becomes
// 'internal_only': we never assume someone agreed to more than they said.
// Only 'website_and_donor_reports' lets a photo appear on the public site.
const PERMITTED_USES = ['internal_only', 'donor_reports_only', 'website_and_donor_reports'];

function bucketName() {
  return process.env.S3_BUCKET || process.env.PHOTOS_BUCKET || '';
}

/**
 * 's3'  — a bucket is configured (production plan)
 * 'db'  — no bucket, but we're on a dev laptop or PHOTO_STORAGE=db was chosen
 * 'none'— production with neither: refuse rather than silently lose photos
 */
function storageMode() {
  if (bucketName()) return 's3';
  if (process.env.PHOTO_STORAGE === 'db' || process.env.NODE_ENV !== 'production') return 'db';
  return 'none';
}

/** Deterministic key: same entry + same photo UUID → same object, so a retried PUT just overwrites itself. */
function buildKey(entryId, photoUuid, contentType) {
  const ext = ALLOWED_TYPES[contentType] || 'jpg';
  return `field-photos/entry-${entryId}/${photoUuid}.${ext}`;
}

// ---------------------------------------------------------------------------
// S3 (required lazily so a laptop without AWS credentials still boots)
// ---------------------------------------------------------------------------

let s3Client = null;
function getS3() {
  if (!s3Client) {
    const { S3Client } = require('@aws-sdk/client-s3');
    // Sydney: our region, closest to the Solomon Islands.
    s3Client = new S3Client({ region: process.env.AWS_REGION || 'ap-southeast-2' });
  }
  return s3Client;
}

/** Presigned PUT URL valid for 15 minutes — long enough for a slow 3G upload. */
async function presignPut({ key, contentType }) {
  const { PutObjectCommand } = require('@aws-sdk/client-s3');
  const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
  const command = new PutObjectCommand({ Bucket: bucketName(), Key: key, ContentType: contentType });
  const url = await getSignedUrl(getS3(), command, { expiresIn: 900 });
  return { url, method: 'PUT', headers: { 'Content-Type': contentType } };
}

/** Confirms the phone's PUT really landed (and its real size) before we record it. */
async function headObject(key) {
  const { HeadObjectCommand } = require('@aws-sdk/client-s3');
  try {
    const out = await getS3().send(new HeadObjectCommand({ Bucket: bucketName(), Key: key }));
    return { size: Number(out.ContentLength || 0) };
  } catch (err) {
    if (err && (err.name === 'NotFound' || (err.$metadata && err.$metadata.httpStatusCode === 404))) return null;
    throw err;
  }
}

/**
 * Best-effort delete of an S3 object nothing references (e.g. the losing upload
 * of a photo_uuid that belongs to another entry). Never throws: if the role
 * lacks s3:DeleteObject the object just stays private and unlisted.
 */
async function deleteObjectQuietly(key) {
  try {
    const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
    await getS3().send(new DeleteObjectCommand({ Bucket: bucketName(), Key: key }));
    return true;
  } catch (err) {
    console.warn('[photos] could not delete orphan upload:', err && err.name);
    return false;
  }
}

/**
 * Multer middleware for the direct (non-S3) upload. Memory storage: the photo
 * is small, and we validate the UUID + consent before anything is saved.
 */
function directUploadMiddleware() {
  const multer = require('multer');
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 10 },
  }).single('photo');
}

// ---------------------------------------------------------------------------
// Consent
// ---------------------------------------------------------------------------

/**
 * Validates the consent the phone captured BEFORE the photo was taken.
 *  - Receipts and stations/buildings: staff confirm "no people in this photo"
 *    (photo_kind receipt/site, requires_consent = false). Reviewers still see
 *    every photo before anything is public.
 *  - People: the person agreed + their name. A child (under 18) also needs the
 *    guardian's yes: the "guardian agrees" tick, name AND relationship.
 *    The phone also asks WHERE the photo may be used (permitted_uses). If
 *    that answer is missing we store the narrowest use, internal_only.
 * The phone enforces this too; the server checks again because a phone can't be trusted.
 */
function validateConsent(raw) {
  let c = raw;
  if (typeof c === 'string') {
    try { c = JSON.parse(c); } catch { return { error: 'Consent details could not be read.' }; }
  }
  if (!c || typeof c !== 'object') return { error: 'Consent is required for every photo.' };

  if (c.no_people === true) {
    return { value: { no_people: true, kind: c.kind === 'receipt' ? 'receipt' : 'site' } };
  }
  if (c.pending_consent === true) {
    if(c.is_minor===true)return { error:'For a known child, record the guardian permission and full consent details before uploading.' };
    return { value: { pending_consent:true,no_people:false,kind:'person',people_count:1 } };
  }
  let givenAt=null;
  if (c.consent_given_at !== undefined && c.consent_given_at !== null) {
    const raw=c.consent_given_at, stamp=typeof raw==='string'?Date.parse(raw):NaN;
    if(typeof raw!=='string'||!/^\d{4}-\d\d-\d\dT.+Z$/.test(raw)||!Number.isFinite(stamp)
      ||stamp>Date.now()+300000||stamp<Date.UTC(1900,0,1)||new Date(stamp).toISOString().slice(0,10)!==raw.slice(0,10))
      return { error:'Consent-given time must be a valid UTC timestamp, not in the future.' };
    givenAt=new Date(stamp).toISOString();
  }
  const peopleCount=c.people_count===undefined?1:c.people_count;
  if(!Number.isInteger(peopleCount)||peopleCount<1||peopleCount>500)return { error:'Enter a valid number of identifiable people.' };

  const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const value = {
    no_people: false,
    kind: 'person',
    consent_given: c.consent_given === true,
    consent_given_at: givenAt,
    people_count: peopleCount,
    all_people_covered: c.all_people_covered === true,
    person_name: text(c.person_name, 150),
    is_minor: c.is_minor === true,
    guardian_agrees: c.guardian_agrees === true,
    guardian_name: text(c.guardian_name, 150) || null,
    guardian_relationship: text(c.guardian_relationship, 80) || null,
    permitted_uses: PERMITTED_USES.includes(c.permitted_uses) ? c.permitted_uses : 'internal_only',
  };
  if (!value.consent_given) return { error: 'The person in the photo must agree (consent box).' };
  if (!value.person_name) return { error: 'Name of the person in the photo is required.' };
  if (value.is_minor && !(value.guardian_agrees && value.guardian_name && value.guardian_relationship)) {
    return { error: 'A child is in the photo: a parent or guardian must agree and give their name and relationship.' };
  }
  if (!value.is_minor) {
    value.guardian_name = null;
    value.guardian_relationship = null;
  }
  return { value };
}

// ---------------------------------------------------------------------------
// Database records
// ---------------------------------------------------------------------------

/** Our idempotency check: has this phone photo already been recorded? */
async function findPhoto(photoUuid) {
  const { rows } = await db.query(
    'SELECT id, entry_id, media_id FROM field_entry_photos WHERE photo_uuid = $1',
    [photoUuid]
  );
  return rows[0] || null;
}

/**
 * Records one photo: media_assets row, link to the entry, and (for people) the
 * consent record — in ONE transaction, so a photo of a person can never exist
 * without its consent. Safe to call twice for the same photo_uuid.
 *
 * Pass either `key` (already in S3) or `bytes` (store in Postgres).
 */
async function recordPhoto({ entryId, photoUuid, key, bytes, size, contentType, width, height, userId, consent, caption }) {
  const existing = await findPhoto(photoUuid);
  if (existing) {
    if (Number(existing.entry_id) !== Number(entryId)) {
      const err = new Error('This photo ID belongs to a different entry.');
      err.code = 'PHOTO_ENTRY_MISMATCH';
      throw err;
    }
    return { photo: existing, duplicate: true };
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const storedInS3 = Boolean(key);
    const dim = (n) => (Number.isInteger(n) && n > 0 && n <= 10000 ? n : null);

    const media = await client.query(
      `INSERT INTO media_assets
         (storage_kind, s3_key, file_bytes, alt_text, file_size_bytes, mime_type,
          width_px, height_px, requires_consent, uploaded_by, is_public)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, FALSE)
       RETURNING id`,
      [
        storedInS3 ? 's3' : 'db',
        storedInS3 ? key : null,
        storedInS3 ? null : bytes,
        caption || '',
        size,
        contentType,
        dim(width),
        dim(height),
        !consent.no_people, // receipts/sites need no person consent
        userId,
      ]
    );
    const mediaId = media.rows[0].id;

    const link = await client.query(
      `INSERT INTO field_entry_photos (photo_uuid, entry_id, media_id, photo_kind, caption)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, entry_id, media_id`,
      [photoUuid, entryId, mediaId, consent.kind, caption || null]
    );

    await require('./consentCoverage').recordFromIntake(client,{
      mediaId,sourceEntryId:entryId,userId,consent,
    });

    await client.query('COMMIT');
    return { photo: link.rows[0], duplicate: false };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    // Two retries raced each other: the UNIQUE photo_uuid means the other one won. That's a success.
    if (err && err.code === '23505') {
      const again = await findPhoto(photoUuid);
      if (again) {
        if (Number(again.entry_id) !== Number(entryId)) {
          const mismatch = new Error('This photo ID belongs to a different entry.');
          mismatch.code = 'PHOTO_ENTRY_MISMATCH';
          throw mismatch;
        }
        return { photo: again, duplicate: true };
      }
    }
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  ALLOWED_TYPES,
  MAX_PHOTO_BYTES,
  PERMITTED_USES,
  storageMode,
  buildKey,
  presignPut,
  headObject,
  deleteObjectQuietly,
  directUploadMiddleware,
  validateConsent,
  findPhoto,
  recordPhoto,
};
