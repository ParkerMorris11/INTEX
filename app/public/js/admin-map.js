/*
 * admin-map.js: dashboard preview of the public Solomon Islands impact map.
 * The default "Drawn" view is our own SVG (self-hosted island outlines, no map
 * library) with only the public-safe, already-rounded coordinates from
 * /api/public/map. Staff can also switch to Streets (OpenStreetMap tiles) or
 * Satellite (EOX Sentinel-2 cloudless); if tiles fail, it falls back to Drawn.
 * The external map API itself is the public /map page (rubric 403-06).
 *
 * Real places (churches, schools, clinics, LDS meetinghouses) come from the
 * static /data/places.json, each with its source. Drag to move; + / - buttons,
 * Ctrl+scroll, pinch or the keyboard (arrows, + / -, 0) to zoom.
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
    'education': { color: '#1F6B45', label: 'Education' },
    'water-shelter': { color: '#5E9E78', label: 'Water & Shelter' },
    'jobs': { color: '#5E9E78', label: 'Local jobs' },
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
    // Phones are narrow: fit the whole country instead of cropping the west side.
    preserveAspectRatio: (window.matchMedia && window.matchMedia('(max-width: 600px)').matches) ? 'xMidYMid meet' : 'xMidYMid slice',
  }, mapEl);

  var defs = el('defs', {}, svg);
  var sea = el('linearGradient', { id: 'sea-grad', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
  el('stop', { offset: '0', 'stop-color': '#0F5E9E' }, sea);
  el('stop', { offset: '1', 'stop-color': '#082B5C' }, sea);
  var landGrad = el('linearGradient', { id: 'land-grad', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
  el('stop', { offset: '0', 'stop-color': '#4F8A3F' }, landGrad);
  el('stop', { offset: '1', 'stop-color': '#2C6535' }, landGrad);
  var shallow = el('filter', { id: 'shallows', x: '-10%', y: '-10%', width: '120%', height: '120%' }, defs);
  el('feGaussianBlur', { stdDeviation: '9' }, shallow);
  var forest = el('filter', { id: 'forest', x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
  el('feGaussianBlur', { stdDeviation: '5' }, forest);
  var shade = el('filter', { id: 'land-shade', x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
  el('feDropShadow', { dx: '0', dy: '2', stdDeviation: '2.5', 'flood-color': '#021028', 'flood-opacity': '0.5' }, shade);

  var view = el('g', { class: 'impact-view' }, svg);
  el('rect', { x: -W, y: -H, width: W * 3, height: H * 3, fill: 'url(#sea-grad)' }, view);

  var tilesG = el('g', { class: 'impact-tiles' }, view);
  tilesG.setAttribute('display', 'none');

  // Faint graticule every 2 degrees, so the sea reads as a map and not a flat block.
  var grid = el('g', { class: 'impact-grid', fill: 'none', stroke: '#FFFFFF', 'stroke-opacity': '0.07', 'stroke-width': '1', 'vector-effect': 'non-scaling-stroke' }, view);
  for (var lng = 156; lng <= 169; lng += 2) el('line', { x1: px(lng), y1: 0, x2: px(lng), y2: H, 'vector-effect': 'non-scaling-stroke' }, grid);
  for (var lat = -8; lat >= -12; lat -= 2) el('line', { x1: 0, y1: py(lat), x2: W, y2: py(lat), 'vector-effect': 'non-scaling-stroke' }, grid);

  // Layers, bottom to top: shallow water, beach edge, land, inner "forest" shade, pins, labels.
  var shallowG = el('g', { filter: 'url(#shallows)' }, view);
  var landG = el('g', { filter: 'url(#land-shade)' }, view);
  var forestClip = el('clipPath', { id: 'land-clip' }, defs);
  var forestG = el('g', { 'clip-path': 'url(#land-clip)' }, view);
  var placesG = el('g', { class: 'impact-places' }, view);
  var pinsG = el('g', { class: 'impact-pins' }, view);
  // Town names sit above the pins on a pale plate so stacked pins never hide them.
  var labelsG = el('g', { class: 'impact-labels', 'pointer-events': 'none' }, view);

  // ---- pan and zoom (viewBox) ---------------------------------------------
  var MAX_ZOOM = 14;
  var vb = { x: 0, y: 0, w: W, h: H };
  var onView = null; // set below: refreshes map tiles after a move or zoom
  var scaled = []; // nodes that keep a constant on-screen size: [node, cx, cy]

  function zoomLevel() { return W / vb.w; }
  function clampView() {
    vb.w = Math.max(W / MAX_ZOOM, Math.min(W, vb.w));
    vb.h = vb.w * H / W;
    vb.x = Math.max(0, Math.min(W - vb.w, vb.x));
    vb.y = Math.max(0, Math.min(H - vb.h, vb.y));
  }
  function applyView() {
    clampView();
    svg.setAttribute('viewBox', vb.x.toFixed(1) + ' ' + vb.y.toFixed(1) + ' ' + vb.w.toFixed(1) + ' ' + vb.h.toFixed(1));
    var k = 1 / zoomLevel();
    scaled.forEach(function (it) {
      it[0].setAttribute('transform', 'translate(' + it[1].toFixed(1) + ' ' + it[2].toFixed(1) + ') scale(' + k.toFixed(4) + ')');
    });
    mapEl.classList.toggle('is-zoomed', zoomLevel() > 1.05);
    var zin = document.getElementById('admin-map-zoom-in');
    var zout = document.getElementById('admin-map-zoom-out');
    if (zin) zin.disabled = zoomLevel() >= MAX_ZOOM - 0.01;
    if (zout) zout.disabled = zoomLevel() <= 1.01;
    if (onView) onView();
  }
  function zoomAt(factor, fx, fy) {
    // fx, fy: focus point as a 0..1 fraction of the visible box
    var nw = Math.max(W / MAX_ZOOM, Math.min(W, vb.w / factor));
    var nh = nw * H / W;
    vb.x += (vb.w - nw) * fx;
    vb.y += (vb.h - nh) * fy;
    vb.w = nw;
    applyView();
  }
  function panBy(dx, dy) { vb.x += dx; vb.y += dy; applyView(); }
  function resetView() { vb = { x: 0, y: 0, w: W, h: H }; applyView(); }

  var pointers = {};
  var lastPinch = 0;
  function pxToUnits() { return vb.w / svg.getBoundingClientRect().width; }
  svg.addEventListener('pointerdown', function (ev) {
    pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
    if (svg.setPointerCapture) { try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ } }
    lastPinch = 0;
    hideTip();
  });
  svg.addEventListener('pointermove', function (ev) {
    var prev = pointers[ev.pointerId];
    if (!prev) return;
    var ids = Object.keys(pointers);
    if (ids.length === 1) {
      var k = pxToUnits();
      var rect = svg.getBoundingClientRect();
      // keep the aspect ratio of the box: the drawing may be "sliced" by CSS
      var scale = Math.max(rect.width / vb.w, rect.height / vb.h);
      vb.x -= (ev.clientX - prev.x) / scale;
      vb.y -= (ev.clientY - prev.y) / scale;
      applyView();
      void k;
    } else if (ids.length === 2) {
      pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var a = pointers[ids[0]], b = pointers[ids[1]];
      var dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastPinch) {
        var r = svg.getBoundingClientRect();
        zoomAt(dist / lastPinch, ((a.x + b.x) / 2 - r.left) / r.width, ((a.y + b.y) / 2 - r.top) / r.height);
      }
      lastPinch = dist;
      return;
    }
    pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
  });
  function endPointer(ev) { delete pointers[ev.pointerId]; lastPinch = 0; }
  svg.addEventListener('pointerup', endPointer);
  svg.addEventListener('pointercancel', endPointer);
  // Plain scroll keeps scrolling the page; Ctrl/Cmd + scroll zooms the map.
  svg.addEventListener('wheel', function (ev) {
    if (!(ev.ctrlKey || ev.metaKey)) return;
    ev.preventDefault();
    var r = svg.getBoundingClientRect();
    zoomAt(ev.deltaY < 0 ? 1.25 : 0.8, (ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
  }, { passive: false });
  svg.addEventListener('dblclick', function (ev) {
    var r = svg.getBoundingClientRect();
    zoomAt(2, (ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
  });

  // Buttons: + / - / reset (plain HTML buttons, keyboard friendly).
  var ctl = document.createElement('div');
  ctl.className = 'impact-controls';
  ctl.setAttribute('role', 'group');
  ctl.setAttribute('aria-label', 'Map zoom');
  [['admin-map-zoom-in', '+', 'Zoom in', function () { zoomAt(1.6, 0.5, 0.5); }],
   ['admin-map-zoom-out', '\u2212', 'Zoom out', function () { zoomAt(1 / 1.6, 0.5, 0.5); }],
   ['admin-map-reset', '\u2302', 'Show the whole map', resetView]].forEach(function (d) {
    var b = document.createElement('button');
    b.type = 'button';
    b.id = d[0];
    b.textContent = d[1];
    b.setAttribute('aria-label', d[2]);
    b.title = d[2];
    b.addEventListener('click', d[3]);
    ctl.appendChild(b);
  });
  mapEl.appendChild(ctl);

  mapEl.tabIndex = 0;
  mapEl.setAttribute('role', 'group');
  mapEl.setAttribute('aria-label', 'Impact map. Drag to move. Use plus and minus to zoom, arrow keys to move, 0 to reset.');
  mapEl.addEventListener('keydown', function (ev) {
    if (ev.target !== mapEl) return;
    var step = vb.w * 0.12;
    var handled = true;
    if (ev.key === 'ArrowLeft') panBy(-step, 0);
    else if (ev.key === 'ArrowRight') panBy(step, 0);
    else if (ev.key === 'ArrowUp') panBy(0, -step);
    else if (ev.key === 'ArrowDown') panBy(0, step);
    else if (ev.key === '+' || ev.key === '=') zoomAt(1.4, 0.5, 0.5);
    else if (ev.key === '-' || ev.key === '_') zoomAt(1 / 1.4, 0.5, 0.5);
    else if (ev.key === '0') resetView();
    else handled = false;
    if (handled) ev.preventDefault();
  });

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
        var d = geomToPath(f.geometry);
        var name = (f.properties && f.properties.name) || '';
        // shallow water halo
        el('path', { d: d, fill: '#37C1C0', 'fill-opacity': '0.0', stroke: '#2FB8BE', 'stroke-opacity': '0.75', 'stroke-width': '16', 'stroke-linejoin': 'round' }, shallowG);
        // beach edge + land
        var land = el('path', { d: d, fill: 'url(#land-grad)', stroke: '#DCCB9B', 'stroke-width': '3.2', 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }, landG);
        if (name) { var t = el('title', {}, land); t.textContent = name; }
        // darker "forest" interior, blurred and clipped to the land
        el('path', { d: d }, forestClip);
        el('path', { d: d, fill: 'none', stroke: '#1E4F2C', 'stroke-opacity': '0.6', 'stroke-width': '14', 'stroke-linejoin': 'round' }, forestG).setAttribute('filter', 'url(#forest)');
      });
      // town labels for orientation (fixed on-screen size)
      [['Honiara', -9.43, 159.95], ['Gizo', -8.10, 156.84], ['Auki', -8.76, 160.70], ['Kirakira', -10.45, 161.92], ['Lata', -10.72, 165.80]].forEach(function (t) {
        var g = el('g', {}, labelsG);
        var plate = el('rect', { x: 5, y: -8, width: t[0].length * 7.2 + 8, height: 16, rx: 8, fill: '#FFFFFF', 'fill-opacity': '0.9' }, g);
        el('circle', { r: 3.2, fill: '#0B1E1B' }, g);
        var tx = el('text', { x: 9, y: 4, fill: '#0B1E1B', 'font-size': '11', 'font-weight': '600' }, g);
        tx.textContent = t[0];
        scaled.push([g, px(t[2]), py(t[1])]);
      });
      applyView();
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
          var p = PILLARS[pin.pillar] || { color: '#0B1E1B', label: 'SR&C project' };
          var label = pin.pillar_name || p.label;
          var title = pin.title || label;
          var cx = px(pin.lng), cy = py(pin.lat);
          plotted += 1;
          counts[pin.pillar] = (counts[pin.pillar] || 0) + 1;

          var g = el('g', { class: 'impact-pin', tabindex: '0', role: 'img', 'aria-label': title + ', ' + label + (pin.date ? ', ' + pin.date : '') }, pinsG);
          el('circle', { r: 17, fill: p.color, 'fill-opacity': '0.3' }, g);
          el('circle', { r: 8, fill: p.color, stroke: '#FFFFFF', 'stroke-width': '2.5' }, g);
          scaled.push([g, cx, cy]);
          var html = '<strong>' + esc(title) + '</strong><span>' + esc(label) + (pin.date ? ' · ' + esc(pin.date) : '') + '</span>';
          g.addEventListener('mouseenter', function () { showTip(g, html); });
        g.addEventListener('click', function () { showTip(g, html); }); // touch: tap shows the details
          g.addEventListener('click', function () { showTip(g, html); }); // touch: tap shows the details
          g.addEventListener('focus', function () { showTip(g, html); });
          g.addEventListener('mouseleave', hideTip);
          g.addEventListener('blur', hideTip);
        });

        applyView();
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


  // ---- real places (OpenStreetMap) + street / satellite base ---------------
  // Everything below is optional: if the data or the tiles don't load, the
  // drawn map above keeps working on its own.
  var PLACE_TYPES = {
    lds: { color: '#D4A017', label: 'LDS meetinghouses', full: 'The Church of Jesus Christ of Latter-day Saints (approximate positions)' },
    worship: { color: '#7B3FA0', label: 'Churches', full: 'Churches and places of worship' },
    school: { color: '#C2570C', label: 'Schools' },
    health: { color: '#B3261E', label: 'Clinics', full: 'Clinics and hospitals' },
  };
  var placeVisible = { lds: true, worship: true, school: false, health: true };
  var placeNodes = [];
  var baseMode = 'drawn';
  var tileCache = {};
  var tileOk = 0, tileErr = 0;

  var BASES = {
    streets: { label: 'Streets', maxZ: 17, url: function (z, x, y) { return 'https://tile.openstreetmap.org/' + z + '/' + x + '/' + y + '.png'; },
      credit: '© OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' },
    satellite: { label: 'Satellite', maxZ: 13, url: function (z, x, y) { return 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/' + z + '/' + y + '/' + x + '.jpg'; },
      credit: 'Sentinel-2 cloudless by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2024)', href: 'https://s2maps.eu' },
  };

  function lngOfTile(x, z) { return x / Math.pow(2, z) * 360 - 180; }
  function latOfTile(y, z) { var n = Math.PI - 2 * Math.PI * y / Math.pow(2, z); return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); }
  function tileX(lng, z) { return Math.floor((lng + 180) / 360 * Math.pow(2, z)); }
  function tileY(lat, z) { var r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * Math.pow(2, z)); }

  function visibleBox() {
    var r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    var scale = Math.max(r.width / vb.w, r.height / vb.h);
    var vw = r.width / scale, vh = r.height / scale;
    var cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2;
    return {
      lngMin: LNG0 + (cx - vw / 2) / (KX * 100), lngMax: LNG0 + (cx + vw / 2) / (KX * 100),
      latMax: LAT1 - (cy - vh / 2) / 100, latMin: LAT1 - (cy + vh / 2) / 100,
      ppd: r.width / (vw / (KX * 100)),
    };
  }

  var tileTimer = null;
  function refreshTiles() {
    if (baseMode === 'drawn') return;
    var base = BASES[baseMode];
    var box = visibleBox();
    if (!box) return;
    var z = Math.round(Math.log(box.ppd * 360 / 256) / Math.LN2);
    z = Math.max(5, Math.min(base.maxZ, z));
    var x0, x1, y0, y1;
    for (;;) {
      x0 = tileX(box.lngMin, z); x1 = tileX(box.lngMax, z);
      y0 = tileY(Math.min(85, box.latMax), z); y1 = tileY(Math.max(-85, box.latMin), z);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) <= 70 || z <= 5) break;
      z -= 1;
    }
    var want = {};
    for (var tx = x0; tx <= x1; tx++) {
      for (var ty = y0; ty <= y1; ty++) {
        var key = baseMode + '/' + z + '/' + tx + '/' + ty;
        want[key] = true;
        if (tileCache[key]) continue;
        var left = px(lngOfTile(tx, z)), right = px(lngOfTile(tx + 1, z));
        var top = py(latOfTile(ty, z)), bottom = py(latOfTile(ty + 1, z));
        var img = el('image', {
          x: left.toFixed(2), y: top.toFixed(2),
          width: (right - left + 0.6).toFixed(2), height: (bottom - top + 0.6).toFixed(2),
          preserveAspectRatio: 'none', 'data-z': z,
        }, tilesG);
        img.setAttribute('href', base.url(z, tx, ty));
        img.addEventListener('load', function () { tileOk += 1; });
        img.addEventListener('error', function () {
          tileErr += 1;
          if (tileOk === 0 && tileErr >= 4) { setBase('drawn'); showStatus('Street and satellite pictures could not load, so the drawn map is showing.', false); }
        });
        tileCache[key] = img;
      }
    }
    // Keep tiles from the other zoom level until new ones are in, then drop anything off screen.
    Object.keys(tileCache).forEach(function (k) {
      var parts = k.split('/');
      var keep = parts[0] === baseMode && (want[k] || (Math.abs(+parts[1] - z) <= 1 && tileErr === 0 && tilesG.childNodes.length < 140));
      if (!keep) { if (tileCache[k].parentNode) tileCache[k].parentNode.removeChild(tileCache[k]); delete tileCache[k]; }
    });
  }
  onView = function () {
    if (baseMode === 'drawn') return;
    clearTimeout(tileTimer);
    tileTimer = setTimeout(refreshTiles, 120);
  };

  var drawnGroups = [shallowG, landG, forestG, grid];
  function setBase(mode) {
    baseMode = mode;
    var drawn = mode === 'drawn';
    drawnGroups.forEach(function (g) { g.setAttribute('display', drawn ? 'inline' : 'none'); });
    tilesG.setAttribute('display', drawn ? 'none' : 'inline');
    labelsG.setAttribute('display', mode === 'streets' ? 'none' : 'inline');
    Object.keys(tileCache).forEach(function (k) { if (tileCache[k].parentNode) tileCache[k].parentNode.removeChild(tileCache[k]); delete tileCache[k]; });
    tileOk = 0; tileErr = 0;
    mapEl.setAttribute('data-base', mode);
    Array.prototype.forEach.call(baseBtns.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === mode ? 'true' : 'false'); });
    updateCredit();
    if (!drawn) refreshTiles();
  }

  // Controls: base picker + place layers (real buttons / checkboxes).
  var panel = document.createElement('div');
  panel.className = 'impact-layers';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Map layers');
  var baseBtns = document.createElement('div');
  baseBtns.className = 'impact-base';
  [['drawn', 'Drawn'], ['streets', 'Streets'], ['satellite', 'Satellite']].forEach(function (m) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = m[1];
    b.setAttribute('data-mode', m[0]);
    b.setAttribute('aria-pressed', m[0] === 'drawn' ? 'true' : 'false');
    b.addEventListener('click', function () { setBase(m[0]); });
    baseBtns.appendChild(b);
  });
  var panelBody = document.createElement('div');
  panelBody.className = 'impact-layers-body';
  panelBody.id = 'admin-map-layers-body';
  panelBody.appendChild(baseBtns);
  var placeBox = document.createElement('div');
  placeBox.className = 'impact-place-toggles';
  Object.keys(PLACE_TYPES).forEach(function (k) {
    var lab = document.createElement('label');
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = placeVisible[k];
    cb.addEventListener('change', function () { placeVisible[k] = cb.checked; applyPlaceVisibility(); updateCredit(); });
    var dot = document.createElement('span');
    dot.className = 'impact-place-dot';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.background = PLACE_TYPES[k].color;
    lab.appendChild(cb);
    lab.appendChild(dot);
    lab.title = PLACE_TYPES[k].full || PLACE_TYPES[k].label;
    lab.appendChild(document.createTextNode(' ' + PLACE_TYPES[k].label));
    placeBox.appendChild(lab);
  });
  panelBody.appendChild(placeBox);
  var panelToggle = document.createElement('button');
  panelToggle.type = 'button';
  panelToggle.className = 'impact-layers-toggle';
  panelToggle.textContent = 'Layers';
  panelToggle.setAttribute('aria-controls', 'admin-map-layers-body');
  function setPanel(open) { panelToggle.setAttribute('aria-expanded', open ? 'true' : 'false'); panelBody.hidden = !open; }
  panelToggle.addEventListener('click', function () { setPanel(panelBody.hidden); });
  setPanel(false); // starts as one small button; staff open it when they need layers
  panel.appendChild(panelToggle);
  panel.appendChild(panelBody);
  mapEl.appendChild(panel);

  var credit = document.createElement('p');
  credit.className = 'impact-credit';
  mapEl.appendChild(credit);
  function updateCredit() {
    var parts = [];
    if (baseMode !== 'drawn') parts.push({ text: BASES[baseMode].credit, href: BASES[baseMode].href });
    var anyPlaces = Object.keys(placeVisible).some(function (k) { return placeVisible[k]; });
    if (anyPlaces && baseMode !== 'streets') parts.push({ text: 'Places \u00a9 OpenStreetMap (ODbL)', href: 'https://www.openstreetmap.org/copyright' });
    credit.textContent = '';
    parts.forEach(function (part, i) {
      if (i) credit.appendChild(document.createTextNode(' \u00b7 '));
      var a = document.createElement('a');
      a.href = part.href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = part.text;
      credit.appendChild(a);
    });
    credit.hidden = !parts.length;
  }

  function applyPlaceVisibility() {
    placeNodes.forEach(function (n) { n.node.setAttribute('display', placeVisible[n.kind] ? 'inline' : 'none'); });
  }

  fetch('/data/places.json', { credentials: 'same-origin' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (doc) {
      if (!doc || !Array.isArray(doc.places)) return;
      doc.places.forEach(function (pl) {
        var t = PLACE_TYPES[pl.k];
        if (!t || typeof pl.lat !== 'number' || typeof pl.lng !== 'number') return;
        var kindLabel = pl.k === 'lds' ? 'LDS meetinghouse' : pl.k === 'worship' ? 'Church or place of worship' : pl.k === 'school' ? 'School' : (pl.a === 'hospital' ? 'Hospital' : 'Clinic');
        var name = pl.n || kindLabel + ' (no name in OpenStreetMap)';
        // Reference places are mouse/touch only: 170+ of them would be 170 tab stops.
        // SR&C records (the ones staff act on) stay keyboard reachable.
        var g = el('g', { class: 'impact-place', 'aria-hidden': 'true' }, placesG);
        el('circle', { r: 6.5, fill: t.color, stroke: '#FFFFFF', 'stroke-width': '2' }, g);
        scaled.push([g, px(pl.lng), py(pl.lat)]);
        placeNodes.push({ node: g, kind: pl.k });
        var html = '<strong>' + esc(name) + '</strong><span>' + esc(kindLabel) + (pl.d ? ' · ' + esc(String(pl.d).replace(/_/g, ' ')) : '') + '</span>' + (pl.p ? '<span>' + esc(pl.p) + '</span>' : '') + '<span>Source: ' + (pl.s ? esc(pl.s) : 'OpenStreetMap ' + esc(pl.o)) + '</span>';
        g.addEventListener('mouseenter', function () { showTip(g, html); });
        g.addEventListener('mouseleave', hideTip);
      });
      applyPlaceVisibility();
      applyView();
    })
    .catch(function () { /* SR&C pins and the drawn map still work */ });
  updateCredit();

  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') hideTip(); });
})();
