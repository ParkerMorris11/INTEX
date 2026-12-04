/*
  Public site navigation: the phone menu, the desktop "Our Work" band and the
  header's looks (white bar, see-through over a hero, dark while a menu is open).
  Plain browser JavaScript, no dependencies. Pages without a header return early.

  Mode contract: the see-through hero header and every transition belong to full
  mode only (html[data-mode="full"]). Another script may switch data-mode from
  "auto" to "full" after this one has run, so we watch the attribute.
*/
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var header = document.querySelector('.site-header');
  if (!header) return;

  var mainEl = document.getElementById('main');
  var footerEl = document.querySelector('footer.site-footer');
  var desktopQuery = window.matchMedia ? window.matchMedia('(min-width: 1100px)') : null;
  var calmQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function isFull() {
    return root.getAttribute('data-mode') === 'full';
  }

  /* True when transitions run: full mode and the visitor has not asked for less motion. */
  function hasMotion() {
    return isFull() && !(calmQuery && calmQuery.matches);
  }

  /* ---------- Header looks ---------- */
  var heroPage = header.hasAttribute('data-hero');
  var state = { solid: false, mega: false, menu: false };

  function paint() {
    var hero = heroPage && isFull();
    var open = state.menu; // the small Our Work dropdown leaves the bar as it is
    header.classList.toggle('is-hero', hero);
    header.classList.toggle('is-solid', hero && state.solid);
    header.classList.toggle('is-open', open);
    header.classList.toggle('is-dark', (hero && !state.solid) || open);
  }

  if (heroPage) {
    /* A 64px tall marker at the top of the page: when it scrolls away, the bar turns solid. */
    var sentinel = document.createElement('div');
    sentinel.className = 'hero-sentinel';
    sentinel.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(sentinel, document.body.firstChild);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        state.solid = !entries[0].isIntersecting;
        paint();
      }).observe(sentinel);
    } else {
      window.addEventListener('scroll', function () {
        state.solid = window.scrollY > 64;
        paint();
      }, { passive: true });
    }
    if ('MutationObserver' in window) {
      new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
    }
  }

  /* ---------- Phone menu ---------- */
  var toggleBtn = header.querySelector('.nav-toggle');
  var toggleLabel = toggleBtn ? toggleBtn.querySelector('.nav-toggle__label') : null;
  var panel = document.getElementById('mobile-panel');
  var hideTimer = null;

  function isMenuOpen() {
    return state.menu;
  }

  function setBackgroundInert(isInert) {
    /* The skip link sits before the header: keep it out of the Tab order while the menu is open. */
    var skip = document.querySelector('.skip-link');
    if (skip) {
      if (isInert) skip.setAttribute('inert', '');
      else skip.removeAttribute('inert');
    }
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
    clearTimeout(hideTimer);
    panel.hidden = false;
    void panel.offsetWidth; /* let the browser see the closed state first, so the fade runs */
    panel.classList.add('is-open');
    state.menu = true;
    toggleBtn.setAttribute('aria-expanded', 'true');
    if (toggleLabel) toggleLabel.textContent = 'Close';
    setBackgroundInert(true);
    root.classList.add('menu-open');
    paint();
    var firstLink = panel.querySelector('a[href]');
    if (firstLink) firstLink.focus();
  }

  function closeMenu(returnFocus) {
    if (!toggleBtn || !panel) return;
    clearTimeout(hideTimer);
    panel.classList.remove('is-open');
    state.menu = false;
    /* Hide for real once the fade is over (at once when there is no motion). */
    if (hasMotion()) {
      hideTimer = setTimeout(function () {
        if (!state.menu) panel.hidden = true;
      }, 400);
    } else {
      panel.hidden = true;
    }
    toggleBtn.setAttribute('aria-expanded', 'false');
    if (toggleLabel) toggleLabel.textContent = 'Menu';
    setBackgroundInert(false);
    root.classList.remove('menu-open');
    paint();
    if (returnFocus) toggleBtn.focus();
  }

  if (toggleBtn && panel) {
    toggleBtn.addEventListener('click', function () {
      if (isMenuOpen()) closeMenu(true);
      else openMenu();
    });
  }

  /* ---------- Desktop dropdowns (Our Work, Impact) ---------- */
  var drops = [];
  Array.prototype.forEach.call(header.querySelectorAll('.nav-dropdown'), function (wrap) {
    var btn = wrap.querySelector('.nav-work-btn');
    var menu = wrap.querySelector('.mega');
    if (btn && menu) drops.push({ wrap: wrap, btn: btn, menu: menu, open: false, hoverOpenedAt: 0 });
  });

  function anyDropOpen() {
    return drops.some(function (d) { return d.open; });
  }

  function dropOf(node) {
    for (var i = 0; i < drops.length; i += 1) {
      if (node && drops[i].wrap.contains(node)) return drops[i];
    }
    return null;
  }

  function setDrop(d, open, returnFocus) {
    if (open) d.menu.setAttribute('data-open', '');
    else d.menu.removeAttribute('data-open');
    d.open = open;
    d.btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    paint();
    if (!open && returnFocus) d.btn.focus();
  }

  function closeAllDrops(except) {
    drops.forEach(function (d) { if (d !== except && d.open) setDrop(d, false, false); });
  }

  var mouse = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  drops.forEach(function (d) {
    /* A mouse opens the menu on hover, so a click right after must not close it again. */
    d.btn.addEventListener('click', function () {
      if (d.open && Date.now() - d.hoverOpenedAt < 400) return;
      closeAllDrops(d);
      setDrop(d, !d.open, false);
    });

    /* Keyboard: Tab from the button goes into its menu, and Tab past the last link carries on. */
    function menuLinks() { return d.menu.querySelectorAll('a[href]'); }
    d.btn.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || e.shiftKey || !d.open) return;
      var links = menuLinks();
      if (links.length) { e.preventDefault(); links[0].focus(); }
    });
    d.menu.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var links = menuLinks();
      if (!links.length) return;
      if (e.shiftKey && e.target === links[0]) {
        e.preventDefault();
        d.btn.focus();
      } else if (!e.shiftKey && e.target === links[links.length - 1]) {
        var next = d.wrap.nextElementSibling && d.wrap.nextElementSibling.querySelector('a[href], button');
        if (next) { e.preventDefault(); setDrop(d, false, false); next.focus(); }
      }
    });

    /* Close after choosing a link */
    d.menu.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a[href]')) setDrop(d, false, false);
    });

    /* Mouse only: open on hover */
    if (mouse) {
      d.wrap.addEventListener('mouseenter', function () {
        closeAllDrops(d);
        if (!d.open) {
          d.hoverOpenedAt = Date.now();
          setDrop(d, true, false);
        }
      });
    }
  });

  if (drops.length) {
    /* Close when keyboard focus leaves a menu */
    header.addEventListener('focusout', function (e) {
      var d = dropOf(e.target);
      if (!d || !d.open) return;
      if (dropOf(e.relatedTarget) !== d) setDrop(d, false, false);
    });

    /* Close when clicking anywhere outside */
    document.addEventListener('click', function (e) {
      closeAllDrops(dropOf(e.target));
    });

    if (mouse) {
      header.addEventListener('mouseleave', function () { closeAllDrops(null); });
      header.querySelectorAll('.primary-nav__list > li:not(.nav-dropdown) .nav-link, .header-donate, .brand').forEach(function (a) {
        a.addEventListener('mouseenter', function () { closeAllDrops(null); });
      });
    }
  }

  /* ---------- Escape key (phone menu or desktop band) ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' && e.key !== 'Esc') return;
    if (isMenuOpen()) {
      e.preventDefault();
      closeMenu(true);
      return;
    }
    if (anyDropOpen()) {
      e.preventDefault();
      var focused = dropOf(document.activeElement);
      drops.forEach(function (d) { if (d.open) setDrop(d, false, d === focused); });
    }
  });

  /* ---------- Viewport resize across the 1100px desktop breakpoint ---------- */
  function handleViewportChange(e) {
    if (e.matches && isMenuOpen()) {
      closeMenu(false);
    }
    if (!e.matches && anyDropOpen()) {
      closeAllDrops(null);
    }
  }

  if (desktopQuery) {
    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', handleViewportChange);
    } else if (typeof desktopQuery.addListener === 'function') {
      desktopQuery.addListener(handleViewportChange);
    }
  }

  paint();
})();
