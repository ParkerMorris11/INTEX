/*
  map.js — the public Impact Map.

  Uses Leaflet (loaded from cdnjs, pinned to 1.9.4) with OpenStreetMap tiles.
  This is our external Map API for IS 403.

  Flow:
    1. Draw the map centered on the Solomon Islands, with labels for the
       9 provinces + Honiara (capital territory).
    2. Fetch /api/public/map. Every pin there is an APPROVED field entry,
       already rounded by the server (~1 km for water stations and
       businesses, ~10 km for visits to families), with no names or notes.
    3. A popup shows the details. A photo only loads when the visitor clicks
       "Show photo", and only if the server gave a photo_url (consent on file).
    4. The table twin under the map always lists the same places (WCAG 1.1.1 / 1.3.1);
       if Leaflet or the tiles fail, it is still there.

  No build step and no framework: plain browser JavaScript.
*/
(function () {
  'use strict';

  var mapEl = document.getElementById('impact-map');
  if (!mapEl) return;
  var statusEl = document.getElementById('map-status');
  var apiUrl = mapEl.getAttribute('data-api') || '/api/public/map';

  // Center of the Solomon Islands, zoomed to fit the main islands.
  var CENTER = [-9.0, 160.0];
  var ZOOM = 6;

  // Provinces + Honiara, placed at each provincial capital (approximate).
  var PROVINCES = [
    { name: 'Honiara (capital)', lat: -9.43, lng: 159.95 },
    { name: 'Guadalcanal', lat: -9.62, lng: 160.18 },
    { name: 'Central', lat: -9.10, lng: 160.15 },
    { name: 'Choiseul', lat: -6.71, lng: 156.40 },
    { name: 'Isabel', lat: -8.14, lng: 159.59 },
    { name: 'Makira-Ulawa', lat: -10.45, lng: 161.92 },
    { name: 'Malaita', lat: -8.77, lng: 160.70 },
    { name: 'Rennell and Bellona', lat: -11.56, lng: 160.07 },
    { name: 'Temotu', lat: -10.72, lng: 165.80 },
    { name: 'Western', lat: -8.10, lng: 156.84 }
  ];

  // Pin color per pillar (brand colors). Shape + label also differ, so color
  // is never the only way to tell them apart.
  var PILLAR_STYLE = {
    'education': { color: '#0051BA', label: 'Education' },
    'water-shelter': { color: '#0A8FC7', label: 'Water & Shelter' },
    'jobs': { color: '#1B6B33', label: 'Local Jobs' }
  };

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  // Escape text before putting it in popup HTML (data comes from the DB).
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pinTitle(p) {
    return p.title || p.pillar_name || 'SR&C project';
  }

  // Short, plain details for a pin. Pins are either approved field entries
  // (kind 'entry') or public local businesses (kind 'business').
  function pinDetails(p) {
    var bits = [];
    if (p.kind === 'business') bits.push('Local business');
    else if (p.pillar_name) bits.push(p.pillar_name);
    if (p.area) bits.push(p.area);
    if (p.entry_type === 'wash_station' && p.units_count != null) {
      bits.push(Number(p.units_count).toLocaleString('en-US') + ' WASH station' + (p.units_count === 1 ? '' : 's'));
    }
    if (p.people_served != null) bits.push(Number(p.people_served).toLocaleString('en-US') + ' people served');
    if (p.status) bits.push(p.status);
    if (p.date) bits.push('Reported ' + p.date);
    return bits;
  }

  // The map's table twin. Always filled, so screen-reader, keyboard and
  // no-map visitors get the same places and details as the map.
  var tableBody = document.getElementById('map-table-body');

  function cell(tag, text, className) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = text == null || text === '' ? '\u2014' : String(text); // em dash = no value
    return el;
  }

  function formatDate(iso) {
    if (!iso) return null;
    var d = new Date(iso + 'T00:00:00Z');
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }

  function messageRow(text) {
    if (!tableBody) return;
    tableBody.innerHTML = '';
    var tr = document.createElement('tr');
    var td = document.createElement('td');
    td.colSpan = 7;
    td.textContent = text;
    tr.appendChild(td);
    tableBody.appendChild(tr);
  }

  function renderTable(pins) {
    if (!tableBody) return;
    if (!pins.length) { messageRow('No approved places to show yet.'); return; }
    tableBody.innerHTML = '';
    pins.forEach(function (p) {
      var tr = document.createElement('tr');
      var th = cell('th', pinTitle(p));
      th.scope = 'row';
      tr.appendChild(th);
      tr.appendChild(cell('td', p.kind === 'business' ? 'Local business' : p.pillar_name));
      tr.appendChild(cell('td', p.area));
      var units = p.entry_type === 'wash_station' && p.units_count != null ? Number(p.units_count).toLocaleString('en-US') : null;
      tr.appendChild(cell('td', units, 'num'));
      tr.appendChild(cell('td', p.people_served != null ? Number(p.people_served).toLocaleString('en-US') : null, 'num'));
      tr.appendChild(cell('td', p.status));
      var when = cell('td', '');
      if (p.date) {
        when.textContent = '';
        var t = document.createElement('time');
        t.dateTime = p.date;
        t.textContent = formatDate(p.date);
        when.appendChild(t);
      }
      tr.appendChild(when);
      tableBody.appendChild(tr);
    });
  }

  function popupHtml(p) {
    var html = '<div class="map-popup"><strong>' + esc(pinTitle(p)) + '</strong><br>' +
      esc(pinDetails(p).join(' · '));
    // Photo is NOT loaded yet. It loads only if the visitor asks for it.
    if (p.photo_url) {
      html += '<br><button type="button" class="photo-btn" data-photo="' + esc(p.photo_url) + '">Show photo</button>';
    }
    return html + '</div>';
  }

  // When a popup opens, wire up its "Show photo" button.
  function onPopupOpen(e) {
    var node = e.popup.getElement();
    if (!node) return;
    var btn = node.querySelector('.photo-btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var img = document.createElement('img');
      img.src = btn.getAttribute('data-photo');
      img.alt = 'Photo from this SR&C project, shared with permission';
      img.loading = 'lazy';
      img.onerror = function () {
        // e.g. consent was withdrawn after the page loaded: the photo route says no.
        var msg = document.createElement('span');
        msg.textContent = 'This photo is no longer available.';
        img.replaceWith(msg);
      };
      btn.replaceWith(img);
      e.popup.update();
    }, { once: true });
  }

  function loadPins() {
    return fetch(apiUrl, { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) { return (data && data.pins) || []; });
  }

  function drawMap(pins) {
    var map = L.map(mapEl, { scrollWheelZoom: false }).setView(CENTER, ZOOM);

    var tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 12, // no need to zoom further: pins are rounded to ~1 km or more
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // If many tiles fail (offline, blocked), tell the visitor the list still works.
    var tileErrors = 0;
    tiles.on('tileerror', function () {
      tileErrors += 1;
      if (tileErrors === 5) setStatus('Map pictures are slow to load. The table below lists every place.');
    });

    // Province labels: small grey dots with a tooltip.
    PROVINCES.forEach(function (pv) {
      L.circleMarker([pv.lat, pv.lng], {
        radius: 4, color: '#5A6472', weight: 1, fillColor: '#FFFFFF', fillOpacity: 1
      }).bindTooltip(pv.name, { direction: 'top' }).addTo(map);
    });

    // Project pins.
    var bounds = [];
    pins.forEach(function (p) {
      if (typeof p.lat !== 'number' || typeof p.lng !== 'number') return;
      var style = PILLAR_STYLE[p.pillar] || { color: '#0B3A7E' };
      L.circleMarker([p.lat, p.lng], {
        radius: 8, color: '#FFFFFF', weight: 2, fillColor: style.color, fillOpacity: 0.9
      }).bindPopup(popupHtml(p)).addTo(map);
      bounds.push([p.lat, p.lng]);
    });
    map.on('popupopen', onPopupOpen);

    // A small legend so color isn't the only cue.
    var legend = L.control({ position: 'bottomleft' });
    legend.onAdd = function () {
      var div = L.DomUtil.create('div');
      div.style.cssText = 'background:#fff;padding:6px 10px;border-radius:6px;font-size:13px;line-height:1.6';
      Object.keys(PILLAR_STYLE).forEach(function (k) {
        div.innerHTML += '<div><span style="display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px;background:' +
          PILLAR_STYLE[k].color + '"></span>' + esc(PILLAR_STYLE[k].label) + '</div>';
      });
      return div;
    };
    legend.addTo(map);

    return map;
  }

  setStatus('Loading the map...');

  // Leaflet loads with `defer` from the CDN; if it's blocked, L is undefined.
  var leafletOk = typeof window.L !== 'undefined';
  if (!leafletOk) {
    mapEl.style.display = 'none';
  }

  loadPins()
    .then(function (pins) {
      renderTable(pins);
      if (leafletOk) {
        try {
          drawMap(pins);
          setStatus(pins.length + ' approved places shown. Pins are placed near each spot, not on it.');
        } catch (err) {
          mapEl.style.display = 'none';
          setStatus('The map could not load, so the table below lists every place.');
        }
      } else {
        setStatus('The map could not load, so the table below lists every place.');
      }
    })
    .catch(function () {
      // Still draw an empty map so visitors see where the islands are.
      if (leafletOk) { try { drawMap([]); } catch (e) { mapEl.style.display = 'none'; } }
      messageRow('We could not load the places right now. Please try again soon.');
      setStatus('We could not load the places right now. Please try again soon.');
    });
})();
