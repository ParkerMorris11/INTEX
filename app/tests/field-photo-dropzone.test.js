// Field photo dropzone: the picked-file checks run before any compression.
const test = require('node:test');
const assert = require('node:assert/strict');

test('photoFileProblem accepts JPEG/PNG/WebP and rejects bad or huge files', async () => {
  const { photoFileProblem, MAX_INPUT_BYTES } = await import('../field-app/js/photos.js');
  assert.equal(photoFileProblem({ name: 'a.jpg', type: 'image/jpeg', size: 1000 }), null);
  assert.equal(photoFileProblem({ name: 'a.webp', type: '', size: 1000 }), null); // type from extension
  assert.match(photoFileProblem({ name: 'a.gif', type: 'image/gif', size: 1000 }), /JPEG, PNG or WebP/);
  assert.match(photoFileProblem({ name: 'a.png', type: 'image/png', size: MAX_INPUT_BYTES + 1 }), /too big/);
  assert.match(photoFileProblem({ name: 'a.png', type: 'image/png', size: 0 }), /empty/);
  assert.ok(photoFileProblem(null));
});
