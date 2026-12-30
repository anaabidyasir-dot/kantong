'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function createModel(storage = { getItem: () => null, setItem: () => {} }) {
  const context = {
    localStorage: storage,
    window: { KANTONG_CURRENT_USER: null },
    setTimeout,
    toast() {},
    console: { warn() {}, error() {} }
  };
  const source = read('src/finance.js') + '\n' +
    read('src/savings-history.js') + '\n' +
    `({
      setState(value) { S = clean(value); },
      state() { return S; },
      balance,
      updateSavingsEntry,
      deleteSavingsEntry
    })`;
  return vm.runInNewContext(source, context);
}

const fixture = () => ({
  tx: [
    { id: 'income', date: '2026-12-01', type: 'in', cat: 'Bonus', amt: 1000000 },
    { id: 'expense', date: '2026-12-02', type: 'out', cat: 'Makan', amt: 100000 },
    {
      id: 'deposit', date: '2026-12-03', type: 'out', cat: 'Tabungan', amt: 250000,
      title: 'Setoran: Laptop', note: 'Setoran tabungan',
      savingsDeposit: true, goalId: 'goal-1'
    }
  ],
  goals: [{ id: 'goal-1', name: 'Laptop', target: 500000, saved: 250000, funded: 250000 }]
});

test('editing a savings entry updates its target and available balance once', () => {
  const api = createModel();
  api.setState(fixture());

  assert.equal(api.balance(), 650000);
  const result = api.updateSavingsEntry('deposit', 300000, '2026-12-04');
  assert.equal(result.ok, true);
  assert.equal(api.balance(), 600000);
  assert.equal(api.state().goals[0].saved, 300000);
  assert.equal(api.state().goals[0].funded, 300000);
  assert.equal(api.state().tx.find(item => item.id === 'deposit').date, '2026-12-04');
  assert.equal(api.state().tx.find(item => item.id === 'deposit').amt, 300000);
});

test('editing cannot add more than the currently available balance', () => {
  const api = createModel();
  api.setState(fixture());

  const result = api.updateSavingsEntry('deposit', 1000000, '2026-12-04');
  assert.ok(result.error);
  assert.equal(api.balance(), 650000);
  assert.equal(api.state().goals[0].funded, 250000);
  assert.equal(api.state().tx.find(item => item.id === 'deposit').amt, 250000);
});

test('deleting a savings entry restores its funded amount and keeps ordinary expenses intact', () => {
  const api = createModel();
  api.setState(fixture());

  const result = api.deleteSavingsEntry('deposit');
  assert.equal(result.ok, true);
  assert.equal(api.balance(), 900000);
  assert.equal(api.state().goals[0].saved, 0);
  assert.equal(api.state().goals[0].funded, 0);
  assert.equal(api.state().tx.some(item => item.id === 'deposit'), false);
  assert.equal(api.state().tx.find(item => item.id === 'expense').amt, 100000);
});

test('orphaned savings history can still be edited and deleted after its target is removed', () => {
  const api = createModel();
  const data = fixture();
  data.goals = [];
  api.setState(data);

  const updated = api.updateSavingsEntry('deposit', 275000, '2026-12-05');
  assert.equal(updated.ok, true);
  assert.equal(api.balance(), 900000);
  assert.equal(api.state().tx.find(item => item.id === 'deposit').amt, 275000);

  const removed = api.deleteSavingsEntry('deposit');
  assert.equal(removed.ok, true);
  assert.equal(api.balance(), 900000);
  assert.equal(api.state().tx.some(item => item.id === 'deposit'), false);
});

test('failed local persistence rolls savings history changes back', () => {
  const api = createModel({
    getItem: () => null,
    setItem: () => { throw new Error('storage full'); }
  });
  api.setState(fixture());

  const result = api.updateSavingsEntry('deposit', 300000, '2026-12-04');
  assert.ok(result.error);
  assert.equal(api.state().goals[0].saved, 250000);
  assert.equal(api.state().goals[0].funded, 250000);
  assert.equal(api.state().tx.find(item => item.id === 'deposit').amt, 250000);
});
