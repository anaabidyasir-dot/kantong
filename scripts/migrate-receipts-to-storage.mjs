#!/usr/bin/env node
'use strict';

import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const PAGE_SIZE = 20;
const MAX_FILE_SIZE = 4 * 1024 * 1024;
const TYPES = Object.freeze({
  'image/jpeg': {extension: 'jpg', signature: [0xff, 0xd8, 0xff]},
  'image/png': {extension: 'png', signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]},
  'application/pdf': {extension: 'pdf', signature: [0x25, 0x50, 0x44, 0x46, 0x2d]}
});
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function decodeBytea(value) {
  const text = String(value ?? '');
  const hex = text.charCodeAt(0) === 92 && text[1] === 'x' ? text.slice(2) : text;
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    throw new Error('Kolom bytea tidak berisi hex yang valid.');
  }
  return Buffer.from(hex, 'hex');
}

export function objectPath(ownerId, receiptId, mime) {
  const type = TYPES[mime];
  if (!UUID.test(String(ownerId)) || !UUID.test(String(receiptId)) || !type) {
    throw new Error('ID pemilik/lampiran atau MIME tidak valid.');
  }
  return String(ownerId).toLowerCase() + '/' + String(receiptId).toLowerCase() + '.' + type.extension;
}

export function verifyFile(buffer, mime) {
  const type = TYPES[mime];
  return !!type && buffer.length >= type.signature.length
    && type.signature.every((value, index) => buffer[index] === value);
}

export function parseArguments(argv) {
  const apply = argv.includes('--apply');
  const deleteLegacy = argv.includes('--delete-legacy');
  if (deleteLegacy && !apply) {
    throw new Error('--delete-legacy memerlukan --apply.');
  }
  const unknown = argv.filter(value => !['--apply', '--delete-legacy'].includes(value));
  if (unknown.length) throw new Error('Argumen tidak dikenal: ' + unknown.join(', '));
  return {apply, deleteLegacy};
}

function headers(key, extra = {}) {
  // New sb_secret keys are accepted through apikey only. Legacy service_role
  // JWT keys also use a Bearer header for backwards-compatible API gateways.
  return key.startsWith('sb_secret_')
    ? {apikey: key, ...extra}
    : {apikey: key, Authorization: 'Bearer ' + key, ...extra};
}

function assertServerKey(key) {
  if (key.startsWith('sb_secret_')) return;
  if (key.startsWith('sb_publishable_')) {
    throw new Error('Publishable Key tidak memiliki hak admin. Gunakan Secret Key server-side.');
  }
  const segments = key.split('.');
  if (segments.length !== 3) {
    throw new Error('Gunakan Supabase Secret Key (sb_secret_...) atau legacy service_role JWT.');
  }
  let claims;
  try {
    claims = JSON.parse(Buffer.from(segments[1], 'base64url').toString('utf8'));
  } catch (_) {
    throw new Error('Format legacy key tidak valid.');
  }
  if (claims.role !== 'service_role') {
    throw new Error('JWT yang diberikan bukan service_role. Jangan gunakan anon key.');
  }
}

function encodePath(path) {
  return path.split('/').map(segment => encodeURIComponent(segment)).join('/');
}

function checksum(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

async function fetchLegacyPage(baseUrl, key, offset) {
  const url = new URL('/rest/v1/receipts', baseUrl);
  url.searchParams.set('select', 'owner_id,id,mime,body');
  url.searchParams.set('order', 'owner_id.asc,id.asc');
  url.searchParams.set('limit', String(PAGE_SIZE));
  const response = await fetch(url, {
    headers: headers(key, {
      'Range-Unit': 'items',
      Range: offset + '-' + (offset + PAGE_SIZE - 1)
    })
  });
  if (!response.ok) {
    throw new Error('Gagal membaca tabel receipts: HTTP ' + response.status + ' ' + await response.text());
  }
  return response.json();
}

async function uploadAndVerify(baseUrl, key, row, buffer, path) {
  const uploadUrl = baseUrl + '/storage/v1/object/receipts/' + encodePath(path);
  const upload = await fetch(uploadUrl, {
    method: 'POST',
    headers: headers(key, {
      'Content-Type': row.mime,
      'x-upsert': 'true',
      'cache-control': '3600'
    }),
    body: buffer
  });
  if (!upload.ok) {
    throw new Error('Upload Storage gagal: HTTP ' + upload.status + ' ' + await upload.text());
  }

  const downloadUrl = baseUrl + '/storage/v1/object/authenticated/receipts/' + encodePath(path);
  const download = await fetch(downloadUrl, {headers: headers(key)});
  if (!download.ok) {
    throw new Error('Unduhan verifikasi Storage gagal: HTTP ' + download.status + ' ' + await download.text());
  }
  const downloaded = Buffer.from(await download.arrayBuffer());
  if (checksum(buffer) !== checksum(downloaded)) {
    throw new Error('Checksum SHA-256 setelah upload tidak cocok.');
  }
}

async function updateTransactionMime(baseUrl, key, row) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const readUrl = new URL('/rest/v1/user_data', baseUrl);
    readUrl.searchParams.set('select', 'user_id,data,updated_at');
    readUrl.searchParams.set('user_id', 'eq.' + row.owner_id);

    const read = await fetch(readUrl, {headers: headers(key)});
    if (!read.ok) {
      throw new Error('Gagal membaca user_data: HTTP ' + read.status + ' ' + await read.text());
    }
    const rows = await read.json();
    if (!rows.length || !Array.isArray(rows[0].data?.tx)) return false;

    const finance = rows[0].data;
    const transactions = finance.tx.filter(item => item && item.receipt === row.id);
    if (!transactions.length) return false;
    if (transactions.every(item => item.receiptMime === row.mime)) return true;
    for (const transaction of transactions) transaction.receiptMime = row.mime;

    const patchUrl = new URL('/rest/v1/user_data', baseUrl);
    patchUrl.searchParams.set('user_id', 'eq.' + row.owner_id);
    if (rows[0].updated_at) {
      patchUrl.searchParams.set('updated_at', 'eq.' + rows[0].updated_at);
    }
    const patch = await fetch(patchUrl, {
      method: 'PATCH',
      headers: headers(key, {
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      }),
      body: JSON.stringify({data: finance, updated_at: new Date().toISOString()})
    });
    if (!patch.ok) {
      throw new Error('Gagal memperbarui metadata transaksi: HTTP ' + patch.status + ' ' + await patch.text());
    }
    if ((await patch.json()).length) return true;
  }
  throw new Error('Data user_data terus berubah. Hentikan sementara perubahan lalu ulangi migrasi.');
}

