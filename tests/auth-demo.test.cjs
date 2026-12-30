'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('welcome page alone contains the clean interactive demo; login stays focused', () => {
  const auth = read('src/auth.js');
  const css = read('styles/auth-refinements.css');
  new vm.Script(auth, { filename: 'src/auth.js' });

  const welcomeStart = auth.indexOf('function renderWelcome');
  const loginStart = auth.indexOf('function renderLogin');
  const loadingStart = auth.indexOf('function renderLoading');
  const welcomeSource = auth.slice(welcomeStart, loginStart);
  const loginSource = auth.slice(loginStart, loadingStart);

  assert.match(welcomeSource, /renderDemoLedger\(screen\.querySelector\('\.demo-ledger-mount'\)\)/);
  assert.doesNotMatch(loginSource, /renderDemoLedger|demo-ledger-mount|auth-demo-panel/);
  assert.doesNotMatch(auth, /PENCATAT KEUANGAN MAHASISWA|AKUN KANTONG|CONTOH INTERAKTIF|Coba dulu, tanpa mengubah data akun|Tekan tombol \+ dan −/);
  assert.match(auth, /width="48" height="48"/);
  assert.match(auth, /<span>Kembali<\/span>/);
  assert.match(auth, /<svg viewBox="0 0 24 24"/);
  assert.match(auth, /<small class="auth-page-footer">© 2026 Kantong<\/small>/);

  const demoStart = auth.indexOf('  function renderDemoLedger(mount) {');
  const demoEnd = auth.indexOf('function message(text)', demoStart);
  const demoSource = auth.slice(demoStart, demoEnd);
  assert.equal(demoSource.includes('localStorage'), false);
  assert.equal(demoSource.includes('save('), false);
  assert.equal(demoSource.includes('KANTONG_CLOUD'), false);
  assert.match(css, /\.demo-controls button/);
  assert.match(css, /\.auth-login-layout/);
  assert.match(css, /\.auth-page-footer/);
  assert.match(css, /\.auth-brand[\s\S]*font-size:\s*1\.72rem/);
  assert.match(css, /\.demo-bar i:nth-child\(1\)[\s\S]*flex:\s*0 0 auto/);
});

test('demo numbers and category bar segments update together and reset correctly', () => {
  const auth = read('src/auth.js');
  const start = auth.indexOf('  function renderDemoLedger(mount) {');
  const end = auth.indexOf('function message(text)', start);
  assert.ok(start >= 0 && end > start, 'demo function can be located');
  const source = auth.slice(start, end) + '\nthis.renderDemoLedger = renderDemoLedger;';

  const elements = new Map();
  const mount = {
    innerHTML: '',
    handler: null,
    addEventListener(type, handler) { if (type === 'click') this.handler = handler; },
    contains() { return true; },
    querySelector(selector) {
      if (!elements.has(selector)) {
        elements.set(selector, {
          textContent: '',
          hidden: false,
          style: {},
          attributes: {},
          classList: { toggle() {}, add() {}, remove() {} },
          setAttribute(key, value) { this.attributes[key] = value; }
        });
      }
      return elements.get(selector);
    }
  };

  const context = {};
  vm.runInNewContext(source, context);
  context.renderDemoLedger(mount);
  const text = selector => elements.get(selector).textContent;
  const width = id => Number.parseFloat(elements.get('[data-demo-segment="' + id + '"]').style.width);

  assert.equal(text('[data-demo-balance]'), 'Rp 875.000');
  assert.equal(text('[data-demo-expenses]'), 'Rp 325.000');
  assert.equal(text('[data-demo-amount="makan"]'), 'Rp 125.000');
  assert.ok(Math.abs(width('makan') - 125 / 325 * 100) < .001);
  assert.ok(Math.abs(width('transport') - 80 / 325 * 100) < .001);
  assert.ok(Math.abs(width('lainnya') - 120 / 325 * 100) < .001);

  const click = (action, id) => mount.handler({
    target: { closest: () => ({ dataset: { demoAction: action, demoId: id } }) }
  });

  const oldMakanWidth = width('makan');
  click('plus', 'makan');
  assert.equal(text('[data-demo-balance]'), 'Rp 870.000');
  assert.equal(text('[data-demo-amount="makan"]'), 'Rp 130.000');
  assert.notEqual(width('makan'), oldMakanWidth);
  assert.ok(Math.abs(width('makan') + width('transport') + width('lainnya') - 100) < .001);

  const afterPlusWidth = width('makan');
  click('minus', 'makan');
  assert.equal(text('[data-demo-balance]'), 'Rp 875.000');
  assert.equal(text('[data-demo-amount="makan"]'), 'Rp 125.000');
  assert.notEqual(width('makan'), afterPlusWidth);

  click('income');
  assert.equal(text('[data-demo-balance]'), 'Rp 925.000');
  assert.equal(text('[data-demo-income]'), 'Rp 1.250.000');

  click('reset');
  assert.equal(text('[data-demo-balance]'), 'Rp 875.000');
  assert.equal(text('[data-demo-income]'), 'Rp 1.200.000');
  assert.equal(text('[data-demo-amount="makan"]'), 'Rp 125.000');
  assert.ok(Math.abs(width('makan') - 125 / 325 * 100) < .001);
});

test('Rincian quick menu has no second floating close icon and is lifted on mobile', () => {
  const ui = read('src/ui-refinements.js');
  const css = read('styles/ux-refinements.css');
  new vm.Script(ui, { filename: 'src/ui-refinements.js' });
  assert.doesNotMatch(ui, /radial-close/);
  assert.match(ui, /actionButtons\[0\], actionButtons\[1\]/);
  assert.match(ui, /setNavAddExpanded\(true\)/);
  assert.match(css, /#quick-dialog\[data-variant="radial"\]\s*\{[\s\S]*inset:\s*auto auto calc\(108px \+ env\(safe-area-inset-bottom\)\) 50%/);
  assert.match(css, /#quick-dialog\[data-variant="radial"\] \.radial-add-actions\s*\{[\s\S]*gap:\s*14px/);
});

test('login back control is a simple accessible arrow link and footer is outside the card', () => {
  const auth = read('src/auth.js');
  const css = read('styles/auth-refinements.css');
  assert.match(auth, /class="auth-back"[\s\S]*<svg viewBox="0 0 24 24"/);
  assert.match(auth, /<span>Kembali<\/span>/);
  assert.doesNotMatch(auth, /class="auth-back"[^>]*>[\s\S]*?Beranda/);
  assert.match(auth, /<\/section>\s*<small class="auth-page-footer">© 2026 Kantong/);
  assert.match(css, /#auth-screen \.auth-back\s*\{[\s\S]*border:\s*0[\s\S]*border-radius:\s*0[\s\S]*background:\s*transparent/);
  assert.match(css, /\.auth-login-layout/);
  assert.match(css, /\.auth-page-footer/);
  assert.match(css, /@media \(max-width: 760px\)/);
});
