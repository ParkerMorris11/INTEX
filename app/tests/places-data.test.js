'use strict';

/**
 * The staff impact map's real-places layer: one static file built from
 * OpenStreetMap, with sources recorded. No private data, no invented rows.
 */

const fs = require('fs');
const path = require('path');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const file = path.join(__dirname, '..', 'public', 'data', 'places.json');
const doc = JSON.parse(fs.readFileSync(file, 'utf8'));

test('places.json names its source and license', () => {
  assert.match(doc.source, /OpenStreetMap/);
  assert.match(doc.license, /ODbL/);
  assert.ok(doc.fetched);
});

test('every place has a type, an OSM source id and Solomon Islands coordinates', () => {
  assert.ok(doc.places.length > 0);
  for (const p of doc.places) {
    assert.ok(['worship', 'school', 'health', 'lds'].includes(p.k), `kind ${p.k}`);
    if (p.k === 'lds') {
      assert.ok(p.p && p.s && p.u, 'LDS rows say how exact they are and where they came from');
      assert.match(p.s, /OpenStreetMap (node|way|relation) \d+/, 'position comes from a named OSM object');
    } else {
      assert.match(p.o, /^[nwr]\d+$/, 'OSM source id');
    }
    assert.ok(p.lat > -12.5 && p.lat < -6.5, `lat ${p.lat}`);
    assert.ok(p.lng > 155 && p.lng < 169.5, `lng ${p.lng}`);
  }
});

test('places that could not be located are listed, not guessed', () => {
  assert.ok(doc.unplaced.every(u => u.why && u.u));
  assert.ok(doc.places.every(p => !/Fauabu/.test(p.n || '')));
});

test('no places carry contact details or personal data', () => {
  const text = JSON.stringify(doc.places);
  assert.doesNotMatch(text, /@|phone|tel:|\+\d{6,}/i);
});
