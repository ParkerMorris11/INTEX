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

/*
 * Command palette (Cmd/Ctrl+K). Only indexes links already rendered in the
 * sidebar, which the server filtered by permission, so it never offers a page
 * the person could not already see in the nav.
 */
(function () {
  var dialog = document.getElementById('cmd-palette');
  var sidebar = document.querySelector('.admin-sidebar');
  if (!dialog || !sidebar || typeof dialog.showModal !== 'function') return;

  var input = document.getElementById('cmd-input');
  var list = document.getElementById('cmd-list');
  var empty = dialog.querySelector('.cmd-empty');
  var trigger = document.getElementById('cmd-open');
  var kbd = document.getElementById('cmd-kbd');
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  if (kbd) kbd.textContent = isMac ? '\u2318K' : 'Ctrl K';

  var entries = [];
  var seen = {};
  Array.prototype.forEach.call(sidebar.querySelectorAll('.desktop-nav-wrap a[href]'), function (a) {
    var href = a.getAttribute('href');
    if (seen[href]) return;
    seen[href] = true;
    var grp = a.closest('.nav-group');
    var title = grp && grp.querySelector('.nav-group-label');
    entries.push({ href: href, label: a.textContent.replace(/\s+/g, ' ').trim(), group: title ? title.textContent.trim() : '' });
  });

  var shown = [];
  var active = 0;

  function render() {
    var q = input.value.trim().toLowerCase();
    shown = entries.filter(function (e) { return !q || (e.label + ' ' + e.group).toLowerCase().indexOf(q) !== -1; });
    if (active >= shown.length) active = 0;
    list.textContent = '';
    shown.forEach(function (e, idx) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.id = 'cmd-opt-' + idx;
      li.className = 'cmd-item' + (idx === active ? ' is-active' : '');
      li.setAttribute('aria-selected', idx === active ? 'true' : 'false');
      var a = document.createElement('a');
      a.href = e.href;
      a.tabIndex = -1;
      a.textContent = e.label;
      li.appendChild(a);
      if (e.group) {
        var g = document.createElement('span');
        g.className = 'cmd-group';
        g.textContent = e.group;
        li.appendChild(g);
      }
      list.appendChild(li);
    });
    if (empty) empty.hidden = shown.length > 0;
    if (shown.length) input.setAttribute('aria-activedescendant', 'cmd-opt-' + active);
    else input.removeAttribute('aria-activedescendant');
  }

  function open() {
    if (dialog.open) return;
    input.value = '';
    active = 0;
    render();
    dialog.showModal();
    input.focus();
  }

  function go() {
    if (shown[active]) window.location.href = shown[active].href;
  }

  if (trigger) {
    trigger.hidden = false;
    trigger.addEventListener('click', open);
  }
  document.addEventListener('keydown', function (ev) {
    if ((ev.metaKey || ev.ctrlKey) && String(ev.key).toLowerCase() === 'k') {
      ev.preventDefault();
      if (dialog.open) dialog.close(); else open();
    }
  });
  input.addEventListener('input', function () { active = 0; render(); });
  input.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (!shown.length) return;
      active = (active + (ev.key === 'ArrowDown' ? 1 : shown.length - 1)) % shown.length;
      render();
      var el = document.getElementById('cmd-opt-' + active);
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      go();
    }
  });
  list.addEventListener('click', function (ev) {
    if (ev.target.closest && ev.target.closest('a')) dialog.close();
  });
  dialog.addEventListener('click', function (ev) { if (ev.target === dialog) dialog.close(); });
})();

/*
 * Header polish: the Help item opens a plain dialog, and the bell / profile
 * popovers close on Escape or an outside click. Without JS the popovers still
 * open and close with the native <details> toggle, and the Help item stays hidden.
 */
(function () {
  var pops = document.querySelectorAll('.toolbar-bell, .toolbar-account');
  var helpBtn = document.getElementById('admin-help-open');
  var help = document.getElementById('admin-help');

  if (helpBtn && help && typeof help.showModal === 'function') {
    helpBtn.hidden = false;
    helpBtn.addEventListener('click', function () {
      Array.prototype.forEach.call(pops, function (d) { d.removeAttribute('open'); });
      help.showModal();
    });
    help.addEventListener('click', function (ev) { if (ev.target === help) help.close(); });
  }

  document.addEventListener('click', function (ev) {
    Array.prototype.forEach.call(pops, function (d) {
      if (d.open && !d.contains(ev.target)) d.removeAttribute('open');
    });
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    Array.prototype.forEach.call(pops, function (d) {
      if (d.open) {
        d.removeAttribute('open');
        var s = d.querySelector('summary');
        if (s) s.focus();
      }
    });
  });
})();
