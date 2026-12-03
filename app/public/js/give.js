/* give.js — the giving demo page (/give). Keeps the summary box in step with the form.
   The form works without this file; it only saves the visitor from guessing. */
(function () {
  'use strict';
  var form = document.querySelector('[data-give-form]');
  if (!form) return;
  var amountEl = document.querySelector('[data-give-amount]');
  var freqEl = document.querySelector('[data-give-frequency]');
  var exampleEl = document.querySelector('[data-give-example]');
  var custom = form.querySelector('#custom_amount');
  var customBox = form.querySelector('.give__custom');

  function picked(name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el || null;
  }

  function refresh() {
    var amount = picked('amount');
    var other = !!amount && amount.value === 'other';
    if (customBox) customBox.hidden = !other;
    var typed = custom ? custom.value.replace(/[^0-9]/g, '') : '';
    var dollars = other ? typed : (amount ? amount.value : '');
    if (amountEl) amountEl.textContent = '$' + (dollars ? Number(dollars).toLocaleString('en-US') : '0');
    var freq = picked('frequency');
    if (freqEl) freqEl.textContent = freq && freq.value === 'monthly' ? 'every month' : 'one time';
    var example = amount && !other ? amount.getAttribute('data-example') : '';
    if (exampleEl) exampleEl.textContent = example ? 'A gift like this ' + example + '.' : '';
  }

  form.addEventListener('change', function (e) {
    refresh();
    if (e.target && e.target.name === 'amount' && e.target.value === 'other' && custom) custom.focus();
  });
  if (custom) custom.addEventListener('input', refresh);
  refresh();
})();
