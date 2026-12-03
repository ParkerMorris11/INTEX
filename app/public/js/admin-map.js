/*
 * admin-map.js — dashboard preview of the public Solomon Islands Impact Map.
 *
 * A calm, vector-only map: the self-hosted province outlines on a soft sea
 * tone, a few place labels for orientation, and one pin per public record.
 * No raster relief and no map tiles, so it loads fast on weak connections.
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

  // Fallback view if the outlines fail to load: the whole country.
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

  var map = L.map(mapEl, {
    center: [-9.2, 160.2],
    zoom: 6,
    zoomSnap: 0.25,
    maxZoom: 11,
    zoomControl: false,
    scrollWheelZoom: false,
    attributionControl: true,
  });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  map.attributionControl.setPrefix('');
  map.attributionControl.addAttribution('Natural Earth &amp; SR&amp;C public records');

  var homeBounds = L.latLngBounds(COUNTRY_BOUNDS);
  var moved = false;

  function fitHome() {
    map.fitBounds(homeBounds, { padding: [10, 10], animate: false });
  }
  function lockToHome() {
    var z = map.getBoundsZoom(homeBounds, false, L.point(28, 28));
    map.setMinZoom(z - 0.5);
    map.setMaxBounds(homeBounds.pad(0.35));
  }
  fitHome();
  lockToHome();
  // Once someone pans or uses the zoom buttons, stop re-fitting on resize.
  map.on('dragstart', function () { moved = true; });
  map.getContainer().querySelector('.leaflet-control-zoom').addEventListener('click', function () { moved = true; });

  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(function () {
      map.invalidateSize();
      lockToHome();
      if (!moved) fitHome();
    }).observe(mapEl);
  }

  // Provinces: soft land on a calm sea (the sea colour is the element background).
  fetch(geoUrl, { credentials: 'same-origin' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (geo) {
      if (!geo) return;
      var land = L.geoJSON(geo, {
        className: 'admin-land',
        style: function () {
          return { className: 'admin-land', color: '#5F7FAE', weight: 1, opacity: 1, fillColor: '#FFFFFF', fillOpacity: 1 };
        },
        onEachFeature: function (feature, layer) {
          var name = feature && feature.properties && feature.properties.name;
          if (name) layer.bindTooltip(esc(name), { sticky: true, direction: 'top', className: 'admin-map-tip admin-map-tip--area', opacity: 1 });
          layer.on('mouseover', function () { layer.setStyle({ fillColor: '#FFFFFF', color: '#0B3A7E', weight: 1.2 }); });
          layer.on('mouseout', function () { land.resetStyle(layer); });
        },
      }).addTo(map);
      land.bringToBack();
      homeBounds = land.getBounds();
      lockToHome();
      if (!moved) fitHome();
    })
    .catch(function () { /* the sea tone and pins still render */ });

  PLACES.forEach(function (p) {
    L.circleMarker([p.lat, p.lng], {
      radius: 2.5, color: '#56636F', weight: 1, fillColor: '#FFFFFF', fillOpacity: 1, interactive: false,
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
        L.circleMarker(ll, { radius: 11, stroke: false, fillColor: color, fillOpacity: 0.16, interactive: false }).addTo(layer);
        L.circleMarker(ll, { radius: 6, color: '#FFFFFF', weight: 2, fillColor: color, fillOpacity: 1 })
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
