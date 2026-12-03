'use strict';

// Progressive enhancement for /contact (CSP-safe: external script, no inline handlers).
// Mirrors app/src/services/inquiryValidation.js so visitors only see fields allowed
// for their chosen inquiry_type and know when organization is required.
// The server renders every field visible, so the form still works without JS;
// the server stays the authority and rejects any disallowed combination.
(function () {
  var ORG_REQUIRED = { funder: true, university: true, business: true };
  var GIVING_ALLOWED = { donor: true, funder: true };

  // Pure rules for one inquiry_type (unit-tested in Node against the server rules).
  function fieldState(type) {
    return {
      showGiving: !!GIVING_ALLOWED[type],
      showUniversity: type === 'university',
      requireOrg: !!ORG_REQUIRED[type],
    };
  }

  function toggle(form, name, tag, show) {
    var wrap = form.querySelector('[data-conditional="' + name + '"]');
    if (!wrap) return;
    wrap.hidden = !show;
    var input = wrap.querySelector(tag + '[name="' + name + '"]');
    if (input) {
      input.disabled = !show;
      if (!show) input.value = '';
    }
  }

  function syncForm(form) {
    var typeSelect = form.querySelector('select[name="inquiry_type"]');
    if (!typeSelect) return;

    var s = fieldState(typeSelect.value);
    toggle(form, 'giving_range', 'select', s.showGiving);
    toggle(form, 'university_program', 'input', s.showUniversity);

    var orgInput = form.querySelector('input[name="organization"]');
    if (orgInput) orgInput.required = s.requireOrg;

    var orgLabel = form.querySelector('[data-org-label]');
    if (orgLabel) orgLabel.textContent = s.showUniversity ? 'University or school' : 'Organization';

    var orgHint = form.querySelector('[data-org-hint]');
    if (orgHint) orgHint.textContent = s.requireOrg ? '(required)' : '(optional)';
  }

  // Live local clock for each [data-tz] element. Without JS the label stays.
  function formatClock(tz, now) {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: tz, weekday: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
      }).format(now);
    } catch (e) {
      return null;
    }
  }

  function tickClocks(doc) {
    var els = doc.querySelectorAll('[data-tz]');
    var now = new Date();
    for (var i = 0; i < els.length; i += 1) {
      var text = formatClock(els[i].getAttribute('data-tz'), now);
      if (text) els[i].textContent = text;
    }
    return els.length;
  }

  function startClocks(doc) {
    if (!tickClocks(doc)) return;
    setInterval(function () { tickClocks(doc); }, 30000);
  }

  function init(doc) {
    startClocks(doc);
    var forms = doc.querySelectorAll('form.inquiry-form');
    for (var i = 0; i < forms.length; i += 1) {
      (function (form) {
        var typeSelect = form.querySelector('select[name="inquiry_type"]');
        if (!typeSelect) return;
        typeSelect.addEventListener('change', function () {
          syncForm(form);
        });
        syncForm(form);
      })(forms[i]);
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { fieldState: fieldState, syncForm: syncForm, init: init, formatClock: formatClock };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { init(document); });
    } else {
      init(document);
    }
  }
})();