async function deleteLegacyRow(baseUrl, key, row) {
  const url = new URL('/rest/v1/receipts', baseUrl);
  url.searchParams.set('owner_id', 'eq.' + row.owner_id);
  url.searchParams.set('id', 'eq.' + row.id);
  const response = await fetch(url, {
    method: 'DELETE',
    headers: headers(key, {Prefer: 'return=minimal'})
  });
  if (!response.ok) {
    throw new Error('Gagal menghapus bytea lama: HTTP ' + response.status + ' ' + await response.text());
  }
}

async function main() {
  const {apply, deleteLegacy} = parseArguments(process.argv.slice(2));
  const baseUrl = String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  if (!/^https:\/\//i.test(baseUrl) || !key || key.length < 20) {
    throw new Error('Isi SUPABASE_URL dan SUPABASE_SECRET_KEY di environment lokal.');
  }
  assertServerKey(key);

  console.log(apply
    ? 'APPLY: file akan disalin dan diverifikasi di private Storage.'
    : 'DRY-RUN: tidak ada perubahan database atau Storage.');
  if (deleteLegacy) {
    console.warn('DELETE aktif: bytea lama hanya dihapus setelah seluruh baris di halaman selesai diproses.');
  }

  let offset = 0;
  let scanned = 0;
  let copied = 0;
  let failed = 0;
  const verifiedRows = [];

  while (true) {
    const rows = await fetchLegacyPage(baseUrl, key, offset);
    if (!rows.length) break;

    for (const row of rows) {
      scanned++;
      try {
        if (!UUID.test(String(row.owner_id)) || !UUID.test(String(row.id))) {
          throw new Error('UUID pemilik atau lampiran tidak valid.');
        }
        const buffer = decodeBytea(row.body);
        if (buffer.length < 4 || buffer.length > MAX_FILE_SIZE || !verifyFile(buffer, row.mime)) {
          throw new Error('Ukuran atau signature file tidak sesuai MIME yang diizinkan.');
        }
        const path = objectPath(row.owner_id, row.id, row.mime);

        if (!apply) {
          console.log('[DRY-RUN] valid: ' + row.id + ' (' + row.mime + ', ' + buffer.length + ' bytes)');
          continue;
        }

        await uploadAndVerify(baseUrl, key, row, buffer, path);
        const linked = await updateTransactionMime(baseUrl, key, row);
        if (!linked) {
          throw new Error('Transaksi tidak lagi merujuk lampiran ini; bytea lama dipertahankan.');
        }
        copied++;
        verifiedRows.push({owner_id: row.owner_id, id: row.id});
        console.log('[OK] ' + row.id + ' berhasil disalin dan diverifikasi.');
      } catch (error) {
        failed++;
        console.error('[GAGAL] ' + String(row.id || '(tanpa ID)') + ': ' + error.message);
      }
    }

    offset += rows.length;
    if (rows.length < PAGE_SIZE) break;
  }

  // Deletion happens only after every source page was read. Any failed row is excluded.
  if (deleteLegacy) {
    let deleted = 0;
    for (const row of verifiedRows) {
      try {
        await deleteLegacyRow(baseUrl, key, row);
        deleted++;
      } catch (error) {
        failed++;
        console.error('[HAPUS GAGAL] ' + row.id + ': ' + error.message);
      }
    }
    console.log('Baris bytea lama dihapus: ' + deleted + '/' + verifiedRows.length);
  }

  console.log('Hasil: ' + scanned + ' diperiksa, ' + copied + ' tersalin, ' + failed + ' gagal.');
  if (failed) process.exitCode = 1;
  if (!apply) {
    console.log('Jika dry-run sesuai, jalankan --apply. Penghapusan sumber adalah langkah terpisah: --apply --delete-legacy.');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error('Migrasi dihentikan:', error.message);
    process.exitCode = 1;
  });
}
