'use strict';

// Progressive enhancement for /contact (CSP-safe: external script, no inline handlers).
// Mirrors app/src/services/inquiryValidation.js so visitors only see fields allowed
// for their chosen inquiry_type and know when organization is required.
(function () {
  var ORG_REQUIRED = { funder: true, university: true, business: true };
  var GIVING_ALLOWED = { donor: true, funder: true };

  function syncForm(form) {
    var typeSelect = form.querySelector('select[name="inquiry_type"]');
    if (!typeSelect) return;

    var type = typeSelect.value;
    var showGiving = !!GIVING_ALLOWED[type];
    var showUniversity = type === 'university';
    var requireOrg = !!ORG_REQUIRED[type];

    var givingWrap = form.querySelector('[data-conditional="giving_range"]');
    if (givingWrap) {
      givingWrap.hidden = !showGiving;
      var givingInput = givingWrap.querySelector('select[name="giving_range"]');
      if (givingInput) {
        givingInput.disabled = !showGiving;
        if (!showGiving) givingInput.value = '';
      }
    }

    var uniWrap = form.querySelector('[data-conditional="university_program"]');
    if (uniWrap) {
      uniWrap.hidden = !showUniversity;
      var uniInput = uniWrap.querySelector('input[name="university_program"]');
      if (uniInput) {
        uniInput.disabled = !showUniversity;
        if (!showUniversity) uniInput.value = '';
      }
    }

    var orgInput = form.querySelector('input[name="organization"]');
    if (orgInput) orgInput.required = requireOrg;

    var orgLabel = form.querySelector('[data-org-label]');
    if (orgLabel) {
      orgLabel.textContent = showUniversity ? 'University or school' : 'Organization';
    }

    var orgHint = form.querySelector('[data-org-hint]');
    if (orgHint) {
      orgHint.textContent = requireOrg ? '(required)' : '(optional)';
    }
  }

  function init() {
    var forms = document.querySelectorAll('form.inquiry-form');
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
