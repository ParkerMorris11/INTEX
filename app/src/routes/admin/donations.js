'use strict';
// GET /admin/donations: the saved TEST gifts from the /give demo.
// Guard: the admin router already requires sign-in; this adds crm:view_financials (403 without it).
// 404 when the demo is switched off, same as /give.
const router = require('express').Router();
const { requirePermission } = require('../../middleware/permissions');
const stripe = require('../../services/stripe');
const donations = require('../../services/donations');

router.get('/donations', requirePermission('crm:view_financials'), async (req, res, next) => {
  if (!stripe.isEnabled()) return next();
  try {
    const [gifts, total] = await Promise.all([donations.listGifts({ limit: 200 }), donations.totals()]);
    res.set('Cache-Control', 'no-store');
    return res.render('admin/donations', { title: 'Test gifts (demo)', gifts, total });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
