'use strict';

// routes/public/university.js
// The public University Project Board (plan 06, slice 06.1, CL-B10).
//
//   GET  /university               open problems students can work on
//   GET  /university/:id/apply     the apply form for one open challenge
//   POST /university/:id/apply     save the application (services/universityApplications.js)
//   GET  /university/thanks        plain thank-you page
//
// app.js mounts this with the public-form rate limit (POSTs only) and the
// strict CSRF check in front, like the inquiry form:
//   app.use('/university', <publicFormLimiter on POST>, csrf.verify, router)
// Only challenges that are public AND status 'Open' are shown or accepted;
// anything else is a 404. Applications show up on /admin/university.

const express = require('express');
const board = require('../../services/universityApplications');

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function emptyValues() {
  const members = [];
  for (let i = 0; i < board.MEMBER_SLOTS; i += 1) members.push({ name: '', email: '', program: '' });
  return { full_name: '', email: '', university_name: '', university_program: '', team_summary: '', proposal_text: '', consent: false, members };
}

function renderForm(res, challenge, { values = emptyValues(), errors = [], notice = null } = {}) {
  const byField = {};
  errors.forEach((e) => { if (!byField[e.field]) byField[e.field] = e.message; });
  res.render('public/university-apply', {
    title: `Apply: ${challenge.title}`,
    description: 'Apply as a student team to work on an SR&C open problem.',
    active: 'involved',
    challenge,
    values,
    errors,
    fieldError: byField,
    notice,
    limits: board.LIMITS,
  });
}

router.get('/', wrap(async (req, res) => {
  res.render('public/university', {
    title: 'University project board',
    description: 'Open problems from SR&C that university student teams can apply to work on.',
    active: 'involved',
    challenges: await board.openChallenges(),
  });
}));

router.get('/thanks', (req, res) => {
  res.render('public/university-thanks', {
    title: 'Application received',
    description: 'Thank you for applying to the SR&C University project board.',
    active: 'involved',
  });
});

router.get('/:id/apply', wrap(async (req, res, next) => {
  const challenge = await board.findOpenChallenge(req.params.id);
  if (!challenge) return next(); // falls through to the site's 404 page
  renderForm(res, challenge);
}));

router.post('/:id/apply', wrap(async (req, res, next) => {
  const body = req.body || {};
  const challenge = await board.findOpenChallenge(req.params.id);
  if (!challenge) return next();

  // Honeypot: pretend it worked so the bot learns nothing, and save nothing.
  if (board.honeypotFilled(body)) {
    console.log('[university] honeypot triggered; dropping application');
    return res.redirect(303, '/university/thanks');
  }

  const checked = board.validate(body);
  if (checked.errors.length) {
    res.status(400);
    return renderForm(res, challenge, { values: checked.values, errors: checked.errors });
  }

  try {
    await board.submit(req, challenge, checked);
  } catch (err) {
    if (!(err instanceof board.DuplicateApplication)) throw err;
    res.status(409);
    return renderForm(res, challenge, {
      values: checked.values,
      notice: 'We already have an application from this email for this challenge, so we did not save a second one. '
        + 'To change it, please send us a message on the contact page.',
    });
  }
  return res.redirect(303, '/university/thanks');
}));

module.exports = router;
