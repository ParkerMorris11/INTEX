'use strict';

/**
 * Draft-leak regression test for business profiles (migrations 018 and 022).
 *
 * A saved but unpublished draft (new name, area, coordinates, summary and an
 * unticked "active" box) must not reach ANY public path:
 *   - /api/public/map (business pin and the pin of an approved entry that
 *     falls back to the business location),
 *   - the /businesses list and /businesses/:slug detail page,
 *   - the public_map_pins and public_businesses views.
 * After Publish, every one of them shows the new values.
 */

const crypto = require('crypto');
const h = require('./helpers'); // first
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let editor;
let anon;
let jobsPillarId;

before(async () => {
  await h.start();
  jobsPillarId = (await h.db.query("SELECT id FROM pillars WHERE slug = 'job-creation'")).rows[0].id;
  editor = await h.signedIn('leak-editor', ['Website & Content Admin']);
  anon = h.client();
});
after(() => h.stop());

async function version(id) {
  return String((await h.db.query('SELECT version_number FROM projects_businesses WHERE id = $1', [id])).rows[0].version_number);
}

async function publicState(biz, entryId) {
  const map = (await anon.get('/api/public/map')).json().pins;
  const view = (await h.db.query('SELECT project_name, province_or_area, lat, lng FROM public_map_pins WHERE entry_id = $1', [entryId])).rows[0];
  const listed = (await h.db.query('SELECT name, summary, province_or_area FROM public_businesses WHERE business_id = $1', [biz.id])).rows[0];
  return {
    bizPin: map.find((p) => p.kind === 'business' && p.id === biz.id) || null,
    entryPin: map.find((p) => p.kind === 'entry' && p.id === entryId) || null,
    view,
    listed,
    list: (await anon.get('/businesses')).text,
    detail: await anon.get(`/businesses/${biz.slug}`),
  };
}

function draftForm(biz, v, extra) {
  return {
    version_number: v,
    record_kind: 'business',
    pillar_id: String(jobsPillarId),
    name: `Draft Name ${h.RUN}`,
    province_or_area: `Draft Area ${h.RUN}`,
    summary: `Draft summary ${h.RUN}.`,
    sustainability_status: 'Growing',
    public_latitude: '-8.20000',
    public_longitude: '160.50000',
    display_order: '7',
    draft_is_public: 'on',
    ...extra,
  };
}

