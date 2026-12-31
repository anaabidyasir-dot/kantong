'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('savings deposits persist as history without double-counting available balance', () => {
  const storage = {getItem: () => null};
  const source = read('src/finance.js');
  const api = vm.runInNewContext(source + `
    ({clean, balance, sum, budgetCards,
      setState(value) { S = clean(value); },
      state() { return S; }})
  `, {localStorage: storage});

  api.setState({
    tx: [
      {id:'income',date:'2026-12-01',type:'in',cat:'Bonus',amt:1000000},
      {id:'expense',date:'2026-12-02',type:'out',cat:'Makan',amt:100000},
      {id:'saving',date:'2026-12-03',type:'out',cat:'Tabungan',amt:250000,
       title:'Setoran: Laptop',note:'Setoran tabungan',savingsDeposit:true,goalId:'goal-1'}
    ],
    goals: [{id:'goal-1',name:'Laptop',target:500000,saved:250000,funded:250000}]
  });

  assert.equal(api.balance(), 650000);
  assert.equal(api.sum(api.state().tx, 'out'), 100000);
  assert.equal(api.state().tx[2].savingsDeposit, true);
  assert.equal(api.state().tx[2].goalId, 'goal-1');
  assert.equal(api.state().tx[2].title, 'Setoran: Laptop');
  assert.ok(!api.budgetCards().includes('Tabungan'));

  const restored = api.clean(JSON.parse(JSON.stringify(api.state())));
  api.setState(restored);
  assert.equal(api.balance(), 650000);
  assert.equal(api.state().tx.filter(item => item.savingsDeposit).length, 1);

  api.setState({...api.state(), goals: []});
  assert.equal(api.balance(), 900000);
  assert.equal(api.state().tx.filter(item => item.savingsDeposit).length, 1);
});

test('ordinary transactions cannot be marked as savings deposits by imported data', () => {
  const source = read('src/finance.js');
  const api = vm.runInNewContext(source + `
    ({clean, setState(value) { S = clean(value); }, state() { return S; }})
  `, {localStorage: {getItem: () => null}});
  api.setState({tx:[{
    id:'forged',date:'2026-12-01',type:'out',cat:'Makan',
    amt:50000,savingsDeposit:true,goalId:'goal-1'
  }]});
  assert.equal(api.state().tx[0].savingsDeposit, undefined);
  assert.equal(api.state().tx[0].cat, 'Makan');
});

test('public browser configuration is not a privileged Supabase key and database enables RLS', () => {
  const config = read('supabase-config.js');
  const schema = read('supabase-schema.sql');
  const headers = read('_headers');
  assert.match(config, /sb_publishable_/);
  assert.doesNotMatch(config, /service_role|sb_secret_|sk_live_/i);
  assert.match(schema, /enable row level security/i);
  assert.match(schema, /auth\.uid\(\) = user_id/);
  assert.match(headers, /X-Content-Type-Options:\s*nosniff/i);
  assert.match(headers, /X-Frame-Options:\s*DENY/i);
  assert.match(headers, /Content-Security-Policy:/i);
});

test('receipt Storage migration creates a private bucket with owner-scoped policies', () => {
  const sql = read('supabase-migrations/20261231_storage_receipts.sql');

  assert.ok(sql.includes("values (\n  'receipts',\n  'receipts',\n  false,"));
  assert.ok(sql.includes("storage.foldername(name))[1] = (select auth.uid())::text"));
  assert.ok(sql.includes('for insert to authenticated'));
  assert.ok(sql.includes('for select to authenticated'));
  assert.ok(sql.includes('for update to authenticated'));
  assert.ok(sql.includes('for delete to authenticated'));
  assert.ok(sql.includes('security invoker'));
  assert.ok(sql.includes('grant execute on function public.save_receipt_entry_v2(jsonb, jsonb) to authenticated'));
  assert.ok(!sql.includes('security definer'));
});

test('browser code does not expose privileged Supabase credentials', () => {
  const config = read('supabase-config.js');
  const client = read('src/supabase-client.js');

  assert.ok(config.includes('sb_publishable_'));
  assert.ok(!config.includes('service_role') && !config.includes('sb_secret_'));
  assert.ok(!client.includes('service_role') && !client.includes('sb_secret_'));
});
