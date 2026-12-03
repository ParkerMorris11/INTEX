/*
 * admin-map.js — dashboard preview of the public Solomon Islands Impact Map.
 *
 * Real satellite imagery (Sentinel-2 cloudless, EOX) under faint province
 * outlines, a few place labels, and one pin per public record. You can drag it,
 * zoom with the buttons, a double-click, a pinch, or the mouse wheel after you
 * click the map, and snap back with "Reset view". If the imagery cannot load,
 * the map falls back to a plain vector view of the islands.
 *
 * Pins come from /api/public/map, which already applies the consent check and
 * rounds locations (about 1 km for water stations and businesses, about 10 km
 * for visits to families). Nothing more precise than that is ever drawn here.
 */
(function () {
  'use strict';

  var mapEl = document.getElementById('admin-impact-map');
  if (!mapEl) return;

  var summaryEl = document.getElementById('admin-map-summary');
  var apiUrl = mapEl.getAttribute('data-api') || '/api/public/map';
  var geoUrl = mapEl.getAttribute('data-geo') || '/data/solomon-islands.json';

  var SAT_URL = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg';
  var SAT_ATTRIBUTION = '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> by ' +
    '<a href="https://eox.at" target="_blank" rel="noopener">EOX IT Services GmbH</a> ' +
    '(contains modified Copernicus Sentinel data 2020), CC BY-NC-SA 4.0';

  // Whole country, used for the first view and the "Reset view" button.
  var COUNTRY_BOUNDS = [[-12.4, 155.4], [-6.5, 168.9]];

  var PILLAR_COLORS = {
    'education': '#0051BA',
    'water-shelter': '#0A8FC7',
    'jobs': '#1B6B33',
  };
  var PILLAR_LABELS = {
    'education': 'Education',
    'water-shelter': 'Water & Shelter',
    'jobs': 'Local Jobs',
  };

  // Orientation only: provincial capitals, not project locations.
  var PLACES = [
    { name: 'Honiara', lat: -9.4333, lng: 159.95 },
    { name: 'Gizo', lat: -8.1, lng: 156.84 },
    { name: 'Auki', lat: -8.7667, lng: 160.7 },
    { name: 'Kirakira', lat: -10.4533, lng: 161.9183 },
    { name: 'Lata', lat: -10.7167, lng: 165.8 },
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function showFallback(message) {
    mapEl.innerHTML = '<div class="admin-map-fallback"><p class="admin-map-status">' +
      esc(message) + ' <a href="/map">Open full impact map</a>.</p></div>';
  }

  if (typeof window.L === 'undefined') {
    showFallback('Map preview could not be loaded.');
    return;
  }

  // Leaflet takes over the element; drop the loading text first.
  mapEl.textContent = '';
  var L = window.L;

  // One finger scrolls the page on phones; pinch or two-finger drag moves the map.
  var touchDevice = !!(L.Browser && L.Browser.mobile);

  var map = L.map(mapEl, {
    center: [-9.2, 160.2],
    zoom: 6,
    zoomSnap: 0.25,
    maxZoom: 12,
    zoomControl: false,
    dragging: !touchDevice,
    scrollWheelZoom: false,
    doubleClickZoom: true,
    keyboard: true,
    attributionControl: true,
  });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  map.attributionControl.setPrefix('');

  var homeBounds = L.latLngBounds(COUNTRY_BOUNDS);
  var moved = false;

  function fitHome(animate) {
    map.fitBounds(homeBounds, { padding: [10, 10], animate: !!animate });
  }
  function lockToHome() {
    var z = map.getBoundsZoom(homeBounds, false, L.point(20, 20));
    map.setMinZoom(z - 1);
    map.setMaxBounds(homeBounds.pad(0.6));
  }
  fitHome(false);
  lockToHome();

  // Once someone moves the map themselves, stop re-fitting it on resize.
  map.on('dragstart', function () { moved = true; });
  map.getContainer().querySelector('.leaflet-control-zoom').addEventListener('click', function () { moved = true; });

  // Mouse wheel zooms only after a click on the map, so scrolling the page never gets stuck on it.
  map.on('click focus', function () { map.scrollWheelZoom.enable(); });
  mapEl.addEventListener('mouseleave', function () { map.scrollWheelZoom.disable(); });

  var ResetControl = L.Control.extend({
    options: { position: 'bottomright' },
    onAdd: function () {
      var btn = L.DomUtil.create('button', 'admin-map-reset');
      btn.type = 'button';
      btn.textContent = 'Reset view';
      L.DomEvent.disableClickPropagation(btn);
      L.DomEvent.on(btn, 'click', function () { moved = false; fitHome(true); });
      return btn;
    },
  });
  new ResetControl().addTo(map);

  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(function () {
      map.invalidateSize();
      lockToHome();
      if (!moved) fitHome(false);
    }).observe(mapEl);
  }

  // Satellite imagery. If it cannot load, switch to the plain vector look.
  var land = null;
  var satOk = false;
  var satFailed = false;

  function landStyle() {
    return satFailed
      ? { color: '#5F7FAE', weight: 1, opacity: 1, fillColor: '#FFFFFF', fillOpacity: 1 }
      : { color: '#FFFFFF', weight: 1, opacity: 0.55, fillColor: '#FFFFFF', fillOpacity: 0 };
  }

  var sat = L.tileLayer(SAT_URL, {
    maxNativeZoom: 12,
    maxZoom: 12,
    attribution: SAT_ATTRIBUTION,
    crossOrigin: false,
  }).addTo(map);
  sat.on('tileload', function () { satOk = true; });
  // 'load' fires when the visible tiles are done, loaded or not. No tile at all means no imagery.
  sat.on('load', function () {
    if (satOk || satFailed) return;
    satFailed = true;
    mapEl.classList.add('is-vector');
    if (land) land.setStyle(landStyle());
  });

  // Province outlines and names.
  fetch(geoUrl, { credentials: 'same-origin' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (geo) {
      if (!geo) return;
      land = L.geoJSON(geo, {
        style: landStyle,
        onEachFeature: function (feature, layer) {
          var name = feature && feature.properties && feature.properties.name;
          if (name) layer.bindTooltip(esc(name), { sticky: true, direction: 'top', className: 'admin-map-tip admin-map-tip--area', opacity: 1 });
          layer.on('mouseover', function () {
            layer.setStyle(satFailed
              ? { fillColor: '#FFFFFF', color: '#0B3A7E', weight: 1.4 }
              : { color: '#FFFFFF', opacity: 0.95, weight: 1.6, fillOpacity: 0.12 });
          });
          layer.on('mouseout', function () { land.resetStyle(layer); });
        },
      }).addTo(map);
      land.bringToBack();
      homeBounds = land.getBounds();
      lockToHome();
      if (!moved) fitHome(false);
    })
    .catch(function () { /* imagery and pins still render */ });

  PLACES.forEach(function (p) {
    L.circleMarker([p.lat, p.lng], {
      radius: 2.5, color: '#1F2A3C', weight: 1, fillColor: '#FFFFFF', fillOpacity: 1, interactive: false,
    }).bindTooltip(esc(p.name), {
      permanent: true, direction: 'right', offset: [4, 0], className: 'admin-map-place', interactive: false,
    }).addTo(map);
  });

  fetch(apiUrl, { credentials: 'same-origin' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (data) {
      var pins = Array.isArray(data && data.pins) ? data.pins : [];
      var layer = L.layerGroup().addTo(map);
      var counts = {};
      var plotted = 0;

      pins.forEach(function (pin) {
        if (typeof pin.lat !== 'number' || typeof pin.lng !== 'number') return;
        if (!Number.isFinite(pin.lat) || !Number.isFinite(pin.lng)) return;
        plotted += 1;
        counts[pin.pillar] = (counts[pin.pillar] || 0) + 1;
        var color = PILLAR_COLORS[pin.pillar] || '#0B3A7E';
        var pillarLabel = pin.pillar_name || PILLAR_LABELS[pin.pillar] || 'SR&C project';
        var title = pin.title || pillarLabel;
        var dateLine = pin.date ? '<br><span>' + esc(pin.date) + '</span>' : '';
        var html = '<strong>' + esc(title) + '</strong><br><span>' + esc(pillarLabel) + '</span>' + dateLine;
        var ll = [pin.lat, pin.lng];

        // Soft halo under the pin so overlapping records read as a cluster.
        L.circleMarker(ll, { radius: 12, stroke: false, fillColor: '#FFFFFF', fillOpacity: 0.35, interactive: false }).addTo(layer);
        L.circleMarker(ll, { radius: 6.5, color: '#FFFFFF', weight: 2.5, fillColor: color, fillOpacity: 1 })
          .bindTooltip(html, { direction: 'top', offset: [0, -6], className: 'admin-map-tip', opacity: 1 })
          .bindPopup(html)
          .addTo(layer);
      });

      Array.prototype.forEach.call(document.querySelectorAll('[data-map-count]'), function (el) {
        el.textContent = String(counts[el.getAttribute('data-map-count')] || 0);
      });
      if (summaryEl) summaryEl.textContent = plotted + ' public record' + (plotted === 1 ? '' : 's') + ' shown';
    })
    .catch(function () {
      if (summaryEl) summaryEl.innerHTML = 'Pins are unavailable right now. <a href="/map">Open full impact map</a>.';
    });
})();
