'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {resolve} = require('node:path');

test('receipt totals favour the final charge and skip uncertain amounts', async () => {
  const {receiptTotal} = await import('../src/receipt-reader.mjs');
  for (const [input, amount] of [
    ['Subtotal 79.000\nGrand Total Rp 81.000,00\nTunai 100.000',81000],
    ['Total\nRp 42,500.00',42500], ['TOTAL ITEM 3\nUANG TUNAI 50000',null],
    ['Total 23.000\nTotal 25.000',null], ['TOTAL Rp 12.3',null],
    ['Total 55.000\nTotal Akhir 50.000',50000], ['Total 9999999999999',null]
  ]) assert.equal(receiptTotal(input), amount, input);
});

test('file validation uses the file signature and rejects oversized files', async () => {
  const source = fs.readFileSync(resolve(__dirname,'../src/receipt-tools.js'),'utf8');
  const mime = vm.runInNewContext(source+'\nreceiptMime');
  assert.equal(await mime(new Blob(['%PDF-1.4'])), 'application/pdf');
  assert.equal(await mime(new Blob([Uint8Array.of(255,216,255,224)])), 'image/jpeg');
  await assert.rejects(mime(new Blob(['<svg/>'],{type:'image/jpeg'})), /JPG/);
  await assert.rejects(mime(new Blob([new Uint8Array(4194305)])), /4 MB/);
});

test('saved receipt IDs survive reload and invalid references are discarded', () => {
  const source = fs.readFileSync(resolve(__dirname,'../src/finance.js'),'utf8');
  const clean = vm.runInNewContext(source+'\nclean',{localStorage:{getItem:()=>null}});
  const base = {id:'old',date:'2026-12-01',amt:18000,title:'Buku'};
  const ref = '25b30c22-79cc-4a34-8a15-b9806e2ca1da';
  assert.equal(clean({tx:[{...base,receipt:ref}]}).tx[0].receipt,ref);
  assert.equal(clean({tx:[base]}).tx[0].title,'Buku');
  assert.equal(clean({tx:[{...base,receipt:'https://example.com'}]}).tx[0].receipt,undefined);
});

test('receipt MIME metadata is kept only for valid references and supported MIME', () => {
  const source = fs.readFileSync(resolve(__dirname, '../src/finance.js'), 'utf8');
  const clean = vm.runInNewContext(source + String.fromCharCode(10) + 'clean', {
    localStorage: {getItem: () => null}
  });
  const base = {id:'tx',date:'2026-12-01',type:'out',cat:'Makan',amt:1000};
  const ref = '25b30c22-79cc-4a34-8a15-b9806e2ca1da';

  assert.equal(clean({tx:[{...base,receipt:ref,receiptMime:'image/png'}]}).tx[0].receiptMime,'image/png');
  assert.equal(clean({tx:[{...base,receipt:ref,receiptMime:'text/html'}]}).tx[0].receiptMime,undefined);
  assert.equal(clean({tx:[{...base,receipt:'not-a-uuid',receiptMime:'image/png'}]}).tx[0].receiptMime,undefined);
});

test('receipt storage helper restricts paths to owner UUID and approved MIME', () => {
  const context = {window:{}};
  vm.runInNewContext(fs.readFileSync(resolve(__dirname,'../src/receipt-storage.js'),'utf8'),context);
  const storage = context.window.KantongReceiptStorage;
  const owner = '25b30c22-79cc-4a34-8a15-b9806e2ca1da';
  const id = '1b4a6e3d-79cc-4a34-8a15-b9806e2ca1da';

  assert.equal(storage.bucket,'receipts');
  assert.equal(storage.maxFileSize,4194304);
  assert.equal(storage.pathFor(owner,id,'application/pdf'),owner+'/'+id+'.pdf');
  assert.throws(()=>storage.pathFor('../other',id,'application/pdf'));
  assert.throws(()=>storage.pathFor(owner,id,'text/html'));
});

test('receipt flow uses private Storage and keeps legacy read fallback', () => {
  const client = fs.readFileSync(resolve(__dirname,'../src/supabase-client.js'),'utf8');
  const reader = fs.readFileSync(resolve(__dirname,'../src/receipt-tools.js'),'utf8');
  const views = fs.readFileSync(resolve(__dirname,'../src/views.js'),'utf8');

  assert.ok(client.includes('storage.from(storage.bucket).upload'));
  assert.ok(client.includes('save_receipt_entry_v2'));
  assert.ok(client.includes("storage.from('receipts').remove"));
  assert.ok(reader.includes('storage.from(storage.bucket).download'));
  assert.ok(reader.includes("from('receipts').select('mime,body')"));
  assert.ok(views.includes('saveReceiptEntry(entry,existing,receipt.file)'));
  assert.ok(!views.includes('base64Body'));
  assert.ok(!views.includes('mime_type:receipt.file.type'));
});

test('receipt cleanup accepts only a UUID file name and supported extension', () => {
  const source = fs.readFileSync(resolve(__dirname,'../src/supabase-client.js'),'utf8');
  assert.ok(source.includes('function isReceiptUuid(value)'));
  assert.ok(source.includes("['jpg', 'png', 'pdf'].includes(extension)"));
  assert.ok(source.includes("path.startsWith(prefix)"));
  assert.ok(!source.includes("[0-9a-f-]{36}\\\\."));
});

test('Storage deletion waits for pending sync and checks current server references', () => {
  const source = fs.readFileSync(resolve(__dirname,'../src/supabase-client.js'),'utf8');
  assert.ok(source.includes("localStorage.getItem(pendingFinanceKey(userId)) === '1'"));
  assert.ok(source.includes("client.from('user_data').select('data')"));
  assert.ok(source.includes('const referencedIds = new Set'));
  assert.ok(source.includes('if (referencedIds.has(receiptId)) pendingPaths.push(path)'));
  assert.ok(source.includes("localStorage.setItem(pendingReceiptDeleteKey(userId), JSON.stringify(pendingPaths))"));
});
