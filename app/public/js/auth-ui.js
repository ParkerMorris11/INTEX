'use strict';

// Progressive enhancement for the sign-in pages (CSP-safe: external file, no inline handlers).
// Every form posts and validates on the server exactly as before; this file only adds:
//   1. [data-otp-input]  : six one-digit boxes that fill the real input[name="code"]
//   2. [data-reveal]     : Show / Hide toggle for a password field
//   3. [data-strength]   : live strength meter + rule checklist for a new password
// Rules mirror app/src/services/passwordRules.js (12+ characters, at most 72 UTF-8 bytes).
(function () {
  var MIN_LENGTH = 12;
  var MAX_BYTES = 72;
  var LABELS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];

  function byteLength(s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s).length;
    return unescape(encodeURIComponent(s)).length;
  }

  // Pure scoring (unit-tested in Node). Only length and bytes are required; the
  // boosters (mixed case, number, symbol) raise the label but never block anything.
  function assess(password) {
    var pw = typeof password === 'string' ? password : '';
    var bytes = byteLength(pw);
    var rules = {
      length: pw.length >= MIN_LENGTH,
      bytes: bytes <= MAX_BYTES,
      mixed: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
      number: /[0-9]/.test(pw),
      symbol: /[^A-Za-z0-9\s]/.test(pw),
    };
    var accepted = rules.length && rules.bytes;
    var level = 0;
    var text = pw.length < MIN_LENGTH ? LABELS[0] : 'Too long';
    if (accepted) {
      level = 1 + (rules.mixed ? 1 : 0) + (rules.number ? 1 : 0) + (rules.symbol ? 1 : 0);
      text = LABELS[level];
    }
    return {
      level: level,
      text: text,
      accepted: accepted,
      rules: rules,
      remaining: Math.max(0, MIN_LENGTH - pw.length),
      bytes: bytes,
    };
  }

  // ---- Show / Hide ---------------------------------------------------------
  function initReveal(btn, doc) {
    var input = doc.getElementById(btn.getAttribute('aria-controls'));
    if (!input) return;
    btn.hidden = false;
    btn.addEventListener('click', function () {
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', show ? 'true' : 'false');
      btn.textContent = show ? 'Hide' : 'Show';
    });
    // Never leave a password readable in the back/forward cache.
    window.addEventListener('pagehide', function () {
      input.type = 'password';
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = 'Show';
    });
  }

  // ---- Strength meter ------------------------------------------------------
  function initStrength(box, doc) {
    var input = doc.getElementById(box.getAttribute('data-strength'));
    if (!input) return;
    var meter = box.querySelector('[role="meter"]');
    var summary = box.querySelector('[data-strength-summary]');
    var items = {};
    Array.prototype.forEach.call(box.querySelectorAll('[data-rule]'), function (li) {
      items[li.getAttribute('data-rule')] = li;
    });

    function mark(name, met, note) {
      var li = items[name];
      if (!li) return;
      li.setAttribute('data-state', met ? 'met' : 'todo');
      var state = li.querySelector('.sr-only');
      if (state) state.textContent = met ? 'Done: ' : 'To do: ';
      var extra = li.querySelector('[data-note]');
      if (extra) extra.textContent = note || '';
    }

    function render() {
      var r = assess(input.value);
      meter.setAttribute('aria-valuenow', String(r.level));
      meter.setAttribute('aria-valuetext', r.text);
      meter.setAttribute('data-level', String(r.level));
      var empty = input.value.length === 0;
      summary.textContent = empty ? 'Strength: not started' : 'Strength: ' + r.text;
      mark('length', r.rules.length, r.rules.length || empty ? '' : ' (' + r.remaining + ' more to go)');
      mark('bytes', r.rules.bytes, r.rules.bytes ? '' : ' (' + r.bytes + ' bytes used)');
      mark('mixed', r.rules.mixed, '');
      mark('number', r.rules.number, '');
      mark('symbol', r.rules.symbol, '');
    }

    box.hidden = false;
    input.addEventListener('input', render);
    render();
  }

  // ---- 6-box one-time code -------------------------------------------------
  function initOtp(wrap, doc) {
    var real = wrap.querySelector('input[name="code"]');
    if (!real) return;
    var len = Number(wrap.getAttribute('data-otp-length')) || 6;
    var group = doc.createElement('div');
    group.className = 'otp-boxes';
    group.setAttribute('role', 'group');
    var labelId = wrap.getAttribute('data-otp-label');
    if (labelId) group.setAttribute('aria-labelledby', labelId);
    var boxes = [];

    function digits(s) { return String(s || '').replace(/\D/g, ''); }
    function sync() {
      real.value = boxes.map(function (b) { return b.value; }).join('');
    }
    function focusBox(i) {
      var b = boxes[Math.max(0, Math.min(len - 1, i))];
      b.focus();
      b.select();
    }
    function fill(start, str) {
      var d = digits(str).slice(0, len - start);
      for (var k = 0; k < d.length; k++) boxes[start + k].value = d.charAt(k);
      sync();
      return d.length;
    }

    for (var i = 0; i < len; i++) {
      (function (idx) {
        var b = doc.createElement('input');
        b.type = 'text';
        b.className = 'otp-box';
        b.setAttribute('inputmode', 'numeric');
        b.setAttribute('maxlength', idx === 0 ? String(len) : '1'); // box 0 also takes a whole autofilled code
        b.setAttribute('autocomplete', idx === 0 ? 'one-time-code' : 'off');
        b.setAttribute('aria-label', 'Digit ' + (idx + 1) + ' of ' + len);
        b.addEventListener('input', function () {
          var d = digits(b.value);
          b.value = '';
          if (!d) { sync(); return; }
          if (idx === 0 && d.length >= len) {
            // Full autofilled code into box 0 distributes across all boxes.
            fill(0, d);
            focusBox(len - 1);
            return;
          }
          // Ordinary edit: keep only the newest digit in this box so adjacent boxes are never overwritten.
          b.value = d.charAt(d.length - 1);
          sync();
          if (idx < len - 1) focusBox(idx + 1);
        });
        b.addEventListener('keydown', function (e) {
          if (e.key === 'Backspace' && !b.value && idx > 0) {
            e.preventDefault();
            boxes[idx - 1].value = '';
            sync();
            focusBox(idx - 1);
          } else if (e.key === 'ArrowLeft' && idx > 0) {
            e.preventDefault();
            focusBox(idx - 1);
          } else if (e.key === 'ArrowRight' && idx < len - 1) {
            e.preventDefault();
            focusBox(idx + 1);
          }
        });
        b.addEventListener('paste', function (e) {
          var data = e.clipboardData || window.clipboardData;
          if (!data) return;
          e.preventDefault();
          var d = digits(data.getData('text'));
          if (!d) return;
          var start = d.length >= len ? 0 : idx; // a full code always replaces the whole field
          var n = fill(start, d);
          focusBox(start + n);
        });
        b.addEventListener('focus', function () { b.select(); });
        boxes.push(b);
        group.appendChild(b);
      })(i);
    }

    // Password managers or the browser may fill the real input directly: mirror it.
    function mirror() {
      var d = digits(real.value).slice(0, len);
      boxes.forEach(function (b, k) { b.value = d.charAt(k); });
    }
    real.addEventListener('input', mirror);
    real.addEventListener('focus', function () {
      var first = boxes.filter(function (b) { return !b.value; })[0] || boxes[len - 1];
      first.focus();
    });
    mirror();

    real.classList.add('otp-real');
    real.setAttribute('tabindex', '-1');
    real.setAttribute('aria-hidden', 'true');
    wrap.classList.add('is-enhanced');
    wrap.insertBefore(group, real);
    if (doc.activeElement === real || real.hasAttribute('autofocus')) {
      var firstEmpty = boxes.filter(function (b) { return !b.value; })[0] || boxes[0];
      firstEmpty.focus();
    }
  }

  function init(doc) {
    Array.prototype.forEach.call(doc.querySelectorAll('[data-reveal]'), function (el) { initReveal(el, doc); });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-strength]'), function (el) { initStrength(el, doc); });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-otp-input]'), function (el) { initOtp(el, doc); });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { assess: assess, init: init, MIN_LENGTH: MIN_LENGTH, MAX_BYTES: MAX_BYTES };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { init(document); });
    } else {
      init(document);
    }
  }
})();
