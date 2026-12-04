'use strict';

/**
 * Public break page (404). Renders the view with the same copy the 404
 * handler passes. No database: this only checks the HTML.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ejs = require('ejs');

const viewPath = path.join(__dirname, '..', 'src', 'views', 'auth', 'message.ejs');
const cssPath = path.join(__dirname, '..', 'public', 'css', 'break.css');
const appPath = path.join(__dirname, '..', 'src', 'app.js');

function notFoundLocals() {
  const source = fs.readFileSync(appPath, 'utf8');
  const block = source.slice(source.indexOf('// 404 and 500'));
  const heading = block.match(/heading: '([^']+)'/)[1];
  const message = block.match(/message: '([^']+)'/)[1];
  const linkText = block.match(/text: '([^']+)'/)[1];
  return {
    title: 'Not found',
    heading,
    message,
    link: { href: '/', text: linkText },
    siteMode: 'lite',
    assetVersion: 'test',
  };
}

test('404 break page renders the forest panel, the original copy, and the four links', async () => {
  const locals = notFoundLocals();
  assert.equal(locals.heading, 'Page not found');
  assert.equal(locals.message, 'We couldn’t find that page.');
  assert.equal(locals.link.text, 'Go to the home page');

  const html = await ejs.renderFile(viewPath, locals, { filename: viewPath });
  const css = fs.readFileSync(cssPath, 'utf8');

  assert.match(html, /<section class="break-hero"/, 'forest panel');
  assert.match(html, /href="\/css\/break\.css\?v=test"/);
  assert.match(css, /\.break-hero\s*\{[^}]*#0B1E1B/, 'forest panel uses #0B1E1B');

  assert.match(html, /<h1 id="break-title">Page not found<\/h1>/);
  assert.match(html, /<p class="break-lead">We couldn’t find that page\.<\/p>/);
  assert.match(html, /Go to the home page/);

  assert.match(html, /<a href="\/">Home<\/a>/);
  assert.match(html, /<a href="\/about">About<\/a>/);
  assert.match(html, /<a href="\/map">Impact map<\/a>/);
  assert.match(html, /<a href="\/contact">Contact<\/a>/);
});
