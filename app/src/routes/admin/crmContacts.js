'use strict';

const express = require('express');
const db = require('../../config/db');
const { hasPermission, forbidden } = require('../../middleware/permissions');
const { logAudit } = require('../../middleware/audit');
const { id } = require('../../services/crmStaff');
// Expected, user-facing failures (validation, not found, version conflict). `route()` renders them
// with the same HTTP status; anything else goes to the global error handler.
class Problem extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
// Extra contacts and note edits for one inquiry.
// Trims a text box. Too long, or empty when required, is rejected.
const text = (value, max, required = false) => {
  if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim())) {
    throw new Problem(400, 'Check the required fields and their lengths.');
  }
  return value.trim();
};
// Loads the inquiry and locks it so two saves cannot pass each other.
async function inquiry(client, inquiryId) {
  const r = await client.query('SELECT id, contact_id FROM inquiries WHERE id = $1 FOR UPDATE', [inquiryId]);
  if (!r.rowCount) throw new Problem(404, 'Inquiry not found.');
  return r.rows[0];
}
// Who may edit a note: staff with crm:view_financials can edit any note; everyone else only their own
// non-financial notes.
const ownNote = (n, user) => hasPermission(user, 'crm:view_financials')
  || (!n.is_financial && n.author_user_id === user.id);

