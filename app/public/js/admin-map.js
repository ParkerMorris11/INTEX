/*
 * admin-map.js — dashboard preview of the public Solomon Islands impact map.
 * Draws the self-hosted island outlines as plain SVG (no map library, no tile
 * server, nothing loaded from another site) and plots only the public-safe,
 * already-rounded coordinates from /api/public/map.
 */
(function () {
  'use strict';

  var mapEl = document.getElementById('admin-impact-map');
  if (!mapEl) return;

  var statusEl = document.getElementById('admin-map-status');
  var legendEl = document.getElementById('admin-map-legend');
  var apiUrl = mapEl.getAttribute('data-api') || '/api/public/map';
  var geoUrl = mapEl.getAttribute('data-geo') || '/data/solomon-islands.json';
  var NS = 'http://www.w3.org/2000/svg';

  // Same pillar colors as the rest of the portal.
  var PILLARS = {
    'education': { color: '#0051BA', label: 'Education' },
    'water-shelter': { color: '#0A8FC7', label: 'Water & Shelter' },
    'jobs': { color: '#1B6B33', label: 'Local jobs' },
  };

  // Map frame: longitude / latitude box around the islands, with a margin.
  var LNG0 = 155.0, LNG1 = 169.4, LAT0 = -12.9, LAT1 = -6.0;
  var MID_LAT = (LAT0 + LAT1) / 2;
  var KX = Math.cos(MID_LAT * Math.PI / 180); // keep islands the right shape
  var W = Math.round((LNG1 - LNG0) * KX * 100);
  var H = Math.round((LAT1 - LAT0) * 100);

  function px(lng) { return ((lng - LNG0) * KX * 100); }
  function py(lat) { return ((LAT1 - lat) * 100); }

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }

  function showStatus(text, withLink) {
    if (!statusEl) return;
    statusEl.textContent = text;
    if (withLink) {
      statusEl.appendChild(document.createTextNode(' '));
      var a = document.createElement('a');
      a.href = '/map';
      a.textContent = 'Open full impact map.';
      statusEl.appendChild(a);
    }
  }

  // ---- base drawing ------------------------------------------------------
  mapEl.textContent = '';
  var svg = el('svg', {
    viewBox: '0 0 ' + W + ' ' + H,
    class: 'impact-svg',
    role: 'img',
    'aria-label': 'Map of the Solomon Islands with one dot for each public SR&C record. The Impact map page lists the same records in a table.',
    preserveAspectRatio: 'xMidYMid slice',
  }, mapEl);

  var defs = el('defs', {}, svg);
  var sea = el('linearGradient', { id: 'sea-grad', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
  el('stop', { offset: '0', 'stop-color': '#0E4E96' }, sea);
  el('stop', { offset: '1', 'stop-color': '#0A2E63' }, sea);
  var shade = el('filter', { id: 'land-shade', x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
  el('feDropShadow', { dx: '0', dy: '2.5', stdDeviation: '3', 'flood-color': '#04142E', 'flood-opacity': '0.45' }, shade);

  el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#sea-grad)' }, svg);

  // Faint graticule every 2 degrees, so the sea reads as a map and not a flat block.
  var grid = el('g', { class: 'impact-grid', fill: 'none', stroke: '#FFFFFF', 'stroke-opacity': '0.07', 'stroke-width': '1' }, svg);
  for (var lng = 156; lng <= 169; lng += 2) el('line', { x1: px(lng), y1: 0, x2: px(lng), y2: H }, grid);
  for (var lat = -8; lat >= -12; lat -= 2) el('line', { x1: 0, y1: py(lat), x2: W, y2: py(lat) }, grid);

  var land = el('g', { filter: 'url(#land-shade)' }, svg);
  var pinsG = el('g', { class: 'impact-pins' }, svg);

  var tip = document.createElement('div');
  tip.className = 'impact-tip';
  tip.hidden = true;
  tip.setAttribute('role', 'status');
  mapEl.appendChild(tip);

  function showTip(node, html) {
    tip.innerHTML = html;
    tip.hidden = false;
    var box = mapEl.getBoundingClientRect();
    var r = node.getBoundingClientRect();
    var x = r.left + r.width / 2 - box.left;
    var y = r.top - box.top;
    tip.style.left = Math.max(8, Math.min(x - tip.offsetWidth / 2, box.width - tip.offsetWidth - 8)) + 'px';
    tip.style.top = Math.max(8, y - tip.offsetHeight - 10) + 'px';
  }
  function hideTip() { tip.hidden = true; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function ringToPath(ring) {
    var d = '';
    for (var i = 0; i < ring.length; i++) {
      d += (i === 0 ? 'M' : 'L') + px(ring[i][0]).toFixed(1) + ' ' + py(ring[i][1]).toFixed(1);
    }
    return d + 'Z';
  }
  function geomToPath(g) {
    var polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    return polys.map(function (poly) { return poly.map(ringToPath).join(''); }).join('');
  }

  // ---- islands -----------------------------------------------------------
  var geoDone = fetch(geoUrl, { credentials: 'same-origin' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (geo) {
      if (!geo || !Array.isArray(geo.features)) return;
      geo.features.forEach(function (f) {
        if (!f.geometry) return;
        el('path', {
          d: geomToPath(f.geometry),
          fill: '#F4EFE3',
          stroke: '#FFFFFF',
          'stroke-opacity': '0.9',
          'stroke-width': '1.4',
          'stroke-linejoin': 'round',
        }, land);
      });
    })
    .catch(function () { /* the sea and pins still draw */ });

  // ---- pins --------------------------------------------------------------
  fetch(apiUrl, { credentials: 'same-origin' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (data) {
      var pins = Array.isArray(data && data.pins) ? data.pins : [];
      var counts = {};
      var plotted = 0;
      return geoDone.then(function () {
        pins.forEach(function (pin) {
          if (typeof pin.lat !== 'number' || typeof pin.lng !== 'number') return;
          if (!isFinite(pin.lat) || !isFinite(pin.lng)) return;
          var p = PILLARS[pin.pillar] || { color: '#0B3A7E', label: 'SR&C project' };
          var label = pin.pillar_name || p.label;
          var title = pin.title || label;
          var cx = px(pin.lng), cy = py(pin.lat);
          plotted += 1;
          counts[pin.pillar] = (counts[pin.pillar] || 0) + 1;

          var g = el('g', { class: 'impact-pin', tabindex: '0', role: 'img', 'aria-label': title + ', ' + label + (pin.date ? ', ' + pin.date : '') }, pinsG);
          el('circle', { cx: cx, cy: cy, r: 17, fill: p.color, 'fill-opacity': '0.28' }, g);
          el('circle', { cx: cx, cy: cy, r: 8, fill: p.color, stroke: '#FFFFFF', 'stroke-width': '2.5' }, g);
          var html = '<strong>' + esc(title) + '</strong><span>' + esc(label) + (pin.date ? ' · ' + esc(pin.date) : '') + '</span>';
          g.addEventListener('mouseenter', function () { showTip(g, html); });
          g.addEventListener('focus', function () { showTip(g, html); });
          g.addEventListener('mouseleave', hideTip);
          g.addEventListener('blur', hideTip);
        });

        if (legendEl) {
          legendEl.textContent = '';
          Object.keys(PILLARS).forEach(function (k) {
            var li = document.createElement('li');
            var dot = document.createElement('span');
            dot.className = 'impact-legend-dot impact-legend-dot--' + k;
            dot.setAttribute('aria-hidden', 'true');
            li.appendChild(dot);
            li.appendChild(document.createTextNode(PILLARS[k].label + ' ' + (counts[k] || 0)));
            legendEl.appendChild(li);
          });
        }
        showStatus(plotted + ' public record' + (plotted === 1 ? '' : 's') + ' shown. Locations are rounded.', false);
      });
    })
    .catch(function () {
      showStatus('Public map pins are unavailable right now.', true);
    });

  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') hideTip(); });
})();
