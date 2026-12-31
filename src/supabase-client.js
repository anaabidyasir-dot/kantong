(() => {
  'use strict';
  const config = window.KANTONG_SUPABASE_CONFIG || {};
  const url = String(config.url || '').trim();
  const key = String(config.publishableKey || '').trim();
  const ready = !!url && /^https:\/\//.test(url) &&
    !!key && !key.includes('PASTE_YOUR_') &&
    window.supabase && typeof window.supabase.createClient === 'function';

  if (!ready) {
    window.KantongCloud = {
      configured: false,
      isAuthenticated: () => false,
      setupMessage: 'Konfigurasi Supabase belum lengkap. Isi Project URL dan Publishable key di supabase-config.js.'
    };
    return;
  }

  const client = window.supabase.createClient(url, key, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    },
    realtime: { params: { eventsPerSecond: 5 } }
  });

  const getUser = async () => {
    const { data, error } = await client.auth.getUser();
    if (error) throw error;
    if (!data.user) throw new Error('Sesi login berakhir. Silakan masuk kembali.');
    return data.user;
  };

  const parseJSON = value => {
    try { return JSON.parse(value); } catch (_) { return null; }
  };
  const localFinanceKey = userId => 'kantong.v1.user.' + userId;
  const pendingFinanceKey = userId => 'kantong.v1.pending.' + userId;
  const pendingReceiptDeleteKey = userId => 'kantong.v1.receipt-delete.' + userId;

  function queueRemovedReceiptObjects(userId, previous, next) {
    if (!previous || !Array.isArray(previous.tx) || !Array.isArray(next?.tx)) return;
    const currentIds = new Set(next.tx.map(item => item && item.receipt).filter(Boolean));
    const storage = window.KantongReceiptStorage;
    if (!storage) return;
    const removed = previous.tx
      .filter(item => item && item.receipt && item.receiptMime && !currentIds.has(item.receipt))
      .map(item => {
        try { return storage.pathFor(userId, item.receipt, item.receiptMime); }
        catch (_) { return null; }
      })
      .filter(Boolean);
    if (!removed.length) return;
    const queued = parseJSON(localStorage.getItem(pendingReceiptDeleteKey(userId)));
    const merged = [...new Set([...(Array.isArray(queued) ? queued : []), ...removed])];
    localStorage.setItem(pendingReceiptDeleteKey(userId), JSON.stringify(merged));
  }

  function isReceiptUuid(value) {
    const parts = String(value || '').split('-');
    const lengths = [8, 4, 4, 4, 12];
    return parts.length === lengths.length && parts.every((part, index) =>
      part.length === lengths[index] && /^[0-9a-f]+$/i.test(part)
    );
  }

  async function flushReceiptDeletes(userId) {
    // Do not remove an object while a newer snapshot is waiting to sync.
    if (pendingFinance && pendingFinanceUserId === userId) return;
    if (localStorage.getItem(pendingFinanceKey(userId)) === '1') return;

    const queued = parseJSON(localStorage.getItem(pendingReceiptDeleteKey(userId)));
    if (!Array.isArray(queued) || !queued.length) return;
    const prefix = String(userId).toLowerCase() + '/';
    const safePaths = queued.filter(path => {
      if (typeof path !== 'string' || !path.startsWith(prefix)) return false;
      const filename = path.slice(prefix.length);
      const separator = filename.lastIndexOf('.');
      if (separator <= 0) return false;
      const receiptId = filename.slice(0, separator);
      const extension = filename.slice(separator + 1).toLowerCase();
      return isReceiptUuid(receiptId) && ['jpg', 'png', 'pdf'].includes(extension);
    });
    if (!safePaths.length) {
      localStorage.removeItem(pendingReceiptDeleteKey(userId));
      return;
    }

    const signedInUser = await getUser();
    if (signedInUser.id !== userId) throw new Error('Akun berubah sebelum pembersihan struk.');
    const {data, error} = await client.from('user_data').select('data')
      .eq('user_id', userId).maybeSingle();
    if (error) throw error;

    // A queued path may have been re-referenced by a newer snapshot (for example,
    // another tab restored a previous transaction). Never delete a referenced file.
    const referencedIds = new Set(
      (Array.isArray(data?.data?.tx) ? data.data.tx : [])
        .map(item => item && item.receipt)
        .filter(Boolean)
        .map(value => String(value).toLowerCase())
    );
    const pendingPaths = [];
    const removablePaths = [];
    for (const path of safePaths) {
      const filename = path.slice(prefix.length);
      const receiptId = filename.slice(0, filename.lastIndexOf('.')).toLowerCase();
      if (referencedIds.has(receiptId)) pendingPaths.push(path);
      else removablePaths.push(path);
    }

    for (let index = 0; index < removablePaths.length; index += 100) {
      const batch = removablePaths.slice(index, index + 100);
      const {error: removeError} = await client.storage.from('receipts').remove(batch);
      if (removeError) throw removeError;
    }

    if (pendingPaths.length) {
      localStorage.setItem(pendingReceiptDeleteKey(userId), JSON.stringify(pendingPaths));
    } else {
      localStorage.removeItem(pendingReceiptDeleteKey(userId));
    }
  }
  const lastLocalFinanceWrite = new Map();
  const legacyFinanceMigrationKey = 'kantong.v1.legacy-migration';
  const hasFinance = value => !!value && typeof value === 'object' &&
    ['tx', 'bud', 'goals', 'debts', 'tasks'].some(k =>
      Array.isArray(value[k]) ? value[k].length > 0 :
      value[k] && typeof value[k] === 'object' ? Object.keys(value[k]).length > 0 : false
    ) || !!(value && value.next);

  let saveTimer = null;
  let pendingFinance = null;
  let pendingFinanceUserId = null;
  let saveWaiters = [];

  let activeFlush=Promise.resolve();
  function flushFinance(){
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    const run=activeFlush.catch(()=>{}).then(flushOnce);
    activeFlush=run;
    return run;
  }
  async function flushOnce() {
    if (!pendingFinance || !pendingFinanceUserId) return;
    const snapshot = pendingFinance;
    const queuedUserId = pendingFinanceUserId;
    const waiters = saveWaiters.slice();
    pendingFinance = null;
    pendingFinanceUserId = null;
    saveWaiters = [];
    try {
      const user = await getUser();
      if (user.id !== queuedUserId) {
        throw new Error('Akun berubah sebelum sinkronisasi selesai. Data tetap disimpan pada cache akun asal; masuk kembali ke akun tersebut untuk menyinkronkannya.');
      }
      const updatedAt = new Date().toISOString();
      const { error } = await client.from('user_data').upsert({
        user_id: queuedUserId,
        data: snapshot,
        updated_at: updatedAt
      }, { onConflict: 'user_id' });
      if (error) throw error;
      lastLocalFinanceWrite.set(queuedUserId, updatedAt);
      if (!pendingFinance || pendingFinanceUserId !== queuedUserId) {
        localStorage.removeItem(pendingFinanceKey(queuedUserId));
      }
      try { await flushReceiptDeletes(queuedUserId); }
      catch (cleanupError) { console.warn('Kantong receipt cleanup queued for retry:', cleanupError); }
      waiters.forEach(w => w.resolve());
    } catch (error) {
      if (!pendingFinance) {
        pendingFinance = snapshot;
        pendingFinanceUserId = queuedUserId;
      }
      waiters.forEach(w => w.reject(error));
      throw error;
    }
  }

  async function loadFinance(initialData) {
    const user = await getUser();
    const keyName = localFinanceKey(user.id);
    const cached = parseJSON(localStorage.getItem(keyName));
    const { data, error } = await client
      .from('user_data')
      .select('data, updated_at')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) throw error;

    if (data && data.data) {
      const hasPendingLocalWrite = localStorage.getItem(pendingFinanceKey(user.id)) === '1' && !!cached;
      if (hasPendingLocalWrite) {
        const updatedAt = new Date().toISOString();
        const { error: pendingError } = await client.from('user_data').upsert({
          user_id: user.id,
          data: cached,
          updated_at: updatedAt
        }, { onConflict: 'user_id' });
        if (pendingError) throw pendingError;
        localStorage.removeItem(pendingFinanceKey(user.id));
        lastLocalFinanceWrite.set(user.id, updatedAt);
        if (JSON.stringify(pendingFinance) === JSON.stringify(cached)) pendingFinance = null;
        flushReceiptDeletes(user.id).catch(error => console.warn('Kantong receipt cleanup retry failed:', error));
        return cached;
      }
      localStorage.setItem(keyName, JSON.stringify(data.data));
      flushReceiptDeletes(user.id).catch(error => console.warn('Kantong receipt cleanup retry failed:', error));
      return data.data;
    }

    let initial = cached || null;
    let acceptedLegacyMigration = false;
    if (!initial && !localStorage.getItem(legacyFinanceMigrationKey)) {
      const legacy = parseJSON(localStorage.getItem('kantong.v1')) || initialData;
      if (hasFinance(legacy)) {
        const shouldImport = window.confirm(
          'Ditemukan data Kantong lama di browser ini. Pindahkan data lama ke akun yang sedang digunakan?\n\nPilih "Batal" bila data tersebut bukan milik akun ini. Data lama tidak akan ditawarkan ke akun lain pada browser ini.'
        );
        if (shouldImport) {
          initial = legacy;
          acceptedLegacyMigration = true;
        } else {
          localStorage.setItem(legacyFinanceMigrationKey, 'skipped');
        }
      }
    }

    if (!initial) initial = { tx: [], bud: {}, goals: [], debts: [], tasks: [], next: '' };
    const { error: insertError } = await client.from('user_data').upsert({
      user_id: user.id,
      data: initial,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });
    if (insertError) throw insertError;
    if (acceptedLegacyMigration) localStorage.setItem(legacyFinanceMigrationKey, user.id);
    localStorage.setItem(keyName, JSON.stringify(initial));
    localStorage.removeItem(pendingFinanceKey(user.id));
    flushReceiptDeletes(user.id).catch(error => console.warn('Kantong receipt cleanup retry failed:', error));
    return initial;
  }

  function saveFinance(data) {
    const userId = window.KANTONG_CURRENT_USER && window.KANTONG_CURRENT_USER.id;
    if (!userId) return Promise.reject(new Error('Tidak ada pengguna yang sedang login.'));
    const snapshot = JSON.parse(JSON.stringify(data));
    const previous = parseJSON(localStorage.getItem(localFinanceKey(userId)));
    queueRemovedReceiptObjects(userId, previous, snapshot);
    localStorage.setItem(localFinanceKey(userId), JSON.stringify(snapshot));
    localStorage.setItem(pendingFinanceKey(userId), '1');

    if (pendingFinance && pendingFinanceUserId !== userId) {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = null;
      const accountChangedError = new Error('Akun berubah sebelum sinkronisasi selesai. Data akun sebelumnya tetap berada di cache akun asal.');
      saveWaiters.forEach(w => w.reject(accountChangedError));
      saveWaiters = [];
      pendingFinance = null;
      pendingFinanceUserId = null;
    }

    pendingFinance = snapshot;
    pendingFinanceUserId = userId;
    if (saveTimer) clearTimeout(saveTimer);
    const promise = new Promise((resolve, reject) => saveWaiters.push({ resolve, reject }));
    saveTimer = setTimeout(() => {
      saveTimer = null;
      flushFinance().catch(error => {
        console.error('Kantong cloud save failed:', error);
        window.dispatchEvent(new CustomEvent('kantong-cloud-error', { detail: { message: error.message } }));
      });
    }, 300);
    return promise;
  }

  async function saveReceiptEntry(entry, previousEntry, file) {
    const user = await getUser();
    const userId = user.id;
    if (!window.KANTONG_CURRENT_USER || window.KANTONG_CURRENT_USER.id !== userId) {
      throw new Error('Sesi akun berubah. Muat ulang lalu coba lagi.');
    }
    const storage = window.KantongReceiptStorage;
    if (!storage || !(file instanceof Blob) || !file.size || file.size > storage.maxFileSize) {
      throw new Error('File struk tidak valid atau melebihi 4 MB.');
    }
    const path = storage.pathFor(userId, entry.receipt, file.type);

    await flushFinance();
    if (localStorage.getItem(pendingFinanceKey(userId)) === '1') {
      throw new Error('Sinkronisasi sebelumnya belum selesai. Coba lagi setelah koneksi pulih.');
    }

    const {error: uploadError} = await client.storage.from(storage.bucket).upload(path, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: true
    });
    if (uploadError) throw uploadError;

    let linked = false;
    try {
      const currentUser = await getUser();
      if (currentUser.id !== userId || window.KANTONG_CURRENT_USER?.id !== userId) {
        throw new Error('Akun berubah saat struk diunggah. Masuk kembali ke akun asal.');
      }

      const {data, error} = await client.rpc('save_receipt_entry_v2', {
        entry,
        previous_entry: previousEntry || null
      });
      if (error) throw error;
      if (!data || !data.finance || !Array.isArray(data.finance.tx)) {
        throw new Error('Respons penyimpanan struk tidak sesuai.');
      }

      // The database now references the Storage object. Never remove it because
      // a subsequent local-cache write happens to fail.
      linked = true;
      const previous = parseJSON(localStorage.getItem(localFinanceKey(userId)))
        || {tx: previousEntry ? [previousEntry] : []};
      try { queueRemovedReceiptObjects(userId, previous, data.finance); }
      catch (queueError) { console.warn('Kantong receipt cleanup could not be queued:', queueError); }
      try {
        localStorage.setItem(localFinanceKey(userId), JSON.stringify(data.finance));
        localStorage.removeItem(pendingFinanceKey(userId));
      } catch (cacheError) {
        console.warn('Kantong receipt saved but local cache could not be updated:', cacheError);
      }
      if (data.updated_at) lastLocalFinanceWrite.set(userId, data.updated_at);
      try { await flushReceiptDeletes(userId); }
      catch (cleanupError) { console.warn('Kantong receipt cleanup queued for retry:', cleanupError); }
      return data.finance;
    } catch (error) {
      if (!linked) {
        try {
          const queued = parseJSON(localStorage.getItem(pendingReceiptDeleteKey(userId)));
          localStorage.setItem(
            pendingReceiptDeleteKey(userId),
            JSON.stringify([...new Set([...(Array.isArray(queued) ? queued : []), path])])
          );
          await flushReceiptDeletes(userId);
        } catch (cleanupError) {
          console.warn('Kantong orphan receipt cleanup queued for retry:', cleanupError);
        }
      }
      throw error;
    }
  }

  function subscribeFinance(onChange) {
    const userId = window.KANTONG_CURRENT_USER && window.KANTONG_CURRENT_USER.id;
    if (!userId) return null;
    return client.channel('kantong-finance-' + userId)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'user_data',
        filter: 'user_id=eq.' + userId
      }, payload => {
        if (!payload.new || !payload.new.data || (pendingFinance && pendingFinanceUserId === userId) || localStorage.getItem(pendingFinanceKey(userId)) === '1') return;
        if (payload.new.updated_at && payload.new.updated_at === lastLocalFinanceWrite.get(userId)) return;
        onChange(payload.new.data, payload.new.updated_at);
      })
      .subscribe();
  }

  window.KantongCloud = {
    configured: true,
    client,
    isAuthenticated: () => !!window.KANTONG_CURRENT_USER,
    getUser,
    loadFinance,
    saveFinance,
    saveReceiptEntry,
    subscribeFinance,
    flushFinance
  };

  window.addEventListener('online', () => {
    const user = window.KANTONG_CURRENT_USER;
    if (!user) return;
    if (pendingFinance && pendingFinanceUserId === user.id) {
      flushFinance().catch(error => console.error(error));
    }
    flushReceiptDeletes(user.id).catch(error => console.warn('Kantong receipt cleanup retry failed:', error));
  });
})();
