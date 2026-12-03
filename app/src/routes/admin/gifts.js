'use strict';
const router = require('express').Router();
const { requirePermission } = require('../../middleware/permissions');
const gifts = require('../../services/gifts');

// Test-mode gifts from the public /give demo. Money amounts, so the financials permission applies.
router.get('/gifts', requirePermission('crm:view_financials'), async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    const data = await gifts.listGifts(100);
    res.render('admin/gifts', { title: 'Demo gifts', ...data });
  } catch (err) { next(err); }
});

module.exports = router;
