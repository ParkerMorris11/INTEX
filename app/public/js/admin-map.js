/*
 * admin-map.js — minimal dashboard preview of the public Solomon Islands Impact Map.
 * Uses only public-safe rounded coordinates from /api/public/map.
 */
(function () {
  'use strict';

  var mapEl = document.getElementById('admin-impact-map');
  if (!mapEl) return;

  var statusEl = document.getElementById('admin-map-status');
  var apiUrl = mapEl.getAttribute('data-api') || '/api/public/map';
  var geoUrl = mapEl.getAttribute('data-geo') || '/data/solomon-islands.json';
  var RELIEF_IMG = '/img/solomon-islands-relief.png';
  var RELIEF_BOUNDS = [[-12.554564, 154.6875], [-4.214943, 168.75]];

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

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function showFallback(message) {
    if (statusEl) {
      statusEl.innerHTML = esc(message) + ' <a href="/map">Open full impact map</a>.';
    } else {
      mapEl.innerHTML = '<div class="admin-map-fallback"><p class="admin-map-status">' +
        esc(message) + ' <a href="/map">Open full impact map</a>.</p></div>';
    }
  }

  if (typeof window.L === 'undefined') {
    showFallback('Map preview could not be loaded.');
    return;
  }

  var map = window.L.map(mapEl, {
    center: [-9.2, 160.2],
    zoom: 6,
    minZoom: 6,
    maxZoom: 11,
    zoomControl: true,
    scrollWheelZoom: false,
    maxBounds: RELIEF_BOUNDS,
    maxBoundsViscosity: 0.9,
  });

  map.attributionControl.setPrefix('');
  map.attributionControl.addAttribution('Natural Earth &amp; SR&amp;C public records');

  // Self-hosted relief image + coastline GeoJSON (same layers as public /map).
  window.L.imageOverlay(RELIEF_IMG, RELIEF_BOUNDS, { opacity: 0.92 }).addTo(map);

  fetch(geoUrl, { credentials: 'same-origin' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (geo) {
      if (!geo) return;
      window.L.geoJSON(geo, {
        style: {
          color: '#0B3A7E',
          weight: 1.2,
          opacity: 0.55,
          fillColor: '#F7F3EA',
          fillOpacity: 0.2,
        },
        interactive: false,
      }).addTo(map);
    })
    .catch(function () { /* relief layer remains visible */ });

  fetch(apiUrl, { credentials: 'same-origin' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (data) {
      var pins = Array.isArray(data && data.pins) ? data.pins : [];
      var layer = window.L.layerGroup().addTo(map);
      var plotted = 0;

      pins.forEach(function (pin) {
        if (typeof pin.lat !== 'number' || typeof pin.lng !== 'number') return;
        if (!Number.isFinite(pin.lat) || !Number.isFinite(pin.lng)) return;
        plotted += 1;
        var color = PILLAR_COLORS[pin.pillar] || '#0B3A7E';
        var pillarLabel = pin.pillar_name || PILLAR_LABELS[pin.pillar] || 'SR&C project';
        var title = pin.title || pillarLabel;
        var dateLine = pin.date ? '<br><span>' + esc(pin.date) + '</span>' : '';
        var popupHtml = '<strong>' + esc(title) + '</strong><br><span>' + esc(pillarLabel) + '</span>' + dateLine;

        window.L.circleMarker([pin.lat, pin.lng], {
          radius: 6,
          color: '#FFFFFF',
          weight: 1.5,
          fillColor: color,
          fillOpacity: 0.92,
        })
          .bindPopup(popupHtml)
          .addTo(layer);
      });

      if (statusEl) {
        statusEl.textContent = plotted + ' public record' + (plotted === 1 ? '' : 's') + ' shown.';
      }
    })
    .catch(function () {
      // Keep the Solomon Islands base map visible even if pin fetch fails.
      if (statusEl) {
        statusEl.innerHTML = 'Public map pins are unavailable right now. <a href="/map">Open full impact map</a>.';
      }
    });
})();
