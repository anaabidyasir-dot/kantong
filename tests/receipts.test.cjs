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
