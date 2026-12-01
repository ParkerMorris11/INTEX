/* ==========================================================================
   SR&C Core UI (Lite-safe vanilla JS — runs in both Lite and Full modes)
   Handles: mobile drawer, header scroll shadow, dropdown toggle, hero tabs,
   inquiry form logic, Impact Map Leaflet demo + table filter, and Lite toggle.
   ========================================================================== */

(function () {
  'use strict';

  var heroTimer = null;
  var leafletMap = null;

  function setModeCookie(mode) {
    try {
      localStorage.setItem('srca_mode', mode);
    } catch (e) {}
    document.cookie = 'srca_mode=' + encodeURIComponent(mode) + '; path=/; max-age=2592000; SameSite=Lax';
  }

  function getSavedMode() {
    var params = new URLSearchParams(window.location.search);
    if (params.get('lite') === '1') return 'lite';
    if (params.get('full') === '1') return 'full';
    try {
      var saved = localStorage.getItem('srca_mode');
      if (saved === 'lite' || saved === 'full') return saved;
    } catch (e) {}
    var match = document.cookie.match(/(?:^|; )srca_mode=(lite|full)/);
    return match ? match[1] : null;
  }

  function updateModeUI() {
    var mode = document.documentElement.dataset.mode || 'lite';
    document.querySelectorAll('[data-mode-label]').forEach(function (el) {
      el.textContent = mode === 'full' ? 'Full mode (Enhanced)' : 'Lite mode (\u22641 MB)';
    });
    document.querySelectorAll('[data-lite-toggle]').forEach(function (btn) {
      var isLite = mode === 'lite';
      btn.setAttribute('aria-pressed', String(isLite));
      btn.textContent = isLite ? 'Switch to Full version' : 'Lite version';
    });
  }

  function initHeader() {
    var header = document.querySelector('.site-header');
    if (header && !header.dataset.boundScroll) {
      header.dataset.boundScroll = '1';
      window.addEventListener('scroll', function () {
        header.classList.toggle('is-scrolled', window.scrollY > 12);
      }, { passive: true });
    }

    var toggle = document.querySelector('[data-menu-open]');
    var drawer = document.getElementById('mobile-drawer');
    var closeBtn = document.querySelector('[data-menu-close]');

    function closeDrawer() {
      if (!drawer) return;
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    function openDrawer() {
      if (!drawer) return;
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      if (toggle) toggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    if (toggle && !toggle.dataset.bound) {
      toggle.dataset.bound = '1';
      toggle.addEventListener('click', openDrawer);
    }
    if (closeBtn && !closeBtn.dataset.bound) {
      closeBtn.dataset.bound = '1';
      closeBtn.addEventListener('click', closeDrawer);
    }
    if (drawer && !drawer.dataset.bound) {
      drawer.dataset.bound = '1';
      drawer.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', closeDrawer);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
          closeDrawer();
          if (toggle) toggle.focus();
        }
      });
    }

    // Dropdown keyboard toggle
    document.querySelectorAll('[data-dropdown-btn]').forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        var item = btn.closest('.nav-item');
        var open = item.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', String(open));
      });
    });

    // Update active link highlight after Barba transitions
    var currentFile = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('.nav-link[href]').forEach(function (link) {
      var href = (link.getAttribute('href') || '').split('#')[0].toLowerCase();
      if (href === currentFile) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function initLiteToggle() {
    document.querySelectorAll('[data-lite-toggle]').forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        var current = document.documentElement.dataset.mode || 'lite';
        var next = current === 'lite' ? 'full' : 'lite';
        setModeCookie(next);
        document.documentElement.dataset.mode = next;
        updateModeUI();
        if (next === 'full' && typeof window.SRC_UPGRADE_FULL === 'function') {
          window.SRC_UPGRADE_FULL(true);
        } else if (next === 'lite' && typeof window.SRC_DOWNGRADE_LITE === 'function') {
          window.SRC_DOWNGRADE_LITE();
        }
      });
    });
    updateModeUI();
  }

  /* Home Hero 3-Photo Ken Burns Crossfade */
  function initHeroSlides(scope) {
    if (heroTimer) {
      clearInterval(heroTimer);
      heroTimer = null;
    }
    var root = scope || document;
    var stage = root.querySelector('[data-hero-stage]');
    if (!stage) return;

    var slides = Array.prototype.slice.call(stage.querySelectorAll('.hero-slide'));
    var buttons = Array.prototype.slice.call(stage.querySelectorAll('.hero-progress__btn'));
    var captionEl = stage.querySelector('[data-hero-caption]');
    if (!slides.length) return;

    var index = 0;

    function showSlide(i) {
      index = i % slides.length;
      slides.forEach(function (s, idx) {
        s.classList.toggle('is-active', idx === index);
      });
      buttons.forEach(function (b, idx) {
        b.classList.toggle('is-active', idx === index);
        b.setAttribute('aria-pressed', String(idx === index));
      });
      if (captionEl && slides[index].dataset.caption) {
        captionEl.textContent = slides[index].dataset.caption;
      }
    }

    buttons.forEach(function (btn, idx) {
      btn.addEventListener('click', function () {
        showSlide(idx);
        startCycle();
      });
    });

    function startCycle() {
      if (heroTimer) clearInterval(heroTimer);
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;
      heroTimer = setInterval(function () {
        showSlide(index + 1);
      }, 8000);
    }

    showSlide(0);
    startCycle();
  }

  /* Get Involved Inquiry Form */
  function initInquiryForm(scope) {
    var root = scope || document;
    var form = root.querySelector('[data-inquiry-form]');
    if (!form) return;

    var typeSelect = form.querySelector('#inquiry-type');
    var orgField = form.querySelector('[data-field-org]');
    var orgInput = form.querySelector('#organization');
    var givingField = form.querySelector('[data-field-giving]');
    var uniField = form.querySelector('[data-field-uni]');
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[data-audience-tab]'));
    var errorBox = root.querySelector('[data-form-error]');
    var successBox = root.querySelector('[data-form-success]');
    var successName = root.querySelector('[data-success-name]');
    var successPath = root.querySelector('[data-success-path]');
    var resetBtn = root.querySelector('[data-form-reset]');

    function syncConditionalFields() {
      var val = typeSelect ? typeSelect.value : 'donor';
      var isDonor = val === 'donor' || val === 'funder';
      var isUni = val === 'university';
      var needsOrg = val !== 'donor' && val !== 'volunteer';

      if (givingField) givingField.hidden = !isDonor;
      if (uniField) uniField.hidden = !isUni;
      if (orgField) {
        var reqMark = orgField.querySelector('[data-org-req]');
        if (reqMark) reqMark.hidden = !needsOrg;
      }
      if (orgInput) {
        if (needsOrg) orgInput.setAttribute('required', 'required');
        else orgInput.removeAttribute('required');
      }

      tabs.forEach(function (t) {
        var tabType = t.dataset.audienceTab;
        var active = (tabType === 'donor' && (val === 'donor' || val === 'funder')) ||
                     (tabType === val);
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', String(active));
      });
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        if (typeSelect) {
          typeSelect.value = tab.dataset.audienceTab;
          syncConditionalFields();
        }
        var target = root.querySelector('#inquiry-section');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    if (typeSelect) {
      typeSelect.addEventListener('change', syncConditionalFields);
    }

    // Apply URL query parameters (?type=donor&pillar=water)
    var params = new URLSearchParams(window.location.search);
    var qType = params.get('type');
    var qPillar = params.get('pillar');
    if (qType && typeSelect && typeSelect.querySelector('option[value="' + qType + '"]')) {
      typeSelect.value = qType;
    }
    if (qPillar) {
      var cb = form.querySelector('input[name="pillars"][value="' + qPillar + '"]');
      if (cb) cb.checked = true;
    }

    syncConditionalFields();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (errorBox) {
        errorBox.classList.remove('is-visible');
        errorBox.textContent = '';
      }

      // Honeypot check
      var honey = form.querySelector('input[name="website_url"]');
      if (honey && honey.value.trim() !== '') return;

      var name = (form.querySelector('#full-name').value || '').trim();
      var email = (form.querySelector('#email').value || '').trim();
      var location = (form.querySelector('#country-state').value || '').trim();
      var message = (form.querySelector('#message').value || '').trim();
      var consent = form.querySelector('#contact-consent').checked;
      var pillarsChecked = form.querySelectorAll('input[name="pillars"]:checked').length;
      var supportChecked = form.querySelectorAll('input[name="support_type"]:checked').length;

      var errors = [];
      if (!name) errors.push('Please enter your full name.');
      if (!email || email.indexOf('@') === -1) errors.push('Please enter a valid email address.');
      if (!location) errors.push('Please enter your country or state.');
      if (!pillarsChecked) errors.push('Please select at least one area of interest.');
      if (!supportChecked) errors.push('Please choose at least one way you would like to help.');
      if (orgInput && orgInput.hasAttribute('required') && !orgInput.value.trim()) {
        errors.push('Please enter your organization and role.');
      }
      if (!message) errors.push('Please write a short message so our team can prepare a helpful reply.');
      if (!consent) errors.push('Please confirm that SR&C may contact you about this message.');

      if (errors.length) {
        if (errorBox) {
          errorBox.textContent = errors.join(' ');
          errorBox.classList.add('is-visible');
          errorBox.focus();
        }
        return;
      }

      var firstName = name.split(/\s+/)[0] || 'friend';
      var selectedLabel = typeSelect.options[typeSelect.selectedIndex].text;
      if (successName) successName.textContent = firstName;
      if (successPath) successPath.textContent = selectedLabel;
      form.hidden = true;
      if (successBox) {
        successBox.classList.add('is-visible');
        successBox.focus();
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        form.hidden = false;
        if (successBox) successBox.classList.remove('is-visible');
        syncConditionalFields();
      });
    }
  }

  /* Impact Map Page: Leaflet + OpenStreetMap + Filterable Table Twin */
  function initImpactMap(scope) {
    var root = scope || document;
    var mapEl = root.querySelector('#impact-leaflet-map');
    var tableBody = root.querySelector('[data-map-table-body]');
    var chips = Array.prototype.slice.call(root.querySelectorAll('[data-map-filter]'));
    if (!mapEl) return;

    var pins = [
      {
        id: 'honiara-hub',
        title: 'Honiara Program Hub (Capital Territory)',
        pillar: 'jobs',
        pillarLabel: 'Job Creation & Operations',
        area: 'Honiara Capital Territory (General Area)',
        lat: -9.4333,
        lng: 159.9500,
        summary: 'Local SR&C office and dispatch base for 110 local staff (as of Nov 2026) and pilot business planning.',
        photo: '../../client-photos/web-1200/img-8953.webp',
        photoAlt: 'Local SR&C work crew in high-visibility shirts'
      },
      {
        id: 'guadalcanal-wash',
        title: 'Guadalcanal Rainwater & WASH Sites',
        pillar: 'water',
        pillarLabel: 'Clean Water & Shelter',
        area: 'Guadalcanal Province (Illustrative Area)',
        lat: -9.5800,
        lng: 160.1800,
        summary: 'Part of 105 WASH stations serving 450+ people (as of Nov 2026). Province breakdown: [Waiting on SR&C].',
        photo: '../../client-photos/web-1200/img-8950.webp',
        photoAlt: 'Completed rainwater tank on a concrete block base'
      },
      {
        id: 'honiara-school',
        title: 'School Fees & Mentoring Support',
        pillar: 'education',
        pillarLabel: 'Education',
        area: 'Honiara & Outer Islands (Illustrative Area)',
        lat: -9.4550,
        lng: 159.9850,
        summary: '977 children and youth supported from Nursery to Form 7 this year (as of Nov 2026). Shown at regional level only.',
        photo: '../../client-photos/web-1200/field-officers.webp',
        photoAlt: 'Two SR&C field officers who register families and track support'
      },
      {
        id: 'malaita-community',
        title: 'Malaita Family Water & Home Repairs',
        pillar: 'water',
        pillarLabel: 'Clean Water & Shelter',
        area: 'Malaita Province (Illustrative Area)',
        lat: -8.9800,
        lng: 160.9000,
        summary: 'Illustrative demo pin showing how regional WASH and cyclone-resilient home repair areas appear once field sync is live.',
        photo: '../../client-photos/web-1200/home-repair-after.webp',
        photoAlt: 'Finished raised family home with rainwater tank'
      },
      {
        id: 'western-access',
        title: 'Western Province Outreach Area',
        pillar: 'education',
        pillarLabel: 'Education',
        area: 'Western Province (Illustrative Area)',
        lat: -8.1200,
        lng: 157.2200,
        summary: 'Illustrative demo pin. Exact provinces and school counts outside Honiara: [Waiting on SR&C].',
        photo: '../../client-photos/web-1200/att-uijvnuxlef1zl5r02hquhisaymgtzj9rlzjy2uyjnfm.webp',
        photoAlt: 'Coastal village jetty and hillside in the Solomon Islands'
      }
    ];

    var activeFilter = 'all';
    var markers = [];

    function renderTable() {
      if (!tableBody) return;
      var filtered = pins.filter(function (p) {
        return activeFilter === 'all' || p.pillar === activeFilter;
      });
      tableBody.innerHTML = filtered.map(function (p) {
        return '<tr>' +
          '<td><strong>' + p.title + '</strong><br><span class="form-hint">Illustrative demo pin — general area only</span></td>' +
          '<td>' + p.pillarLabel + '</td>' +
          '<td>' + p.area + '</td>' +
          '<td>' + p.summary + '</td>' +
          '</tr>';
      }).join('');
    }

    function colorForPillar(pillar) {
      if (pillar === 'education') return '#0051BA';
      if (pillar === 'water') return '#0A8FC7';
      return '#1B6B33';
    }

    function iconForPillar(L, pillar) {
      var color = colorForPillar(pillar);
      var shapeCss = pillar === 'education'
        ? 'border-radius:50%;'
        : (pillar === 'water' ? 'transform:rotate(45deg);border-radius:3px;' : 'border-radius:3px;');
      return L.divIcon({
        className: 'src-map-pin',
        html: '<span style="display:block;width:18px;height:18px;background:' + color + ';border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(11,58,126,0.45);' + shapeCss + '"></span>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
        popupAnchor: [0, -10]
      });
    }

    function setupLeaflet() {
      if (typeof window.L === 'undefined') return;
      var fallback = mapEl.querySelector('.map-fallback');
      if (fallback) fallback.remove();

      if (leafletMap) {
        try { leafletMap.remove(); } catch (e) {}
        leafletMap = null;
      }

      leafletMap = window.L.map(mapEl, {
        center: [-9.15, 159.85],
        zoom: 7,
        scrollWheelZoom: false
      });

      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 14,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(leafletMap);

      renderMarkers();
    }

    function renderMarkers() {
      if (!leafletMap || typeof window.L === 'undefined') return;
      markers.forEach(function (m) { leafletMap.removeLayer(m); });
      markers = [];

      pins.forEach(function (p) {
        if (activeFilter !== 'all' && p.pillar !== activeFilter) return;
        var m = window.L.marker([p.lat, p.lng], { icon: iconForPillar(window.L, p.pillar) })
          .addTo(leafletMap)
          .bindPopup(
            '<div style="font-family:Montserrat,sans-serif;max-width:240px;">' +
            '<div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#07729F;margin-bottom:4px;">' + p.pillarLabel + ' · Illustrative Pin</div>' +
            '<div style="font-family:Fraunces,Georgia,serif;font-size:16px;color:#0B3A7E;margin-bottom:6px;">' + p.title + '</div>' +
            '<img src="' + p.photo + '" alt="' + p.photoAlt + '" style="width:100%;height:110px;object-fit:cover;border-radius:6px;margin-bottom:8px;">' +
            '<p style="font-size:12px;line-height:1.5;margin:0;color:#16202A;">' + p.summary + '</p>' +
            '</div>'
          );
        markers.push(m);
      });
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        activeFilter = chip.dataset.mapFilter;
        chips.forEach(function (c) {
          var isOn = c === chip;
          c.classList.toggle('is-active', isOn);
          c.setAttribute('aria-pressed', String(isOn));
        });
        renderTable();
        renderMarkers();
      });
    });

    // Accessible zoom/reset buttons
    var resetBtn = root.querySelector('[data-map-reset]');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (leafletMap) leafletMap.setView([-9.15, 159.85], 7);
      });
    }

    renderTable();

    // Load Leaflet CSS & JS if not already loaded
    if (typeof window.L !== 'undefined') {
      setupLeaflet();
    } else {
      if (!document.querySelector('link[data-leaflet-css]')) {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
        link.setAttribute('data-leaflet-css', '1');
        document.head.appendChild(link);
      }
      var script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
      script.async = true;
      script.onload = setupLeaflet;
      document.head.appendChild(script);
    }
  }

  function initPage(scope) {
    initHeader();
    initLiteToggle();
    initHeroSlides(scope);
    initInquiryForm(scope);
    initImpactMap(scope);
  }

  window.SRC_CORE = {
    initPage: initPage,
    getSavedMode: getSavedMode,
    setModeCookie: setModeCookie,
    updateModeUI: updateModeUI
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initPage(document); });
  } else {
    initPage(document);
  }
})();
