/*
  map.js — the public Impact Map.

  Uses Leaflet (loaded from cdnjs, pinned to 1.9.4) with a self-hosted
  Solomon Islands vector coastline layer (Natural Earth, public domain).

  Flow:
    1. Draw the Solomon Islands on a forest background, bounded to the
       archipelago so visitors can zoom/pan only within the Solomon Islands.
       Street tiles come from the OpenStreetMap hosts this app already allows.
       The self-hosted relief image stays underneath so a blocked tile does
       not leave an empty box.
    2. Fetch /api/public/map. Every record is an approved public field entry or
       an active public local business with server-rounded coordinates.
    3. Render color-coded pill markers (grouped when coordinates match) and keep
       the accessible table twin synchronized under the same filter and state.
    4. Selecting a marker or table row opens a designed dark story card (Leaflet
       popup on desktop, in-flow card below the map on mobile). Photos only load
       when the visitor clicks "Show photo".
*/
(function () {
  'use strict';

  var mapEl = document.getElementById('impact-map');
  if (!mapEl) return;

  var statusEl = document.getElementById('map-status');
  var tableBody = document.getElementById('map-table-body');
  var mobileCardEl = document.getElementById('map-mobile-card');
  var resetBtn = document.getElementById('map-reset-view');
  var filterInputs = Array.prototype.slice.call(document.querySelectorAll('input[name="map-pillar"]'));
  var apiUrl = mapEl.getAttribute('data-api') || '/api/public/map';
  var geoUrl = mapEl.getAttribute('data-geo') || '/data/solomon-islands.json';
  var hasServerFallback = mapEl.getAttribute('data-has-fallback') === 'true';

  var CENTER = [-9.2, 160.2];
  var ZOOM = 6;
  var MIN_ZOOM = 6;
  var MAX_ZOOM = 11;
  var RELIEF_BOUNDS = [[-12.554564, 154.6875], [-4.214943, 168.75]];
  var SOLOMON_BOUNDS = RELIEF_BOUNDS;
  var RELIEF_IMG = '/img/solomon-islands-relief.png';
  var BRAND = { forest: '#0B1E1B', leaf: '#1F6B45', sand: '#F4F1E8' };
  var DENSE_THRESHOLD = -1; /* every pin is a plain pin; its words show on hover, focus or select */

  var PROVINCES = [
    { name: 'Honiara', lat: -9.43, lng: 159.95 },
    { name: 'Guadalcanal', lat: -9.62, lng: 160.18 },
    { name: 'Central', lat: -9.10, lng: 160.15 },
    { name: 'Choiseul', lat: -6.71, lng: 156.40 },
    { name: 'Isabel', lat: -8.14, lng: 159.59 },
    { name: 'Makira-Ulawa', lat: -10.45, lng: 161.92 },
    { name: 'Malaita', lat: -8.77, lng: 160.70 },
    { name: 'Rennell & Bellona', lat: -11.56, lng: 160.07 },
    { name: 'Temotu', lat: -10.72, lng: 165.80 },
    { name: 'Western', lat: -8.10, lng: 156.84 }
  ];

  var PILLAR_STYLE = {
    'education': {
      label: 'Education',
      legendLabel: 'Education (Schools)',
      cueClass: 'map-marker-cue--education',
      legendCueClass: 'map-legend__cue--education',
      pillClass: 'map-marker-pill--education'
    },
    'water-shelter': {
      label: 'Water & Shelter',
      legendLabel: 'Water & Shelter',
      cueClass: 'map-marker-cue--water-shelter',
      legendCueClass: 'map-legend__cue--water-shelter',
      pillClass: 'map-marker-pill--water-shelter'
    },
    'jobs': {
      label: 'Local Jobs',
      legendLabel: 'Local Jobs & Businesses',
      cueClass: 'map-marker-cue--jobs',
      legendCueClass: 'map-legend__cue--jobs',
      pillClass: 'map-marker-pill--jobs'
    }
  };

  var PIN_SVG = '<svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor" aria-hidden="true">' +
    '<path d="M6 0C2.7 0 0 2.6 0 5.9c0 4.2 6 8.1 6 8.1s6-3.9 6-8.1C12 2.6 9.3 0 6 0zm0 8a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2z"/></svg>';

  var state = {
    allRecords: [],
    filter: 'all',
    selectedKey: null,
    activeGroupKey: null,
    lastTriggerEl: null,
    photoToken: 0,
    map: null,
    markerLayer: null,
    markersByGroupKey: Object.create(null),
    popup: null,
    mobileMq: window.matchMedia ? window.matchMedia('(max-width: 767px)') : null,
    reducedMotionMq: window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
  };

  function isMobile() {
    return Boolean(state.mobileMq && state.mobileMq.matches);
  }

  function prefersReducedMotion() {
    return Boolean(state.reducedMotionMq && state.reducedMotionMq.matches);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function recordKey(p) {
    return String(p.kind || 'entry') + ':' + String(p.id);
  }

  // Only same-site photo URLs of the form /api/public/media/<id> are used; anything else is dropped so
  // the map never loads an image from elsewhere.
  function safePhotoUrl(url) {
    if (typeof url !== 'string') return null;
    return /^\/api\/public\/media\/\d+$/.test(url) ? url : null;
  }

  function hasValidCoords(p) {
    return typeof p.lat === 'number' && Number.isFinite(p.lat) &&
      typeof p.lng === 'number' && Number.isFinite(p.lng) &&
      Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
  }

  function normalizeRecord(raw) {
    var pillar = raw && raw.pillar && PILLAR_STYLE[raw.pillar] ? raw.pillar : null;
    var pillarName = (raw && raw.pillar_name) || (pillar ? PILLAR_STYLE[pillar].label : 'SR&C project');
    return {
      key: recordKey(raw || {}),
      kind: raw && raw.kind === 'business' ? 'business' : 'entry',
      id: raw ? raw.id : null,
      lat: raw ? raw.lat : null,
      lng: raw ? raw.lng : null,
      validCoords: hasValidCoords(raw || {}),
      pillar: pillar,
      pillar_name: pillarName,
      title: (raw && raw.title) || null,
      area: (raw && raw.area) || null,
      entry_type: (raw && raw.entry_type) || null,
      units_count: raw && raw.units_count != null ? Number(raw.units_count) : null,
      people_served: raw && raw.people_served != null ? Number(raw.people_served) : null,
      status: (raw && raw.status) || null,
      date: (raw && raw.date) || null,
      photo_url: safePhotoUrl(raw && raw.photo_url)
    };
  }

  function recordTitle(r) {
    return r.title || r.pillar_name || 'SR&C field report';
  }

  function formatDate(iso) {
    if (!iso) return null;
    var d = new Date(iso + 'T00:00:00Z');
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }

  function setStatus(text, options) {
    if (!statusEl) return;
    var opts = options || {};
    statusEl.classList.toggle('is-error', Boolean(opts.isError));
    statusEl.textContent = text;
    if (opts.retry) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-status__retry';
      btn.textContent = 'Retry';
      btn.addEventListener('click', fetchAndRender);
      statusEl.appendChild(btn);
    }
  }

  function getFilteredRecords() {
    if (state.filter === 'all') return state.allRecords.slice();
    return state.allRecords.filter(function (r) { return r.pillar === state.filter; });
  }

  function groupRecords(records) {
    var byCoord = Object.create(null);
    var groups = [];
    records.forEach(function (r) {
      if (!r.validCoords) return;
      var gk = r.lat.toFixed(4) + ',' + r.lng.toFixed(4);
      if (!byCoord[gk]) {
        byCoord[gk] = { groupKey: gk, lat: r.lat, lng: r.lng, records: [] };
        groups.push(byCoord[gk]);
      }
      byCoord[gk].records.push(r);
    });
    return groups;
  }

  function updateStatusSummary(filtered) {
    var count = filtered.length;
    var noun = count === 1 ? 'record' : 'records';
    var parts = [count + ' ' + noun + ' shown'];
    if (state.filter !== 'all' && PILLAR_STYLE[state.filter]) {
      parts.push(PILLAR_STYLE[state.filter].label);
    }
    var unmapped = filtered.filter(function (r) { return !r.validCoords; }).length;
    if (unmapped > 0) {
      parts.push(unmapped + ' without map location');
    }
    setStatus(parts.join(' \u00b7 ') + '.');
  }

  function markerAriaLabel(group) {
    if (group.records.length === 1) {
      var r = group.records[0];
      var bits = [recordTitle(r), r.kind === 'business' ? 'Local business' : r.pillar_name];
      if (r.date) bits.push('reported ' + formatDate(r.date));
      else if (r.status) bits.push(r.status);
      return bits.join(', ') + ' \u2014 show details';
    }
    return group.records.length + ' records at this location \u2014 show list';
  }

  function buildMarkerHtml(group, isCompact, isSelected) {
    var hitClasses = 'map-marker-hit' + (isCompact ? ' is-compact' : '') + (isSelected ? ' is-selected' : '');
    var label;
    var cueClass;
    var pillClass;
    if (group.records.length === 1) {
      var r = group.records[0];
      var style = PILLAR_STYLE[r.pillar] || PILLAR_STYLE['water-shelter'];
      label = recordTitle(r);
      cueClass = style.cueClass;
      pillClass = style.pillClass;
    } else {
      label = group.records.length + ' records';
      cueClass = 'map-marker-cue--group';
      pillClass = 'map-marker-pill--group';
    }
    return '<span class="' + hitClasses + '">' +
      '<span class="map-marker-pill ' + pillClass + '">' +
      (group.records.length > 1
        ? '<span class="map-marker-count" aria-hidden="true">' + group.records.length + '</span>'
        : '<span class="map-marker-cue ' + cueClass + '" aria-hidden="true"></span>') +
      '<span class="map-marker-label">' + esc(label) + '</span>' +
      '</span></span>';
  }

  function renderMarkers(filtered) {
    if (!state.map || !state.markerLayer || typeof window.L === 'undefined') return;
    state.markerLayer.clearLayers();
    state.markersByGroupKey = Object.create(null);

    var groups = groupRecords(filtered);
    var isCompact = groups.length > DENSE_THRESHOLD;

    groups.forEach(function (group) {
      var isSelected = group.records.some(function (r) { return r.key === state.selectedKey; }) ||
        state.activeGroupKey === group.groupKey;

      var icon = L.divIcon({
        className: 'map-div-icon',
        html: buildMarkerHtml(group, isCompact, isSelected),
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

      var marker = L.marker([group.lat, group.lng], {
        icon: icon,
        keyboard: true,
        zIndexOffset: isSelected ? 500 : 0
      });

      marker.on('add', function () {
        var el = marker.getElement();
        if (!el) return;
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', markerAriaLabel(group));
        el.setAttribute('aria-expanded', isSelected ? 'true' : 'false');
        el.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            activateGroup(group, { moveFocus: true, triggerEl: el });
          }
        });
      });

      marker.on('click', function () {
        activateGroup(group, { moveFocus: false, triggerEl: marker.getElement() });
      });

      marker.addTo(state.markerLayer);
      state.markersByGroupKey[group.groupKey] = { marker: marker, group: group };
    });
  }

  function syncSelectionUI(filtered) {
    renderMarkers(filtered);
    if (!tableBody) return;
    var btns = tableBody.querySelectorAll('.map-table__details-btn');
    Array.prototype.forEach.call(btns, function (btn) {
      var selected = btn.getAttribute('data-record-key') === state.selectedKey;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }

  function buildCardShell(eyebrowText, titleText, closeOpts) {
    var card = document.createElement('div');
    card.className = 'map-card';

    var top = document.createElement('div');
    top.className = 'map-card__top';

    var eyebrow = document.createElement('span');
    eyebrow.className = 'map-card__eyebrow';
    eyebrow.textContent = eyebrowText;
    top.appendChild(eyebrow);

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'map-card__close';
    closeBtn.setAttribute('aria-label', 'Close details');
    closeBtn.textContent = '\u00d7';
    closeBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      closeCard({ restoreFocus: true });
    });
    top.appendChild(closeBtn);
    card.appendChild(top);

    if (closeOpts && closeOpts.onBack) {
      var backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'map-card__back';
      backBtn.textContent = '\u2190 Back to these records';
      backBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        closeOpts.onBack();
      });
      card.appendChild(backBtn);
    }

    var h2 = document.createElement('h2');
    h2.className = 'map-card__title';
    h2.tabIndex = -1;
    h2.textContent = titleText;
    card.appendChild(h2);

    return { card: card, heading: h2 };
  }

  function buildDetailCardDom(r, group) {
    var kindLabel = r.kind === 'business' ? 'Local business' : 'Field report';
    var shell = buildCardShell(r.pillar_name + ' \u00b7 ' + kindLabel, recordTitle(r), {
      onBack: group && group.records.length > 1 ? function () {
        openGroupChooser(group, { moveFocus: true });
      } : null
    });
    var card = shell.card;

    var metaParts = [];
    if (r.area) metaParts.push(r.area);
    if (r.kind === 'entry' && r.date) metaParts.push('Reported ' + formatDate(r.date));
    if (r.status) metaParts.push(r.status);
    if (!r.validCoords) metaParts.push('Map location unavailable');
    if (metaParts.length) {
      var meta = document.createElement('p');
      meta.className = 'map-card__meta';
      meta.textContent = metaParts.join(' \u00b7 ');
      card.appendChild(meta);
    }

    var context = document.createElement('p');
    context.className = 'map-card__context';
    context.textContent = r.kind === 'business'
      ? 'Approved public local business.'
      : 'Approved SR&C field report.';
    card.appendChild(context);

    var facts = [];
    if (r.entry_type === 'wash_station' && r.units_count != null) {
      facts.push({
        value: Number(r.units_count).toLocaleString('en-US'),
        label: r.units_count === 1 ? 'WASH station' : 'WASH stations'
      });
    }
    if (r.people_served != null) {
      facts.push({
        value: Number(r.people_served).toLocaleString('en-US'),
        label: 'People served'
      });
    }
    if (facts.length) {
      var ul = document.createElement('ul');
      ul.className = 'map-card__facts';
      facts.forEach(function (f) {
        var li = document.createElement('li');
        li.className = 'map-card__fact';
        var strong = document.createElement('strong');
        strong.textContent = f.value;
        var span = document.createElement('span');
        span.textContent = f.label;
        li.appendChild(strong);
        li.appendChild(span);
        ul.appendChild(li);
      });
      card.appendChild(ul);
    }

    if (r.photo_url) {
      var photoArea = document.createElement('div');
      photoArea.className = 'map-card__photo-area';
      var photoBtn = document.createElement('button');
      photoBtn.type = 'button';
      photoBtn.className = 'map-card__photo-btn';
      photoBtn.textContent = 'Show photo';
      var token = ++state.photoToken;
      photoBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var frame = document.createElement('div');
        frame.className = 'map-card__photo-frame';
        var loadingMsg = document.createElement('span');
        loadingMsg.className = 'map-card__photo-msg';
        loadingMsg.textContent = 'Loading photo...';
        frame.appendChild(loadingMsg);
        photoBtn.replaceWith(frame);

        var img = document.createElement('img');
        img.alt = 'Photo from this SR&C project, shared with permission';
        img.onload = function () {
          if (token !== state.photoToken) return;
          frame.innerHTML = '';
          frame.appendChild(img);
          if (state.popup && state.popup.isOpen()) state.popup.update();
        };
        img.onerror = function () {
          if (token !== state.photoToken) return;
          frame.innerHTML = '';
          var errMsg = document.createElement('span');
          errMsg.className = 'map-card__photo-msg';
          errMsg.textContent = 'This photo is no longer available.';
          frame.appendChild(errMsg);
          if (state.popup && state.popup.isOpen()) state.popup.update();
        };
        img.src = r.photo_url;
      }, { once: true });
      photoArea.appendChild(photoBtn);
      card.appendChild(photoArea);
    }

    var footer = document.createElement('p');
    footer.className = 'map-card__footer';
    footer.textContent = r.kind === 'entry'
      ? 'Location shown approximately to protect families. Figures are from this approved report.'
      : 'Location shown approximately to protect families.';
    card.appendChild(footer);

    return shell;
  }

  function buildChooserCardDom(group) {
    var shell = buildCardShell('Multiple records', group.records.length + ' records at this location', null);
    var ul = document.createElement('ul');
    ul.className = 'map-card__chooser';
    group.records.forEach(function (r) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-card__chooser-btn';
      var strong = document.createElement('strong');
      strong.textContent = recordTitle(r);
      var sub = document.createElement('span');
      var bits = [r.kind === 'business' ? 'Local business' : r.pillar_name];
      if (r.date) bits.push('Reported ' + formatDate(r.date));
      else if (r.status) bits.push(r.status);
      sub.textContent = bits.join(' \u00b7 ');
      btn.appendChild(strong);
      btn.appendChild(sub);
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        selectRecord(r, { group: group, moveFocus: true, triggerEl: state.lastTriggerEl });
      });
      li.appendChild(btn);
      ul.appendChild(li);
    });
    shell.card.appendChild(ul);

    var footer = document.createElement('p');
    footer.className = 'map-card__footer';
    footer.textContent = 'Locations are approximate, rounded to protect families.';
    shell.card.appendChild(footer);
    return shell;
  }

  function mountCard(shell, latlng, moveFocus) {
    if (!isMobile() && state.map && latlng) {
      if (mobileCardEl) {
        mobileCardEl.hidden = true;
        mobileCardEl.innerHTML = '';
      }
      if (!state.popup) {
        state.popup = L.popup({
          className: 'map-popup-shell',
          closeButton: false,
          autoPan: true,
          autoPanPadding: [24, 24],
          offset: [0, -14],
          maxWidth: 360
        });
      }
      state.popup.setLatLng(latlng).setContent(shell.card).openOn(state.map);
    } else {
      if (state.map && state.popup && state.popup.isOpen()) {
        state.map.closePopup(state.popup);
      }
      if (mobileCardEl) {
        mobileCardEl.innerHTML = '';
        mobileCardEl.appendChild(shell.card);
        mobileCardEl.hidden = false;
      }
    }
    if (moveFocus && shell.heading) {
      window.setTimeout(function () { shell.heading.focus(); }, 0);
    }
  }

  function openGroupChooser(group, opts) {
    var options = opts || {};
    state.selectedKey = null;
    state.activeGroupKey = group.groupKey;
    state.photoToken += 1;
    if (options.triggerEl) state.lastTriggerEl = options.triggerEl;

    syncSelectionUI(getFilteredRecords());
    var shell = buildChooserCardDom(group);
    mountCard(shell, [group.lat, group.lng], Boolean(options.moveFocus));
  }

  function selectRecord(r, opts) {
    var options = opts || {};
    state.selectedKey = r.key;
    state.photoToken += 1;
    if (options.triggerEl) state.lastTriggerEl = options.triggerEl;

    var filtered = getFilteredRecords();
    var groups = groupRecords(filtered);
    var group = options.group || null;
    if (!group && r.validCoords) {
      var gk = r.lat.toFixed(4) + ',' + r.lng.toFixed(4);
      group = groups.find(function (g) { return g.groupKey === gk; }) || null;
    }
    state.activeGroupKey = group && group.records.length > 1 ? group.groupKey : null;

    syncSelectionUI(filtered);
    var shell = buildDetailCardDom(r, group);
    mountCard(shell, r.validCoords ? [r.lat, r.lng] : null, Boolean(options.moveFocus));
  }

  function activateGroup(group, opts) {
    if (group.records.length === 1) {
      selectRecord(group.records[0], { group: group, moveFocus: opts.moveFocus, triggerEl: opts.triggerEl });
    } else {
      openGroupChooser(group, { moveFocus: opts.moveFocus, triggerEl: opts.triggerEl });
    }
  }

  function closeCard(opts) {
    var options = opts || {};
    var hadOpen = Boolean(state.selectedKey || state.activeGroupKey || (mobileCardEl && !mobileCardEl.hidden));
    state.selectedKey = null;
    state.activeGroupKey = null;
    state.photoToken += 1;

    if (state.map && state.popup && state.popup.isOpen()) {
      state.map.closePopup(state.popup);
    }
    if (mobileCardEl) {
      mobileCardEl.hidden = true;
      mobileCardEl.innerHTML = '';
    }
    if (hadOpen) {
      syncSelectionUI(getFilteredRecords());
      if (options.restoreFocus) {
        if (state.lastTriggerEl && document.body.contains(state.lastTriggerEl)) {
          state.lastTriggerEl.focus();
        } else {
          var checkedFilter = document.querySelector('input[name="map-pillar"]:checked');
          if (checkedFilter) checkedFilter.focus();
        }
      }
    }
  }

  function cell(tag, text, className) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = text == null || text === '' ? '\u2014' : String(text);
    return el;
  }

  function renderEmptyTableRow(message, includeResetFilter) {
    if (!tableBody) return;
    tableBody.innerHTML = '';
    var tr = document.createElement('tr');
    var td = document.createElement('td');
    td.colSpan = 8;
    td.appendChild(document.createTextNode(message + ' '));
    if (includeResetFilter) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-table__details-btn';
      btn.textContent = 'Show all work';
      btn.addEventListener('click', function () {
        var allRadio = document.querySelector('input[name="map-pillar"][value="all"]');
        if (allRadio) {
          allRadio.checked = true;
          applyFilter('all');
        }
      });
      td.appendChild(btn);
    }
    tr.appendChild(td);
    tableBody.appendChild(tr);
  }

  function renderTable(filtered) {
    if (!tableBody) return;
    if (!state.allRecords.length) {
      renderEmptyTableRow('No approved public records to show yet.', false);
      return;
    }
    if (!filtered.length) {
      renderEmptyTableRow('No records match this program.', true);
      return;
    }

    tableBody.innerHTML = '';
    filtered.forEach(function (r) {
      var tr = document.createElement('tr');
      tr.setAttribute('data-record-key', r.key);

      var th = cell('th', recordTitle(r));
      th.scope = 'row';
      tr.appendChild(th);

      tr.appendChild(cell('td', r.kind === 'business' ? 'Local business' : r.pillar_name));
      tr.appendChild(cell('td', r.area));

      var units = r.entry_type === 'wash_station' && r.units_count != null
        ? Number(r.units_count).toLocaleString('en-US')
        : null;
      tr.appendChild(cell('td', units, 'num'));
      tr.appendChild(cell('td', r.people_served != null ? Number(r.people_served).toLocaleString('en-US') : null, 'num'));
      tr.appendChild(cell('td', r.status));

      var when = cell('td', '');
      if (r.date) {
        when.textContent = '';
        var t = document.createElement('time');
        t.dateTime = r.date;
        t.textContent = formatDate(r.date);
        when.appendChild(t);
      }
      tr.appendChild(when);

      var actionTd = document.createElement('td');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-table__details-btn' + (r.key === state.selectedKey ? ' is-selected' : '');
      btn.setAttribute('data-record-key', r.key);
      btn.setAttribute('aria-pressed', r.key === state.selectedKey ? 'true' : 'false');
      btn.setAttribute('aria-label', 'View details for ' + recordTitle(r));
      btn.textContent = 'View details';
      btn.addEventListener('click', function () {
        selectRecord(r, { moveFocus: true, triggerEl: btn });
      });
      actionTd.appendChild(btn);
      tr.appendChild(actionTd);

      tableBody.appendChild(tr);
    });
  }

  function applyFilter(nextFilter) {
    state.filter = nextFilter || 'all';
    var filtered = getFilteredRecords();
    var stillVisible = state.selectedKey && filtered.some(function (r) { return r.key === state.selectedKey; });

    if (!stillVisible && (state.selectedKey || state.activeGroupKey)) {
      closeCard({ restoreFocus: false });
    }

    renderTable(filtered);
    renderMarkers(filtered);
    updateStatusSummary(filtered);
  }

  function initMap() {
    if (state.map || typeof window.L === 'undefined') return;

    var map = L.map(mapEl, {
      // Scroll-wheel zoom is off so the map doesn't trap the page while visitors scroll; they use the
      // +/- buttons or pinch. maxBounds below keeps panning inside the archipelago.
      scrollWheelZoom: false,
      zoomControl: true,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      maxBounds: SOLOMON_BOUNDS,
      maxBoundsViscosity: 1.0
    }).setView(CENTER, ZOOM, { animate: false });

    /* Two bases, same as the staff map: "Drawn" (default, our own island outlines on a blue sea, no
       outside requests) and "Streets" (OpenStreetMap tiles, loaded only if chosen). If the tiles can't
       load, the map goes back to Drawn by itself. */
    var container = map.getContainer();
    var landLayer = null;
    var drawnBase = L.layerGroup();
    var LAND_DRAWN = { color: '#DCCB9B', weight: 2, opacity: 1, fillColor: '#3E7B3C', fillOpacity: 1 };
    var LAND_STREETS = { color: BRAND.sand, weight: 1.5, opacity: 0.9, fillColor: BRAND.leaf, fillOpacity: 0.16 };

    function setMode(mode) {
      var drawn = mode === 'drawn';
      container.classList.toggle('map-box--drawn', drawn);
      container.style.background = drawn ? '' : BRAND.forest;
      if (landLayer) landLayer.setStyle(drawn ? LAND_DRAWN : LAND_STREETS);
    }
    setMode('drawn');

    /* a/b/c.tile.openstreetmap.org is the tile source this app already uses and already allows in the
       image policy. */
    var tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      subdomains: 'abc',
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });
    var tileErrors = 0;
    var layersControl = L.control.layers({ 'Drawn': drawnBase, 'Streets': tiles }, null, { position: 'topright', collapsed: true }).addTo(map);
    drawnBase.addTo(map);
    map.on('baselayerchange', function (ev) {
      tileErrors = 0;
      setMode(ev.layer === tiles ? 'streets' : 'drawn');
    });
    tiles.on('tileerror', function () {
      tileErrors += 1;
      if (tileErrors >= 6 && map.hasLayer(tiles)) {
        map.removeLayer(tiles);
        drawnBase.addTo(map);
        setMode('drawn');
        if (layersControl && layersControl._update) layersControl._update();
        setStatus('Street pictures could not load, so the drawn map is showing.');
      }
    });

    fetch(geoUrl, { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (geojson) {
        landLayer = L.geoJSON(geojson, {
          interactive: false,
          style: function () { return container.classList.contains('map-box--drawn') ? LAND_DRAWN : LAND_STREETS; }
        }).addTo(map);
        landLayer.bringToBack();
      })
      .catch(function () {
        // The sea still shows even if the island outlines fail; the table below has every place.
      });

    /* Place names now come from the map tiles, so the old hand-placed province labels are gone. */

    var legend = L.control({ position: 'bottomleft' });
    legend.onAdd = function () {
      var div = L.DomUtil.create('div', 'map-legend');
      var title = document.createElement('p');
      title.className = 'map-legend__title';
      title.textContent = 'Projects';
      div.appendChild(title);
      Object.keys(PILLAR_STYLE).forEach(function (k) {
        var row = document.createElement('div');
        row.className = 'map-legend__item';
        var cue = document.createElement('span');
        cue.className = 'map-legend__cue ' + PILLAR_STYLE[k].legendCueClass;
        cue.setAttribute('aria-hidden', 'true');
        var txt = document.createElement('span');
        txt.textContent = PILLAR_STYLE[k].legendLabel;
        row.appendChild(cue);
        row.appendChild(txt);
        div.appendChild(row);
      });
      return div;
    };
    legend.addTo(map);

    state.markerLayer = L.layerGroup().addTo(map);
    map.on('popupclose', function () {
      if (!isMobile() && (state.selectedKey || state.activeGroupKey)) {
        state.selectedKey = null;
        state.activeGroupKey = null;
        state.photoToken += 1;
        syncSelectionUI(getFilteredRecords());
      }
    });

    state.map = map;
    if (resetBtn) resetBtn.hidden = false;
  }

  function fetchAndRender() {
    setStatus('Loading approved map records...');
    // If the API call fails, any server-rendered table stays on the page (hasServerFallback), so
    // visitors still see the places without JavaScript or when the API is down.
    return fetch(apiUrl, { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var rawPins = (data && Array.isArray(data.pins)) ? data.pins : [];
        state.allRecords = rawPins.map(normalizeRecord);
        applyFilter(state.filter);
      })
      .catch(function () {
        if (hasServerFallback) {
          setStatus('Could not refresh map records right now. Showing the last loaded list below.', { isError: true, retry: true });
        } else {
          setStatus('Map records could not load right now.', { isError: true, retry: true });
          renderEmptyTableRow('Approved map records could not load right now.', false);
        }
      });
  }

  filterInputs.forEach(function (input) {
    input.addEventListener('change', function () {
      if (input.checked) applyFilter(input.value);
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      closeCard({ restoreFocus: false });
      if (state.map) {
        state.map.setView(CENTER, ZOOM, { animate: !prefersReducedMotion() });
      }
    });
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && (state.selectedKey || state.activeGroupKey)) {
      closeCard({ restoreFocus: true });
    }
  });

  if (state.mobileMq && state.mobileMq.addEventListener) {
    state.mobileMq.addEventListener('change', function () {
      if (!state.selectedKey && !state.activeGroupKey) return;
      var filtered = getFilteredRecords();
      if (state.selectedKey) {
        var rec = filtered.find(function (r) { return r.key === state.selectedKey; });
        if (rec) selectRecord(rec, { moveFocus: false });
      } else if (state.activeGroupKey) {
        var grp = groupRecords(filtered).find(function (g) { return g.groupKey === state.activeGroupKey; });
        if (grp) openGroupChooser(grp, { moveFocus: false });
      }
    });
  }

  if (typeof window.L === 'undefined') {
    mapEl.style.display = 'none';
  } else {
    try {
      initMap();
    } catch (err) {
      mapEl.style.display = 'none';
      setStatus('The interactive map could not load, so the table below lists every place.', { isError: true });
    }
  }

  fetchAndRender();
})();
