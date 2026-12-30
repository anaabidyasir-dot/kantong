'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('mobile and desktop Catat controls have separate responsive placements', () => {
  const html = read('index.html');
  const css = read('styles/ux-refinements.css');
  const ui = read('src/ui-refinements.js');

  assert.match(html, /src\/app\.js[\s\S]*src\/savings-history\.js[\s\S]*src\/ui-refinements\.js/);
  assert.match(html, /styles\/components\.css[\s\S]*styles\/ux-refinements\.css/);
  assert.match(css, /@media\s*\(min-width:\s*761px\)[\s\S]*#nav \.nav-add\s*\{\s*display:\s*none/);
  assert.match(css, /\.desktop-add\s*\{[\s\S]*position:\s*fixed[\s\S]*right:[\s\S]*bottom:/);
  assert.match(css, /background:\s*#e3a50b/);
  assert.match(css, /@media\s*\(max-width:\s*760px\)[\s\S]*#nav\s*\{[\s\S]*grid-template-columns:\s*repeat\(5/);
  assert.match(css, /#nav \.nav-add svg\s*\{[\s\S]*background:\s*var\(--acc\)/);
  assert.match(ui, /navButton\.setAttribute\('title', 'Catat transaksi'\)/);
});

test('quick actions open transaction entry directly and keep Rincian choices compact', () => {
  const ui = read('src/ui-refinements.js');
  assert.match(ui, /page === 'rincian'\) return openRincianActionMenu\(\)/);
  assert.match(ui, /page === 'beranda' \|\| page === 'transaksi'\) return openAdd\(null, 'out'\)/);
  assert.match(ui, /label: 'Anggaran'/);
  assert.match(ui, /label: 'Tabungan'/);
  assert.match(ui, /class: 'radial-action'/);
  assert.match(ui, /class: 'radial-close'/);
  assert.match(ui, /IC\.transaksi =/);
});

test('savings history controls are attached only to savings rows in transaction history', () => {
  const ui = read('src/ui-refinements.js');
  const history = read('src/savings-history.js');
  const views = read('src/views.js');

  assert.match(ui, /entry\?\.savingsDeposit && onDelete/);
  assert.match(ui, /action\('edit', 'Edit riwayat tabungan'/);
  assert.match(ui, /action\('trash', 'Hapus riwayat tabungan'/);
  assert.match(history, /function updateSavingsEntry/);
  assert.match(history, /function deleteSavingsEntry/);
  assert.match(history, /goal\.saved \+= delta/);
  assert.match(history, /goal\.funded \+= delta/);
  assert.match(history, /if \(!save\(\)\)/);
  assert.match(views, /savingsDeposit/);
});
