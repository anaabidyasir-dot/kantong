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
  return vm.runInNewContext(read('src/finance.js') + '\n({ clean, tm, monthWeekRange })', context);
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


test('Pekan 4 includes all remaining dates through the last day of the month', () => {
  const { monthWeekRange } = financeModel();
  const cases = [
    ['2026-12', '2026-12-22', '2026-12-31'],
    ['2026-11', '2026-11-22', '2026-11-30'],
    ['2028-02', '2028-02-22', '2028-02-29'],
    ['2027-02', '2027-02-22', '2027-02-28']
  ];
  for (const [month, start, end] of cases) {
    const range = monthWeekRange(month, 4);
    assert.equal(range.start, start);
    assert.equal(range.end, end);
  }
  assert.equal(monthWeekRange('2026-12', 1).end, '2026-12-07');
  assert.equal(monthWeekRange('2026-12', 2).start, '2026-12-08');
  assert.equal(monthWeekRange('2026-12', 3).end, '2026-12-21');
  assert.equal(monthWeekRange('2026-13', 4), null);
  assert.equal(monthWeekRange('2026-12', 5), null);
});

test('each daily bar opens a time chart for that date and a dismissible first-use tip is present', () => {
  const views = read('src/views.js');
  assert.match(views, /daily-bar-item/);
  assert.match(views, /selectedDate=day.date;chartMode='line'/);
  assert.match(views, /entry.date===date&&entry.time/);
  assert.match(views, /Pilih salah satu batang/);
  assert.match(views, /kantong.week-chart-tip-seen/);
  assert.match(views, /chart-tip-close/);
  assert.doesNotMatch(views, /week-arrow/);
});

test('month picker is icon-only, tabs have no arrows, cards have spacing and time button is full width', () => {
  const views = read('src/views.js');
  const css = read('styles/dashboard-refinements.css');
  assert.match(views, /class:'month-filter'/);
  assert.match(css, /\.month-filter input\s*\{[\s\S]*opacity:\s*0/);
  assert.match(css, /\.week-tabs\s*\{[\s\S]*grid-template-columns:\s*repeat\(4/);
  assert.match(css, /\.dashboard-cards\s*\{[\s\S]*margin-top:/);
  assert.match(css, /\.dashboard-cards\s*\{[\s\S]*gap:/);
  assert.match(css, /\.time-control\s*\{[\s\S]*width:\s*100%/);
  assert.match(css, /\.time-toggle\s*\{[\s\S]*width:\s*100%/);
});
