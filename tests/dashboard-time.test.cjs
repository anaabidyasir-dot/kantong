'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function financeModel() {
  const context = {
    localStorage: { getItem: () => null, setItem: () => {} },
    window: {},
    console
  };
  return vm.runInNewContext(read('src/finance.js') + '\n({ clean, tm })', context);
}

test('optional transaction times accept valid HH:MM and ignore invalid values', () => {
  const { clean, tm } = financeModel();
  const data = clean({ tx: [
    { id: 'midnight', date: '2026-12-01', type: 'out', cat: 'Makan', amt: 1000, time: '00:00' },
    { id: 'last-minute', date: '2026-12-02', type: 'in', cat: 'Lainnya', amt: 2000, time: '23:59' },
    { id: 'invalid-hour', date: '2026-12-03', type: 'out', cat: 'Makan', amt: 3000, time: '24:00' },
    { id: 'invalid-minute', date: '2026-12-04', type: 'out', cat: 'Makan', amt: 4000, time: '12:60' },
    { id: 'legacy', date: '2026-12-05', type: 'out', cat: 'Makan', amt: 5000 }
  ] });

  assert.equal(data.tx[0].time, '00:00');
  assert.equal(data.tx[1].time, '23:59');
  assert.equal(Object.hasOwn(data.tx[2], 'time'), false);
  assert.equal(Object.hasOwn(data.tx[3], 'time'), false);
  assert.equal(Object.hasOwn(data.tx[4], 'time'), false);
  assert.equal(tm('9:30'), '');
  assert.equal(tm('09:30'), '09:30');
});

test('dashboard exposes independent month filters, four week ranges and an interactive time chart', () => {
  const views = read('src/views.js');
  const css = read('styles/dashboard-refinements.css');
  const html = read('index.html');

  assert.match(views, /Pilih bulan pengeluaran per kategori/);
  assert.match(views, /Pilih bulan untuk grafik pekanan/);
  assert.match(views, /\[1,2,3,4\]/);
  assert.match(views, /week-tab/);
  assert.match(views, /type:'month'/);
  assert.match(views, /time-series-point/);
  assert.match(views, /pointerenter/);
  assert.match(views, /function timeControl/);
  assert.match(views, /'Atur jam'/);
  assert.match(css, /\.week-navigation/);
  assert.match(css, /\.time-series-line/);
  assert.match(css, /\.dashboard-panel/);
  assert.match(html, /styles\/dashboard-refinements\.css/);
});

test('transaction history only displays a time when the transaction has one', () => {
  const views = read('src/views.js');
  const finance = read('src/finance.js');
  assert.match(views, /t\.time\?' · Pukul '\+t\.time:''/);
  assert.match(finance, /\.\.\(time\?\{time\}:\{\}\)/);
});