test('a saved business draft never reaches public pages, the map or the public views until it is published', async () => {
  const slug = `leak-biz-${h.RUN}`;
  const pubName = `Published Name ${h.RUN}`;
  const pubArea = `Published Area ${h.RUN}`;
  const draftName = `Draft Name ${h.RUN}`;
  const draftArea = `Draft Area ${h.RUN}`;

  assert.equal((await editor.client.postForm('/admin/businesses', {
    record_kind: 'business', pillar_id: String(jobsPillarId), name: pubName, slug,
    province_or_area: pubArea, summary: `Published summary ${h.RUN}.`,
    sustainability_status: 'Pilot', public_latitude: '-9.41000', public_longitude: '159.91000',
    draft_is_public: 'on',
  })).status, 303);
  const biz = (await h.db.query('SELECT * FROM projects_businesses WHERE slug = $1', [slug])).rows[0];
  assert.ok(biz);
  h.onCleanup(async () => {
    await h.db.query('DELETE FROM field_entries WHERE project_id = $1', [biz.id]).catch(() => {});
    await h.db.query('DELETE FROM project_business_revisions WHERE project_business_id = $1', [biz.id]).catch(() => {});
    await h.db.query('DELETE FROM projects_businesses WHERE id = $1', [biz.id]).catch(() => {});
  });
  assert.equal((await editor.client.postForm(`/admin/businesses/${biz.id}/publish`, { version_number: await version(biz.id) })).status, 303);

  // An approved, public numbers entry with no GPS: its pin uses the business location.
  const entryId = (await h.db.query(
    `INSERT INTO field_entries (client_submission_id, pillar_id, project_id, entry_type, entry_date, active_employees,
                                recorded_by, review_status, approved_at, approved_by, is_public)
     VALUES ($1, $2, $3, 'business_metrics', CURRENT_DATE, 4, $4, 'approved', NOW(), $4, TRUE) RETURNING id`,
    [crypto.randomUUID(), jobsPillarId, biz.id, editor.user.id]
  )).rows[0].id;

  const published = await publicState(biz, entryId);
  assert.equal(published.bizPin.title, pubName);
  assert.equal(published.bizPin.area, pubArea);
  assert.equal(published.entryPin.title, pubName);
  assert.equal(published.view.project_name, pubName);
  assert.equal(published.view.province_or_area, pubArea);
  assert.equal(published.listed.name, pubName);
  assert.ok(published.list.includes(pubName));
  assert.equal(published.detail.status, 200);
  assert.ok(published.detail.text.includes(pubName));

  // Save a draft with a new name, area, coordinates and summary, and untick "active".
  assert.equal((await editor.client.postForm(`/admin/businesses/${biz.id}/draft`, draftForm(biz, await version(biz.id)))).status, 303);
  const row = (await h.db.query('SELECT name, is_active, published_name, published_is_active FROM projects_businesses WHERE id = $1', [biz.id])).rows[0];
  assert.equal(row.name, draftName, 'the draft was saved');
  assert.equal(row.is_active, false, 'unticked "active" box is saved as inactive in the draft');
  assert.equal(row.published_name, pubName);
  assert.equal(row.published_is_active, true);

  const afterDraft = await publicState(biz, entryId);
  assert.deepEqual(afterDraft.bizPin, published.bizPin, 'business map pin unchanged by the draft');
  assert.deepEqual(afterDraft.entryPin, published.entryPin, 'entry map pin unchanged by the draft');
  assert.deepEqual(afterDraft.view, published.view, 'public_map_pins unchanged by the draft');
  assert.deepEqual(afterDraft.listed, published.listed, 'public_businesses unchanged by the draft');
  for (const text of [afterDraft.list, afterDraft.detail.text, JSON.stringify([afterDraft.bizPin, afterDraft.entryPin])]) {
    assert.ok(!text.includes(draftName), 'draft name is not public');
    assert.ok(!text.includes(draftArea), 'draft area is not public');
    assert.ok(!text.includes('Draft summary'), 'draft summary is not public');
  }
  assert.ok(afterDraft.list.includes(pubName), 'still listed: the inactive flag is only a draft');

  // Tick "active" again and publish: every public path now shows the new values.
  assert.equal((await editor.client.postForm(`/admin/businesses/${biz.id}/draft`,
    draftForm(biz, await version(biz.id), { is_active: 'on' }))).status, 303);
  assert.equal((await editor.client.postForm(`/admin/businesses/${biz.id}/publish`, { version_number: await version(biz.id) })).status, 303);

  const afterPublish = await publicState(biz, entryId);
  assert.equal(afterPublish.bizPin.title, draftName);
  assert.equal(afterPublish.bizPin.area, draftArea);
  assert.notEqual(afterPublish.bizPin.lat, published.bizPin.lat);
  assert.notEqual(afterPublish.bizPin.lng, published.bizPin.lng);
  assert.equal(afterPublish.entryPin.title, draftName);
  assert.notEqual(afterPublish.entryPin.lat, published.entryPin.lat);
  assert.equal(afterPublish.view.project_name, draftName);
  assert.equal(afterPublish.view.province_or_area, draftArea);
  assert.equal(afterPublish.listed.name, draftName);
  assert.ok(afterPublish.list.includes(draftName));
  assert.ok(afterPublish.detail.text.includes(draftName));
  assert.ok(!afterPublish.list.includes(pubName));

  // Unticking "active" takes effect publicly only on publish.
  assert.equal((await editor.client.postForm(`/admin/businesses/${biz.id}/draft`, draftForm(biz, await version(biz.id)))).status, 303);
  assert.ok((await anon.get('/businesses')).text.includes(draftName), 'inactive draft does not hide the published profile');
  assert.equal((await editor.client.postForm(`/admin/businesses/${biz.id}/publish`, { version_number: await version(biz.id) })).status, 303);
  const inactive = await publicState(biz, entryId);
  assert.ok(!inactive.list.includes(draftName), 'published inactive profile leaves the list');
  assert.equal(inactive.bizPin, null, 'published inactive profile leaves the map');
  assert.equal(inactive.listed, undefined, 'published inactive profile leaves public_businesses');
});