// Builds the contact and note-edit routes.
module.exports = function crmContacts({ canViewCrm, requireCrmEdit }) {
  const router = express.Router();
  // Wraps every handler. A non-numeric inquiry id is a 404 before any query runs, and a Postgres
  // unique violation (23505, duplicate contact link or email) becomes a friendly 409 instead of a 500.
  function route(fn) {
    return async (req, res, next) => {
      try {
        if (!id(req.params.id)) throw new Problem(404, 'Inquiry not found.');
        await fn(req, res);
      } catch (err) {
        if (err instanceof Problem) return res.status(err.status).render('admin/message', {
          title: 'Check this change', heading: 'Check this change', message: err.message,
        });
        if (err.code === '23505') return res.status(409).render('admin/message', {
          title: 'Contact already linked', heading: 'Contact already linked',
          message: 'That email or contact link already exists. Reload the inquiry before trying again.',
        });
        next(err);
      }
    };
  }
  // Lists the other people on this inquiry.
  router.get('/crm/:id/contacts', canViewCrm, route(async (req, res) => {
    const caseRow = await db.query(`SELECT i.id, c.full_name, c.email FROM inquiries i
      JOIN contacts c ON c.id = i.contact_id WHERE i.id = $1`, [req.params.id]);
    if (!caseRow.rowCount) throw new Problem(404, 'Inquiry not found.');
    const page = Math.max(1, Math.min(100000, id(req.query.page) || 1));
    const people = await db.query(`SELECT c.id, c.full_name, c.email, c.phone,
      c.organization_name, c.updated_at::text AS contact_version, ic.relationship_label, ic.version_number, ic.link_token
      FROM inquiry_contacts ic JOIN contacts c ON c.id = ic.contact_id
      WHERE ic.inquiry_id = $1 ORDER BY ic.created_at, ic.contact_id LIMIT 21 OFFSET $2`,
    [req.params.id, (page - 1) * 20]);
    res.set('Cache-Control', 'no-store');
    res.render('admin/crm-contacts', { title: 'Additional contacts', inquiry: caseRow.rows[0],
      people: people.rows.slice(0, 20), more: people.rowCount > 20, page });
  }));
  // Attach an extra contact to an inquiry. Emails are lower-cased so one person is never stored twice.
  // An existing contact is reused (FOR KEY SHARE stops it being deleted mid-transaction); a new one
  // needs a full name. The inquiry row is locked first so concurrent edits are serialised.
  router.post('/crm/:id/contacts', canViewCrm, requireCrmEdit, route(async (req, res) => {
    const email = text(req.body.email, 255, true).toLowerCase();
    const name = text(req.body.full_name || '', 150);
    const label = text(req.body.relationship_label, 100, true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Problem(400, 'Enter a valid email.');
    await db.withTransaction(async (client) => {
      const record = await inquiry(client, req.params.id);
      let person = await client.query('SELECT id FROM contacts WHERE email = $1 FOR KEY SHARE', [email]);
      if (!person.rowCount) {
        if (!name) throw new Problem(400, 'A new contact needs a full name.');
        await client.query(`INSERT INTO contacts(email, full_name) VALUES ($1,$2)
          ON CONFLICT (email) DO NOTHING`, [email, name]);
        person = await client.query('SELECT id FROM contacts WHERE email = $1 FOR KEY SHARE', [email]);
        if (!person.rowCount) throw new Problem(409, 'This contact changed. Reload before attaching them.');
      }
      const contactId = person.rows[0].id;
      if (contactId === record.contact_id) throw new Problem(400, 'This person is already the primary contact.');
      await client.query(`INSERT INTO inquiry_contacts(inquiry_id,contact_id,relationship_label,added_by)
        VALUES ($1,$2,$3,$4)`, [record.id, contactId, label, req.user.id]);
      await logAudit(req, 'CRM_CONTACT_LINKED', 'inquiries', record.id, { contact_id: contactId }, client);
    });
    res.redirect(303, '/admin/crm/' + req.params.id + '/contacts');
  }));
  // Change the relationship label or unlink. The WHERE clause requires both version_number and
  // link_token to match, so a stale form (or a link that was removed and re-added) changes zero rows
  // and returns 409 instead of silently overwriting.
  router.post('/crm/:id/contacts/:contactId', canViewCrm, requireCrmEdit, route(async (req, res) => {
    const contactId = id(req.params.contactId);
    const version = id(req.body.version_number);
    const token = req.body.link_token;
    if (typeof token !== 'string' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(token)) throw new Problem(400, 'Reload this contact link.');
    if (!contactId || !version) throw new Problem(400, 'Invalid contact or version. Reload this page.');
    const remove = req.body.action === 'unlink';
    const label = remove ? null : text(req.body.relationship_label, 100, true);
    if (remove && req.body.confirm !== 'on') throw new Problem(400, 'Confirm unlinking this contact.');
    await db.withTransaction(async (client) => {
      await inquiry(client, req.params.id);
      const q = remove
        ? 'DELETE FROM inquiry_contacts WHERE inquiry_id = $1 AND contact_id = $2 AND version_number = $3 AND link_token = $4 RETURNING contact_id'
        : `UPDATE inquiry_contacts SET relationship_label = $4, version_number = version_number + 1
           WHERE inquiry_id = $1 AND contact_id = $2 AND version_number = $3 AND link_token = $5 RETURNING contact_id`;
      const changed = await client.query(q, remove
        ? [req.params.id, contactId, version, token] : [req.params.id, contactId, version, label, token]);
      if (!changed.rowCount) throw new Problem(409, 'This contact link changed or was removed. Reload before trying again.');
      await logAudit(req, remove ? 'CRM_CONTACT_UNLINKED' : 'CRM_CONTACT_RELATIONSHIP_EDITED',
        'inquiries', req.params.id, { contact_id: contactId }, client);
    });
    res.redirect(303, '/admin/crm/' + req.params.id + '/contacts');
  }));
  // Edit the shared contact record. A contact can be linked to several inquiries, so this only works
  // through a link that belongs to this inquiry (the EXISTS on link_token), and updated_at is the
  // optimistic-lock token.
  router.post('/crm/:id/contacts/:contactId/details', canViewCrm, requireCrmEdit, route(async (req, res) => {
    const contactId = id(req.params.contactId);
    if (!contactId) throw new Problem(400, 'Invalid contact.');
    const token = req.body.link_token;
    if (typeof token !== 'string' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(token)) throw new Problem(400, 'Reload this contact link.');
    const name = text(req.body.full_name, 150, true);
    const email = text(req.body.email, 255, true).toLowerCase();
    const phone = text(req.body.phone || '', 50);
    const organization = text(req.body.organization_name || '', 150);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Problem(400, 'Enter a valid email.');
    const stamp = req.body.updated_at;
    if (typeof stamp !== 'string' || stamp.length > 80 || !/^[\d: .+-]+$/.test(stamp)) {
      throw new Problem(400, 'Reload before editing this contact.');
    }
    await db.withTransaction(async (client) => {
      await inquiry(client, req.params.id);
      const changed = await client.query(`UPDATE contacts c SET full_name=$3,email=$4,phone=$5,organization_name=$6
        WHERE c.id=$2 AND c.updated_at::text=$7 AND EXISTS
          (SELECT 1 FROM inquiry_contacts ic WHERE ic.inquiry_id=$1 AND ic.contact_id=c.id AND ic.link_token=$8)
        RETURNING c.id`, [req.params.id, contactId, name, email, phone || null, organization || null, stamp, token]);
      if (!changed.rowCount) throw new Problem(409, 'This contact changed or was unlinked. Reload before trying again.');
      await logAudit(req, 'CRM_CONTACT_EDITED', 'contacts', contactId, { inquiry_id: Number(req.params.id) }, client);
    });
    res.redirect(303, '/admin/crm/' + req.params.id + '/contacts');
  }));
  // Loads a note (optionally locked) and enforces the ownership rule in ownNote.
  async function note(client, req, lock = false) {
    const noteId = id(req.params.noteId);
    if (!noteId) throw new Problem(404, 'Note not found.');
    const r = await client.query(`SELECT id,note_body,note_kind,is_financial,author_user_id,version_number
      FROM inquiry_notes WHERE id=$1 AND inquiry_id=$2` + (lock ? ' FOR UPDATE' : ''), [noteId, req.params.id]);
    if (!r.rowCount) throw new Problem(404, 'Note not found.');
    if (!ownNote(r.rows[0], req.user)) throw new Problem(403, 'You can only edit notes you wrote.');
    return r.rows[0];
  }
  // The edit page for one private note.
  router.get('/crm/:id/notes/:noteId/edit', canViewCrm, requireCrmEdit, route(async (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.render('admin/crm-note-edit', { title: 'Edit note', inquiryId: req.params.id, note: await note(db, req) });
  }));
  // Edits are never destructive: the previous text is copied into inquiry_note_revisions first.
  // version_number stops two people editing the same note at once.
  router.post('/crm/:id/notes/:noteId/edit', canViewCrm, requireCrmEdit, route(async (req, res) => {
    const body = text(req.body.note, 4000, true);
    const version = id(req.body.version_number);
    await db.withTransaction(async (client) => {
      const old = await note(client, req, true);
      if (!version || version !== old.version_number) throw new Problem(409, 'This note changed. Reload before editing.');
      await client.query(`INSERT INTO inquiry_note_revisions(note_id,version_number,previous_body,edited_by)
        VALUES ($1,$2,$3,$4)`, [old.id, old.version_number, old.note_body, req.user.id]);
      await client.query(`UPDATE inquiry_notes SET note_body=$2,edited_at=NOW(),version_number=version_number+1
        WHERE id=$1`, [old.id, body]);
      await logAudit(req, 'CRM_NOTE_EDITED', 'inquiry_notes', old.id, { inquiry_id: Number(req.params.id) }, client);
    });
    res.redirect(303, '/admin/crm/' + req.params.id);
  }));
  return router;
};
