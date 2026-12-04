/**
 * photos.js — shrink photos on the phone, then upload them one at a time.
 *
 * Why shrink on the phone: Android camera files are 4–12 MB. That would fill
 * browser storage after a few entries and burn through prepaid data. We draw
 * the photo onto a canvas at max 1280px and re-encode it as JPEG (~0.7).
 * Re-encoding through a canvas also drops ALL EXIF metadata — including the
 * GPS location of where the photo was taken — so a child's home location can
 * never leak through a published photo.
 *
 * We also center-crop to 4:3 (landscape or portrait photos alike keep their
 * middle), so the public site never has to stretch or letterbox a photo.
 *
 * Target size is 100–300 KB. If the first pass is still too big we step the
 * quality down; if it is tiny we keep it (fewer bytes is always fine).
 */

const MAX_EDGE = 1280;
// Photos of people and places are center-cropped to 4:3 so cards on the public site line up. Receipts are kept whole.
const ASPECT = 4 / 3;
const FALLBACK_EDGES = [960, 720];
const TARGET_MAX_BYTES = 300 * 1024;
const HARD_MAX_BYTES = Math.floor(1.4 * 1024 * 1024);
const QUALITY_STEPS = [0.72, 0.62, 0.52, 0.45];
const THUMB_EDGE = 160;

// What the picker accepts. The phone re-encodes everything to a 4:3 JPEG anyway.
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_INPUT_BYTES = 20 * 1024 * 1024;
const EXT_TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/** Returns a plain-words problem for a bad picked file, or null when it is fine. */
export function photoFileProblem(file) {
  if (!file) return 'No photo was chosen.';
  const ext = String(file.name || '').split('.').pop().toLowerCase();
  const type = file.type || EXT_TYPES[ext] || '';
  if (!ALLOWED_TYPES.includes(type)) return 'That file is not a JPEG, PNG or WebP photo. Pick a different one.';
  if (file.size > MAX_INPUT_BYTES) return `That photo is too big (${formatBytes(file.size)}). The most is ${formatBytes(MAX_INPUT_BYTES)}.`;
  if (!file.size) return 'That photo is empty. Pick a different one.';
  return null;
}

