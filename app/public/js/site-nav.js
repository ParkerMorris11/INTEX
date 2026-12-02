/*
  Public site navigation (phone menu + desktop "Our Work" dropdown).
  Plain browser JavaScript, no dependencies. Pages without a header return early.
*/
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var header = document.querySelector('.site-header');
  if (!header) return;

  var root = document.documentElement;
  var mainEl = document.getElementById('main');
  var footerEl = document.querySelector('footer.site-footer');
  var desktopQuery = window.matchMedia ? window.matchMedia('(min-width: 1100px)') : null;

  /* ---------- Phone menu ---------- */
  var toggleBtn = header.querySelector('.nav-toggle');
  var toggleLabel = toggleBtn ? toggleBtn.querySelector('.nav-toggle__label') : null;
  var panel = document.getElementById('mobile-panel');

  function isMenuOpen() {
    return Boolean(panel && !panel.hidden);
  }

  function setBackgroundInert(isInert) {
    if (mainEl) {
      if (isInert) mainEl.setAttribute('inert', '');
      else mainEl.removeAttribute('inert');
    }
    if (footerEl) {
      if (isInert) footerEl.setAttribute('inert', '');
      else footerEl.removeAttribute('inert');
    }
  }

  function openMenu() {
    if (!toggleBtn || !panel) return;
    panel.hidden = false;
    toggleBtn.setAttribute('aria-expanded', 'true');
    if (toggleLabel) toggleLabel.textContent = 'Close';
    setBackgroundInert(true);
    root.classList.add('menu-open');
    var firstLink = panel.querySelector('a[href]');
    if (firstLink) firstLink.focus();
  }

  function closeMenu(returnFocus) {
    if (!toggleBtn || !panel) return;
    panel.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
    if (toggleLabel) toggleLabel.textContent = 'Menu';
    setBackgroundInert(false);
    root.classList.remove('menu-open');
    if (returnFocus) toggleBtn.focus();
  }

  if (toggleBtn && panel) {
    toggleBtn.addEventListener('click', function () {
      if (isMenuOpen()) closeMenu(true);
      else openMenu();
    });
  }

  /* ---------- Desktop "Our Work" dropdown ---------- */
  var dropdownWrap = header.querySelector('.nav-dropdown');
  var workBtn = dropdownWrap ? dropdownWrap.querySelector('.nav-work-btn') : null;
  var workMenu = document.getElementById('ourwork-menu');

  function isDropdownOpen() {
    return Boolean(workBtn && workMenu && !workMenu.hidden);
  }

  function setDropdown(open, returnFocus) {
    if (!workBtn || !workMenu) return;
    workMenu.hidden = !open;
    workBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open && returnFocus) workBtn.focus();
  }

  if (dropdownWrap && workBtn && workMenu) {
    workBtn.addEventListener('click', function () {
      setDropdown(!isDropdownOpen(), false);
    });

    /* Close when tabbing out past the trigger or the last dropdown link */
    dropdownWrap.addEventListener('focusout', function (e) {
      if (!isDropdownOpen()) return;
      if (!e.relatedTarget || !dropdownWrap.contains(e.relatedTarget)) {
        setDropdown(false, false);
      }
    });

    /* Close when clicking anywhere outside the dropdown wrapper */
    document.addEventListener('click', function (e) {
      if (isDropdownOpen() && !dropdownWrap.contains(e.target)) {
        setDropdown(false, false);
      }
    });
  }

  /* ---------- Escape key (phone menu or desktop dropdown) ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' && e.key !== 'Esc') return;
    if (isMenuOpen()) {
      e.preventDefault();
      closeMenu(true);
      return;
    }
    if (isDropdownOpen() && dropdownWrap && dropdownWrap.contains(document.activeElement)) {
      e.preventDefault();
      setDropdown(false, true);
    }
  });

  /* ---------- Viewport resize across the 1100px desktop breakpoint ---------- */
  function handleViewportChange(e) {
    if (e.matches && isMenuOpen()) {
      closeMenu(false);
    }
    if (!e.matches && isDropdownOpen()) {
      setDropdown(false, false);
    }
  }

  if (desktopQuery) {
    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', handleViewportChange);
    } else if (typeof desktopQuery.addListener === 'function') {
      desktopQuery.addListener(handleViewportChange);
    }
  }
})();
