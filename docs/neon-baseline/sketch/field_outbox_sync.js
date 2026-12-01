/**
 * Reference browser-side PWA outbox sync loop (zero frameworks, tiny bundle).
 * Key safety guarantees:
 *  1. Refreshes CSRF token + active user via /api/field/reference-data before POSTing.
 *  2. Only uploads records whose owner_user_id matches the signed-in user (shared-phone safety).
 *  3. On HTTP 401, pauses cleanly without ever wiping IndexedDB.
 *  4. Uploads lightweight JSON metadata first, then resumes compressed S3 photos one by one.
 *  5. On HTTP 409, marks the local item 'conflict' and stores serverVersion for side-by-side pick.
 */

let syncInFlight = false;

export async function runOutboxSync({ outboxStore, onStatusChange, onSessionExpired }) {
  if (syncInFlight || !navigator.onLine) return;
  syncInFlight = true;

  try {
    // Step 0: Verify live session, check who is logged in, and get a fresh CSRF token.
    const refRes = await fetch('/api/field/reference-data', { credentials: 'include' });
    if (refRes.status === 401 || refRes.status === 403) {
      onSessionExpired('Session expired — sign in to sync your saved entries.');
      return;
    }
    if (!refRes.ok) return;

    const refData = await refRes.json();
    const { csrfToken, user } = refData;
    await outboxStore.saveReferenceData(refData);

    // Fetch queued items belonging ONLY to the currently authenticated user.
    const pendingItems = await outboxStore.getPendingForUser(user.id);

    for (const item of pendingItems) {
      if (!navigator.onLine) break;
      onStatusChange(item.client_submission_id, 'syncing');

      // Stage 1: Sync JSON entry metadata (< 5 KB) if not yet confirmed by server.
      if (!item.server_entry_id || item.needs_update) {
        const isUpdate = Boolean(item.server_entry_id && item.needs_update);
        const url = isUpdate ? `/api/field/entries/${item.server_entry_id}` : '/api/field/entries';
        const method = isUpdate ? 'PUT' : 'POST';

        const res = await fetch(url, {
          method,
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-Token': csrfToken,
          },
          body: JSON.stringify(item.payload),
        });

        if (res.status === 401) {
          onStatusChange(item.client_submission_id, 'saved_on_phone');
          onSessionExpired('Session expired — your saved entries are safe. Sign in to resume.');
          return;
        }

        if (res.status === 409) {
          const conflict = await res.json();
          await outboxStore.markConflict(item.client_submission_id, conflict);
          onStatusChange(item.client_submission_id, 'conflict');
          continue; // Never overwrite silently; move on to remaining entries.
        }

        if (!res.ok) {
          onStatusChange(item.client_submission_id, 'needs_attention');
          continue;
        }

        const saved = await res.json();
        item.server_entry_id = saved.entry_id;
        item.payload.version_number = saved.version_number;
        item.needs_update = false;
        await outboxStore.saveItem(item);
      }

      // Stage 2: Upload each compressed, EXIF-stripped photo individually with resume checkpoints.
      const remainingPhotos = (item.photos || []).filter((p) => p.status !== 'uploaded');
      let allPhotosDone = true;

      for (let i = 0; i < remainingPhotos.length; i += 1) {
        const photo = remainingPhotos[i];
        onStatusChange(item.client_submission_id, `uploading_photo_${i + 1}_of_${remainingPhotos.length}`);

        const presignRes = await fetch(`/api/field/entries/${item.server_entry_id}/photos/presign`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
          body: JSON.stringify({
            photo_uuid: photo.photo_uuid,
            mime_type: photo.blob.type || 'image/jpeg',
            file_size_bytes: photo.blob.size,
            photo_kind: photo.photo_kind || 'general',
          }),
        });

        if (presignRes.status === 401) {
          onSessionExpired('Session expired during photo upload — remaining photos will resume after sign-in.');
          return;
        }
        if (!presignRes.ok) {
          allPhotosDone = false;
          break;
        }

        const presign = await presignRes.json();
        if (!presign.alreadyUploaded) {
          // Direct PUT to S3 keeps Express memory flat and avoids proxy upload timeouts.
          const s3Res = await fetch(presign.uploadUrl, {
            method: 'PUT',
            headers: { 'Content-Type': photo.blob.type || 'image/jpeg' },
            body: photo.blob,
          });
          if (!s3Res.ok) {
            allPhotosDone = false;
            break;
          }

          const completeRes = await fetch(`/api/field/entries/${item.server_entry_id}/photos/complete`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
            body: JSON.stringify({
              photo_uuid: photo.photo_uuid,
              s3_key: presign.s3Key,
              alt_text: photo.alt_text,
              caption: photo.caption || null,
              photo_kind: photo.photo_kind || 'general',
              file_size_bytes: photo.blob.size,
              mime_type: photo.blob.type || 'image/jpeg',
              consents: photo.consents,
            }),
          });
          if (!completeRes.ok) {
            allPhotosDone = false;
            break;
          }
        }

        // Checkpoint each photo immediately so an interrupted drop never re-uploads it.
        photo.status = 'uploaded';
        photo.blob = null; // Free Android IndexedDB storage once confirmed in S3 + Postgres.
        await outboxStore.saveItem(item);
      }

      if (allPhotosDone) {
        await outboxStore.markSynced(item.client_submission_id);
        onStatusChange(item.client_submission_id, 'synced');
      } else {
        onStatusChange(item.client_submission_id, 'waiting_to_sync');
      }
    }
  } finally {
    syncInFlight = false;
  }
}