/** Decodes a File into something drawable, respecting the camera's rotation. */
async function decode(file) {
  if (self.createImageBitmap) {
    try {
      // imageOrientation keeps portrait photos upright after EXIF is dropped.
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch { /* fall through to <img> for older WebViews */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Turns the drawn picture into a file the phone can save.
function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * The centered 4:3 (landscape) rectangle inside a w x h picture. A portrait photo
 * keeps its middle band; an already-4:3 photo is returned whole.
 */
export function centerCropRect(w, h) {
  let sw = w;
  let sh = Math.round(w / ASPECT);
  if (sh > h) { sh = h; sw = Math.round(h * ASPECT); }
  return { sx: Math.floor((w - sw) / 2), sy: Math.floor((h - sh) / 2), sw, sh };
}

// Shrinks the picture so a photo is small enough to send on a slow link.
function drawScaled(source, maxEdge, crop) {
  const { sx, sy, sw, sh } = crop || { sx: 0, sy: 0, sw: source.width, sh: source.height };
  const scale = Math.min(1, maxEdge / Math.max(sw, sh));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// Drops the big picture from memory after we have the small file.
function releaseCanvas(canvas) {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * Pass { crop: false } to keep the whole picture (receipts).
 * Returns { blob, type, size, width, height, thumb } where thumb is a tiny
 * data URL for the My Entries list (so we can delete the big blob after upload).
 */
export async function compressPhoto(file, { crop = true } = {}) {
  const source = await decode(file);
  let canvas = null;
  let thumbCanvas = null;
  try {
    // Receipts are kept whole (the numbers sit near the edges); people and place photos are cropped to 4:3.
    canvas = drawScaled(source, MAX_EDGE, crop ? centerCropRect(source.width, source.height) : undefined);

    // JPEG on purpose: every browser and admin screen can show it. WebP would be
    // a little smaller but some older Android WebViews can't encode it.
    let blob = null;
    for (const q of QUALITY_STEPS) {
      blob = await toBlob(canvas, 'image/jpeg', q);
      if (blob && blob.size <= TARGET_MAX_BYTES) break;
    }

    // High-detail images can exceed 300 KB even at quality 0.45; step down dimensions.
    if (blob && blob.size > TARGET_MAX_BYTES) {
      for (const edge of FALLBACK_EDGES) {
        const smaller = drawScaled(canvas, edge);
        releaseCanvas(canvas);
        canvas = smaller;
        for (const q of [0.62, 0.50, 0.42]) {
          blob = await toBlob(canvas, 'image/jpeg', q);
          if (blob && blob.size <= TARGET_MAX_BYTES) break;
        }
        if (blob && blob.size <= TARGET_MAX_BYTES) break;
      }
    }

    if (!blob) throw new Error('This phone could not process the photo.');
    if (blob.size > HARD_MAX_BYTES) {
      throw new Error('Photo is still too large after shrinking. Try a simpler angle.');
    }

    thumbCanvas = drawScaled(canvas, THUMB_EDGE);
    const thumb = thumbCanvas.toDataURL('image/jpeg', 0.6);
    return { blob, type: 'image/jpeg', size: blob.size, width: canvas.width, height: canvas.height, thumb };
  } finally {
    if (source && source.close) source.close(); // free ImageBitmap memory on low-RAM phones
    releaseCanvas(canvas);
    releaseCanvas(thumbCanvas);
  }
}

/** Thrown when the server says we're signed out; sync.js pauses everything on this. */
export class AuthError extends Error {}

// Reads a JSON answer, or nothing if the answer is not JSON.
async function jsonOrNull(res) {
  try { return await res.json(); } catch { return null; }
}

/**
 * Uploads ONE photo for an entry that already exists on the server.
 * Steps: ask for a presigned URL → PUT bytes to S3 → tell our server it's done.
 * (Without an S3 bucket the server answers mode "direct" and we POST
 * the file as multipart to our own server instead.) Every step is keyed by photo_uuid, so if the
 * connection drops halfway the retry simply carries on — no duplicates.
 */
async function fetchAndRead(fetchWithTimeout, url, opts, ms, parseJson = true) {
  let rawText = '';
  const consume = async (res) => {
    rawText = await res.text().catch(() => '');
    return res;
  };
  const res = await fetchWithTimeout(url, opts, ms, consume);
  let body = null;
  if (parseJson) {
    if (rawText) {
      try { body = JSON.parse(rawText); } catch { body = null; }
    } else if (res && typeof res.json === 'function' && !res.bodyUsed) {
      body = await jsonOrNull(res);
    }
  }
  return { res, body };
}

// Sends one photo. If the send stops halfway, trying again does not make a second photo.
export async function uploadPhoto(serverEntryId, photo, fetchWithTimeout) {
  const base = `/api/field/entries/${serverEntryId}/photos`;
  const { res: presignRes, body: presign } = await fetchAndRead(fetchWithTimeout, `${base}/presign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ photo_uuid: photo.photo_uuid, content_type: photo.type, size: photo.size }),
  });
  if (presignRes.status === 401) throw new AuthError();
  if (!presignRes.ok || !presign) throw httpError(presignRes, presign);

  if (presign.mode === 'done') return; // server already has it (an earlier try got through)

  const meta = {
    photo_uuid: photo.photo_uuid,
    content_type: photo.type,
    size: photo.size,
    consent: photo.consent,
    caption: photo.caption || '',
    width: photo.width,
    height: photo.height,
  };

  if (presign.mode === 's3') {
    const { res: put } = await fetchAndRead(fetchWithTimeout, presign.upload_url, {
      method: 'PUT',
      headers: presign.headers || { 'Content-Type': photo.type },
      body: photo.blob,
      credentials: 'omit', // S3 is another origin; never send our session cookie there
    }, 120000, false);
    // 403 on S3 PUT usually means the presigned URL expired; retry gets a fresh one.
    if (!put.ok) throw httpError(put, null, { retryable403: true });

    const { res: complete, body: completeBody } = await fetchAndRead(fetchWithTimeout, presign.complete_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(meta),
    });
    if (complete.status === 401) throw new AuthError();
    if (!complete.ok) throw httpError(complete, completeBody);
    return;
  }

  // No S3 bucket (dev laptop, or photos kept in Postgres): multipart upload to
  // our own server. A multipart body isn't JSON, so the server wants its CSRF
  // token; it gave us one in the presign answer and we send it as a header
  // (never in the URL, where it would end up in logs).
  const form = new FormData();
  form.append('photo_uuid', meta.photo_uuid);
  form.append('content_type', meta.content_type);
  form.append('caption', meta.caption);
  form.append('width', String(meta.width || ''));
  form.append('height', String(meta.height || ''));
  form.append('consent', JSON.stringify(meta.consent));
  form.append('photo', photo.blob, `${photo.photo_uuid}.jpg`); // file last so fields parse first
  const { res: up, body: upBody } = await fetchAndRead(fetchWithTimeout, presign.upload_url, {
    method: 'POST',
    headers: presign.csrf_token ? { 'X-CSRF-Token': presign.csrf_token } : {},
    body: form,
  }, 120000);
  if (up.status === 401) throw new AuthError();
  // 403 on direct upload may be an expired CSRF token; retry gets a fresh token from presign.
  if (!up.ok) throw httpError(up, upBody, { retryable403: true });
}

// How long the server asked us to wait before trying again.
export function parseRetryAfterMs(res) {
  const raw = res && res.headers && typeof res.headers.get === 'function' ? res.headers.get('retry-after') : null;
  if (!raw) return null;
  const sec = Number(raw);
  if (Number.isFinite(sec) && sec >= 0) return Math.min(600000, Math.max(1000, Math.round(sec * 1000)));
  const at = Date.parse(raw);
  if (!Number.isNaN(at)) return Math.min(600000, Math.max(1000, at - Date.now()));
  return null;
}

// Turns a bad answer into an error, and says whether trying again would help.
function httpError(res, body, { retryable403 = false } = {}) {
  const msg = (body && (body.message || (body.messages && body.messages.join(' ')))) || 'Could not send. We will try again.';
  const err = new Error(msg);
  err.status = res.status;
  err.retryAfterMs = parseRetryAfterMs(res);
  const isPermanent409 = res.status === 409 && body?.error === 'photo_conflict';
  // 4xx (except timeouts, transient conflicts, rate limits, and retryable 403s) won't fix itself by retrying.
  err.permanent = res.status >= 400 && res.status < 500
    && (isPermanent409 || ![408, 409, 429].includes(res.status))
    && !(retryable403 && res.status === 403);
  return err;
}

// Turns a file size into words like 12 KB.
export function formatBytes(n) {
  if (!n) return '0 KB';
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
