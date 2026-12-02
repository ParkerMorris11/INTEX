/*
 * admin.js — progressive enhancement for the SR&C Staff portal.
 * All core workflows work without JavaScript; this script only improves
 * navigation ergonomics (centering the active sidebar link on page load).
 */
'use strict';

(function () {
  var sidebar = document.querySelector('.admin-sidebar');
  if (!sidebar) return;
  var active = sidebar.querySelector('.desktop-nav-wrap a[aria-current="page"]');
  if (!active || typeof active.scrollIntoView !== 'function') return;

  // Only scroll if the sidebar actually overflows vertically.
  if (sidebar.scrollHeight > sidebar.clientHeight) {
    active.scrollIntoView({ block: 'center', behavior: 'auto' });
  }
})();
