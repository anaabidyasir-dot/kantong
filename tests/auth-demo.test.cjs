'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('welcome and login screens load the same isolated interactive sample ledger', () => {
  const auth = read('src/auth.js');
  const css = read('styles/auth-refinements.css');

  new vm.Script(auth, { filename: 'src/auth.js' });
  assert.match(auth, /renderDemoLedger\(screen\.querySelector\('\.demo-ledger-mount'\)\)/);
  assert.match(auth, /income: 1200000/);
  assert.match(auth, /amount: 125000/);
  assert.match(auth, /amount: 80000/);
  assert.match(auth, /amount: 120000/);
  assert.match(auth, /data-demo-action="reset"/);
  assert.match(auth, /data-demo-action="income"/);
  assert.match(auth, /data-demo-action="minus"/);
  assert.match(auth, /data-demo-action="plus"/);
  assert.match(auth, /Ini hanya simulasi, tidak disimpan/);
  const demoStart = auth.indexOf('  function renderDemoLedger(mount) {');
  const demoEnd = auth.indexOf('\n  function message(text)', demoStart);
  const demoSource = auth.slice(demoStart, demoEnd);
  assert.equal(demoSource.includes('localStorage'), false);
  assert.equal(demoSource.includes('save('), false);
  assert.equal(demoSource.includes('KANTONG_CLOUD'), false);
  assert.match(css, /\.demo-controls button/);
  assert.match(css, /\.auth-login-layout/);
});

test('interactive sample arithmetic updates balance and can be reset', () => {
  const auth = read('src/auth.js');
  const start = auth.indexOf('  function renderDemoLedger(mount) {');
  const end = auth.indexOf('\n  function message(text)', start);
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
          classList: { toggle() {} },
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

  assert.equal(text('[data-demo-balance]'), 'Rp 875.000');
  assert.equal(text('[data-demo-expenses]'), 'Rp 325.000');
  assert.equal(text('[data-demo-amount="makan"]'), 'Rp 125.000');

  const click = (action, id) => mount.handler({
    target: { closest: () => ({ dataset: { demoAction: action, demoId: id } }) }
  });

  click('plus', 'makan');
  assert.equal(text('[data-demo-balance]'), 'Rp 870.000');
  assert.equal(text('[data-demo-amount="makan"]'), 'Rp 130.000');

  click('income');
  assert.equal(text('[data-demo-balance]'), 'Rp 920.000');
  assert.equal(text('[data-demo-income]'), 'Rp 1.250.000');

  click('reset');
  assert.equal(text('[data-demo-balance]'), 'Rp 875.000');
  assert.equal(text('[data-demo-income]'), 'Rp 1.200.000');
  assert.equal(text('[data-demo-amount="makan"]'), 'Rp 125.000');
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
  assert.match(css, /#quick-dialog\[data-variant="radial"\] \.radial-close\s*\{\s*display:\s*none/);
});

test('login back control is a plain text link rather than a filled pill button', () => {
  const auth = read('src/auth.js');
  const css = read('styles/auth-refinements.css');
  assert.match(auth, /class="auth-back"><span aria-hidden="true">←<\/span> Beranda/);
  assert.match(css, /#auth-screen \.auth-back\s*\{[\s\S]*border:\s*0[\s\S]*border-radius:\s*0[\s\S]*background:\s*transparent/);
  assert.match(css, /\.auth-login-layout/);
  assert.match(css, /@media \(max-width: 760px\)/);
});
