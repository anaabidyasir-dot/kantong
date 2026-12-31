'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {resolve} = require('node:path');

test('legacy bytea decoder validates input and restores PDF bytes', async () => {
  const {decodeBytea, objectPath, verifyFile} = await import('../scripts/migrate-receipts-to-storage.mjs');
  const pdf = decodeBytea(String.fromCharCode(92) + 'x255044462d312e34');
  const owner = '25b30c22-79cc-4a34-8a15-b9806e2ca1da';
  const id = '1b4a6e3d-79cc-4a34-8a15-b9806e2ca1da';

  assert.equal(pdf.toString('ascii'), '%PDF-1.4');
  assert.equal(verifyFile(pdf, 'application/pdf'), true);
  assert.equal(objectPath(owner, id, 'application/pdf'), owner + '/' + id + '.pdf');
  assert.throws(() => objectPath('../other', id, 'application/pdf'));
  assert.throws(() => decodeBytea('not-hex'));
});

test('legacy bytea deletion requires explicit apply mode', () => {
  const result = spawnSync(process.execPath, [
    resolve(__dirname, '../scripts/migrate-receipts-to-storage.mjs'),
    '--delete-legacy'
  ], {encoding: 'utf8'});

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /--delete-legacy memerlukan --apply/);
});
